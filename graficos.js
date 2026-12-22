/* Gráficos del portal en SVG, sin librerías. Formas tomadas del manual de marca Acierta:
   anillos concéntricos (ornamentos) y cuadrados de esquinas redondeadas (isotipo).
   Graf.montar(contenedor, opciones) dibuja y vuelve a dibujar cuando cambia el ancho.
   opciones comunes: datos [{l, v, tip, y, m}], g [colorInicio, colorFin], fmt (corto), fmtTip (completo)
   tipo 'anillos': un anillo por mes, el de afuera es el más reciente. total (texto del centro), totalSub
   tipo 'mapa':    filas por año y columnas por mes; el color dice cuánto. fmtCorto (total del año)
   tipo 'cuadros': mini, una fila de cuadrados cuyo tamaño crece con el valor */
window.Graf = (() => {
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mezcla = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  // Escala de color: de un tono claro del primer color, al primer color y luego al segundo
  const escala = (g, t) => t < 0.5 ? mezcla(mezcla('#ffffff', g[0], 0.3), g[0], t * 2) : mezcla(g[0], g[1], (t - 0.5) * 2);
  const luz = c => { const [r, g, b] = hex(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const arco = (cx, cy, r, a0, a1) => {
    const p = a => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `M${x0},${y0}A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1},${y1}`;
  };
  let n0 = 0;

  function anillos(o, W) {
    const d = o.datos, n = d.length, g = o.g;
    const S = Math.min(W, 440), H = S, cx = W / 2, cy = H / 2;
    const R = S / 2 - 4, rw = Math.max(9, S * 0.037), sep = rw * 0.42;
    const max = Math.max(...d.map(x => x.v), 1), A0 = -Math.PI / 2, TOT = Math.PI * 1.5;
    const id = 'gr' + (++n0);
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${cx}" y1="${cy - R}" x2="${cx - R}" y2="${cy + R * 0.2}"><stop offset="0" stop-color="${g[0]}"/><stop offset="1" stop-color="${g[1]}"/></linearGradient></defs>`;
    const pos = [];
    d.forEach((x, i) => {
      const k = n - 1 - i, r = R - rw / 2 - k * (rw + sep), ult = i === n - 1; // el más reciente va afuera
      const t = Math.max(0, x.v) / max, a1 = A0 + Math.max(0.0001, TOT * t), am = A0 + TOT * t * 0.6;
      pos.push([cx + r * Math.cos(am), cy + r * Math.sin(am) - rw / 2]);
      s += `<g class="ga" data-i="${i}" style="--i:${k}">
        <path d="${arco(cx, cy, r, A0, A0 + TOT)}" class="riel" stroke-width="${rw}"/>
        <path d="${arco(cx, cy, r, A0, a1)}" class="an${ult ? ' ult' : ''}" stroke="url(#${id})" stroke-width="${rw}" pathLength="1" style="opacity:${ult ? 1 : 0.4 + 0.1 * i}"/>
        <path d="${arco(cx, cy, r, A0, A0 + TOT)}" class="hit" stroke-width="${rw + sep}"/>
        <text x="${cx - 12}" y="${cy - r + 4.5}" class="al${ult ? ' fuerte' : ''}"><tspan class="am">${x.l}</tspan><tspan dx="8">${o.fmt(x.v)}</tspan></text></g>`;
    });
    const rin = R - n * (rw + sep), fs = Math.max(16, Math.min(30, rin * 0.3));
    s += `<text x="${cx}" y="${cy + fs * 0.25}" class="ct" font-size="${fs}">${o.total || ''}</text>
      <text x="${cx}" y="${cy + fs * 0.25 + 20}" class="cs">${o.totalSub || ''}</text></svg>`;
    return { s, pos, sel: '.ga' };
  }

  function mapa(o, W) {
    const d = o.datos, g = o.g;
    const anios = [...new Set(d.map(x => x.y))];
    const ancho = W >= 560, lw = ancho ? 54 : 40, rw = ancho ? 132 : 0, gap = ancho ? 7 : 3;
    const cw = Math.min(84, (W - lw - rw - gap * 11) / 12), cel = Math.min(cw, 52), H = 30 + anios.length * (cel + gap);
    const vals = d.map(x => x.v), vmin = Math.min(...vals), vmax = Math.max(...vals), ult = d.length - 1;
    const im = vals.indexOf(vmax);
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    MES.forEach((m, j) => { s += `<text x="${lw + j * (cw + gap) + cw / 2}" y="16" class="mh">${cw >= 34 ? m : m[0]}</text>`; });
    if (rw) s += `<text x="${W}" y="16" class="mh" style="text-anchor:end">Total</text>`;
    const pos = [];
    anios.forEach((y, f) => {
      const yy = 30 + f * (cel + gap);
      s += `<text x="0" y="${yy + cel / 2 + 5}" class="my">${y}</text>`;
      for (let m = 1; m <= 12; m++) {
        const xx = lw + (m - 1) * (cw + gap), i = d.findIndex(x => x.y === y && x.m === m);
        if (i < 0) { s += `<rect x="${xx + 1}" y="${yy + 1}" width="${cw - 2}" height="${cel - 2}" rx="${cel * 0.24}" class="vacia"/>`; continue; }
        const t = vmax > vmin ? (d[i].v - vmin) / (vmax - vmin) : 1, c = escala(g, t);
        pos[i] = [xx + cw / 2, yy];
        s += `<g class="gc" data-i="${i}" style="--i:${f * 12 + m}"><rect x="${xx}" y="${yy}" width="${cw}" height="${cel}" rx="${cel * 0.24}" fill="${c}" class="cel${i === im ? ' mejor' : ''}"/>
          ${cw >= 40 ? (tx => `<text x="${xx + cw / 2}" y="${yy + cel / 2 + 4}" class="cv" font-size="${Math.max(9, Math.min(12, (cw - 6) / (tx.length * 0.6))).toFixed(1)}" fill="${luz(c) > 0.6 ? '#3c3c3c' : '#fff'}">${tx}</text>`)(o.fmt(d[i].v)) : ''}</g>`;
        if (i === ult) s += `<circle cx="${xx + cw - 4}" cy="${yy + 4}" r="8" fill="${g[1]}" class="pulso"/><circle cx="${xx + cw - 4}" cy="${yy + 4}" r="4.5" fill="${g[1]}" stroke="#fff" stroke-width="2"/>`;
      }
      if (rw) s += `<text x="${W}" y="${yy + cel / 2 + 5}" class="mt">${o.fmtCorto(d.filter(x => x.y === y).reduce((a, x) => a + x.v, 0))}</text>`;
    });
    s += '</svg>';
    const ley = `<div class="g-ley"><span>Menos</span><i class="esc" style="background:linear-gradient(90deg,${escala(g, 0)},${escala(g, 0.5)},${escala(g, 1)})"></i><span>Más</span><span class="g-ley-m"><i class="mm"></i>Mejor mes: <b><span class="cap">${d[im].tip}</span>, ${o.fmtTip(vmax)}</b></span><span class="g-ley-m"><i class="ud" style="background:${g[1]}"></i>Último mes</span></div>`;
    return { s: s + ley, pos, sel: '.gc' };
  }

  function cuadros(o, W) {
    const d = o.datos, n = d.length, g = o.g, H = o.alto || 80;
    const vals = d.map(x => x.v), vmin = Math.min(...vals), vmax = Math.max(...vals);
    const slot = W / n, maxL = Math.min(slot - 3, H - 16);
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    d.forEach((x, i) => {
      const t = vmax > vmin ? (x.v - vmin) / (vmax - vmin) : 1, L = maxL * (0.4 + 0.6 * t), cx = slot * (i + 0.5), cy = H - 8 - maxL / 2;
      s += `<g transform="rotate(-12 ${cx} ${cy})"><rect x="${cx - L / 2}" y="${cy - L / 2}" width="${L}" height="${L}" rx="${L * 0.26}" fill="${escala(g, t)}" class="cu" style="--i:${i}"/></g>`;
    });
    return { s: s + '</svg>', pos: [], sel: null };
  }

  function dibujar(cont, o, animar) {
    const W = cont.clientWidth; if (!W) return;
    if (!o.datos.length) { cont.innerHTML = ''; return; }
    const r = (o.tipo === 'mapa' ? mapa : o.tipo === 'cuadros' ? cuadros : anillos)(o, W);
    cont.innerHTML = r.s + (r.sel ? '<div class="tip" hidden></div>' : '');
    cont.classList.toggle('anima', !!animar);
    if (!r.sel) return;
    const tip = cont.querySelector('.tip'), d = o.datos;
    cont.querySelectorAll(r.sel).forEach(el => {
      const i = +el.dataset.i;
      el.addEventListener('mouseenter', () => {
        const ant = i > 0 ? d[i - 1].v : null, dv = ant > 0 ? Math.round(((d[i].v - ant) / ant) * 100) : null;
        tip.innerHTML = `<b><i style="background:linear-gradient(135deg,${o.g[0]},${o.g[1]})"></i>${d[i].tip || d[i].l}</b><span class="tv">${o.fmtTip(d[i].v)}</span>${dv === null ? '' : `<span class="td ${dv >= 0 ? 'up' : 'down'}">${dv >= 0 ? '▲' : '▼'} ${Math.abs(dv)} % frente al mes anterior</span>`}`;
        tip.hidden = false;
        tip.style.left = Math.min(Math.max(r.pos[i][0], 110), W - 110) + 'px';
        tip.style.top = r.pos[i][1] - 8 + 'px';
        cont.classList.add('foco'); el.classList.add('on');
      });
      el.addEventListener('mouseleave', () => { tip.hidden = true; cont.classList.remove('foco'); el.classList.remove('on'); });
    });
  }

  return {
    montar(cont, o) {
      let ancho = 0;
      const ro = new ResizeObserver(() => { if (cont.clientWidth !== ancho) { const primera = !ancho; ancho = cont.clientWidth; dibujar(cont, o, primera); } });
      ro.observe(cont);
      ancho = cont.clientWidth; dibujar(cont, o, true);
    }
  };
})();
