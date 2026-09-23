/**
 * roomScene.js — one room, and the devices actually in it.
 *
 * **THIS IS THE ALTITUDE WHERE THE PLATFORM STOPS BEING A MAP AND BECOMES A THING THAT
 * KNOWS.** The estate says which school; the school says which block; this says *the ammonia
 * sensor on the third cubicle wall is reading 34 ppm against a 25 ppm long-term limit*. Every
 * marker below is a device the registry actually holds, on the topic it actually publishes
 * on, showing the reading the store actually received.
 *
 * **A DEVICE IS PLACED WHERE ITS KIND WOULD BE, NOT WHERE IT LOOKS BEST.** Lighting and air
 * at ceiling height, flow at the floor, door contacts on the door line, bins and dispensers
 * at hand height. A caretaker who has stood in one of these rooms should be able to look at
 * this and know which box on which wall is being talked about; a scene that scatters markers
 * at convenient heights teaches them nothing.
 *
 * **A SILENT DEVICE IS DRAWN AS SILENT AND CARRIES NO NUMBER.** Not its last value in grey,
 * not a zero, not a dash that could be read as one. The marker changes shape, the word says
 * NOT REPORTING, and the panel says how many reports have been missed. Definition of Done
 * criterion 3, at the one altitude where a reader is close enough to be misled by a figure.
 *
 * @module scene/roomScene
 */

import { sensorTypeById } from '../data/taxonomy.js';
import { STATUS, STATUS_WORDS } from '../platform/rollup.js';
import { setText, statusColour } from './palette.js';
import { withInspect } from './tag.js';

/** Floor-to-ceiling, in metres. */
const CEILING = 3.0;
/** How far inside the wall a device sits, so a marker never floats through the wall. */
const WALL_INSET = 0.45;

/**
 * Roughly where a sensor of each type lives, as a height in metres.
 *
 * **THESE ARE INSTALLATION FACTS, NOT A LAYOUT CONVENIENCE.** A water-flow meter is on the
 * riser at floor level; a CO2 sensor is at head height because that is where the air being
 * judged is; a door contact is on the frame. Getting them wrong is the kind of detail a
 * facilities manager notices in the first ten seconds and cannot un-notice.
 */
const MOUNT_HEIGHT = Object.freeze({
  'light-presence': CEILING - 0.15,
  'circuit-energy': 2.1,
  'people-count': CEILING - 0.35,
  'cubicle-occupancy': 2.0,
  'consumable-level': 1.25,
  'washroom-air': 2.2,
  'classroom-co2': 1.6,
  'temp-humidity': 1.6,
  'water-flow': 0.35,
  'door-contact': 2.05,
  'bin-level': 0.9,
  'asset-vibration': 0.6,
});

/**
 * Builds one room.
 *
 * @param {object} options options
 * @param {object} options.stage the stage
 * @param {Document} options.doc the document
 * @param {object} options.room the room
 * @param {ReadonlyArray<object>} options.devices the devices in it
 * @param {(topic: string) => object|null} options.readingOf what the store holds
 * @param {(topic: string, type: string) => string} options.statusOf one device's status
 * @param {string|null} options.selectedDevice which device is selected
 * @returns {object} the scene handle
 */
