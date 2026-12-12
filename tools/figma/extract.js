window.__x = (opts = {}) => {
  const root = opts.root || [...document.querySelectorAll('.ion-page')].filter(p => !p.classList.contains('ion-page-hidden') && p.getBoundingClientRect().width > 0 && !p.querySelector('.ion-page:not(.ion-page-hidden)')).pop();
  const maxY = opts.maxY || 1700;
  const out = [];
  const R = v => Math.round(v);
  const hex = c => { const m = c && c.match(/[\d.]+/g); if (!m) return ''; const [r, g, b, a] = m.map(Number); if (a === 0) return ''; return '#' + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0')).join('') + (a !== undefined && a < 1 ? '/' + (+a.toFixed(2)) : ''); };
  const inContent = el => { for (let e = el; e; e = e.parentElement || (e.getRootNode && e.getRootNode().host)) { if (e.tagName === 'ION-CONTENT') return true; if (e === root) return false; } return false; };
  const walk = (el, depth) => {
    if (!(el instanceof Element)) return;
    if (['SCRIPT', 'STYLE', 'SLOT', 'TEMPLATE'].includes(el.tagName)) { if (el.tagName === 'SLOT') for (const c of el.assignedElements()) walk(c, depth); return; }
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return;
    const b = el.getBoundingClientRect();
    const vis = b.width >= 1 && b.height >= 1 && b.bottom > 0 && b.top < maxY;
    const bg = hex(cs.backgroundColor);
    const bw = parseFloat(cs.borderTopWidth) || parseFloat(cs.borderBottomWidth);
    const bd = bw > 0 ? hex(parseFloat(cs.borderTopWidth) ? cs.borderTopColor : cs.borderBottomColor) : '';
    const bside = bw > 0 && !parseFloat(cs.borderTopWidth) ? 'b' : (bw > 0 && !parseFloat(cs.borderLeftWidth) && parseFloat(cs.borderTopWidth) ? 't' : '');
    const rad = parseFloat(cs.borderTopLeftRadius) || 0;
    const bgi = cs.backgroundImage;
    let img = '';
    if (el.tagName === 'IMG') img = ((el.currentSrc || el.src || '').match(/photo-[\d]+-[0-9a-f]+/) || [''])[0] || ('src:' + (el.currentSrc || '').split('/').pop().slice(0, 30));
    else if (bgi.includes('url(')) img = (bgi.match(/photo-[\d]+-[0-9a-f]+/) || ['bgurl'])[0];
    const grad = bgi.includes('gradient') ? bgi.replace(/\s+/g, ' ').slice(0, 160) : '';
    let own = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => n.textContent.replace(/\s+/g, ' ').trim()).join(' ');
    let ph = false;
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') { own = el.value || el.placeholder || ''; ph = !el.value; if (el.type === 'password' && el.value) own = '•'.repeat(el.value.length); if (['checkbox', 'radio', 'range', 'hidden'].includes(el.type)) own = ''; }
    if (cs.textTransform === 'uppercase') own = own.toUpperCase();
    const isSvg = el.tagName === 'svg';
    const shadow = cs.boxShadow !== 'none';
    const blur = cs.backdropFilter && cs.backdropFilter !== 'none';
    let emitted = false;
    if (vis && (bg || bd || img || grad || own || isSvg || shadow || blur)) {
      const p = [depth, el.tagName.toLowerCase(), `${R(b.x)},${R(b.y)},${R(b.width)},${R(b.height)}`];
      if (bg) p.push('bg' + bg);
      if (bd) p.push('bd' + bd + '~' + bw + bside);
      if (rad) p.push('r' + R(Math.min(rad, 999)));
      if (img) p.push('img:' + img);
      if (grad) p.push('grad:' + grad);
      if (blur) p.push('blur');
      if (shadow) p.push('shadow');
      if ((cs.overflow === 'hidden' || cs.overflow === 'clip') && rad) p.push('clip');
      if (!inContent(el)) p.push('fixed');
      if (+cs.opacity < 1) p.push('op' + (+cs.opacity).toFixed(2));
      if (isSvg) {
        const cls = (el.getAttribute('class') || '').match(/lucide-([\w-]+)/);
        const fill = el.getAttribute('fill');
        p.push('svg:' + (cls ? cls[1] : 'raw') + ':' + hex(cs.color) + (fill && fill !== 'none' ? ':fill' : '') + ':' + (el.getAttribute('stroke-width') || 2));
        if (!cls) p.push('raw:' + el.outerHTML.replace(/\s+/g, ' ').replace(/currentColor/g, hex(cs.color).slice(0, 7)).slice(0, 1800));
      }
      if (own) {
        const ta = cs.textAlign === 'center' ? 'c' : cs.textAlign === 'right' || cs.textAlign === 'end' ? 'r' : '';
        p.push(`t:${parseFloat(cs.fontSize)}/${cs.fontWeight}/${hex(cs.color)}/${parseFloat(cs.lineHeight) || ''}/${ta}${cs.textOverflow === 'ellipsis' ? '/e' : ''}${ph ? '/ph' : ''}${cs.fontStyle === 'italic' ? '/i' : ''}${cs.fontFamily.includes('Fraunces') ? '/serif' : ''}`);
        p.push('"' + own.slice(0, 220).replace(/\|/g, '/') + '"');
      }
      out.push(p.join('|'));
      emitted = true;
    }
    if (isSvg) return;
    const d = emitted ? depth + 1 : depth;
    if (el.shadowRoot) for (const c of el.shadowRoot.children) walk(c, d);
    else for (const c of el.children) walk(c, d);
  };
  walk(root, 0);
  return out.join('\n');
};
'ok';
