/* Gráficos del portal en SVG, sin librerías.
   Graf.montar(contenedor, opciones) dibuja y vuelve a dibujar cuando cambia el ancho.
   opciones: tipo 'barras' | 'area', datos [{l, v, tip, tick}], color, fmt (etiqueta sobre barra),
             fmtEje (eje vertical), fmtTip (detalle al pasar el mouse), alto, mini (sin ejes) */
window.Graf = (() => {
  const nice = max => { if (max <= 0) return 1; const p = 10 ** Math.floor(Math.log10(max)), m = max / p; return ([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(k => m <= k)) * p; };
  const barra = (x, y, w, h, r) => { r = Math.min(r, h, w / 2); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };
  const curva = p => {
    if (p.length < 3) return 'M' + p.map(q => q.join(',')).join('L');
    let d = `M${p[0][0]},${p[0][1]}`;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c, t = 0.16;
      d += `C${b[0] + (c[0] - a[0]) * t},${b[1] + (c[1] - a[1]) * t} ${c[0] - (e[0] - b[0]) * t},${c[1] - (e[1] - b[1]) * t} ${c[0]},${c[1]}`;
    }
    return d;
  };
  let n0 = 0;

  function dibujar(cont, o) {
    const W = cont.clientWidth; if (!W) return;
    const H = o.alto || 280, mini = !!o.mini, d = o.datos, n = d.length;
    if (!n) { cont.innerHTML = ''; return; }
    const pad = mini ? { l: 2, r: 2, t: 6, b: 2 } : { l: 56, r: 16, t: 28, b: 34 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const vmax = Math.max(...d.map(x => x.v)), vmin = Math.min(...d.map(x => x.v));
    // Los mini gráficos muestran la variación, no parten de cero. En los demás, si hay meses negativos el eje baja de cero.
    const tope = nice(Math.max(vmax, -vmin) * 1.08); // con meses negativos la escala es simétrica, para que el cero sea una línea del eje
    const min = mini ? (vmin < 0 ? vmin * 1.04 : vmin * 0.8) : vmin < 0 ? -tope : 0;
    let max = mini ? vmax * 1.04 : vmin < 0 && vmax <= 0 ? 0 : tope;
    if (max <= min) max = min + 1;
    const y = v => pad.t + ih - ((v - min) / (max - min)) * ih;
    const y0 = mini ? pad.t + ih : y(0);
    const id = 'gr' + (++n0);
    const area = o.tipo === 'area';
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${o.color}" stop-opacity="${area ? 0.28 : 1}"/><stop offset="1" stop-color="${o.color}" stop-opacity="${area ? 0.01 : 0.72}"/></linearGradient></defs>`;
    if (!mini) for (let i = 0; i <= 4; i++) {
      const v = min + ((max - min) * i) / 4, yy = y(v);
      s += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}" class="gl${i === 0 ? ' base' : ''}"/><text x="${pad.l - 10}" y="${yy + 4}" class="ya">${o.fmtEje(v)}</text>`;
    }
    const pos = [];
    if (!area) {
      const slot = iw / n, bw = Math.min(34, slot * 0.38);
      d.forEach((x, i) => {
        const cx = pad.l + slot * (i + 0.5), yy = y(x.v), ult = i === n - 1;
        pos.push([cx, yy]);
        s += `<g class="gb" data-i="${i}"><rect x="${cx - slot / 2}" y="${pad.t}" width="${slot}" height="${ih}" class="hit"/>
          <path d="${x.v < 0 ? `M${cx - bw / 2},${y0}H${cx + bw / 2}V${yy}H${cx - bw / 2}Z` : barra(cx - bw / 2, yy, bw, y0 - yy, 7)}" fill="url(#${id})" class="${ult ? 'ult' : 'br'}"/>
          ${mini ? '' : `<text x="${cx}" y="${yy - 9}" class="vl${ult ? ' fuerte' : ''}">${o.fmt(x.v)}</text><text x="${cx}" y="${H - 10}" class="xl">${x.l}</text>`}</g>`;
      });
    } else {
      const x = i => pad.l + (n === 1 ? iw / 2 : (iw * i) / (n - 1));
      const p = d.map((v, i) => [x(i), y(v.v)]);
      p.forEach(q => pos.push(q));
      const linea = curva(p);
      s += `<path d="${linea}L${p[n - 1][0]},${y0}L${p[0][0]},${y0}Z" fill="url(#${id})"/>
        <path d="${linea}" fill="none" stroke="${o.color}" stroke-width="${mini ? 2 : 2.5}" stroke-linejoin="round" stroke-linecap="round"/>`;
      if (!mini) {
        d.forEach((v, i) => { if (v.tick) s += `<line x1="${x(i)}" x2="${x(i)}" y1="${pad.t + ih}" y2="${pad.t + ih + 5}" class="gl base"/><text x="${x(i)}" y="${H - 10}" class="xl">${v.tick}</text>`; });
        const sw = iw / Math.max(n - 1, 1);
        d.forEach((v, i) => { s += `<g class="gp" data-i="${i}"><rect x="${x(i) - sw / 2}" y="${pad.t}" width="${sw}" height="${ih}" class="hit"/><line x1="${x(i)}" x2="${x(i)}" y1="${pad.t}" y2="${pad.t + ih}" class="guia"/><circle cx="${x(i)}" cy="${y(v.v)}" r="5" stroke="${o.color}" class="pt"/></g>`; });
      }
      s += `<circle cx="${p[n - 1][0]}" cy="${p[n - 1][1]}" r="${mini ? 3.5 : 5}" fill="${o.color}" stroke="#fff" stroke-width="2"/>`;
    }
    cont.innerHTML = s + '</svg>' + (mini ? '' : '<div class="tip" hidden></div>');
    if (mini) return;
    const tip = cont.querySelector('.tip');
    cont.querySelectorAll('.gb,.gp').forEach(g => {
      const i = +g.dataset.i;
      g.addEventListener('mouseenter', () => {
        tip.innerHTML = `<b>${d[i].tip || d[i].l}</b>${o.fmtTip(d[i].v)}`;
        tip.hidden = false;
        tip.style.left = Math.min(Math.max(pos[i][0], 80), W - 80) + 'px';
        tip.style.top = pos[i][1] - 14 + 'px';
      });
      g.addEventListener('mouseleave', () => { tip.hidden = true; });
    });
  }

  return {
    montar(cont, o) {
      let ancho = 0;
      const ro = new ResizeObserver(() => { if (cont.clientWidth !== ancho) { ancho = cont.clientWidth; dibujar(cont, o); } });
      ro.observe(cont);
      ancho = cont.clientWidth; dibujar(cont, o);
    }
  };
})();
