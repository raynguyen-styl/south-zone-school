/**
 * site.js — a school package becomes blocks, floors and rooms.
 *
 * **THIS IS THE FILE THAT MAKES "ONBOARDING IS A DATA PACKAGE" TRUE.** Everything above it
 * — the registry, the twin, the massing, the room panel — consumes the site this module
 * builds, and never the package. So a package that cuts cleanly is a school, and a package
 * that does not is refused here with the reason, before a single room has been created.
 *
 * **THE CHECKS ARE THE POINT, NOT THE CUTTING.** Cutting a footprint into rooms is a
 * hundred lines of arithmetic that is either right or visibly wrong. What is NOT visibly
 * wrong is a classroom whose polygon strays four metres outside the building, or two rooms
 * that claim the same corner, or a room of nine square metres that draws as a sliver — on a
 * floor plan at a hundredth scale, all three look like a floor plan. They are caught here
 * because the alternative is catching them in the room.
 *
 * @module platform/plan/site
 */

import { cutFloor, inside, ringArea, roomsOverlap } from './cutters.js';

/**
 * How far inside a neighbour a vertex must sit before it counts as an overlap, metres.
 * Two rooms sharing a wall share vertices; that is a party wall, not a fault.
 */
const OVERLAP_MARGIN = 0.5;

/**
 * The smallest a room may be, square metres.
 *
 * A store cupboard is genuinely about four square metres, so this is not a claim about
 * architecture: it is the size below which a cut has almost certainly gone wrong, because
 * the programmes in a package describe teaching spaces and service rooms rather than
 * cupboards. A room under it draws as a sliver and reads as a rendering artefact.
 */
const MIN_ROOM_AREA = 8;

/** Circulation is numbered first on every floor, so an id is stable across a re-cut. */
const FIRST = ['corridor', 'staircase'];

/**
 * @typedef {object} SiteRoom
 * @property {string} id        `{letter}{level}-{nn}-{kind}`
 * @property {string} blockId   `block-{letter}`
 * @property {number} level     from 1
 * @property {string} kind      a `ROOM_KINDS` kind
 * @property {string} label     what a reader sees
 * @property {ReadonlyArray<[number, number]>} polygon metres
 * @property {ReadonlyArray<[number, number]>} [hole]  a courtyard it wraps
 * @property {[number, number]} anchor  where a label sits
 * @property {number} area      square metres, rounded
 */

/**
 * The rooms of one level of one block, in id order.
 *
 * Corridor first and staircases second, because that is the order the ids are numbered in
 * and an id has to survive a package being re-cut after an edit somewhere else on the
 * floor. If the order followed the programme, inserting a classroom would renumber every
 * room after it — and every work order, alarm and topic that named one.
 *
 * @param {object} block the package block
 * @param {number} level the level
 * @returns {Array<{kind: string, polygon: ReadonlyArray<[number, number]>, hole?: ReadonlyArray<[number, number]>, anchor: [number, number]}>} the rooms
 */
export function floorRooms(block, level) {
  const { corridor, rooms } = cutFloor(block, level);
  const stairs = rooms.filter((r) => r.kind === 'staircase');
  const rest = rooms.filter((r) => r.kind !== 'staircase');
  return [corridor, ...stairs, ...rest];
}

/**
 * Builds the whole site of a package: every block, every level, every room.
 *
 * @param {object} pkg a school package
 * @param {object} deps injected so this module needs no import of the data layer
 * @param {(kind: string) => {label: string}} deps.roomKind resolves a room kind
 * @returns {{planId: string, blocks: ReadonlyArray<object>, rooms: ReadonlyArray<SiteRoom>}} the site
 */
export function buildSite(pkg, { roomKind }) {
  const blocks = [];
  const rooms = [];

  for (const block of pkg.blocks) {
    const blockId = `block-${block.letter}`;
    blocks.push(Object.freeze({
      id: blockId,
      letter: block.letter,
      label: block.label,
      floors: block.floors,
      outline: block.outline,
    }));

    for (let level = 1; level <= block.floors; level += 1) {
      floorRooms(block, level).forEach((spec, i) => {
        const kind = roomKind(spec.kind);
        const nn = String(i + 1).padStart(2, '0');
        const roomId = `${block.letter}${level}-${nn}-${spec.kind}`;
        rooms.push(Object.freeze({
          id: roomId,
          blockId,
          level,
          kind: spec.kind,
          label: `${kind.label} ${block.letter.toUpperCase()}${level}-${nn}`,
          polygon: spec.polygon,
          hole: spec.hole,
          anchor: spec.anchor,
          area: Math.round(ringArea(spec.polygon) - (spec.hole ? ringArea(spec.hole) : 0)),
        }));
      });
    }
  }

  return Object.freeze({
    planId: pkg.id,
    blocks: Object.freeze(blocks),
    rooms: Object.freeze(rooms),
  });
}

