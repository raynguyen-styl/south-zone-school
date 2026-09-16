/**
 * projection.js — latitude and longitude to SVG coordinates.
 *
 * **EQUIRECTANGULAR, AND THAT IS ENOUGH HERE.** The roster spans about a tenth of a
 * degree of latitude and a tenth of longitude. Over that span the error between a linear
 * projection and a conformal one is far smaller than the radius of a marker, so the
 * complexity of a real projection would buy nothing that could be seen.
 *
 * What it does need is the longitude compression: one degree of longitude at 1.33°N is
 * 111.0 km against 110.6 km for a degree of latitude, but the roster is roughly twice as
 * wide as it is tall, so a projection that ignores the aspect ratio stretches the zone
 * sideways and the Ang Mo Kio cluster stops sitting where a Singaporean expects it.
 *
 * Pure. No DOM, no roster import, no clock — which is what lets the corner cases be
 * tested as arithmetic rather than by looking at a picture.
 *
 * @module ui/projection
 */

/** Metres per degree of latitude. Close enough at this latitude and this scale. */
const M_PER_DEG_LAT = 110_574;

/** Metres per degree of longitude at the equator, before the cosine. */
const M_PER_DEG_LNG_EQUATOR = 111_320;

/**
 * @typedef {object} Bounds
 * @property {number} minLat
 * @property {number} maxLat
 * @property {number} minLng
 * @property {number} maxLng
 */

/**
 * @typedef {object} Box
 * @property {number} width SVG user units
 * @property {number} height SVG user units
 * @property {number} [padding] inset, in user units
 */

/**
 * Widens bounds by a fraction of their own span.
 *
 * Markers have a radius, and a campus exactly on the bounding edge would be drawn half
 * outside the box. The margin is proportional rather than absolute so it survives a
 * roster that one day covers a different span.
 *
 * @param {Bounds} bounds the raw bounds
 * @param {number} [fraction] how much to add on each side
 * @returns {Bounds} the padded bounds
 */
export function padBounds(bounds, fraction = 0.06) {
  const latSpan = Math.max(1e-6, bounds.maxLat - bounds.minLat);
  const lngSpan = Math.max(1e-6, bounds.maxLng - bounds.minLng);
  return {
    minLat: bounds.minLat - latSpan * fraction,
    maxLat: bounds.maxLat + latSpan * fraction,
    minLng: bounds.minLng - lngSpan * fraction,
    maxLng: bounds.maxLng + lngSpan * fraction,
  };
}

/**
 * Builds a projection from geographic bounds onto an SVG box.
 *
 * The scale is UNIFORM in both axes — the same metres per user unit horizontally and
 * vertically — and the shorter axis is centred in the box. Independent axis scales would
 * fill the box exactly and would silently distort every distance on the map, which
 * matters because the thing this map is arguing is that 48 campuses are close enough
 * together for one crew to serve badly and one platform to serve well.
 *
 * @param {Bounds} bounds the geographic extent to show
 * @param {Box} box the SVG box
 * @returns {{project: (p: {lat: number, lng: number}) => {x: number, y: number},
 *   metresPerUnit: number, bounds: Bounds}} the projection
 */
export function createProjection(bounds, box) {
  const padding = box.padding ?? 0;
  const innerW = Math.max(1, box.width - padding * 2);
  const innerH = Math.max(1, box.height - padding * 2);

  const midLat = (bounds.minLat + bounds.maxLat) / 2;
  // Two factors, not one. The cosine is the obvious part: a degree of longitude narrows
  // towards the poles. The second is that the earth is not a sphere — a degree of
  // longitude AT THE EQUATOR is 111.32 km against 110.57 km for a degree of latitude —
  // and leaving it out makes the drawn scale disagree with `metresBetween` by 0.7 per
  // cent, which is small, invisible, and exactly the kind of thing a scale bar should
  // not quietly be wrong by.
  const lngScale = Math.cos((midLat * Math.PI) / 180)
    * (M_PER_DEG_LNG_EQUATOR / M_PER_DEG_LAT);

  // The extent in DEGREES OF LATITUDE EQUIVALENT, so both axes are in one unit and a
  // single scale can be applied to them.
  const latSpan = Math.max(1e-9, bounds.maxLat - bounds.minLat);
  const lngSpan = Math.max(1e-9, (bounds.maxLng - bounds.minLng) * lngScale);

  const unitsPerDegree = Math.min(innerW / lngSpan, innerH / latSpan);

  // Centre whatever is left over, so the zone sits in the middle of the box rather than
  // in a corner.
  const drawnW = lngSpan * unitsPerDegree;
  const drawnH = latSpan * unitsPerDegree;
  const offsetX = padding + (innerW - drawnW) / 2;
  const offsetY = padding + (innerH - drawnH) / 2;

  return {
    bounds,

    /**
     * One point.
     * @param {{lat: number, lng: number}} p the position
     * @returns {{x: number, y: number}} SVG coordinates
     */
    project(p) {
      const x = offsetX + (p.lng - bounds.minLng) * lngScale * unitsPerDegree;
      // Y IS INVERTED. SVG counts downwards and latitude counts north.
      const y = offsetY + (bounds.maxLat - p.lat) * unitsPerDegree;
      return { x, y };
    },

    /** Metres represented by one SVG user unit, for the scale bar. */
    metresPerUnit: M_PER_DEG_LAT / unitsPerDegree,
  };
}

/** Scale-bar lengths worth offering, in metres. */
const NICE_METRES = Object.freeze([
  200, 500, 1000, 2000, 5000, 10_000, 20_000,
]);

/**
 * A scale bar that is a round number of metres and fits the space.
 *
 * COMPUTED FROM THE PROJECTION, never stated. A scale bar that is a fixed drawing with a
 * fixed caption is a scale bar that lies the first time the bounds change, and it lies
 * quietly.
 *
 * @param {{metresPerUnit: number}} projection the projection
 * @param {number} maxUnits the widest the bar may be drawn
 * @returns {{metres: number, units: number, label: string}} the bar
 */
export function scaleBar(projection, maxUnits) {
  const fits = NICE_METRES.filter((m) => m / projection.metresPerUnit <= maxUnits);
  const metres = fits.length > 0 ? fits[fits.length - 1] : NICE_METRES[0];
  return {
    metres,
    units: metres / projection.metresPerUnit,
    label: metres >= 1000 ? `${metres / 1000} km` : `${metres} m`,
  };
}

/**
 * Metres between two positions.
 *
 * Equirectangular, matching the projection rather than being more accurate than it — a
 * distance that disagreed with the picture would be worse than one that did not.
 *
 * @param {{lat: number, lng: number}} a one position
 * @param {{lat: number, lng: number}} b the other
 * @returns {number} metres
 */
export function metresBetween(a, b) {
  const midLat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const dx = (b.lng - a.lng) * M_PER_DEG_LNG_EQUATOR * Math.cos(midLat);
  const dy = (b.lat - a.lat) * M_PER_DEG_LAT;
  return Math.sqrt(dx * dx + dy * dy);
}
