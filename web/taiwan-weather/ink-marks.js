// B · Static dry brush. Bind to a short inline label, never to the full hit area.
// The pen begins on the left, moves clockwise and loses pressure on the upper rim.
function mountInkMarks(scope, selector='[data-ink-ring]') {
  const ns = 'http://www.w3.org/2000/svg';
  const turn = Math.PI * 2;
  const crest = (t, center, radius) => Math.exp(-(((t - center) / radius) ** 2));
  const taper = t => Math.sin(Math.PI * t) ** .66;
  const pressure = t => Math.min(1, t / .024, (1 - t) / .36) ** .69 *
    (.54 + 1.19 * crest(t, .067, .085) + .46 * crest(t, .5, .115) + .67 * crest(t, .73, .125));

  // Start at nine o'clock, clockwise. Stretch the straights, not the brush tip.
  function paint(svg, w, h) {
    if (w <= 10 || h <= 10) return;
    const weight=1;
    const multi = h > 52;
    const scale = weight * (multi ? 1.05 : h / 39);
    const rx = w / 2 - 4.2, ry = h / 2 - 4.4;
    const extra = Math.max(0, rx - ry * (multi ? .85 : 2));
    const strokes = document.createDocumentFragment();

    function trail(start, end, thickness, profile, offset, opacity, grain) {
      function point(u) {
        const a = turn * u, c = Math.cos(a), s = Math.sin(a);
        const x = (c * (rx - extra) + extra * Math.tanh(3.7 * c) / Math.tanh(3.7)) / rx;
        const y = multi ? Math.sign(s) * Math.abs(s) ** .7 : s * (1 + .115 * c * c);
        const wobble = .046 * Math.sin(3*a + 2.7) + .024 * Math.cos(5*a + 1.617);
        const edge = offset + grain * (.55 * Math.sin(23*a + 2.1) +
          .3 * Math.sin(36*a - 2.1) + .24 * Math.cos(53*a + 2.1));
        return [
          w/2 + x * (rx + edge + .68 * Math.cos(2*a + 2.1)) - .55*s + wobble*2,
          h/2 + y * (ry + edge + .38 * Math.sin(4*a + 2.1)) - .4*x + wobble*ry*.75
        ];
      }
      const outer = [], inner = [];
      const count = Math.ceil(166 * (end - start));
      for (let i = 0; i <= count; i++) {
        const t = i / count, u = start + (end - start) * t;
        const [x,y] = point(u), p = point(u - .0005), q = point(u + .0005);
        const dx = q[0] - p[0], dy = q[1] - p[1], a = turn * (u + .427);
        const bristle = 1 + grain * (Math.cos(29*a + 2.1) + Math.sin(17*a + 4.2)) * .44;
        const r = scale * thickness * profile(t) * bristle / (2 * Math.hypot(dx,dy));
        outer.push((x + dy*r).toFixed(2) + "," + (y - dx*r).toFixed(2));
        inner.push((x - dy*r).toFixed(2) + "," + (y + dx*r).toFixed(2));
      }
      const path = document.createElementNS(ns, "path");
      path.setAttribute("d", "M" + outer.concat(inner.reverse()).join("L") + "Z");
      path.setAttribute("opacity", opacity);
      strokes.append(path);
    }
    trail(.5, 1.467, 3.63, pressure, 0, .21, .29);
    trail(.5, 1.425, 2.18, pressure, .15, .97, .24);
    trail(.523, 1.263, .95, taper, 2.27, .92, .20);
    trail(.593, 1.233, .64, taper, 3.12, .63, .18);
    trail(.823, 1.503, .89, taper, -1.73, .86, .25);
    trail(.963, 1.403, .58, taper, -2.58, .58, .21);
    trail(.643, .803, .6, taper, -2.14, .94, .11);
    svg.replaceChildren(strokes);
  }

  const rings = new Map();
  const size = new ResizeObserver(entries => {
    for (const {target,contentRect} of entries) {
      if (target.isConnected) paint(target,contentRect.width,contentRect.height);
    }
  });
  function refresh() {
    const active = new Set(scope.querySelectorAll(selector));
    for (const [el,svg] of rings) {
      if (active.has(el) && svg.parentElement===el) continue;
      size.unobserve(svg);
      svg.remove();
      el.classList.remove('ed-circled');
      rings.delete(el);
    }
    for (const el of active) {
      if (rings.has(el)) continue;
      const svg = document.createElementNS(ns,'svg');
      svg.setAttribute('class','ed-ring');
      svg.setAttribute('aria-hidden','true');
      svg.setAttribute('focusable','false');
      el.classList.add('ed-circled');
      el.append(svg);
      rings.set(el,svg);
      size.observe(svg);
    }
  }
  // Only watch the control group. Ignore the brush's own generated paths.
  const observer = new MutationObserver(records=>{
    if (records.some(r=>r.target.namespaceURI!==ns)) refresh();
  });
  observer.observe(scope,{subtree:true,childList:true,
    attributeFilter:['data-ink-ring','aria-pressed','aria-selected','aria-current','aria-checked','class']});
  scope.addEventListener('change',refresh);
  refresh();
  return {refresh,destroy(){
    observer.disconnect();
    scope.removeEventListener('change',refresh);
    size.disconnect();
    for (const [el,svg] of rings) {svg.remove();el.classList.remove('ed-circled')}
    rings.clear();
  }};
}
