// planer: a part of the page brings its own style along, once (the small page has no build step for style sheets of parts)
export function stil(name, css) {
  if (typeof document === 'undefined' || document.querySelector(`style[data-teil="${name}"]`)) return;
  const s = document.createElement('style');
  s.dataset.teil = name;
  s.textContent = css;
  document.head.prepend(s); // (before the page's own sheet, so that the page can change it)
}
