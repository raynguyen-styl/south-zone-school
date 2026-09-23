/**
 * estateScene.js — Singapore, in relief, under school crests.
 *
 * **THIS IS THE ESTABLISHING SHOT AND IT HAS ONE JOB: SAY WHERE THE CONTRACT IS.** An
 * estates manager asks that before they ask what is wrong. So every school under contract is
 * on the island, at its real coordinates, under its own badge — and the two that are
 * onboarded are marked apart by the marker's own treatment rather than by a legend key
 * somebody has to find.
 *
 * **EVERYTHING GEOGRAPHIC HERE IS REAL AND BORROWED, AND IT IS ATTRIBUTED ON SCREEN.** The
 * planning-area outlines are URA's, through data.gov.sg; the crests are as published on MOE
 * SchoolFinder; the coordinates were resolved against OneMap by school name. Nothing inside
 * this scene is invented except the height the land is extruded to, which is a drawing
 * decision and reads as one.
 *
 * **A SCHOOL WITH NO PACKAGE CARRIES NO TELEMETRY, ANYWHERE.** No ring, no severity, no
 * count, no trend. It shows its identity and its cluster and stops. A pin carrying an
 * invented status is a claim that a school is instrumented when no device exists there, and
 * one such pin is enough for a buyer to distrust every number beside it.
 *
 * @module scene/estateScene
 */

import { islandBounds, PLANNING_AREAS } from '../data/singapore.js';
import { STATUS, STATUS_WORDS } from '../platform/rollup.js';
import { setText, statusColour } from './palette.js';
import { withInspect } from './tag.js';

/** How wide the island is drawn, in scene units. Everything else is derived from it. */
const ISLAND_WIDTH = 900;
/** How thick the land slab is. A drawing decision, and it reads as one. */
const LAND_DEPTH = 10;
/** How much higher a planning area holding a school under contract sits. */
const ESTATE_LIFT = 7;
/**
 * How high a school's marker floats above the land.
 *
 * **THE ONBOARDED ONES STAND WELL ABOVE THE CATALOGUE, AND THAT IS THE WHOLE COMPOSITION.**
 * Forty-eight crests at one height is a crowd in which the two that matter are two more
 * badges. At two heights the eye finds them before it has read anything, and the catalogue
 * still reads as present rather than as hidden.
 */
const PIN_HEIGHT = Object.freeze({ onboarded: 76, catalogue: 26 });

/**
 * Projects longitude and latitude into scene coordinates.
 *
 * **EQUIRECTANGULAR, CORRECTED FOR LATITUDE, AND THAT IS ENOUGH HERE.** Singapore spans
 * about half a degree; at this scale the difference between this and a proper projection is
 * under a pixel. What would NOT be acceptable is skipping the cosine correction, which
 * stretches the island east-west by about a fifth and makes a shape every person in the room
 * recognises look subtly wrong.
 *
 * @param {object} bounds the island's extent
 * @returns {(lng: number, lat: number) => [number, number]} the projection
 */
export function projector(bounds) {
  const midLat = (bounds.minLat + bounds.maxLat) / 2;
  const kx = Math.cos((midLat * Math.PI) / 180);
  const spanX = (bounds.maxLng - bounds.minLng) * kx;
  const spanY = bounds.maxLat - bounds.minLat;
  const scale = ISLAND_WIDTH / spanX;
  const cx = (bounds.minLng + bounds.maxLng) / 2;
  const cy = midLat;
  return (lng, lat) => [
    (lng - cx) * kx * scale,
    // NEGATED, so north is towards negative Z and the default camera looks at the island
    // the way every map of it is drawn. A scene where north is down is a scene the room
    // spends thirty seconds re-orienting to.
    -(lat - cy) * scale,
  ];
}

/**
 * Builds the estate scene.
 *
 * @param {object} options options
 * @param {object} options.stage the stage
 * @param {Document} options.doc the document
 * @param {ReadonlyArray<object>} options.schools every school under contract
 * @param {(campusId: string) => object|null} options.statusOf a school's rolled-up status
 * @param {(campusId: string) => boolean} options.isOnboarded whether it has a package
 * @param {(campusId: string) => string|null} options.crestUrl its badge, if the build has one
 * @param {(name: string) => string} options.monogram its initials, when the build has none
 * @returns {object} the scene handle
 */
