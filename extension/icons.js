// Original stroke icons. Their names and paths are controlled by the extension.
const paths = {
  lock: 'M6 10h12a1 1 0 0 1 1 1v9H5v-9a1 1 0 0 1 1-1 M8 10V7a4 4 0 0 1 8 0v3 M12 14v2',
  star: 'M12 2.5l3 6.1 6.7 1-4.9 4.7 1.2 6.6-6-3.1-6 3.1 1.2-6.6-4.9-4.7 6.7-1z',
  check: 'M4 12l5 5L20 6',
  privacy: 'M12 2l8 3v6q0 6-8 11-8-5-8-11V5z M8.5 11.5l2.5 2.5 4.5-5',
  tracking: 'M2 12q10-15 20 0-10 15-20 0z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  terms: 'M5 3h9l5 5v13H5z M14 3v5h5 M9 12h6m-6 4h4',
  bell: 'M5 10a7 7 0 1 1 14 0v4l2 3H3l2-3z M10 20q2 3 4 0',
  clock: 'M3 5v5h5 M3 10a9 9 0 1 1 1 7 M12 7v5l3 2',
  metrics: 'M4 19V9m5 10v-5m5 5V5m5 14v-8',
  cookie: 'M21 13a9 9 0 1 1-10-10q0 5 5 5 0 5 5 5z M8 9h.1m3.9 4h.1m-4 3h.1m6.8 1h.1',
  sliders: 'M3 7h5m5 0h8M3 17h10m5 0h3 M13 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  list: 'M3 6h18M3 12h10M3 18h7m8-4v8m-4-4h8',
  compare: 'M4 8h16l-4-4M20 16H4l4 4',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  mouse: 'M4 3l16 9-7 1.5L10 21z'
}
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
  const path = document.createElementNS(svg.namespaceURI,'path')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('class','icon')
  svg.setAttribute('aria-hidden','true')
  path.setAttribute('d', paths[name] || paths.terms)
  svg.append(path)
  return svg
}
document.querySelectorAll('[data-icon]').forEach(node => node.prepend(icon(node.dataset.icon)))
