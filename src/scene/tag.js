/**
 * tag.js — two gestures on one label, for every pickable thing at every altitude.
 *
 * **LOOKING AT SOMETHING AND COMMITTING TO IT ARE DIFFERENT INTENTIONS.** The twin used to
 * have one gesture: a click selected a thing, and the repaint noticed the place had changed
 * and flew the camera to it. So a reader could not look at a room without leaving the floor
 * they were on, could not examine a device without the scene rearranging itself around it,
 * and — because detail was only ever rendered for things that were already wrong — could not
 * open a healthy one at all.
 *
 * Two controls, on the thing itself:
 *
 *   `.tag__open`     the body of the label. Selects it, frames it, shows its overview.
 *   `.tag__inspect`  a small mark beside it. Opens its detail. The camera does not move.
 *
 * **THE CONTROL IS IN THE LABEL BECAUSE THE LABEL IS ALREADY THERE.** Every pickable object
 * in this product already carries a CSS2D label that is positioned, themed, keyboard
 * reachable and pointed at by the reader. A second widget bolted beside the scene would be
 * none of those things. This is why the affordance can be seamless rather than added.
 *
 * **A BUTTON CANNOT CONTAIN A BUTTON**, which is why this wraps rather than nests. The
 * original label keeps its class, its dataset and its accessible name, so every selector
 * already written against it still matches; the wrapper only adds the second control.
 *
 * @module scene/tag
 */

/**
 * Gives a label its inspect control.
 *
 * @param {Document} doc the document
 * @param {HTMLElement} open the existing label, which becomes the "go here" control
 * @param {string} inspectLabel what the inspect control is called, for a screen reader
 * @returns {HTMLElement} the wrapper, to be positioned in the scene
 */
export function withInspect(doc, open, inspectLabel) {
  const root = doc.createElement('span');
  root.className = 'tag';
  open.classList.add('tag__open');
  root.appendChild(open);

  const inspect = doc.createElement('button');
  inspect.type = 'button';
  inspect.className = 'tag__inspect';
  // A mark rather than a word: the label beside it is already carrying a name, a severity
  // word and sometimes three counts, and a fourth string would make the smallest object in
  // the scene the wordiest. The accessible name carries what it does.
  inspect.textContent = 'i';
  inspect.setAttribute('aria-label', inspectLabel);
  inspect.title = inspectLabel;
  // Copied so a handler bound to the inspect control can tell what it belongs to without
  // walking back up to the label it is beside.
  for (const [key, value] of Object.entries(open.dataset)) {
    inspect.dataset[key] = value;
    // The wrapper answers the same question the label used to, so a caller looking a label
    // up by what it belongs to does not have to know it is now holding a wrapper. What it
    // must NOT be given is `status`: that one drives the label's own styling and has to stay
    // on the label, where the stylesheet is looking for it.
    if (key !== 'status') root.dataset[key] = value;
  }
  root.appendChild(inspect);

  return root;
}
