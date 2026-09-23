/**
 * stage.js — one renderer, one camera, one label layer, shared by all three altitudes.
 *
 * **THREE SCENES, ONE CONTEXT.** A browser will give a page a handful of WebGL contexts and
 * then start silently dropping the oldest, and the symptom is the estate map going black the
 * third time somebody navigates back to it. So the stage is created once and the scene graph
 * is swapped; the renderer, the camera and the controls outlive every altitude.
 *
 * **IT REFUSES QUIETLY AND SAYS SO LOUDLY.** A machine with WebGL disabled — a locked-down
 * corporate laptop, a remote desktop, a virtual machine in a meeting room — gets `null` back
 * rather than an exception, and the twin renders its DOM fallback instead. Every altitude is
 * reachable by keyboard in that fallback, because the alternative is a demonstration that
 * cannot happen on the buyer's own hardware.
 *
 * **NOTHING HERE READS A CLOCK.** The render loop is driven by the host through
 * `requestAnimationFrame`, and the one place that owns time is `src/main.js`. The camera's
 * easing is expressed in frames rather than in milliseconds for the same reason.
 *
 * @module scene/stage
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { readPalette } from './palette.js';

/** How much of the way to its target the camera moves each frame. Frames, never milliseconds. */
const EASE = 0.12;
/** Close enough to a target to stop easing and let the controls take over. */
const SETTLED = 0.35;

/**
 * Whether this browser can draw a scene at all.
 *
 * Tested by asking for a context on a throwaway canvas rather than by sniffing the user
 * agent, because the case that matters is a browser that supports WebGL and has had it
 * disabled by policy — which no version string reveals.
 *
 * @param {Document} doc the document
 * @returns {boolean} true when a scene can be drawn
 */
