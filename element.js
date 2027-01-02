/* Builds what is on the screen. Everything the app draws goes through here. */

/* Text is always text, never markup, whatever a title or a name contains. */
export function h(tag, props, ...children) {
  const element = document.createElement(tag);
  Object.entries(props || {}).forEach(([name, value]) => {
    if (value === undefined || value === false) return;
    const isProperty = name in element && !name.startsWith('aria') && name !== 'list';
    if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
    else if (isProperty) element[name] = value;
    else element.setAttribute(name, value);
  });
  element.append(...children.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return element;
}

/* Puts this on the page instead of what was there. */
export function showOnPage(...content) {
  document.getElementById('app').replaceChildren(...content);
}
