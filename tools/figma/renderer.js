// Renderer body: executed via new Function('figma','args', src). args = {name, data, x, y, tab, statusBar, noOffset, height, bg}
const { name, data, x = 0, y = 0, tab = null, statusBar = true, height = 844, bg = '#f5f6f8', dy = 47, extra = null } = args;
const META = JSON.parse(figma.root.getSharedPluginData('skillbridge', 'meta'));
const HASH = META.hash; const ICON = META.icons; const COMP = META.comps;
const STY = { 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold', 800: 'Extra Bold', 900: 'Black' };
await Promise.all(['Regular', 'Medium', 'Semi Bold', 'Bold', 'Extra Bold', 'Italic'].map(s => figma.loadFontAsync({ family: 'Inter', style: s })));
await figma.loadFontAsync({ family: 'Fraunces', style: 'SemiBold' });
const col = h => { const [c, a] = h.replace('#', '').split('/'); const n = parseInt(c.slice(0, 6), 16); return { color: { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 }, opacity: a === undefined ? 1 : +a }; };
const solid = h => { const c = col(h); return { type: 'SOLID', color: c.color, opacity: c.opacity }; };
const ALIAS = { 'code-xml': 'Code2', 'circle-alert': 'AlertCircle', 'triangle-alert': 'AlertTriangle', 'circle-check': 'CheckCircle2', 'circle-check-big': 'CheckCircle2', 'pen-line': 'Edit3', 'ellipsis': 'MoreHorizontal', 'circle-help': 'HelpCircle', 'circle-question-mark': 'HelpCircle', 'arrow-down-a-z': 'ArrowDownAZ', 'arrow-down-az': 'ArrowDownAZ', 'circle-minus': 'CircleMinus', 'square-pen': 'SquarePen', 'repeat-2': 'Repeat2', 'refresh-cw': 'RefreshCw', 'trash-2': 'Trash2', 'share-2': 'Share2', 'log-in': 'LogIn', 'log-out': 'LogOut' };
const pascal = k => ALIAS[k] || k.split('-').map(s => s[0].toUpperCase() + s.slice(1)).join('');
const iconComps = {};
const getIcon = async k => { const n = pascal(k); if (!(n in iconComps)) iconComps[n] = ICON[n] ? await figma.getNodeByIdAsync(ICON[n]) : null; return iconComps[n]; };
const parseGrad = g => {
  const stops = []; const re = /rgba?\(([^)]+)\)\s*([\d.]+)?%?/g; let m; const list = [];
  while ((m = re.exec(g))) list.push(m);
  list.forEach((m, i) => { const v = m[1].split(',').map(s => +s.trim()); stops.push({ position: m[2] !== undefined ? +m[2] / 100 : i / Math.max(1, list.length - 1), color: { r: v[0] / 255, g: v[1] / 255, b: v[2] / 255, a: v[3] === undefined ? 1 : v[3] } }); });
  const horiz = /to right|90deg/.test(g); const diag = /135deg|to bottom right/.test(g);
  const t = horiz ? [[1, 0, 0], [0, 1, 0]] : diag ? [[0.5, 0.5, 0], [-0.5, 0.5, 0.5]] : [[0, 1, 0], [-1, 0, 1]];
  return { type: 'GRADIENT_LINEAR', gradientTransform: t, gradientStops: stops };
};
const screens = await figma.getNodeByIdAsync('0:1');
const frame = figma.createFrame();
screens.appendChild(frame);
frame.name = name; frame.resize(390, height); frame.x = x; frame.y = y; frame.fills = [solid(bg)]; frame.clipsContent = true;
const recs = data.split('\n').filter(Boolean).map(line => {
  const p = line.split('|'); const r = { depth: +p[0], tag: p[1] }; const [bx, by, bw, bh] = p[2].split(',').map(Number);
  Object.assign(r, { x: bx, y: by + dy, w: bw, h: bh });
  for (let i = 3; i < p.length; i++) { const s = p[i];
    if (s.startsWith('bg')) r.bg = s.slice(2); else if (s.startsWith('bd')) { const [c, w] = s.slice(2).split('~'); r.bd = c; r.bw = parseFloat(w); r.bside = w.replace(/[\d.]/g, ''); }
    else if (/^r\d/.test(s)) r.rad = +s.slice(1); else if (s.startsWith('img:')) r.img = s.slice(4); else if (s.startsWith('grad:')) r.grad = s.slice(5);
    else if (s === 'blur') r.blur = 1; else if (s === 'shadow') r.shadow = 1; else if (s === 'clip') r.clip = 1; else if (s === 'fixed') r.fixed = 1;
    else if (s.startsWith('op')) r.op = +s.slice(2); else if (s.startsWith('svg:')) { const q = s.split(':'); r.svg = q[1]; r.svgColor = q[2]; r.svgFill = q.includes('fill'); r.sw = +q[q.length - 1] || 2; }
    else if (s.startsWith('raw:')) r.raw = p.slice(i).join('|').slice(4), i = p.length;
    else if (s.startsWith('t:')) { const q = s.slice(2).split('/'); r.fs = +q[0]; r.fw = +q[1]; r.color = q[2] + (q[3] && q[3].startsWith('0.') ? '/' + q[3] : ''); let k = 3; if (q[3] && q[3].startsWith('0.')) k = 4; r.lh = +q[k] || 0; r.ta = q[k + 1] || ''; r.ell = q.includes('e'); r.ph = q.includes('ph'); r.serif = q.includes('serif'); }
    else if (s.startsWith('"')) r.text = s.slice(1, -1);
  }
  return r;
});
// trim scroll background to content bottom
let maxB = 0; recs.forEach(r => { if (r.w < 390 || r.h < 700) maxB = Math.max(maxB, r.y + r.h); });
const stack = [{ node: frame, x: 0, y: 0, depth: -1 }];
const made = [];
const mkText = (r, parent, px, py, box) => {
  const t = figma.createText();
  t.fontName = { family: r.serif ? 'Fraunces' : 'Inter', style: r.serif ? 'SemiBold' : (STY[r.fw] || 'Regular') };
  t.characters = r.text; t.fontSize = r.fs;
  if (r.lh) t.lineHeight = { unit: 'PIXELS', value: r.lh };
  t.letterSpacing = { unit: 'PERCENT', value: r.fs >= 20 ? -2 : -2.5 };
  t.fills = [solid(r.color || '#0f172a')];
  t.name = r.text.slice(0, 40);
  parent.appendChild(t);
  t.textAutoResize = 'WIDTH_AND_HEIGHT'; const multi = (r.lh ? box.h > r.lh * 1.5 : box.h > r.fs * 1.9) && t.width > box.w + 3;
  if (r.ell && !multi) { t.textAutoResize = 'WIDTH_AND_HEIGHT'; const avail = Math.max(box.w, (parent.width || 390) - (box.x - px) - 6); if (t.width > avail) { t.textAutoResize = 'NONE'; t.resize(avail, Math.max(box.h, r.lh || r.fs * 1.3)); t.textTruncation = 'ENDING'; } } else if (multi) { t.textAutoResize = 'HEIGHT'; t.resize(Math.max(4, box.w + (r.ell ? 0 : 2)), r.ell && !multi ? Math.max(box.h, r.lh || r.fs * 1.3) : t.height); if (r.ell) t.textTruncation = 'ENDING'; if (multi && r.ell) { t.maxLines = Math.max(1, Math.round(box.h / (r.lh || r.fs * 1.3))); } }
  else t.textAutoResize = 'WIDTH_AND_HEIGHT';
  t.textAlignHorizontal = r.ta === 'c' ? 'CENTER' : r.ta === 'r' ? 'RIGHT' : 'LEFT';
  let tx = box.x - px, ty = box.y - py;
  if (t.textAutoResize === 'WIDTH_AND_HEIGHT') { if (r.ta === 'c') tx = box.x + box.w / 2 - t.width / 2 - px; else if (r.ta === 'r') tx = box.x + box.w - t.width - px; ty = box.y + box.h / 2 - t.height / 2 - py; }
  t.x = tx; t.y = ty;
  if (r.op !== undefined) t.opacity = r.op;
  return t;
};
for (let i = 0; i < recs.length; i++) {
  const r = recs[i];
  while (stack.length > 1 && stack[stack.length - 1].depth >= r.depth) stack.pop();
  const par = stack[stack.length - 1];
  const P = par.node;
  let node;
  if (r.svg) {
    if (r.raw) { node = figma.createNodeFromSvg(r.raw.replace(/width="[\d.]+"/, `width="${r.w}"`).replace(/height="[\d.]+"/, `height="${r.h}"`)); node.name = 'svg'; P.appendChild(node); node.resize(r.w, r.h); }
    else {
      const c = await getIcon(r.svg);
      if (c) { node = c.createInstance(); P.appendChild(node); node.resize(r.w, r.h); const paint = solid(r.svgColor || '#0f172a');
        for (const v of node.findAll(n => 'strokes' in n && n.type !== 'INSTANCE' && n.type !== 'FRAME')) { if (v.strokes.length) { v.strokes = [paint]; v.strokeWeight = r.sw * r.w / 24; } if (r.svgFill) v.fills = [paint]; }
      } else { node = figma.createFrame(); P.appendChild(node); node.resize(r.w, r.h); node.fills = []; node.name = 'missing-icon:' + r.svg; }
    }
    node.x = r.x - par.x; node.y = r.y - par.y;
    if (r.fixed) try { node.scrollBehavior = 'FIXED'; } catch (e) {}
    continue;
  }
  const boxy = r.bg || r.bd || r.img || r.grad || r.shadow || r.blur;
  if (!boxy && r.text) { let lft = null; for (let j = i + 1; j < recs.length && recs[j].depth > r.depth; j++) { const c = recs[j]; if (c.svg && c.x < r.x + 8 && r.ta !== 'r') lft = Math.max(lft || 0, c.x + c.w + 6); } const t = mkText(r, P, par.x, par.y, lft ? { x: lft, y: r.y, w: r.x + r.w - lft, h: r.h } : r); if (r.fixed) try { t.scrollBehavior = 'FIXED'; } catch (e) {} continue; }
  const f = figma.createFrame(); P.appendChild(f);
  let h = r.h; if (r.w >= 390 && r.h > 900 && maxB) h = Math.max(844 - dy, maxB - r.y + 120);
  f.resize(Math.max(1, r.w), Math.max(1, h)); f.x = r.x - par.x; f.y = r.y - par.y;
  f.name = r.text ? r.text.slice(0, 30) : r.tag;
  const fills = [];
  if (r.bg) fills.push(solid(r.bg));
  if (r.img) { const id = (r.img.match(/photo-(\d+)/) || [])[1]; const hsh = HASH[id]; if (hsh) fills.push({ type: 'IMAGE', imageHash: hsh, scaleMode: 'FILL' }); else fills.push(solid('#eceef2')); f.name = 'photo'; }
  if (r.grad) fills.push(parseGrad(r.grad));
  f.fills = fills;
  if (r.bd) { f.strokes = [solid(r.bd)]; f.strokeAlign = 'INSIDE'; if (r.bside === 'b') { f.strokeTopWeight = 0; f.strokeLeftWeight = 0; f.strokeRightWeight = 0; f.strokeBottomWeight = r.bw; } else if (r.bside === 't') { f.strokeTopWeight = r.bw; f.strokeLeftWeight = 0; f.strokeRightWeight = 0; f.strokeBottomWeight = 0; } else f.strokeWeight = r.bw; }
  if (r.rad) f.cornerRadius = Math.min(r.rad, Math.min(r.w, r.h) / 2);
  const fx = [];
  if (r.shadow) fx.push({ type: 'DROP_SHADOW', color: { r: 0.06, g: 0.09, b: 0.16, a: 0.08 }, offset: { x: 0, y: 4 }, radius: 16, spread: 0, visible: true, blendMode: 'NORMAL' });
  if (r.blur) fx.push({ type: 'BACKGROUND_BLUR', radius: 24, visible: true });
  f.effects = fx;
  f.clipsContent = !!(r.clip || r.img);
  if (r.op !== undefined) f.opacity = r.op;
  if (r.fixed) try { f.scrollBehavior = 'FIXED'; } catch (e) {}
  if (r.text) {
    // place text: after any icon children that sit at the left, else centred
    let left = null; for (let j = i + 1; j < recs.length && recs[j].depth > r.depth; j++) { const c = recs[j]; if (c.svg && c.x < r.x + r.w / 2) left = Math.max(left || 0, c.x + c.w + 4); }
    const isIn = r.tag === 'input' || r.tag === 'textarea'; const box = isIn ? { x: r.x + 14, y: r.tag === 'textarea' ? r.y + 10 : r.y, w: r.w - 28, h: r.tag === 'textarea' ? (r.lh || 24) : r.h } : left ? { x: left, y: r.y, w: r.x + r.w - left, h: r.h } : r; if (isIn) { left = 1; if (r.ph) r.color = '#5b6779'; }
    mkText(Object.assign({}, r, { ta: left ? '' : (r.ta || 'c'), ell: r.ell }), f, r.x, r.y, box);
  }
  stack.push({ node: f, x: r.x, y: r.y, depth: r.depth });
}
if (statusBar && COMP.status) { const sb = (await figma.getNodeByIdAsync(COMP.status)).createInstance(); frame.appendChild(sb); sb.x = 0; sb.y = 0; try { sb.scrollBehavior = 'FIXED'; } catch (e) {} }
if (tab && COMP.tabbar) { const set = await figma.getNodeByIdAsync(COMP.tabbar); const v = set.children.find(c => c.name === 'Active=' + tab); const tb = v.createInstance(); frame.appendChild(tb); tb.x = 14; tb.y = 711 + dy; try { tb.scrollBehavior = 'FIXED'; } catch (e) {} }
if (COMP.home) { const hi = (await figma.getNodeByIdAsync(COMP.home)).createInstance(); frame.appendChild(hi); hi.x = 0; hi.y = height - 34; try { hi.scrollBehavior = 'FIXED'; } catch (e) {} }
const content = frame.children.reduce((m, c) => Math.max(m, c.y + c.height), 0);
if (content > height + 4) frame.overflowDirection = 'VERTICAL';
return { id: frame.id, name, nodes: frame.findAll(() => true).length };
