/* A hat is drawn, not typed, so it looks the same on every phone. One colour: on a filled one the band is left open. */
const BRIM = 'M3 43C12 37 30 41 50 41C70 41 86 36 97 40C95 51 76 56 50 56C26 56 7 53 3 43z';
const OUTLINE = [
  'M21 40C21 27 24 14 31 9C36 5.5 42 9.5 49 9.5C56 9.5 62 5 68 9C75 14 78 27 79 40',
  BRIM,
];
const FILLED = [
  'M22 31C23 21 26 13 31 9C36 5.5 42 9.5 49 9.5C56 9.5 62 5 68 9C74 13 77 21 78 31Q50 36.5 22 31z',
  BRIM,
];

export const FIVE = [1, 2, 3, 4, 5];

function drawn(tag, attributes) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  return element;
}

export function hat(filled) {
  const svg = drawn('svg', {
    viewBox: '0 0 100 60',
    class: 'hat' + (filled ? ' filled' : ''),
    'aria-hidden': 'true',
  });
  svg.append(...(filled ? FILLED : OUTLINE).map((d) => drawn('path', { d })));
  return svg;
}