/**
 * Every geometric problem in a package, as sentences.
 *
 * Returns problems rather than throwing, because the onboarding screen shows them all at
 * once: a package with six faults should be fixed in one pass, not in six.
 *
 * Only level one of each block is checked for containment and overlap. Every level of a
 * block is cut from the same outline by the same cutter, so a level-one cut that sits
 * inside the building means every level does; what differs upstairs is which kinds sit in
 * which bay, and that is checked separately, on every level, because a typo in a programme
 * is the likeliest authoring mistake there is.
 *
 * @param {object} pkg the package
 * @param {object} deps injected dependencies
 * @param {(kind: string) => object} deps.roomKind resolves a room kind, throwing if unknown
 * @returns {string[]} the problems, empty when the package is sound
 */
export function siteProblems(pkg, { roomKind }) {
  const problems = [];
  const outlineOf = (name) => pkg.footprint.outlines[name];

  for (const block of pkg.blocks) {
    const outline = outlineOf(block.outline);
    if (!outline) {
      problems.push(
        `Block ${block.letter.toUpperCase()} names outline "${block.outline}", which the `
        + `package does not carry. It has: ${Object.keys(pkg.footprint.outlines).join(', ')}.`,
      );
      continue;
    }

    // Every level: the programme must name kinds that exist.
    for (let level = 1; level <= block.floors; level += 1) {
      let cut;
      try {
        cut = floorRooms(block, level);
      } catch (err) {
        problems.push(`Block ${block.letter.toUpperCase()} level ${level}: ${err.message}`);
        continue;
      }
      for (const room of cut) {
        try {
          roomKind(room.kind);
        } catch {
          problems.push(
            `Block ${block.letter.toUpperCase()} level ${level} names room kind `
            + `"${room.kind}", which is not in the taxonomy.`,
          );
        }
      }
      if (level > 1) continue;

      // Level one only: geometry.
      cut.forEach((room, i) => {
        for (const p of room.polygon) {
          if (!inside(p, outline)) {
            problems.push(
              `Block ${block.letter.toUpperCase()} ${room.kind} #${i + 1} has a corner at `
              + `${p[0]}, ${p[1]} outside the "${block.outline}" outline.`,
            );
            break;
          }
        }
        for (const court of pkg.footprint.courtyards ?? []) {
          // A ring block's corridor wraps a courtyard and declares it as its hole; that is
          // the one room allowed to have vertices on a courtyard's boundary.
          if (room.hole) break;
          if (room.polygon.some((p) => inside(p, court))) {
            problems.push(
              `Block ${block.letter.toUpperCase()} ${room.kind} #${i + 1} reaches into a `
              + 'courtyard.',
            );
            break;
          }
        }
        const area = ringArea(room.polygon) - (room.hole ? ringArea(room.hole) : 0);
        if (room.kind !== 'corridor' && area < MIN_ROOM_AREA) {
          problems.push(
            `Block ${block.letter.toUpperCase()} ${room.kind} #${i + 1} is ${area.toFixed(0)} `
            + `m², below the ${MIN_ROOM_AREA} m² a cut is trusted at.`,
          );
        }
        for (let j = 0; j < i; j += 1) {
          if (roomsOverlap(room, cut[j], OVERLAP_MARGIN)) {
            problems.push(
              `Block ${block.letter.toUpperCase()} ${room.kind} #${i + 1} overlaps `
              + `${cut[j].kind} #${j + 1}.`,
            );
          }
        }
      });
    }
  }

  // Two blocks sharing an outline must not claim the same floor area.
  for (let a = 0; a < pkg.blocks.length; a += 1) {
    for (let b = a + 1; b < pkg.blocks.length; b += 1) {
      const A = pkg.blocks[a];
      const B = pkg.blocks[b];
      if (A.outline !== B.outline) continue;
      let ra;
      let rb;
      try {
        ra = floorRooms(A, 1);
        rb = floorRooms(B, 1);
      } catch {
        continue; // already reported above
      }
      for (const x of ra) {
        for (const y of rb) {
          if (roomsOverlap(x, y, OVERLAP_MARGIN)) {
            problems.push(
              `Block ${A.letter.toUpperCase()} ${x.kind} and block ${B.letter.toUpperCase()} `
              + `${y.kind} claim the same floor area of outline "${A.outline}".`,
            );
          }
        }
      }
    }
  }

  return problems;
}
