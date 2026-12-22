/* Gráficos del portal en SVG, sin librerías.
   Graf.montar(contenedor, opciones) dibuja y vuelve a dibujar cuando cambia el ancho.
   opciones: tipo 'barras' | 'area', datos [{l, v, tip, tick}], color, fmt (etiqueta sobre barra),
             fmtEje (eje vertical), fmtTip (detalle al pasar el mouse), alto, mini (sin ejes),
             promedio (true: línea de promedio con su etiqueta) */
window.Graf = (() => {
  const nice = max => { if (max <= 0) return 1; const p = 10 ** Math.floor(Math.log10(max)), m = max / p; return ([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(k => m <= k)) * p; };
  const barra = (x, y, w, h, r) => { r = Math.max(0, Math.min(r, h, w / 2)); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };
  const curva = p => {
    if (p.length < 3) return 'M' + p.map(q => q.join(',')).join('L');
    let d = `M${p[0][0]},${p[0][1]}`;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c, t = 0.16;
      d += `C${b[0] + (c[0] - a[0]) * t},${b[1] + (c[1] - a[1]) * t} ${c[0] - (e[0] - b[0]) * t},${c[1] - (e[1] - b[1]) * t} ${c[0]},${c[1]}`;
    }
    return d;
  };
  // Mezcla un color con blanco (k = 0 blanco, 1 color puro)
  const tono = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(255 - (255 - v) * k)); return `rgb(${c})`; };
  // Etiqueta tipo píldora (rectángulo redondeado con texto centrado)
  const pildora = (x, y, txt, fondo, color, cls = '') => {
    const w = String(txt).length * 7.4 + 18;
    return `<g class="pil ${cls}"><rect x="${x - w / 2}" y="${y - 13}" width="${w}" height="24" rx="12" fill="${fondo}"/><text x="${x}" y="${y + 3.5}" fill="${color}">${txt}</text></g>`;
  };
  // Acepta '#rrggbb' o 'var(--nombre)' y devuelve siempre el color en hex
  const color = c => { const m = /^var\((--[\w-]+)\)$/.exec(c || ''); const v = m ? getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() : c; return /^#[0-9a-f]{6}$/i.test(v) ? v : '#5d646c'; };
  let n0 = 0;

  function dibujar(cont, o, animar) {
    const W = cont.clientWidth; if (!W) return;
    const H = o.alto || 280, mini = !!o.mini, d = o.datos, n = d.length, C = color(o.color);
    if (!n) { cont.innerHTML = ''; return; }
    const pad = mini ? { l: 2, r: 6, t: 8, b: 2 } : { l: 52, r: 18, t: 34, b: 36 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const vals = d.map(x => x.v), vmax = Math.max(...vals), vmin = Math.min(...vals);
    const tope = nice(Math.max(vmax, -vmin) * 1.12); // con meses negativos la escala es simétrica
    const min = mini ? (vmin < 0 ? vmin * 1.04 : vmin * 0.8) : vmin < 0 ? -tope : 0;
    let max = mini ? vmax * 1.04 : vmin < 0 && vmax <= 0 ? 0 : tope;
    if (max <= min) max = min + 1;
    const y = v => pad.t + ih - ((v - min) / (max - min)) * ih;
    const y0 = mini ? pad.t + ih : y(0);
    const id = 'gr' + (++n0);
    const area = o.tipo === 'area';
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" class="${animar ? 'anima' : ''}" aria-hidden="true"><defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C}" stop-opacity="${area ? 0.38 : 1}"/><stop offset="1" stop-color="${C}" stop-opacity="${area ? 0.02 : 0.78}"/></linearGradient>
      <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tono(C, 0.5)}"/><stop offset="1" stop-color="${tono(C, 0.25)}"/></linearGradient>
      <filter id="${id}f" x="-50%" y="-20%" width="200%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="${C}" flood-opacity=".35"/></filter></defs>`;
    if (!mini) for (let i = 0; i <= 4; i++) {
      const v = min + ((max - min) * i) / 4, yy = y(v);
      s += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}" class="gl${i === 0 || v === 0 ? ' base' : ''}"/><text x="${pad.l - 10}" y="${yy + 4}" class="ya">${o.fmtEje(v)}</text>`;
    }
    // Línea de promedio (su valor va en la leyenda bajo el gráfico)
    let ley = '';
    if (!mini && o.promedio && n > 1) {
      const prom = vals.reduce((a, b) => a + b, 0) / n, yp = y(prom);
      s += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${yp}" y2="${yp}" class="prom" stroke="${tono(C, 0.8)}"/>`;
      ley = `<div class="g-ley"><i style="border-color:${tono(C, 0.8)}"></i>Promedio del periodo: <b>${o.fmtTip(prom)}</b></div>`;
    }
    const pos = [];
    if (!area) {
      const slot = iw / n, bw = Math.min(52, slot * 0.52);
      d.forEach((x, i) => {
        const cx = pad.l + slot * (i + 0.5), yy = y(x.v), ult = i === n - 1;
        pos.push([cx, yy]);
        const forma = x.v < 0 ? `M${cx - bw / 2},${y0}H${cx + bw / 2}V${yy}H${cx - bw / 2}Z` : barra(cx - bw / 2, yy, bw, y0 - yy, 10);
        s += `<g class="gb" data-i="${i}" style="--i:${i}"><rect x="${cx - slot / 2}" y="${pad.t}" width="${slot}" height="${ih + pad.b}" class="hit"/>
          ${mini ? '' : `<rect x="${cx - bw / 2}" y="${pad.t}" width="${bw}" height="${y0 - pad.t}" rx="10" class="riel"/>`}
          <path d="${forma}" fill="url(#${id}${ult ? '' : 's'})" class="br${ult ? ' ult' : ''}" ${ult ? `filter="url(#${id}f)"` : ''}/>
          ${mini ? '' : (ult ? pildora(cx, yy - 20, o.fmt(x.v), C, '#fff', 'vl') : `<text x="${cx}" y="${yy - 12}" class="vl">${o.fmt(x.v)}</text>`) + `<text x="${cx}" y="${H - 11}" class="xl${ult ? ' fuerte' : ''}">${x.l}</text>`}</g>`;
      });
    } else {
      const x = i => pad.l + (n === 1 ? iw / 2 : (iw * i) / (n - 1));
      const p = d.map((v, i) => [x(i), y(v.v)]);
      p.forEach(q => pos.push(q));
      // Franjas por año, alternadas, con el año arriba
      if (!mini) {
        const cortes = d.map((v, i) => v.tick ? i : -1).filter(i => i > 0);
        const tramos = [0, ...cortes].map((a, j, arr) => [a, (arr[j + 1] ?? n) - 1]);
        tramos.forEach(([a, b], j) => {
          const xa = j === 0 ? pad.l : (x(a) + x(a - 1)) / 2, xb = b === n - 1 ? W - pad.r : (x(b) + x(b + 1)) / 2;
          if (j % 2) s += `<rect x="${xa}" y="${pad.t - 26}" width="${xb - xa}" height="${ih + 26}" class="franja"/>`;
          const anio = d[a].tick || (d[a].tip || '').split(' ').pop();
          if (xb - xa > 40) s += `<text x="${(xa + xb) / 2}" y="${pad.t - 10}" class="anio">${anio}</text>`;
        });
      }
      const linea = curva(p);
      s += `<path d="${linea}L${p[n - 1][0]},${y0}L${p[0][0]},${y0}Z" fill="url(#${id})" class="relleno"/>
        <path d="${linea}" fill="none" stroke="${C}" stroke-width="${mini ? 2.5 : 3}" stroke-linejoin="round" stroke-linecap="round" class="linea" pathLength="1"/>`;
      if (!mini) {
        d.forEach((v, i) => { if (v.l === 'ene' || v.l === 'jul') s += `<line x1="${x(i)}" x2="${x(i)}" y1="${pad.t + ih}" y2="${pad.t + ih + 5}" class="gl base"/><text x="${x(i)}" y="${H - 11}" class="xl">${v.l}</text>`; });
        // Mejor mes marcado
        const im = vals.indexOf(vmax);
        if (im !== n - 1) s += `<circle cx="${p[im][0]}" cy="${p[im][1]}" r="5" fill="#fff" stroke="${C}" stroke-width="2.5"/>` + pildora(Math.min(Math.max(p[im][0], pad.l + 60), W - pad.r - 60), p[im][1] - 22, 'Mejor mes · ' + o.fmtTip(vmax), tono(C, 0.14), tono(C, 1), 'vl');
        const sw = iw / Math.max(n - 1, 1);
        d.forEach((v, i) => { s += `<g class="gp" data-i="${i}"><rect x="${x(i) - sw / 2}" y="${pad.t}" width="${sw}" height="${ih}" class="hit"/><line x1="${x(i)}" x2="${x(i)}" y1="${pad.t}" y2="${pad.t + ih}" class="guia"/><circle cx="${x(i)}" cy="${y(v.v)}" r="6" stroke="${C}" class="pt"/></g>`; });
      }
      const [lx, ly] = p[n - 1];
      s += `<circle cx="${lx}" cy="${ly}" r="${mini ? 8 : 12}" fill="${C}" class="pulso"/><circle cx="${lx}" cy="${ly}" r="${mini ? 4 : 6}" fill="${C}" stroke="#fff" stroke-width="2.5"/>`;
      if (!mini) s += pildora(Math.min(lx, W - pad.r - 50), ly - 24, o.fmtTip(d[n - 1].v), C, '#fff', 'vl');
    }
    cont.innerHTML = s + '</svg>' + (mini ? '' : ley + '<div class="tip" hidden></div>');
    if (mini) return;
    const tip = cont.querySelector('.tip');
    cont.querySelectorAll('.gb,.gp').forEach(g => {
      const i = +g.dataset.i;
      g.addEventListener('mouseenter', () => {
        const ant = i > 0 ? d[i - 1].v : null, dv = ant > 0 ? Math.round(((d[i].v - ant) / ant) * 100) : null;
        tip.innerHTML = `<b><i style="background:${C}"></i>${d[i].tip || d[i].l}</b><span class="tv">${o.fmtTip(d[i].v)}</span>${dv === null ? '' : `<span class="td ${dv >= 0 ? 'up' : 'down'}">${dv >= 0 ? '▲' : '▼'} ${Math.abs(dv)} % frente al mes anterior</span>`}`;
        tip.hidden = false;
        tip.style.left = Math.min(Math.max(pos[i][0], 110), W - 110) + 'px';
        tip.style.top = pos[i][1] - 18 + 'px';
        cont.classList.add('foco');
      });
      g.addEventListener('mouseleave', () => { tip.hidden = true; cont.classList.remove('foco'); });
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
