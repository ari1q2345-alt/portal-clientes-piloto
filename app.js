/* Interfaz del portal. Solo lee datos a través de window.Fuente (datos.js).

   Direcciones (cada pantalla tiene la suya, así funcionan Volver del navegador y el botón Volver propio):
     #clientes                   vista global con todos los clientes
     #c-001                      inicio del cliente (sus 3 secciones)
     #c-001-contratos            PPA y adendas
     #c-001-energia              Energía y Finanzas (3 subcarpetas)
     #c-001-energia-co2          CO2 evitado
     #c-001-energia-consumo      Consumo de energía
     #c-001-energia-ahorro       Ahorro económico
     #c-001-facturas             Facturas
     #c-001-irec                 Certificados I-REC (solo si el cliente los tiene)
*/
{
  const F = window.Fuente;
  const $ = id => document.getElementById(id);
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Math.round(n).toLocaleString('es-CL');
  const clp = n => '$' + Math.round(n).toLocaleString('es-CL');
  const mm = n => '$' + (n / 1e6).toLocaleString('es-CL', { maximumFractionDigits: n >= 1e9 ? 0 : 1 }) + ' MM';
  const fecha = f => { const [y, m, d] = f.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const st = { q: '', region: '', orden: 'nombre', estadoFac: 'Todas' };

  const ICO = {
    contratos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
    energia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
    facturas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
    co2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22V12"/><path d="M12 12C12 7 8 4 3 4c0 5 4 8 9 8zM12 14c0-4 3-7 8-7 0 4-3 7-8 7z"/></svg>',
    consumo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18"/><rect x="5" y="11" width="3" height="7"/><rect x="10.5" y="7" width="3" height="11"/><rect x="16" y="4" width="3" height="14"/></svg>',
    ahorro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/></svg>',
    irec: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="6"/><path d="M9 14.5 8 22l4-2 4 2-1-7.5"/><path d="m9.5 9 1.8 1.8L14.8 7.5"/></svg>',
    volver: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>'
  };
  const SUB = {
    co2: { titulo: 'CO2 evitado', color: 'var(--co2)', fondo: '#e7f4ec', serie: 'co2', unidad: 't CO2', texto: 'Toneladas de CO2 que tu empresa dejó de emitir al usar energía renovable.', docs: 'Certificados' },
    consumo: { titulo: 'Consumo de energía', color: 'var(--en)', fondo: '#fff3dc', serie: 'consumo', unidad: 'MWh', texto: 'Energía renovable suministrada a tu empresa, mes a mes.', docs: 'Reportes mensuales' },
    ahorro: { titulo: 'Ahorro económico', color: 'var(--ah)', fondo: '#e6eef5', serie: 'ahorro', unidad: 'CLP', texto: 'Lo que tu empresa ahorró con su contrato, comparado con la tarifa de referencia.', docs: 'Informes de ahorro' }
  };
  const suma = a => a.reduce((x, y) => x + y, 0);
  const pdf = () => '<svg viewBox="0 0 30 36" aria-hidden="true"><path d="M3 1h16l9 9v24a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1z" fill="#fff" stroke="#cfd3d8" stroke-width="1.4"/><path d="M19 1v9h9" fill="none" stroke="#cfd3d8" stroke-width="1.4"/><rect x="0" y="20" width="22" height="10" rx="1.5" fill="#d0461a"/><text x="11" y="27.6" font-size="7.5" font-weight="700" text-anchor="middle" fill="#fff" font-family="sans-serif">PDF</text></svg>';
  const docsHTML = lista => lista.length ? `<div class="docs">${lista.map((d, i) => `<button class="doc" data-doc="${i}">${pdf()}<span><b>${esc(d.nombre)}</b><span>${esc(d.periodo)} · publicado ${fecha(d.fecha)}</span></span><span class="ver">Ver</span></button>`).join('')}</div>` : '<p class="vacio">No hay documentos.</p>';
  const barras = (serie, color, fmt) => {
    const max = Math.max(...serie);
    return `<div class="bars">${serie.map((v, k) => `<div class="bar" title="${F.meses[k]}: ${fmt(v)}"><small>${fmt(v)}</small><i style="height:${(v / max) * 80}%;background:${color}"></i><em>${F.meses[k]}</em></div>`).join('')}</div>`;
  };

  // Cabecera con la marca: migas, botón Volver propio, título
  function hero({ migas = [], volver, titulo, texto = '' }) {
    const m = migas.length ? `<nav class="miga" aria-label="Ruta">${migas.map((x, i) => i < migas.length - 1 ? `<a href="#${x[1]}">${esc(x[0])}</a><i>/</i>` : `<span>${esc(x[0])}</span>`).join('')}</nav>` : '';
    const v = volver ? `<div class="acciones"><a class="btn volver" href="#${volver[1]}">${ICO.volver}Volver a ${esc(volver[0])}</a></div>` : '';
    return `<div class="hero"><div class="wrap">${v}${m}<h1>${titulo}</h1>${texto ? `<p>${texto}</p>` : ''}</div></div>`;
  }
  const cifras = arr => `<div class="wrap"><div class="cifras">${arr.map(c => `<div class="cifra"><span>${c[0]}</span><b>${c[1]}</b>${c[2] ? `<small>${c[2]}</small>` : ''}</div>`).join('')}</div></div>`;

  /* ---------- Vista global: todos los clientes ---------- */
  function vistaGlobal() {
    const todos = F.clientes();
    const regiones = [...new Set(todos.map(c => c.region))].sort();
    const q = st.q.toLowerCase();
    let lista = todos.filter(c => (!q || c.nombre.toLowerCase().includes(q) || c.rut.toLowerCase().includes(q)) && (!st.region || c.region === st.region));
    const ord = { nombre: (a, b) => a.nombre.localeCompare(b.nombre), mwh: (a, b) => b.mwh - a.mwh, ahorro: (a, b) => b.ahorroTotal - a.ahorroTotal, pend: (a, b) => b.montoPorPagar - a.montoPorPagar }[st.orden];
    lista = lista.sort(ord);
    const S = k => suma(todos.map(c => c[k]));
    $('app').innerHTML = hero({ titulo: 'Vista global de clientes', texto: `Resumen de ${todos.length} clientes en ${F.periodo}. Elige un cliente para ver su portal tal como lo ve él.` }) +
      cifras([
        ['Clientes activos', num(todos.length), `${num(S('nPPA'))} PPA · ${num(todos.filter(c => c.irec).length)} con I-REC`],
        ['Energía suministrada', num(S('mwh') / 1000) + ' GWh', F.periodo],
        ['CO2 evitado', num(S('tco2')) + ' t', F.periodo],
        ['Ahorro de los clientes', mm(S('ahorroTotal')), 'frente a tarifa de referencia'],
        ['Facturas por pagar', num(S('porPagar')), mm(S('montoPorPagar')) + ' en total']
      ]) + `
      <section><div class="wrap">
        <div class="panel">
          <div class="filtros">
            <input id="q" type="search" placeholder="Buscar por nombre o RUT" value="${esc(st.q)}" aria-label="Buscar cliente">
            <select id="region" aria-label="Región"><option value="">Todas las regiones</option>${regiones.map(r => `<option ${r === st.region ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>
            <select id="orden" aria-label="Ordenar">${[['nombre', 'Ordenar por nombre'], ['mwh', 'Mayor energía'], ['ahorro', 'Mayor ahorro'], ['pend', 'Mayor monto por pagar']].map(o => `<option value="${o[0]}" ${o[0] === st.orden ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>
          </div>
          <div class="scroll"><table class="stack" id="lista">
            <thead><tr><th>Cliente</th><th>Región</th><th class="n">Energía (MWh)</th><th class="n">CO2 evitado (t)</th><th class="n">Ahorro</th><th>Contratos</th><th>Facturas</th></tr></thead>
            <tbody>${lista.map(c => `<tr class="fila" data-ir="${esc(c.codigo)}">
              <td><a class="nom" href="#${esc(c.codigo)}">${esc(c.nombre)}</a><span class="rut">${esc(c.rut)}</span></td>
              <td>${esc(c.region)}</td><td class="n">${num(c.mwh)}</td><td class="n">${num(c.tco2)}</td><td class="n">${mm(c.ahorroTotal)}</td>
              <td>${c.nPPA} PPA${c.nAdendas ? ` · ${c.nAdendas} adenda${c.nAdendas > 1 ? 's' : ''}` : ''}${c.irec ? ' <span class="tag ok">I-REC</span>' : ''}</td>
              <td>${c.porPagar ? `<span class="tag pend">${c.porPagar} por pagar</span>` : '<span class="tag ok">Al día</span>'}</td></tr>`).join('')}</tbody>
          </table></div>
          ${lista.length ? '' : '<p class="vacio">Ningún cliente coincide con la búsqueda.</p>'}
          <div class="pie"><span>${lista.length} de ${todos.length} clientes</span><span>Nombres, RUT y cifras ficticios.</span></div>
        </div>
      </div></section>`;
    const qi = $('q');
    qi.addEventListener('input', () => { st.q = qi.value; const p = qi.selectionStart; vistaGlobal(); const n = $('q'); n.focus(); n.setSelectionRange(p, p); });
    $('region').onchange = e => { st.region = e.target.value; vistaGlobal(); };
    $('orden').onchange = e => { st.orden = e.target.value; vistaGlobal(); };
    document.querySelectorAll('tr.fila').forEach(tr => tr.onclick = e => { if (!e.target.closest('a')) location.hash = tr.dataset.ir; });
  }

  /* ---------- Inicio del cliente ---------- */
  // Rol de la sesión: 'atlas' (vista global) o el código de un cliente (solo ve lo suyo).
  const rol = () => ss('rol') || 'atlas';
  const esAtlas = () => rol() === 'atlas';
  const migaCli = c => esAtlas() ? [['Todos los clientes', 'clientes'], [c.nombre, c.codigo]] : [['Inicio', c.codigo]];
  const volverCli = c => esAtlas() ? [c.nombre, c.codigo] : ['inicio', c.codigo];
  function vistaCliente(c) {
    const ult = c.facturas[0];
    const vig = c.contratos.map(p => p.termino).sort().pop();
    const tarjetas = [
      { r: 'contratos', t: 'Contratos', p: 'Tus PPA y sus adendas, con plazos y condiciones.', ico: ICO.contratos, bg: '#fff1e0', col: '#c2410c', d: [`${c.nPPA} PPA · ${c.nAdendas} adenda${c.nAdendas === 1 ? '' : 's'}`, `Vigente hasta ${fecha(vig)}`] },
      { r: 'energia', t: 'Energía y Finanzas', p: 'CO2 evitado, consumo de energía y ahorro económico.', ico: ICO.energia, bg: '#fff3dc', col: '#b86e00', d: [`${num(c.mwh)} MWh`, `${mm(c.ahorroTotal)} ahorrados`] },
      { r: 'facturas', t: 'Facturas', p: 'Todas las facturas de tu empresa, con su estado de pago.', ico: ICO.facturas, bg: '#e6eef5', col: '#1d4f73', d: [`${c.facturas.length} facturas`, c.porPagar ? `${c.porPagar} por pagar` : 'Al día'] }
    ];
    // Sección condicional: solo si el cliente pidió certificados I-REC
    if (c.irec) tarjetas.push({ r: 'irec', t: 'Certificados I-REC', p: 'Certificados que respaldan el origen renovable de tu energía.', ico: ICO.irec, bg: '#e7f4ec', col: '#1f6b42', d: [`${c.certIrec.length} certificados`, `${num(c.mwhIrec)} MWh certificados`] });
    const h = esAtlas()
      ? hero({ migas: migaCli(c), volver: ['todos los clientes', 'clientes'], titulo: esc(c.nombre), texto: `RUT ${esc(c.rut)} · ${esc(c.region)} · Ejecutivo comercial: ${esc(c.ejecutivo)}` })
          .replace('</a></div>', `</a><button class="btn" id="ver-como">Ver como cliente</button></div>`)
      : hero({ titulo: `Hola, ${esc(c.nombre)}`, texto: `Bienvenido a tu portal. Aquí están tus contratos, tu energía, tus facturas y tus certificados. Tu ejecutivo comercial es ${esc(c.ejecutivo)}.` });
    $('app').innerHTML = h +
      cifras([
        ['Energía suministrada', num(c.mwh) + ' MWh', F.periodo],
        ['CO2 evitado', num(c.tco2) + ' t', F.periodo],
        ['Ahorro económico', mm(c.ahorroTotal), F.periodo],
        ['Última factura', clp(ult.total), `${ult.periodo} · ${ult.estado.toLowerCase()}`]
      ]) + `
      <section><div class="wrap">
        <h2>Secciones</h2><p class="sub">Elige una sección para ver el detalle y los documentos.</p>
        <div class="secciones">${tarjetas.map(x => `<a class="sec" href="#${c.codigo}-${x.r}">
          <span class="ico" style="background:${x.bg};color:${x.col}">${x.ico}</span>
          <span><h3>${x.t}</h3><p>${x.p}</p></span>
          <span class="dato"><b>${x.d[0]}</b><span>${x.d[1]}</span></span>
          <span class="ir">Abrir ${({ contratos: 'contratos', energia: 'energía y finanzas', facturas: 'facturas', irec: 'certificados I-REC' })[x.r]} →</span></a>`).join('')}</div>
      </div></section>`;
    const vc = $('ver-como'); if (vc) vc.onclick = () => { ss('rol', c.codigo); ss('simula', '1'); mostrar(); };
  }

  /* ---------- Contratos ---------- */
  function vistaContratos(c) {
    const hoy = new Date();
    $('app').innerHTML = hero({ migas: [...migaCli(c), ['Contratos', '']], volver: volverCli(c), titulo: 'Contratos', texto: `${c.nPPA} PPA y ${c.nAdendas} adenda${c.nAdendas === 1 ? '' : 's'}. Cada documento se abre en PDF.` }) + `
      <section><div class="wrap">${c.contratos.map((p, pi) => {
        const [yi, mi] = p.inicio.split('-').map(Number), yt = +p.termino.slice(0, 4);
        const total = (yt - yi) * 12 + (12 - mi + 1), hecho = (hoy.getFullYear() - yi) * 12 + (hoy.getMonth() + 1 - mi);
        const pct = Math.max(0, Math.min(100, Math.round((hecho / total) * 100)));
        return `<article class="panel ppa">
          <div class="ppa-top"><div><span class="tag gris">${esc(p.id)}</span><h3>PPA ${esc(p.planta)}</h3></div><span class="tag ok">${esc(p.estado)}</span></div>
          <div class="kv">
            <div><span>Modalidad</span><b>${esc(p.modalidad)}</b></div>
            <div><span>Energía contratada</span><b>${num(p.mwhAnio)} MWh/año</b></div>
            <div><span>Firma</span><b>${fecha(p.firma)}</b></div>
            <div><span>Vigencia</span><b>${fecha(p.inicio)} – ${fecha(p.termino)}</b></div>
            <div><span>Plazo cumplido</span><b>${pct}&nbsp;% de ${p.plazo} años</b><div class="track"><i style="width:${pct}%"></i></div></div>
          </div>
          <button class="doc" data-c="${pi}" data-a="-1">${pdf()}<span><b>Contrato ${esc(p.id)}</b><span>Contrato principal · firmado ${fecha(p.firma)}</span></span><span class="ver">Ver</span></button>
          ${p.adendas.map((a, ai) => `<button class="doc" data-c="${pi}" data-a="${ai}" style="padding-left:40px">${pdf()}<span><b>Adenda ${a.numero}: ${esc(a.motivo)}</b><span>${esc(a.id)} · firmada ${fecha(a.firma)}</span></span><span class="ver">Ver</span></button>`).join('')}
        </article>`; }).join('')}
        <p class="nota">Contratos y adendas de ejemplo.</p>
      </div></section>`;
    document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const p = c.contratos[+b.dataset.c], a = +b.dataset.a;
      abrir(a < 0 ? `Contrato ${p.id}` : `Adenda ${p.adendas[a].numero} · ${p.adendas[a].id}`);
    });
  }

  /* ---------- Energía y Finanzas ---------- */
  const fmtSub = k => k === 'ahorro' ? (v => (v / 1e6).toLocaleString('es-CL', { maximumFractionDigits: v < 1e7 ? 1 : 0 })) : num;
  const totalSub = (c, k) => k === 'ahorro' ? mm(c.ahorroTotal) : k === 'co2' ? num(c.tco2) + ' t' : num(c.mwh) + ' MWh';
  function vistaEnergia(c) {
    $('app').innerHTML = hero({ migas: [...migaCli(c), ['Energía y Finanzas', '']], volver: volverCli(c), titulo: 'Energía y Finanzas', texto: `Tres carpetas con tus resultados de ${F.periodo} y sus documentos de respaldo.` }) + `
      <section><div class="wrap"><div class="secciones">${Object.entries(SUB).map(([k, x]) => `<a class="sec" href="#${c.codigo}-energia-${k}">
        <span class="ico" style="background:${x.fondo};color:${x.color}">${ICO[k]}</span>
        <span><h3>${x.titulo}</h3><p>${x.texto}</p></span>
        <div style="height:90px">${barras(c[x.serie], x.color, () => '').replace('class="bars"', 'class="bars" style="height:90px"')}</div>
        <span class="dato"><b>${totalSub(c, k)}</b><span>${c.docs[k].length} documentos</span></span>
        <span class="ir">Abrir carpeta →</span></a>`).join('')}</div></div></section>`;
  }
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const CAMPO = { co2: 'co2', consumo: 'mwh', ahorro: 'ahorro' };
  // Barras con etiquetas propias: pares [etiqueta, valor]
  const barrasP = (pares, color, fmt) => {
    const max = Math.max(...pares.map(p => p[1]));
    return `<div class="bars" style="grid-template-columns:repeat(${pares.length},minmax(0,1fr))">${pares.map(([l, v]) => `<div class="bar" title="${esc(l)}: ${fmt(v)}"><small>${fmt(v)}</small><i style="height:${(v / max) * 80}%;background:${color}"></i><em>${esc(l)}</em></div>`).join('')}</div>`;
  };
  function vistaSub(c, k) {
    const x = SUB[k], h = c.historia, campo = CAMPO[k];
    const uni = k === 'co2' ? 't' : 'MWh';
    const val = v => k === 'ahorro' ? mm(v) : `${num(v)} ${uni}`;
    const corto = k === 'ahorro' ? (v => (v / 1e6).toLocaleString('es-CL', { maximumFractionDigits: 0 })) : num;
    const total = suma(h.map(r => r[campo]));
    const anios = [...new Set(h.map(r => r.y))].map(y => { const rs = h.filter(r => r.y === y); return { y, meses: rs.length, mwh: suma(rs.map(r => r.mwh)), v: suma(rs.map(r => r[campo])) }; });
    const llenos = anios.filter(a => a.meses === 12);
    const mejor = [...(llenos.length ? llenos : anios)].sort((p, q) => q.v - p.v)[0];
    const seis = h.slice(-6), ult = h.at(-1), prev = h.at(-2);
    const pct = (a, b) => Math.round(((a - b) / b) * 100);
    const cambio = pct(ult[campo], prev[campo]);
    const desde = `${MES[h[0].m - 1]} ${h[0].y}`;
    const modo = st.graf || '6m';
    const pares = modo === '6m' ? seis.map(r => [`${MES[r.m - 1]} ${String(r.y).slice(2)}`, r[campo]]) : anios.map(a => [a.meses < 12 ? `${a.y}*` : String(a.y), a.v]);
    const max6 = Math.max(...seis.map(r => r[campo])), maxA = Math.max(...anios.map(a => a.v));
    const extra = k === 'ahorro' ? `Cifras del gráfico en millones de pesos. Precio PPA de ejemplo ${clp(c.precio)}/MWh frente a tarifa de referencia ${clp(c.tarifaRef)}/MWh.`
      : k === 'co2' ? `Calculado con un factor de ejemplo de ${String(F.FACTOR_CO2).replace('.', ',')} t de CO2 por MWh.` : 'Energía medida en el punto de suministro.';
    const varTag = v => `<span class="var ${v >= 0 ? 'up' : 'down'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v)}&nbsp;%</span>`;
    $('app').innerHTML = hero({ migas: [...migaCli(c), ['Energía y Finanzas', c.codigo + '-energia'], [x.titulo, '']], volver: ['Energía y Finanzas', c.codigo + '-energia'], titulo: x.titulo, texto: `${x.texto} Desde ${desde}, cuando comenzó tu contrato.` })
        .replace('</a></div>', `</a><button class="btn pri" id="ver-docs">${x.docs} (${c.docs[k].length})</button></div>`) +
      cifras([
        [`${x.titulo}, total como cliente`, val(total), `desde ${desde} · ${h.length} meses`],
        ['Promedio por año', val((total / h.length) * 12)],
        ['Mejor año', val(mejor.v), String(mejor.y)],
        [`Último mes (${MES[ult.m - 1]} ${ult.y})`, val(ult[campo]), `${cambio >= 0 ? '+' : ''}${cambio}&nbsp;% frente a ${MES[prev.m - 1]}`]
      ]).replace('class="cifras"', `class="cifras" style="--c:${x.color}"`) + `
      <section><div class="wrap dos">
        <div class="panel graf">
          <div class="chart-top"><h3 style="margin:0;font-size:18px;font-weight:600">${modo === '6m' ? 'Mes a mes' : `Por año, desde ${h[0].y}`}</h3>
            <div class="seg" role="group" aria-label="Periodo del gráfico"><button data-graf="6m" class="${modo === '6m' ? 'on' : ''}">Últimos 6 meses</button><button data-graf="todo" class="${modo === 'todo' ? 'on' : ''}">Todo el contrato</button></div></div>
          ${barrasP(pares, x.color, corto)}
          <p class="nota">${extra}${modo === 'todo' && anios.some(a => a.meses < 12) ? ' * Año con menos de 12 meses como cliente.' : ''}</p>
        </div>
        <div class="panel viva" style="--c:${x.color}">
          <div class="cab"><h3>Últimos 6 meses</h3><span class="tag gris">${uni === 't' ? 't CO2' : k === 'ahorro' ? 'CLP' : 'MWh'}</span></div>
          <div class="filas">${seis.slice().reverse().map((r, i, arr) => { const p = h[h.length - 2 - i]; return `
            <div class="fila6"><b>${MES[r.m - 1]} ${r.y}</b><span class="mbar"><i style="width:${(r[campo] / max6) * 100}%"></i></span><span class="v">${val(r[campo])}</span>${p ? varTag(pct(r[campo], p[campo])) : '<span></span>'}</div>`; }).join('')}</div>
        </div>
      </div></section>
      <section style="padding-top:0"><div class="wrap"><div class="panel viva" style="--c:${x.color}">
        <div class="cab"><h3>Total por año</h3><span class="small" style="color:var(--mut);font-size:14px">desde ${desde}</span></div>
        <div class="scroll"><table class="stack">
          <thead><tr><th>Año</th><th class="n">Meses como cliente</th>${k !== 'consumo' ? '<th class="n">Energía (MWh)</th>' : ''}<th class="n">${x.titulo}</th><th style="width:30%"></th></tr></thead>
          <tbody>${anios.map(a => `<tr><td><b>${a.y}</b></td><td class="n">${a.meses}</td>${k !== 'consumo' ? `<td class="n">${num(a.mwh)}</td>` : ''}<td class="n"><b>${val(a.v)}</b></td><td><span class="mbar"><i style="width:${(a.v / maxA) * 100}%"></i></span></td></tr>`).join('')}
            <tr class="total"><td><b>Total</b></td><td class="n"><b>${h.length}</b></td>${k !== 'consumo' ? `<td class="n"><b>${num(suma(h.map(r => r.mwh)))}</b></td>` : ''}<td class="n"><b>${val(total)}</b></td><td></td></tr></tbody>
        </table></div>
      </div></div></section>`;
    document.querySelectorAll('[data-graf]').forEach(b => b.onclick = () => { st.graf = b.dataset.graf; vistaSub(c, k); });
    $('ver-docs').onclick = () => abrirDocs(x.docs, c.docs[k]);
  }

  // Documentos en una ventana aparte, con tabla para ver y descargar
  function abrirDocs(titulo, docs) {
    $('dlg').classList.add('ancho');
    $('dlg-t').textContent = titulo;
    $('dlg-p').textContent = `${docs.length} documentos, del más reciente al más antiguo.`;
    $('dlg-b').innerHTML = `<div class="scroll dlg-tabla"><table class="stack"><thead><tr><th>Documento</th><th>Periodo</th><th>Publicado</th><th></th></tr></thead><tbody>${docs.map((d, i) => `<tr><td>${pdf()}<b>${esc(d.nombre)}</b></td><td>${esc(d.periodo)}</td><td>${fecha(d.fecha)}</td><td class="acc"><button class="btn" data-dv="${i}">Ver</button><button class="btn pri" data-dd="${i}">Descargar</button></td></tr>`).join('')}</tbody></table></div><p class="nota" id="dlg-aviso" hidden>En el piloto los documentos son de ejemplo. Con SharePoint conectado, este botón abrirá o descargará el PDF original.</p>`;
    $('dlg-b').querySelectorAll('[data-dv],[data-dd]').forEach(b => b.onclick = () => { $('dlg-aviso').hidden = false; });
    if (!$('dlg').open) $('dlg').showModal();
  }

  /* ---------- Facturas ---------- */
  function vistaFacturas(c) {
    const lista = c.facturas.filter(f => st.estadoFac === 'Todas' || f.estado === st.estadoFac);
    $('app').innerHTML = hero({ migas: [...migaCli(c), ['Facturas', '']], volver: volverCli(c), titulo: 'Facturas', texto: 'Todas las facturas de tu empresa. Cada una se abre en PDF.' }) +
      cifras([
        [`Facturado en ${F.periodo}`, mm(suma(c.facturas.map(f => f.total))), 'IVA incluido'],
        ['Por pagar', c.porPagar ? clp(c.montoPorPagar) : '$0', c.porPagar ? `${c.porPagar} factura${c.porPagar > 1 ? 's' : ''}` : 'Estás al día'],
        ['Última factura', clp(c.facturas[0].total), `Vence ${fecha(c.facturas[0].vence)}`]
      ]) + `
      <section><div class="wrap"><div class="panel">
        <div class="filtros"><div class="seg" role="group" aria-label="Estado">${['Todas', 'Por pagar', 'Pagada'].map(e => `<button data-est="${e}" class="${st.estadoFac === e ? 'on' : ''}">${e === 'Pagada' ? 'Pagadas' : e}</button>`).join('')}</div></div>
        <div class="scroll"><table class="stack">
          <thead><tr><th>Folio</th><th>Periodo</th><th>Emisión</th><th>Vencimiento</th><th class="n">Energía (MWh)</th><th class="n">Total</th><th>Estado</th><th></th></tr></thead>
          <tbody>${lista.map(f => `<tr><td><b>${esc(f.folio)}</b></td><td>${esc(f.periodo)}</td><td>${fecha(f.emision)}</td><td>${fecha(f.vence)}</td><td class="n">${num(f.mwh)}</td><td class="n">${clp(f.total)}</td>
            <td><span class="tag ${f.estado === 'Pagada' ? 'ok' : 'pend'}">${esc(f.estado)}</span></td><td><button class="btn" data-fac="${esc(f.folio)}" style="min-height:36px">PDF</button></td></tr>`).join('')}</tbody>
        </table></div>
        ${lista.length ? '' : '<p class="vacio">No hay facturas con ese estado.</p>'}
        <div class="pie"><span>${lista.length} facturas</span><span>Montos de ejemplo.</span></div>
      </div></div></section>`;
    document.querySelectorAll('[data-est]').forEach(b => b.onclick = () => { st.estadoFac = b.dataset.est; vistaFacturas(c); });
    document.querySelectorAll('[data-fac]').forEach(b => b.onclick = () => abrir(`Factura folio ${b.dataset.fac}`));
  }

  /* ---------- Certificados I-REC (condicional) ---------- */
  function vistaIrec(c) {
    $('app').innerHTML = hero({ migas: [...migaCli(c), ['Certificados I-REC', '']], volver: volverCli(c), titulo: 'Certificados I-REC', texto: 'Cada certificado acredita 1 MWh de energía renovable entregada a tu empresa y redimido a su nombre.' }) +
      cifras([
        ['Energía certificada', num(c.mwhIrec) + ' MWh', 'dic 2025 a sep 2026'],
        ['Certificados emitidos', num(c.certIrec.length), 'uno por trimestre'],
        ['Planta de origen', esc(c.certIrec[0].planta)]
      ]) + `
      <section><div class="wrap"><div class="panel">
        <div class="scroll"><table class="stack">
          <thead><tr><th>Certificado</th><th>Periodo</th><th>Planta</th><th class="n">Energía (MWh)</th><th>Redención</th><th>Estado</th><th></th></tr></thead>
          <tbody>${c.certIrec.map((x, i) => `<tr><td><b>${esc(x.id)}</b></td><td>${esc(x.periodo)}</td><td>${esc(x.planta)}</td><td class="n">${num(x.mwh)}</td><td>${fecha(x.fecha)}</td><td><span class="tag ok">${esc(x.estado)}</span></td><td><button class="btn" data-irec="${i}" style="min-height:36px">PDF</button></td></tr>`).join('')}</tbody>
        </table></div>
        <div class="pie"><span>${c.certIrec.length} certificados</span><span>Certificados de ejemplo.</span></div>
      </div></div></section>`;
    document.querySelectorAll('[data-irec]').forEach(b => b.onclick = () => abrir(`Certificado ${c.certIrec[+b.dataset.irec].id}`));
  }

  function abrir(nombre) {
    $('dlg').classList.remove('ancho'); $('dlg-b').innerHTML = '';
    $('dlg-t').textContent = nombre;
    $('dlg-p').textContent = 'En el piloto los documentos son de ejemplo. Cuando se conecte SharePoint, este botón abrirá el PDF original desde la carpeta del cliente.';
    $('dlg').showModal();
  }
  $('dlg-c').onclick = () => $('dlg').close();

  function render() {
    const h = location.hash.slice(1);
    const m = h.match(/^(c-\d{3})(?:-(contratos|energia|facturas|irec))?(?:-(co2|consumo|ahorro))?$/);
    // Un cliente solo puede ver sus propias pantallas: cualquier otra dirección lo lleva a su inicio.
    if (!esAtlas() && (!m || m[1] !== rol())) { location.replace('#' + rol()); return; }
    const c = m && F.cliente(m[1]);
    if (!c) return vistaGlobal();
    if (m[3] && m[2] === 'energia') vistaSub(c, m[3]);
    else if (m[2] === 'contratos') vistaContratos(c);
    else if (m[2] === 'energia') vistaEnergia(c);
    else if (m[2] === 'facturas') vistaFacturas(c);
    else if (m[2] === 'irec' && c.irec) vistaIrec(c);
    else if (m[2] === 'irec') { location.replace('#' + c.codigo); return; }
    else vistaCliente(c);
  }

  /* ---------- Login del piloto ----------
     Acepta cualquier correo válido + la clave de demo (ver acceso.js).
     En producción esto lo reemplaza el login real (Microsoft / servidor), nunca el navegador. */
  const huella = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const portal = [$('app'), document.querySelector('header'), document.querySelector('footer')];
  const ss = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } };
  const sesion = () => !window.ACCESO_HUELLA || ss('acceso') === window.ACCESO_HUELLA;

  // Sin dirección (o sin sesión) se muestra el login.
  function mostrar() {
    const enLogin = !sesion() || location.hash.slice(1) === '';
    $('login').hidden = !enLogin;
    portal.forEach(e => e.hidden = enLogin);
    if (enLogin) { $('correo').value ||= ss('correo') || ''; return; }
    const sim = ss('simula') === '1' && !esAtlas();
    $('simula').hidden = !sim;
    if (sim) $('simula-txt').textContent = `Simulación: estás viendo el portal como lo ve ${F.cliente(rol())?.nombre || 'el cliente'}.`;
    $('usr-correo').textContent = sim ? F.correoDe(rol()) : (ss('correo') || '');
    $('logo').setAttribute('href', esAtlas() ? '#clientes' : '#' + rol());
    render();
  }

  const err = m => { $('login-error').textContent = m; $('login-error').hidden = !m; };
  $('ver-clave').onclick = () => { const c = $('clave'), v = c.type === 'password'; c.type = v ? 'text' : 'password'; $('ver-clave').textContent = v ? 'Ocultar' : 'Mostrar'; };
  $('olvide').onclick = () => { $('olvide-msg').hidden = false; };
  $('f-login').addEventListener('submit', async e => {
    e.preventDefault();
    const correo = $('correo').value.trim(), clave = $('clave').value;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) { err('Ingresa un correo válido.'); $('correo').focus(); return; }
    if (!clave) { err('Ingresa tu contraseña.'); $('clave').focus(); return; }
    const btn = e.submitter || document.querySelector('.lg-btn');
    btn.disabled = true; btn.textContent = 'Ingresando…';
    const ok = await huella(clave.trim()) === window.ACCESO_HUELLA;
    btn.disabled = false; btn.textContent = 'Ingresar';
    if (!ok) { err('El correo o la contraseña no son correctos.'); $('clave').select(); return; }
    err(''); $('clave').value = '';
    // Piloto: correos @atlasren.com entran a la vista global; los de clientes, a su propio portal.
    const cod = /@atlasren\.com$/i.test(correo) ? 'atlas' : F.buscarCuenta(correo);
    if (!cod) { err('Este correo no tiene acceso al portal. Revisa que sea el registrado en tu contrato.'); $('correo').focus(); return; }
    ss('acceso', window.ACCESO_HUELLA); ss('correo', correo); ss('rol', cod); ss('simula', null);
    const destino = cod === 'atlas' ? 'clientes' : cod;
    if (location.hash.slice(1) === destino) mostrar(); else location.hash = destino; // crea un paso en el historial: Volver regresa al login
  });
  $('cerrar-sesion').onclick = () => { ss('acceso', null); ss('rol', null); ss('simula', null); location.hash = ''; mostrar(); };
  $('simula-salir').onclick = () => { const c = rol(); ss('rol', 'atlas'); ss('simula', null); if (location.hash === '#' + c) mostrar(); else location.hash = c; };

  // Frase del login: una al azar cada vez que se abre la página
  const FRASES = [
    'Tu realidad como cliente al alcance de un solo click.',
    'Acierta es transparente con sus clientes, por eso tenemos toda tu información de manera accesible.',
    'Tus contratos, tu energía y tu CO2 evitado, en un solo lugar.',
    'Mira cuánto ahorras y cuánto CO2 evitas, cuando quieras.',
    'Toda la energía renovable de tu empresa, clara y a la vista.',
    'Tus facturas, certificados y contratos, siempre disponibles para ti.',
    'Sigue mes a mes el impacto de tu energía limpia.',
    'Información clara de tu contrato, sin tener que pedirla.'
  ];
  $('frase').textContent = FRASES[Math.floor(Math.random() * FRASES.length)];

  // Cuentas de prueba (solo piloto): llenan el correo del login.
  $('demo-cuentas').innerHTML = [['atlas@atlasren.com', 'Equipo Atlas: vista global'], [F.correoDe('c-004'), `Cliente con I-REC: ${F.cliente('c-004').nombre}`], [F.correoDe('c-001'), `Cliente sin I-REC: ${F.cliente('c-001').nombre}`]]
    .map(([co, d]) => `<button type="button" data-correo="${esc(co)}">${esc(co)}<small>${esc(d)}</small></button>`).join('');
  document.querySelectorAll('[data-correo]').forEach(b => b.onclick = () => { $('correo').value = b.dataset.correo; $('clave').focus(); });

  let ultimoHash = location.hash;
  addEventListener('hashchange', () => { if (location.hash !== ultimoHash) { ultimoHash = location.hash; st.estadoFac = 'Todas'; scrollTo(0, 0); } mostrar(); });
  mostrar();
}