export function buildRoom({
  stage, doc, room, devices, readingOf, statusOf, selectedDevice,
}) {
  const { THREE } = stage;
  const palette = stage.palette();
  const group = new THREE.Group();

  const centre = centroid(room.polygon);
  // The room is drawn about its own centre, so the camera framing does not depend on where
  // in the school the room happens to sit.
  const local = room.polygon.map(([x, y]) => [x - centre[0], y - centre[1]]);

  // --- the floor --------------------------------------------------------------
  const shape = new THREE.Shape();
  local.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const floor = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(palette['scene-slab']), roughness: 0.95, metalness: 0,
    }),
  );
  floor.geometry.rotateX(Math.PI / 2);
  floor.receiveShadow = true;
  group.add(floor);

  // --- the walls ---------------------------------------------------------------
  //
  // Waist-high and translucent. Full-height opaque walls make the room a box you cannot see
  // into from any angle that is also a useful angle; a low wall says "room" and leaves the
  // devices visible, which is what this altitude is for.
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette['surface-raised']),
    roughness: 0.85,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < local.length; i += 1) {
    const a = local[i];
    const b = local[(i + 1) % local.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < 0.2) continue;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(length, CEILING), wallMaterial);
    wall.position.set((a[0] + b[0]) / 2, CEILING / 2, (a[1] + b[1]) / 2);
    wall.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    wall.receiveShadow = true;
    group.add(wall);
  }

  const skirting = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(
      local.map(([x, y]) => new THREE.Vector3(x, 0.26, y)),
    ),
    new THREE.LineBasicMaterial({ color: new THREE.Color(palette['border-strong']) }),
  );
  group.add(skirting);

  // --- the devices --------------------------------------------------------------
  const labels = [];
  /** The marker and label of each device, so a reading can be written in place. */
  const parts = new Map();
  const perimeter = insetPerimeter(local, WALL_INSET);

  devices.forEach((device, i) => {
    const status = statusOf(device.topic, device.type);
    const reading = readingOf(device.topic);
    const at = perimeter[Math.floor((i * perimeter.length) / Math.max(devices.length, 1))]
      ?? [0, 0];
    const y = MOUNT_HEIGHT[device.type] ?? 1.6;

    // A STALE DEVICE IS A DIFFERENT SHAPE, NOT A DIFFERENT COLOUR. Criterion 5 again: on a
    // washed-out projector the colour may not survive, and the one condition a reader must
    // not miss is the one where the platform is blind.
    const geometry = status === STATUS.STALE
      ? new THREE.OctahedronGeometry(0.34)
      : new THREE.BoxGeometry(0.42, 0.42, 0.22);

    const marker = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(statusColour(palette, status)),
        roughness: 0.4,
        metalness: 0.25,
        emissive: new THREE.Color(
          device.id === selectedDevice ? palette.accent : statusColour(palette, status),
        ),
        emissiveIntensity: device.id === selectedDevice ? 0.85 : 0.22,
      }),
    );
    marker.position.set(at[0], y, at[1]);
    marker.castShadow = true;
    marker.userData.pick = { kind: 'device', id: device.id, topic: device.topic };
    group.add(marker);

    // A dropper to the floor, so the height reads as a height rather than as the marker
    // floating at an arbitrary distance from the camera.
    const dropper = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(at[0], 0.26, at[1]),
        new THREE.Vector3(at[0], y - 0.2, at[1]),
      ]),
      new THREE.LineBasicMaterial({
        color: new THREE.Color(palette['pin-stem']), transparent: true, opacity: 0.5,
      }),
    );
    group.add(dropper);

    const element = deviceLabel(doc, device, status, reading, device.id === selectedDevice);
    labels.push({ element, at: [at[0], y + 0.45, at[1]] });
    // The label inside the tag, for the same reason the school scene holds it: `update`
    // writes `data-status` and the value onto the thing the stylesheet is watching.
    parts.set(device.id, {
      device, marker, element: element.querySelector('.tag__open') ?? element,
    });
  });

  stage.setContent(group);
  for (const l of labels) stage.addLabel(l.element, l.at);

  const span = Math.max(
    ...local.map(([x, y]) => Math.hypot(x, y)),
  ) * 2.6;

  return {
    group,

    /**
     * Writes the newest reading onto each device in place.
     *
     * **A DEVICE THAT HAS GONE SILENT CHANGES SHAPE, AND A SHAPE CANNOT BE UPDATED IN
     * PLACE.** So this reports whether a rebuild is needed rather than doing one: the
     * caller owns the scene's lifetime. Everything else — the colour, the value, the word —
     * is written onto the objects that already exist.
     *
     * @param {object} spec the new state
     * @param {(topic: string) => object|null} spec.readingOf what the store holds
     * @param {(topic: string, type: string) => string} spec.statusOf one device's status
     * @returns {boolean} true when a device changed to or from STALE and must be rebuilt
     */
    update({ readingOf: read, statusOf: statusNow }) {
      let needsRebuild = false;
      for (const part of parts.values()) {
        const status = statusNow(part.device.topic, part.device.type);
        const was = part.element.dataset.status;
        if ((was === STATUS.STALE) !== (status === STATUS.STALE)) needsRebuild = true;
        part.element.dataset.status = status;
        part.marker.material.color.set(statusColour(palette, status));
        setText(part.element.querySelector('.deviceTag__word'), STATUS_WORDS[status]);
        const value = part.element.querySelector('.deviceTag__value');
        if (!value) continue;
        const held = read(part.device.topic);
        if (status === STATUS.STALE) {
          setText(value, 'no reading');
          value.dataset.absent = 'true';
        } else if (!held || held.values === null) {
          setText(value, 'no report yet');
          value.dataset.absent = 'true';
        } else {
          delete value.dataset.absent;
          setText(value, formatReading(sensorTypeById(part.device.type), held.values));
        }
      }
      return needsRebuild;
    },
    /** Frames the room. */
    overview() {
      stage.flyTo([span * 0.55, span * 0.5, span * 0.75], [0, 1.2, 0]);
    },
  };
}