export function canRender(doc) {
  try {
    const probe = doc.createElement('canvas');
    const gl = probe.getContext('webgl2') ?? probe.getContext('webgl');
    if (!gl) return false;
    // Release it immediately. A probe context left open is one of the handful this page
    // is allowed, spent on nothing.
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Creates the stage.
 *
 * @param {object} options options
 * @param {HTMLElement} options.host where the canvas goes
 * @param {Document} options.doc the document
 * @returns {object|null} the stage, or null when this browser cannot draw one
 */
export function createStage({ host, doc }) {
  if (!canRender(doc)) return null;

  let palette = readPalette(doc);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(doc.defaultView.devicePixelRatio ?? 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.classList.add('stage__canvas');
  // THE CANVAS IS NOT A CONTROL AND MUST NOT BE IN THE TAB ORDER. Everything selectable in
  // a scene is also a button in the label layer, which is what makes the twin keyboard
  // reachable without inventing a focus model for a 3D scene.
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.domElement.classList.add('stage__labels');
  host.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette['scene-fog']);
  // FOG STARTS BEYOND THE SUBJECT, NOT ACROSS IT. At 240 units it began a quarter of the
  // way into a 900-unit island and washed the far half of Singapore into the sky, which
  // read as a rendering fault rather than as depth.
  scene.fog = new THREE.Fog(palette['scene-fog'], 900, 3000);

  const camera = new THREE.PerspectiveCamera(38, 1, 1, 4000);
  camera.position.set(0, 420, 420);

  const controls = new OrbitControls(camera, labels.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.screenSpacePanning = false;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minDistance = 12;
  controls.maxDistance = 1800;

  // --- light ----------------------------------------------------------------
  //
  // A key, a fill and a ground bounce. Three lights rather than one because a single
  // source makes every block the same flat tone and the massing stops reading as massing —
  // the whole reason the twin is in three dimensions rather than two.
  const key = new THREE.DirectionalLight(new THREE.Color(palette['scene-key']), 1.45);
  key.position.set(-260, 420, 220);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 10;
  key.shadow.camera.far = 1600;
  key.shadow.camera.left = -700;
  key.shadow.camera.right = 700;
  key.shadow.camera.top = 700;
  key.shadow.camera.bottom = -700;
  key.shadow.bias = -0.0009;
  scene.add(key);

  const fill = new THREE.HemisphereLight(
    new THREE.Color(palette['scene-fill']),
    new THREE.Color(palette['scene-fog']),
    0.85,
  );
  scene.add(fill);

  const rim = new THREE.DirectionalLight(new THREE.Color(palette['scene-estate-glow']), 0.5);
  rim.position.set(300, 160, -320);
  scene.add(rim);

  /** Whatever the current altitude has put in the scene. Swapped, never accumulated. */
  let content = new THREE.Group();
  scene.add(content);
  /** Whether an altitude has mounted its content yet. See `addLabel`. */
  let swapped = false;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  /** Where the camera is easing to, or null when it has arrived. */
  let target = null;
  let onPick = () => {};
  let disposed = false;

  /**
   * Walks a group disposing every geometry and material under it.
   *
   * **THREE.JS DOES NOT COLLECT THESE.** A scene swapped twenty times during a
   * demonstration leaks twenty estates' worth of buffers, and the failure mode is the
   * machine getting slower over exactly the half hour that matters most.
   *
   * @param {object} group the group
   * @returns {void}
   */
  function dispose(group) {
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of materials) {
          if (m.map) m.map.dispose();
          m.dispose();
        }
      }
      if (obj instanceof CSS2DObject) obj.element?.remove();
    });
  }

  /**
   * Resizes the renderer and the label layer to their host.
   *
   * **CALLED ONCE AT CONSTRUCTION AS WELL AS ON EVERY RESIZE.** The WebGL renderer has a
   * usable default size and the label layer does not: until it is told, its width and
   * height are zero, every label projects to the origin, and forty-eight school crests
   * stack in the top-left corner of the scene. The canvas looks perfect while it happens,
   * which is what makes it hard to see.
   *
   * @returns {void}
   */
  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (w === 0 || h === 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    labels.setSize(w, h);
  }

  resize();

  return {
    THREE,
    scene,
    camera,
    controls,
    renderer,

    /** @returns {Record<string, string>} the palette the scene was built from */
    palette: () => palette,

    /**
     * Replaces everything in the scene with a new altitude's content.
     * @param {object} group the new content
     * @returns {void}
     */
    setContent(group) {
      scene.remove(content);
      dispose(content);
      content = group;
      scene.add(content);
      swapped = true;
    },

    /** @returns {object} the group the current altitude is drawing into */
    content: () => content,

    /**
     * Adds a label that follows a point in the scene.
     *
     * **EVERY LABEL IS DOCUMENT TEXT.** Severity as a word, in the DOM, where a screen
     * reader reaches it and a projector cannot flatten it — which is Definition of Done
     * criterion 5 and the reason the twin does not draw its labels into the canvas.
     *
     * @param {HTMLElement} element the label
     * @param {number[]} position where it sits, in scene units
     * @returns {object} the label object
     */
    addLabel(element, position) {
      if (!swapped) {
        // A LABEL ADDED BEFORE `setContent` WOULD BE ATTACHED TO THE OUTGOING GROUP AND
        // DISPOSED WITH IT. That cost an afternoon: the estate rendered with pin stems and
        // no crests, which reads as a missing asset rather than as a lifecycle mistake.
        // Throwing is kinder than the silence.
        throw new Error(
          'setContent() must be called before addLabel(): a label added to the outgoing '
          + 'group is destroyed when the incoming one replaces it.',
        );
      }
      const object = new CSS2DObject(element);
      object.position.set(position[0], position[1], position[2]);
      content.add(object);
      return object;
    },

    /**
     * Eases the camera to a viewpoint.
     *
     * Eased rather than cut, because a cut between altitudes loses the room: a viewer who
     * did not see the estate become the school has to re-orient, and the whole argument of
     * the twin is that they are the same model at different distances.
     *
     * @param {number[]} position where the camera goes
     * @param {number[]} lookAt what it looks at
     * @returns {void}
     */
    flyTo(position, lookAt) {
      target = {
        position: new THREE.Vector3(...position),
        lookAt: new THREE.Vector3(...lookAt),
      };
    },

    /** Puts the camera somewhere immediately, with no easing. */
    jumpTo(position, lookAt) {
      camera.position.set(...position);
      controls.target.set(...lookAt);
      controls.update();
      target = null;
    },

    /**
     * Registers what happens when something in the scene is activated.
     * @param {Function} handler called with the nearest object carrying a `pick` name
     * @returns {void}
     */
    onPick(handler) {
      onPick = handler;
    },

    /**
     * Works out what is under a pointer event and reports it.
     * @param {PointerEvent} event the event
     * @returns {void}
     */
    pick(event) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(content.children, true);
      for (const hit of hits) {
        // The nearest ancestor that declared itself pickable. A block is a group of floor
        // meshes; the mesh was hit, the block is what was chosen.
        let node = hit.object;
        while (node && !node.userData?.pick) node = node.parent;
        if (node) {
          onPick(node.userData.pick, hit);
          return;
        }
      }
      onPick(null, null);
    },

    /**
     * Rebuilds the palette after a theme change and recolours the lights.
     *
     * The scene's own materials are the altitude's business — it is handed the new palette
     * and rebuilds. What the stage owns is the sky, the fog and the three lights, and those
     * it updates in place.
     *
     * @returns {Record<string, string>} the new palette
     */
    retheme() {
      palette = readPalette(doc);
      scene.background = new THREE.Color(palette['scene-fog']);
      scene.fog.color = new THREE.Color(palette['scene-fog']);
      key.color = new THREE.Color(palette['scene-key']);
      fill.color = new THREE.Color(palette['scene-fill']);
      fill.groundColor = new THREE.Color(palette['scene-fog']);
      rim.color = new THREE.Color(palette['scene-estate-glow']);
      return palette;
    },

    resize,

    /**
     * Draws one frame.
     *
     * Called by the host's animation loop. It returns whether anything is still moving, so
     * a host that wants to stop rendering a still scene can.
     *
     * @returns {boolean} true while the camera is still easing
     */
    render() {
      if (disposed) return false;
      if (target) {
        camera.position.lerp(target.position, EASE);
        controls.target.lerp(target.lookAt, EASE);
        if (camera.position.distanceTo(target.position) < SETTLED) target = null;
      }
      controls.update();
      renderer.render(scene, camera);
      labels.render(scene, camera);
      return target !== null;
    },

    /** Releases the context and every buffer under it. */
    destroy() {
      disposed = true;
      dispose(content);
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      labels.domElement.remove();
    },
  };
}
