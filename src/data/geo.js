/**
 * geo.js — distance between two points on the ground.
 *
 * **SEPARATED FROM THE PROJECTION BECAUSE IT IS A DIFFERENT QUESTION.** A projection turns
 * a position into a place on a picture; this turns two positions into a number of metres.
 * They shared a file while the map was the only thing that needed either, and the morning
 * dispatch plan needs the distance without needing the picture — a derivation under
 * `src/state/` importing from `src/ui/` would be the wrong way round.
 *
 * **THE CONSTANTS LIVE HERE AND NOWHERE ELSE.** They were duplicated once before: the
 * projection scaled longitude by the cosine alone while this scaled it by the cosine and
 * the ellipsoidal ratio, and the two axes of the map disagreed by 0.68% until it was found.
 * One declaration is what stops that recurring.
 *
 * Equirectangular, matching the projection rather than being more accurate than it. A
 * distance that disagreed with the picture would be worse than one that did not.
 *
 * @module data/geo
 */

/** Metres per degree of latitude. Close enough at this latitude and this scale. */
export const M_PER_DEG_LAT = 110_574;

/** Metres per degree of longitude at the equator, before the cosine. */
export const M_PER_DEG_LNG_EQUATOR = 111_320;

/**
 * Metres between two positions.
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

/**
 * A distance, in the units a person would say out loud.
 *
 * Under a kilometre in metres to the nearest ten; above it in kilometres to one decimal.
 * "1,847 m" is a measurement; "1.8 km" is how far it is.
 *
 * @param {number} metres the distance
 * @returns {string} the phrase
 */
export function distancePhrase(metres) {
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`;
  return `${(metres / 1000).toFixed(1)} km`;
}