export function buildEstate({
  stage, doc, schools, statusOf, isOnboarded, crestUrl, monogram,
}) {
  /** Where the schools actually are, so the establishing shot frames them rather than the sea. */
  const focusOn = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  const { THREE } = stage;
  const palette = stage.palette();
  const group = new THREE.Group();
  const project = projector(islandBounds());

  /** Which planning areas hold a school under contract, so the land can lift under them. */
  const estateAreas = new Set();
  for (const school of schools) {
    for (const pa of PLANNING_AREAS) {
      if (pa.rings.some((ring) => pointInRing([school.lng, school.lat], ring))) {
        estateAreas.add(pa.code);
      }
    }
  }

  // --- the island ------------------------------------------------------------
  for (const pa of PLANNING_AREAS) {
    const holdsEstate = estateAreas.has(pa.code);
    for (const ring of pa.rings) {
      const shape = new THREE.Shape();
      ring.forEach(([lng, lat], i) => {
        const [x, z] = project(lng, lat);
        if (i === 0) shape.moveTo(x, z);
        else shape.lineTo(x, z);
      });

      const depth = LAND_DEPTH + (holdsEstate ? ESTATE_LIFT : 0);
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.6, bevelSegments: 1,
      });
      // Extrude builds along +Z; the island is a plan, so it is laid flat.
      geometry.rotateX(Math.PI / 2);

      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(holdsEstate ? palette['map-estate'] : palette['map-land']),
        roughness: 0.92,
        metalness: 0.02,
        flatShading: false,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.pick = null;
      group.add(mesh);

      // The cut edge, so the relief reads as relief rather than as a flat colour change.
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geometry, 28),
        new THREE.LineBasicMaterial({
          color: new THREE.Color(holdsEstate ? palette['map-estate-side'] : palette['map-land-side']),
          transparent: true,
          opacity: 0.55,
        }),
      );
      group.add(edges);
    }
  }

  // --- the sea ---------------------------------------------------------------
  //
  // A plane under everything, so the island has something to sit in rather than floating
  // in fog. It receives shadow, which is what makes the relief legible from a low angle.
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(ISLAND_WIDTH * 3, ISLAND_WIDTH * 3),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(palette['map-sea']), roughness: 1, metalness: 0,
    }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.4;
  sea.receiveShadow = true;
  group.add(sea);

  // --- the schools -----------------------------------------------------------
  const markers = new Map();
  /** Labels wait until the content is mounted; see the note where they are added. */
  const pending = [];

  for (const school of schools) {
    const [x, z] = project(school.lng, school.lat);
    focusOn.minX = Math.min(focusOn.minX, x);
    focusOn.maxX = Math.max(focusOn.maxX, x);
    focusOn.minZ = Math.min(focusOn.minZ, z);
    focusOn.maxZ = Math.max(focusOn.maxZ, z);
    const lift = LAND_DEPTH + (estateAreas.has(school.id) ? ESTATE_LIFT : 0);
    const onboarded = isOnboarded(school.id);
    const rolled = onboarded ? statusOf(school.id) : null;
    const status = rolled ? rolled.status : STATUS.NOT_INSTRUMENTED;

    // The stem. A marker floating with nothing under it cannot be located on the island;
    // the stem is what ties the badge to the ground it is making a claim about.
    const height = onboarded ? PIN_HEIGHT.onboarded : PIN_HEIGHT.catalogue;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.7, height, 6),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(palette['pin-stem']),
        roughness: 0.6,
        transparent: true,
        opacity: onboarded ? 0.95 : 0.4,
      }),
    );
    stem.position.set(x, lift + height / 2, z);

    // **THE SCHOOL IS A THING YOU CAN CLICK, NOT A LABEL FLOATING ABOVE ONE.** Only the
    // marker was ever wired, so every click that missed a small piece of HTML did nothing at
    // all — and a scene where clicking the building does nothing reads as decoration, which
    // is the conclusion an evaluator of a three-dimensional view is already half expecting.
    //
    // The collider is invisible and wider than the stem because the stem is 1.4 units across
    // and nobody hits that from four metres away in a pitch room. It is the size of the
    // thing a reader thinks they are pointing at.
    const pickable = new THREE.Group();
    pickable.userData.pick = { kind: 'school', id: school.id };
    const collider = new THREE.Mesh(
      new THREE.CylinderGeometry(onboarded ? 9 : 6, onboarded ? 9 : 6, height, 8),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    collider.position.set(x, lift + height / 2, z);
    pickable.add(collider, stem);
    group.add(pickable);

    const foot = new THREE.Mesh(
      new THREE.CircleGeometry(onboarded ? 4.2 : 2.6, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(statusColour(palette, status)),
        transparent: true,
        opacity: onboarded ? 0.55 : 0.22,
      }),
    );
    foot.rotation.x = -Math.PI / 2;
    foot.position.set(x, lift + 0.5, z);
    pickable.add(foot);

    const marker = markerLabel({
      doc, school, onboarded, status, rolled, crestUrl, monogram,
    });
    pending.push({
      school,
      onboarded,
      // Inspecting a school from the estate must not require entering it. That is the whole
      // point of separating the two gestures, and it is the only way a reader can compare
      // two schools without flying between them.
      element: withInspect(doc, marker, `What is happening at ${school.name}`),
      marker,
      at: [x, lift + height, z],
      stem,
      foot,
    });
  }

  // **THE CONTENT GOES IN BEFORE THE LABELS DO, AND THE ORDER IS NOT COSMETIC.**
  // `addLabel` attaches to whatever group is currently mounted, and `setContent` disposes
  // the group it replaces — so labels added first were attached to the outgoing group and
  // destroyed a line later. The symptom was an island with pin stems on it and not one
  // crest, which looks like a missing asset rather than like a lifecycle mistake.
  stage.setContent(group);
  for (const p of pending) {
    markers.set(p.school.id, {
      marker: stage.addLabel(p.element, p.at),
      // The LABEL, not the wrapper: `data-status` styles the pin, and the pin is the thing
      // inside. `update` below rewrites it on every report.
      label: p.marker,
      onboarded: p.onboarded,
      stem: p.stem,
      foot: p.foot,
      // The two nodes a status change rewrites. Held rather than re-queried, because this
      // runs once per report for forty-eight markers.
      state: p.element.querySelector('.pin__state'),
      counts: p.element.querySelector('.pin__counts'),
    });
  }

  return {
    group,

    /**
     * Recolours and relabels the markers in place.
     *
     * **THE SCENE IS BUILT ONCE AND UPDATED THEREAFTER.** Rebuilding it on every report
     * destroyed and recreated forty-eight crest elements ten times a minute, which is
     * exactly what a blinking map is. Geometry changes only when the estate changes — a
     * school onboarded — and a status change is a colour and two words.
     *
     * @param {object} spec the new state
     * @param {(campusId: string) => object|null} spec.statusOf a school's rolled-up status
     * @returns {void}
     */
    update({ statusOf }) {
      for (const [campusId, m] of markers) {
        if (!m.onboarded) continue;
        const rolled = statusOf(campusId);
        const status = rolled ? rolled.status : STATUS.NO_DATA;
        if (m.label.dataset.status !== status) {
          m.label.dataset.status = status;
          m.foot.material.color.set(statusColour(palette, status));
        }
        setText(m.state, STATUS_WORDS[status]);
        if (!m.counts || !rolled) continue;
        // ZERO IS SUPPRESSED HERE TOO. The counts node is emptied rather than printed as
        // three zeros when a school recovers.
        setText(m.counts, [
          rolled.critical ? `${rolled.critical} critical` : null,
          rolled.stale ? `${rolled.stale} not reporting` : null,
          rolled.warning ? `${rolled.warning} warning` : null,
        ].filter(Boolean).join(' \u00b7 '));
      }
    },

    /**
     * Frames the whole island.
     *
     * **LOW AND CLOSE, NOT HIGH AND FAR.** A plan view of Singapore is a map; the point of
     * putting it in three dimensions is that the relief under the instrumented areas is
     * visible, and relief needs a raking angle. The numbers are measured against the island
     * width rather than typed, so changing that constant reframes the shot with it.
     */
    overview() {
      // **FRAMED ON THE CONTRACT, NOT ON THE COASTLINE.** All 48 schools sit in a band
      // across the middle of the island, so a shot that fits Singapore spends half the
      // screen on sea. This fits the schools and leaves the island around them, which is
      // also the shot that makes the point that South Zone is an administrative area
      // reaching from Telok Blangah to Ang Mo Kio rather than a compass direction.
      const cx = (focusOn.minX + focusOn.maxX) / 2;
      const cz = (focusOn.minZ + focusOn.maxZ) / 2;
      const span = Math.max(focusOn.maxX - focusOn.minX, focusOn.maxZ - focusOn.minZ);
      stage.flyTo([cx, span * 0.72, cz + span * 0.92], [cx, 0, cz]);
    },
    /**
     * Frames one school, so the move to its twin starts from where it is.
     * @param {object} school the school
     * @returns {void}
     */
    focus(school) {
      const [x, z] = project(school.lng, school.lat);
      stage.flyTo([x, 150, z + 170], [x, 0, z]);
    },
    /** @returns {Map<string, object>} the markers, by school */
    markers: () => markers,
  };
}

