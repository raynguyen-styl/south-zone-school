/**
 * crests.js — which campuses have a crest on disk, and where it is.
 *
 * **THE CRESTS ARE REAL, PUBLIC, AND NOT OURS.** Every file under `src/assets/crests/` is
 * a school's own crest as the Ministry of Education publishes it on SchoolFinder, scaled
 * to 192 px and otherwise untouched. Each remains the property of its school. They are
 * used here for exactly one job — identifying a campus on the estate map, the way the
 * roster's name does — and never as branding for this product, which is what the
 * neutral-branding rule in `openspec/config.yaml` forbids.
 *
 * **NO CAMPUS IS NAMED IN THIS FILE.** The manifest is read from the directory, so adding
 * a campus's crest is dropping a file named after its roster id into the folder. A campus
 * without a crest is not broken: the map draws a monogram in its place and says so.
 *
 * `import.meta.glob` is Vite's, not the language's. It is resolved at build time into a
 * map of file paths to fingerprinted URLs, which is what puts the images in `dist/assets/`
 * under nginx's immutable-cache rule. Under `node --test` it does not exist, and the
 * manifest is empty — the tests that care read the directory themselves.
 *
 * @module data/crests
 */

/**
 * The attribution, stated on the screen where the crests appear. `qa/disclosure.mjs`
 * requires it to survive bundling.
 */
export const CREST_SOURCE = 'School crests as published on MOE SchoolFinder; '
  + 'each remains the property of its school.';

/**
 * Campus id → URL, built from the directory.
 *
 * **THE CALL HAS TO BE WRITTEN OUT IN FULL.** `import.meta.glob` is not a function that
 * exists at runtime: Vite finds this exact expression in the source and replaces it with
 * the object it describes, which it can only do when the pattern is a literal. Assigning
 * it to a variable first leaves the source unrecognised, and the page then falls back to
 * monograms with nothing failing anywhere — which is how this was written the first time.
 *
 * Under `node --test` the expression survives into a property access on `import.meta` that
 * is undefined, calling it throws, and the manifest is empty. That is correct rather than
 * merely tolerated: the tests that care about the crests read the directory themselves.
 *
 * @returns {Map<string, string>} the manifest
 */
function readManifest() {
  /** @type {Map<string, string>} */
  const out = new Map();
  /** @type {Record<string, string>} */
  let files;
  try {
    files = import.meta.glob('../assets/crests/*.png', {
      eager: true, query: '?url', import: 'default',
    });
  } catch {
    return out;
  }
  for (const [path, url] of Object.entries(files ?? {})) {
    const file = path.slice(path.lastIndexOf('/') + 1);
    out.set(file.replace(/\.png$/, ''), url);
  }
  return out;
}

const MANIFEST = readManifest();

/**
 * Whether a campus has a crest on disk.
 * @param {string} campusId the campus
 * @returns {boolean} true if a crest exists
 */
export function hasCrest(campusId) {
  return MANIFEST.has(campusId);
}

/**
 * The URL of a campus's crest, or null.
 * @param {string} campusId the campus
 * @returns {string|null} the URL
 */
export function crestUrl(campusId) {
  return MANIFEST.get(campusId) ?? null;
}

/**
 * The letters a campus is drawn with when it has no crest.
 *
 * Initials of the name's significant words, at most three, so a campus onboarded on stage
 * gets a mark on the map in the same frame as its row rather than a broken image.
 *
 * @param {string} name the campus name
 * @returns {string} one to three uppercase letters
 */
export function monogram(name) {
  const STOP = new Set(['of', 'the', 'and', 'school', 'primary', 'secondary', 'junior', 'college']);
  const words = name.replace(/[()'’.,]/g, ' ').split(/\s+/).filter(Boolean);
  const significant = words.filter((w) => !STOP.has(w.toLowerCase()));
  const pick = (significant.length > 0 ? significant : words).slice(0, 3);
  return pick.map((w) => w[0].toUpperCase()).join('');
}