/**
 * One device's label: what it is, what it reads, and what that means.
 *
 * **THE VALUE AND THE LIMIT TOGETHER, OR NEITHER.** A number with no limit beside it is a
 * number a reader has to take on trust, and the whole argument of this product is that its
 * judgements are traceable to a published standard.
 *
 * @param {Document} doc the document
 * @param {object} device the device
 * @param {string} status its status
 * @param {object|null} reading what the store holds
 * @param {boolean} selected whether it is the selected device
 * @returns {HTMLElement} the label
 */
function deviceLabel(doc, device, status, reading, selected) {
  const type = sensorTypeById(device.type);
  const el = doc.createElement('button');
  el.type = 'button';
  el.className = 'deviceTag';
  el.dataset.status = status;
  el.dataset.device = device.id;
  if (selected) el.dataset.selected = 'true';

  const name = doc.createElement('span');
  name.className = 'deviceTag__name';
  name.textContent = type.label;
  el.appendChild(name);

  const value = doc.createElement('span');
  value.className = 'deviceTag__value';
  if (status === STATUS.STALE) {
    // NO NUMBER. Not the last one in grey, not a zero, not a dash. A figure on screen is
    // read as a measurement however it is labelled.
    value.textContent = 'no reading';
    value.dataset.absent = 'true';
  } else if (!reading || reading.values === null) {
    value.textContent = 'no report yet';
    value.dataset.absent = 'true';
  } else {
    value.textContent = formatReading(type, reading.values);
  }
  el.appendChild(value);

  const word = doc.createElement('span');
  word.className = 'deviceTag__word';
  word.textContent = STATUS_WORDS[status];
  el.appendChild(word);

  el.setAttribute(
    'aria-label',
    `${type.label}. ${value.textContent}. ${STATUS_WORDS[status]}. Select it.`,
  );
  return withInspect(doc, el, `${type.label} — what it reads and what it is judged against`);
}

/**
 * A reading, as a reader sees it.
 *
 * **MONOSPACE WITH TABULAR FIGURES IS THE STYLESHEET'S JOB**; this one's job is to print the
 * right number of decimal places for the type, so a temperature does not gain three digits
 * of false precision between reports.
 *
 * @param {object} type the sensor type
 * @param {Record<string, number>} values what it reported
 * @returns {string} the text
 */
function formatReading(type, values) {
  const entries = Object.entries(values);
  if (entries.length === 0) return 'no reading';
  // Discrete types report a state rather than a quantity.
  if (type.kind === 'discrete') {
    return entries.map(([k, v]) => `${k.replace(/_/g, ' ')} ${v}`).join(' · ');
  }
  const [metric, value] = entries[0];
  const unit = type.unit ? ` ${type.unit}` : '';
  return `${Number(value).toFixed(type.dp)}${unit}${
    entries.length > 1 ? ` · ${entries.length - 1} more` : ''
  }${metric ? '' : ''}`;
}

/**
 * The centroid of a ring.
 * @param {ReadonlyArray<[number, number]>} ring the ring
 * @returns {[number, number]} the centroid
 */
function centroid(ring) {
  const x = ring.reduce((n, p) => n + p[0], 0) / ring.length;
  const y = ring.reduce((n, p) => n + p[1], 0) / ring.length;
  return [x, y];
}

/**
 * Points around a ring, pulled in from the wall.
 *
 * Sampled along the perimeter rather than at the vertices, because a room cut from a
 * footprint can have two vertices a centimetre apart and six devices would then share a
 * corner.
 *
 * @param {ReadonlyArray<[number, number]>} ring the ring, about the origin
 * @param {number} inset how far in, metres
 * @returns {Array<[number, number]>} the points
 */
function insetPerimeter(ring, inset) {
  const out = [];
  const c = centroid(ring);
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.round(length / 1.6));
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const px = a[0] + (b[0] - a[0]) * t;
      const py = a[1] + (b[1] - a[1]) * t;
      // Pulled towards the room's middle, so a marker sits against the wall rather than
      // inside it.
      const d = Math.hypot(px - c[0], py - c[1]) || 1;
      out.push([px + ((c[0] - px) / d) * inset, py + ((c[1] - py) / d) * inset]);
    }
  }
  return out.length > 0 ? out : [[0, 0]];
}