/**
 * Builds one school's marker.
 *
 * **THE SEVERITY IS A WORD IN THE DOCUMENT, NOT ONLY A RING.** Criterion 5, and the pitch
 * room's projector is not ours. A marker whose only signal is a colour is a marker a
 * colour-blind evaluator cannot read and a washed-out projector cannot show.
 *
 * @param {object} spec what to draw
 * @returns {HTMLElement} the marker
 */
function markerLabel({ doc, school, onboarded, status, rolled, crestUrl, monogram }) {
  const el = doc.createElement('button');
  el.type = 'button';
  el.className = 'pin';
  el.dataset.school = school.id;
  el.dataset.status = status;
  el.dataset.onboarded = String(onboarded);

  const badge = doc.createElement('span');
  badge.className = 'pin__badge';
  const url = crestUrl(school.id);
  if (url) {
    const img = doc.createElement('img');
    img.src = url;
    img.alt = '';
    img.className = 'pin__crest';
    badge.appendChild(img);
  } else {
    badge.classList.add('pin__badge--monogram');
    badge.textContent = monogram(school.name);
  }
  el.appendChild(badge);

  const plate = doc.createElement('span');
  plate.className = 'pin__plate';

  const name = doc.createElement('span');
  name.className = 'pin__name';
  name.textContent = school.name;
  plate.appendChild(name);

  const state = doc.createElement('span');
  state.className = 'pin__state';
  if (onboarded) {
    state.textContent = STATUS_WORDS[status];
    if (rolled && rolled.critical + rolled.warning + rolled.stale > 0) {
      const counts = doc.createElement('span');
      counts.className = 'pin__counts';
      // ZERO IS SUPPRESSED, NOT PRINTED. A row of zeros trains the reader to stop reading
      // the row.
      counts.textContent = [
        rolled.critical ? `${rolled.critical} critical` : null,
        rolled.stale ? `${rolled.stale} not reporting` : null,
        rolled.warning ? `${rolled.warning} warning` : null,
      ].filter(Boolean).join(' · ');
      plate.appendChild(counts);
    }
  } else {
    // THE ONE SENTENCE THAT KEEPS THE OTHER 46 HONEST. Under contract, not instrumented,
    // and there is something to do about it.
    state.textContent = 'Not instrumented — onboard';
  }
  plate.insertBefore(state, plate.children[1] ?? null);
  el.appendChild(plate);

  el.setAttribute(
    'aria-label',
    onboarded
      ? `${school.name}, cluster ${school.cluster}. ${STATUS_WORDS[status]}. Open its twin.`
      : `${school.name}, cluster ${school.cluster}. Under contract, not instrumented. `
        + 'Start onboarding.',
  );
  return el;
}

/**
 * Whether a point is inside a ring. Even-odd.
 * @param {[number, number]} p the point
 * @param {ReadonlyArray<[number, number]>} ring the ring
 * @returns {boolean} true if inside
 */
function pointInRing(p, ring) {
  let c = false;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xk, yk] = ring[k];
    if ((yi > p[1]) !== (yk > p[1]) && p[0] < ((xk - xi) * (p[1] - yi)) / (yk - yi) + xi) {
      c = !c;
    }
  }
  return c;
}
