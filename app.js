/* Interfaz del portal. Solo lee datos a través de window.Fuente (datos.js), que puede ser la demo o un servidor.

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
  const PERIODO = 'los últimos 12 meses';
  const ficticio = t => window.PORTAL_CONFIG.datosFicticios ? t : ''; // avisos que solo aplican a datos de ejemplo
  const $ = id => document.getElementById(id);
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Number(n).toLocaleString('es-CL', { maximumFractionDigits: 3 }); // exacto: no se redondea a entero
  const clp = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('es-CL');
  const mm = n => clp(n); // montos siempre al peso: un cliente no debe ver cifras redondeadas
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
    co2: { titulo: 'CO2 evitado', color: '#18A223', g: ['#6ED42B', '#18A223'], fondo: '#ecf8e6', serie: 'co2', unidad: 't CO2', texto: 'Toneladas de CO2 que tu empresa dejó de emitir al usar energía renovable.', docs: 'Certificados' },
    consumo: { titulo: 'Consumo de energía', color: '#FF671D', g: ['#F3C300', '#FF671D'], fondo: '#fff4e0', serie: 'consumo', unidad: 'MWh', texto: 'Energía renovable suministrada a tu empresa, mes a mes.', docs: 'Reportes mensuales' },
    ahorro: { titulo: 'Ahorro económico', color: '#0071E9', g: ['#0CB5FF', '#0071E9'], fondo: '#e4f3fd', serie: 'ahorro', unidad: 'CLP', texto: 'Lo que tu empresa ahorró con su contrato, comparado con la tarifa de referencia.', docs: 'Informes de ahorro' }
  };
  const suma = a => a.reduce((x, y) => x + y, 0);
  const ancho = (v, max) => max > 0 ? Math.max(0, Math.min(100, (v / max) * 100)) : 0; // % de una barra, a salvo de ceros y negativos
  const pdf = () => '<svg viewBox="0 0 30 36" aria-hidden="true"><path d="M3 1h16l9 9v24a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1z" fill="#fff" stroke="#cfd3d8" stroke-width="1.4"/><path d="M19 1v9h9" fill="none" stroke="#cfd3d8" stroke-width="1.4"/><rect x="0" y="20" width="22" height="10" rx="1.5" fill="#d0461a"/><text x="11" y="27.6" font-size="7.5" font-weight="700" text-anchor="middle" fill="#fff" font-family="sans-serif">PDF</text></svg>';

  // Cabecera con la marca: migas, botón Volver propio, título
  let logoHero = ''; // logo del cliente que se está viendo; sin logo se muestra la foto
  function hero({ migas = [], volver, titulo, texto = '', g }) {
    const m = migas.length ? `<nav class="miga" aria-label="Ruta">${migas.map((x, i) => i < migas.length - 1 ? `<a href="#${x[1]}">${esc(x[0])}</a><i>/</i>` : `<span>${esc(x[0])}</span>`).join('')}</nav>` : '';
    const v = volver ? `<div class="acciones"><a class="btn volver" href="#${volver[1]}">${ICO.volver}Volver a ${esc(volver[0])}</a></div>` : '';
    const gr = g ? ` style="--g:linear-gradient(90deg,${g[0]},${g[1]})"` : '';
    return `<div class="hero"${gr}><div class="hero-orn" aria-hidden="true">${logoHero ? `<span class="foto con-logo"><img src="${esc(logoHero)}" alt=""></span>` : '<span class="foto"></span>'}</div><div class="wrap">${v}${m}<h1>${titulo}</h1>${texto ? `<p>${texto}</p>` : ''}</div></div>`;
  }
  const cifras = arr => `<div class="wrap"><div class="cifras">${arr.map(c => `<div class="cifra"><span>${c[0]}</span><b>${c[1]}</b>${c[2] ? `<small>${c[2]}</small>` : ''}</div>`).join('')}</div></div>`;

  /* ---------- Vista global: todos los clientes ---------- */
  function vistaGlobal(todos) {
    const regiones = [...new Set(todos.map(c => c.region))].sort();
    const q = st.q.toLowerCase();
    let lista = todos.filter(c => (!q || c.nombre.toLowerCase().includes(q) || c.rut.toLowerCase().includes(q)) && (!st.region || c.region === st.region));
    const ord = { nombre: (a, b) => a.nombre.localeCompare(b.nombre), mwh: (a, b) => b.mwh - a.mwh, ahorro: (a, b) => b.ahorroTotal - a.ahorroTotal, pend: (a, b) => b.montoPorPagar - a.montoPorPagar }[st.orden];
    lista = lista.sort(ord);
    const S = k => suma(todos.map(c => c[k]));
    $('app').innerHTML = hero({ titulo: 'Vista global de clientes', texto: `Resumen de ${todos.length} clientes en ${PERIODO}. Elige un cliente para ver su portal tal como lo ve él.` }) +
      cifras([
        ['Clientes activos', num(todos.length), `${num(S('nPPA'))} PPA · ${num(todos.filter(c => c.irec).length)} con I-REC`],
        ['Energía suministrada', num(S('mwh')) + ' MWh', PERIODO],
        ['CO2 evitado', num(S('tco2')) + ' t', PERIODO],
        ['Ahorro de los clientes', mm(S('ahorroTotal')), 'frente a tarifa de referencia'],
        ...(todos.some(c => c.conEstadoPago) ? [['Facturas por pagar', num(S('porPagar')), mm(S('montoPorPagar')) + ' en total']] : [])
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
              <td>${c.porPagar ? `<span class="tag pend">${c.porPagar} por pagar</span>` : c.conEstadoPago ? '<span class="tag ok">Al día</span>' : ''}</td></tr>`).join('')}</tbody>
          </table></div>
          ${lista.length ? '' : '<p class="vacio">Ningún cliente coincide con la búsqueda.</p>'}
          <div class="pie"><span>${lista.length} de ${todos.length} clientes</span><span>${ficticio('Nombres, RUT y cifras ficticios.')}</span></div>
        </div>
      </div></section>`;
    const qi = $('q');
    qi.addEventListener('input', () => { st.q = qi.value; const p = qi.selectionStart; vistaGlobal(todos); const n = $('q'); n.focus(); n.setSelectionRange(p, p); });
    $('region').onchange = e => { st.region = e.target.value; vistaGlobal(todos); };
    $('orden').onchange = e => { st.orden = e.target.value; vistaGlobal(todos); };
    document.querySelectorAll('tr.fila').forEach(tr => tr.onclick = e => { if (!e.target.closest('a')) location.hash = tr.dataset.ir; });
  }

  /* ---------- Inicio del cliente ---------- */
  // Quién está mirando: 'atlas' (vista global) o el código de un cliente (solo ve lo suyo).
  // El rol viene de la sesión que entrega Fuente. "Ver como cliente" solo cambia lo que ve alguien de Atlas.
  let sesion = null;
  const simulado = () => sesion?.rol === 'atlas' ? ss('simula') : null;
  const rol = () => simulado() || (sesion.rol === 'atlas' ? 'atlas' : sesion.codigo);
  const esAtlas = () => rol() === 'atlas';
  const migaCli = c => esAtlas() ? [['Todos los clientes', 'clientes'], [c.nombre, c.codigo]] : [['Inicio', c.codigo]];
  const volverCli = c => esAtlas() ? [c.nombre, c.codigo] : ['inicio', c.codigo];
  // Totales de todo el tiempo como cliente (misma cifra que se ve dentro de cada carpeta)
  const histTot = c => { const h = c.historia || []; return { mwh: suma(h.map(r => r.mwh)), co2: suma(h.map(r => r.co2)), ahorro: suma(h.map(r => r.ahorro)), desde: h.length ? `desde ${MES[h[0].m - 1]} ${h[0].y}` : PERIODO, n: h.length }; };
  function vistaCliente(c) {
    const T = histTot(c);
    const ult = c.facturas[0]; // puede no haber: cliente nuevo
    const vig = c.contratos.map(p => p.termino).filter(Boolean).sort().pop();
    const tarjetas = [
      { r: 'contratos', t: 'Contratos', p: 'Tus PPA y sus adendas, con plazos y condiciones.', ico: ICO.contratos, bg: '#fff1e6', col: '#FF671D', g: 'sol', d: [`${c.nPPA} PPA · ${c.nAdendas} adenda${c.nAdendas === 1 ? '' : 's'}`, vig ? `Vigente hasta ${fecha(vig)}` : ''] },
      { r: 'energia', t: 'Energía y Finanzas', p: 'CO2 evitado, consumo de energía y ahorro económico.', ico: ICO.energia, bg: '#fff8dc', col: '#e0a400', g: 'sol', d: [`${num(T.n ? T.mwh : c.mwh)} MWh`, `${mm(T.n ? T.ahorro : c.ahorroTotal)} ahorrados`] },
      { r: 'facturas', t: 'Facturas', p: 'Todas las facturas de tu empresa, con su estado de pago.', ico: ICO.facturas, bg: '#e4f3fd', col: '#0071E9', g: 'azul', d: [`${c.facturas.length} facturas`, c.porPagar ? `${c.porPagar} por pagar` : c.conEstadoPago ? 'Al día' : ''] }
    ];
    // Sección condicional: solo si el cliente pidió certificados I-REC
    const pedirIrec = !c.irec;
    if (c.irec) tarjetas.push({ r: 'irec', t: 'Certificados I-REC', p: 'Certificados que respaldan el origen renovable de tu energía.', ico: ICO.irec, bg: '#ecf8e6', col: '#18A223', g: 'verde', d: [`${c.certIrec.length} certificados`, `${num(c.mwhIrec)} MWh certificados`] });
    const h = esAtlas()
      ? hero({ migas: migaCli(c), volver: ['todos los clientes', 'clientes'], titulo: esc(c.nombre), texto: `RUT ${esc(c.rut)} · ${esc(c.region)} · Ejecutivo comercial: ${esc(c.ejecutivo)}` })
          .replace('</a></div>', `</a><button class="btn" id="ver-como">Ver como cliente</button></div>`)
      : hero({ titulo: `<span class="gris">Hola,</span> ${esc(c.nombre)}`, texto: `Bienvenido a tu portal. Aquí están tus contratos, tu energía${c.irec ? ', tus facturas y tus certificados' : ' y tus facturas'}. Tu ejecutivo comercial es ${esc(c.ejecutivo)}.` });
    $('app').innerHTML = h +
      cifras([
        ['Energía suministrada', num(T.n ? T.mwh : c.mwh) + ' MWh', T.desde],
        ['CO2 evitado', num(T.n ? T.co2 : c.tco2) + ' t', T.desde],
        ['Ahorro económico', mm(T.n ? T.ahorro : c.ahorroTotal), T.desde],
        ['Última factura', ult ? clp(ult.total) : '–', ult ? esc([ult.periodo, ult.estado?.toLowerCase()].filter(Boolean).join(' · ')) : 'Aún no hay facturas']
      ]) + `
      <section><div class="wrap">
        <h2>Secciones</h2><p class="sub">Elige una sección para ver el detalle y los documentos.</p>
        <div class="secciones">${tarjetas.map(x => `<a class="sec g-${x.g}" href="#${c.codigo}-${x.r}">
          <span class="ico" style="background:${x.bg};color:${x.col}">${x.ico}</span>
          <span><h3>${x.t}</h3><p>${x.p}</p></span>
          <span class="dato"><b>${x.d[0]}</b><span>${x.d[1]}</span></span>
          <span class="ir">Abrir ${({ contratos: 'contratos', energia: 'energía y finanzas', facturas: 'facturas', irec: 'certificados I-REC' })[x.r]} →</span></a>`).join('')}${pedirIrec ? `<div class="sec g-verde sec-pedir">
          <span class="ico" style="background:#ecf8e6;color:#18A223">${ICO.irec}</span>
          <span><h3>Certificados I-REC</h3><p>Certifica que la energía de tu empresa es renovable, para reportes de sostenibilidad y huella de carbono.</p></span>
          <span class="dato"><b>No contratado</b><span>Disponible para tu empresa</span></span>
          <button class="btn pri" id="pedir-irec">Solicitar certificados</button></div>` : ''}</div>
      </div></section>`;
    const vc = $('ver-como'); if (vc) vc.onclick = () => { ss('simula', c.codigo); mostrar(); };
    const pi = $('pedir-irec'); if (pi) pi.onclick = () => solicitarIrec(c);
  }
  // Solicitud de certificados I-REC. En el piloto no se envía nada; en producción irá al ejecutivo.
  function solicitarIrec(c) {
    $('dlg').classList.remove('ancho');
    $('dlg-t').textContent = 'Solicitar certificados I-REC';
    $('dlg-p').textContent = `Los certificados I-REC acreditan que la energía que recibe ${c.nombre} es de origen renovable. Sirven para reportes de sostenibilidad y para declarar emisiones de alcance 2.`;
    $('dlg-b').innerHTML = `<div class="pedir"><label for="pedir-nota">Comentario para tu ejecutivo (opcional)</label><textarea id="pedir-nota" rows="3" placeholder="Por ejemplo: los necesitamos para el reporte anual de 2026."></textarea>
      <button class="btn pri" id="pedir-ok">Enviar solicitud</button><p class="nota" id="pedir-hecho" hidden></p></div>`;
    $('pedir-ok').onclick = () => {
      $('pedir-ok').hidden = true; $('pedir-nota').disabled = true;
      const h = $('pedir-hecho'); h.hidden = false;
      h.innerHTML = `<b>Solicitud registrada.</b> ${esc(c.ejecutivo)}, tu ejecutivo comercial, te contactará para coordinar los certificados. ${ficticio('En el piloto la solicitud no se envía.')}`;
    };
    $('dlg').showModal();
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
        ${c.contratos.length ? '' : '<div class="panel"><p class="vacio">Aún no hay contratos publicados.</p></div>'}
        <p class="nota">${ficticio('Contratos y adendas de ejemplo.')}</p>
      </div></section>`;
    document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const p = c.contratos[+b.dataset.c], a = +b.dataset.a;
      if (a < 0) verDoc(c, p.id, `Contrato ${p.id}`); else verDoc(c, p.adendas[a].id, `Adenda ${p.adendas[a].numero} · ${p.adendas[a].id}`);
    });
  }

  /* ---------- Energía y Finanzas ---------- */
  const totalSub = (c, k) => { const T = histTot(c); if (!T.n) return k === 'ahorro' ? mm(c.ahorroTotal) : k === 'co2' ? num(c.tco2) + ' t' : num(c.mwh) + ' MWh'; return k === 'ahorro' ? mm(T.ahorro) : k === 'co2' ? num(T.co2) + ' t' : num(T.mwh) + ' MWh'; };
  function vistaEnergia(c) {
    $('app').innerHTML = hero({ migas: [...migaCli(c), ['Energía y Finanzas', '']], volver: volverCli(c), titulo: 'Energía y Finanzas', texto: `Tres carpetas con tus resultados y sus documentos de respaldo. Las cifras son el total como cliente (${histTot(c).desde}); los cuadros muestran los últimos 12 meses: más grande, más alto el mes.` }) + `
      <section><div class="wrap"><div class="secciones">${Object.entries(SUB).map(([k, x]) => `<a class="sec g-${k === 'co2' ? 'verde' : k === 'ahorro' ? 'azul' : 'sol'}" href="#${c.codigo}-energia-${k}">
        <span class="ico" style="background:${x.fondo};color:${x.color}">${ICO[k]}</span>
        <span><h3>${x.titulo}</h3><p>${x.texto}</p></span>
        <div class="graf-c" data-spark="${k}" style="height:80px"></div>
        <span class="dato"><b>${totalSub(c, k)}</b><span>${c.docs[k].length} documentos</span></span>
        <span class="ir">Abrir carpeta →</span></a>`).join('')}</div></div></section>`;
    document.querySelectorAll('[data-spark]').forEach(el => { const k = el.dataset.spark; Graf.montar(el, { tipo: 'cuadros', alto: 80, g: SUB[k].g, datos: c.historia.slice(-12).map(r => ({ v: r[CAMPO[k]] })) }); });
  }
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const CAMPO = { co2: 'co2', consumo: 'mwh', ahorro: 'ahorro' };
  // "En perspectiva": datos que no están en el gráfico. Estimaciones siempre dichas como tales.
  const AUTO_T_ANIO = 4.6; // t de CO2 de un auto de pasajeros en un año (referencia EPA de EE.UU.)
  function perspectiva(c, k, x, h, val) {
    const campo = CAMPO[k], total = suma(h.map(r => r[campo])), ult = h.at(-1);
    const u12 = suma(h.slice(-12).map(r => r[campo])), a12 = h.length >= 24 ? suma(h.slice(-24, -12).map(r => r[campo])) : 0;
    const v12 = a12 > 0 ? Math.round(((u12 - a12) / a12) * 100) : null;
    const fin = c.contratos.map(p => p.termino).filter(Boolean).sort().pop();
    const mesesRest = fin ? Math.max(0, (+fin.slice(0, 4) - ult.y) * 12 + (+fin.slice(5, 7) - ult.m)) : 0;
    const pr = Math.round(total + (u12 / 12) * mesesRest); // proyección: total + ritmo de los últimos 12 meses
    const tile = (eti, cifra, det, barra) => `<div class="pv"><span class="pv-e">${eti}</span><b class="pv-c">${cifra}</b>${barra || ''}<span class="pv-d">${det}</span></div>`;
    const doble = (a, b) => `<span class="pv-bar"><i style="width:${Math.min(100, b > 0 ? (a / b) * 100 : 0).toFixed(1)}%"></i></span>`;
    const tend = tile('Últimos 12 meses', val(u12), v12 === null ? 'Aún no hay 24 meses para comparar.' : `<span class="var ${v12 >= 0 ? 'up' : 'down'}">${v12 >= 0 ? '▲' : '▼'} ${Math.abs(v12)}&nbsp;%</span> frente a los 12 meses anteriores (${val(a12)}).`);
    const proy = fin && mesesRest ? tile(`Estimado al término del contrato (${fecha(fin)})`, '≈ ' + val(pr), `Total acumulado si se mantiene el ritmo de los últimos 12 meses. Es una estimación; faltan ${mesesRest} meses.`) : '';
    let t = [];
    if (k === 'co2') {
      const autos = total / AUTO_T_ANIO;
      t = [tile('Equivale a sacar de circulación', `${num(Math.floor(autos))} autos`, `durante un año completo. Referencia: un auto emite ${String(AUTO_T_ANIO).replace('.', ',')} t de CO2 al año (EPA).`), proy, tend];
    } else if (k === 'consumo') {
      // Estaciones del hemisferio sur, sobre todo el contrato. Totales exactos; el promedio mensual permite comparar
      // estaciones con distinta cantidad de meses.
      const EST = [['Verano', [12, 1, 2], 'dic a feb'], ['Otoño', [3, 4, 5], 'mar a may'], ['Invierno', [6, 7, 8], 'jun a ago'], ['Primavera', [9, 10, 11], 'sep a nov']];
      const es = EST.map(([n, ms, r]) => { const rs = h.filter(q => ms.includes(q.m)); const tot = suma(rs.map(q => q[campo])); return { n, r, tot, meses: rs.length, prom: rs.length ? tot / rs.length : 0 }; });
      const top = Math.max(...es.map(e => e.prom));
      t = es.filter(e => e.meses).map(e => tile(`${e.n} <small>(${e.r})</small>`, `${num(e.tot)} MWh`,
        `Promedio ${num(Math.round(e.prom))} MWh por mes, en ${e.meses} meses desde ${MES[h[0].m - 1]} ${h[0].y}.${e.prom === top ? '<br><span class="tag ok" style="margin-top:6px">Temporada más alta</span>' : ''}`, doble(e.prom, top)));
    } else {
      const mwh = suma(h.map(r => r.mwh)), pagado = c.precio ? mwh * c.precio : 0, ref = pagado + total;
      t = [c.precio ? tile('Lo que pagaste frente a la tarifa de referencia', clp(pagado), `con tu PPA, frente a ${clp(ref)} a tarifa de referencia: ${(Math.round((total / ref) * 1000) / 10).toLocaleString('es-CL')}&nbsp;% menos.`, doble(pagado, ref)) : '',
        c.precio && c.tarifaRef ? tile('Ahorro por cada MWh', clp(c.tarifaRef - c.precio), `Tu precio ${clp(c.precio)} frente a ${clp(c.tarifaRef)} de referencia.`) : '', proy, tend];
    }
    t = t.filter(Boolean);
    return t.length ? `<section style="padding-top:0"><div class="wrap"><div class="panel viva" style="--c:${x.color};--g:linear-gradient(90deg,${x.g[0]},${x.g[1]})">
        <div class="cab"><h3>${k === 'consumo' ? 'Consumo por estación' : 'En perspectiva'}</h3><span class="small" style="color:var(--mut);font-size:14px">${ficticio('Cifras de ejemplo')}</span></div>
        <div class="pvs">${t.join('')}</div></div></div></section>` : '';
  }
  function vistaSub(c, k) {
    const x = SUB[k], h = c.historia, campo = CAMPO[k];
    const cabeza = texto => hero({ migas: [...migaCli(c), ['Energía y Finanzas', c.codigo + '-energia'], [x.titulo, '']], volver: ['Energía y Finanzas', c.codigo + '-energia'], titulo: x.titulo, texto, g: x.g })
      .replace('</a></div>', `</a><button class="btn pri" id="ver-docs">${x.docs} (${c.docs[k].length})</button></div>`);
    const alAbrirDocs = () => { $('ver-docs').onclick = () => abrirDocs(c, x.docs, c.docs[k]); };
    if (!h.length) {
      $('app').innerHTML = cabeza(x.texto) + '<section><div class="wrap"><div class="panel"><p class="vacio">Aún no hay cifras mensuales publicadas. Aparecerán aquí después de tu primer mes de suministro.</p></div></div></section>';
      return alAbrirDocs();
    }
    const uni = k === 'co2' ? 't' : 'MWh';
    const val = v => k === 'ahorro' ? mm(v) : `${num(v)} ${uni}`;
    const corto = k === 'ahorro' ? clp : num;
    const total = suma(h.map(r => r[campo]));
    const anios = [...new Set(h.map(r => r.y))].map(y => { const rs = h.filter(r => r.y === y); return { y, meses: rs.length, mwh: suma(rs.map(r => r.mwh)), v: suma(rs.map(r => r[campo])) }; });
    const llenos = anios.filter(a => a.meses === 12);
    const mejor = [...(llenos.length ? llenos : anios)].sort((p, q) => q.v - p.v)[0];
    const seis = h.slice(-6), ult = h.at(-1), prev = h.at(-2);
    const pct = (a, b) => b > 0 ? Math.round(((a - b) / b) * 100) : null; // sin mes anterior válido no hay variación
    const cambio = prev ? pct(ult[campo], prev[campo]) : null;
    const desde = `${MES[h[0].m - 1]} ${h[0].y}`;
    const modo = st.graf || '6m';
    const datosG = modo === '6m'
      ? seis.map(r => ({ l: MES[r.m - 1], v: r[campo], tip: `${MES[r.m - 1]} ${r.y}`, y: r.y, m: r.m }))
      : h.map(r => ({ l: MES[r.m - 1], v: r[campo], tip: `${MES[r.m - 1]} ${r.y}`, y: r.y, m: r.m }));
    const max6 = Math.max(...seis.map(r => r[campo])), maxA = Math.max(...anios.map(a => a.v));
    const extra = k === 'ahorro' ? `Montos exactos en pesos, sin redondeo. ${c.precio && c.tarifaRef ? `Precio PPA ${ficticio('de ejemplo ')}${clp(c.precio)}/MWh frente a tarifa de referencia ${clp(c.tarifaRef)}/MWh.` : ''}`
      : k === 'co2' ? (c.factorCO2 ? `Calculado con un factor ${ficticio('de ejemplo ')}de ${String(c.factorCO2).replace('.', ',')} t de CO2 por MWh.` : '') : 'Energía medida en el punto de suministro.';
    const s6 = suma(seis.map(r => r[campo])), a6 = h.length >= 18 ? suma(h.slice(-18, -12).map(r => r[campo])) : 0, v6 = a6 > 0 ? pct(s6, a6) : null;
    const resumenG = modo === '6m'
      ? `<p class="g-res" style="--c:${x.color}"><b>${val(s6)}</b> en 6 meses${v6 === null ? '' : ` <span class="var ${v6 >= 0 ? 'up' : 'down'}">${v6 >= 0 ? '▲' : '▼'} ${Math.abs(v6)}&nbsp;%</span> frente a los mismos meses de ${ult.y - 1}`}</p>`
      : `<p class="g-res" style="--c:${x.color}"><b>${val(total)}</b> en ${h.length} meses como cliente</p>`;
    const varTag = v => v === null ? '<span></span>' : `<span class="var ${v >= 0 ? 'up' : 'down'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v)}&nbsp;%</span>`;
    $('app').innerHTML = cabeza(`${x.texto} Desde ${desde}, cuando comenzó tu contrato.`) +
      cifras([
        [`${x.titulo}, total como cliente`, val(total), `desde ${desde} · ${h.length} meses`],
        ['Promedio por año', val((total / h.length) * 12)],
        ['Mejor año', val(mejor.v), llenos.length ? `${mejor.y}, año completo` : String(mejor.y)],
        [`Último mes (${MES[ult.m - 1]} ${ult.y})`, val(ult[campo]), cambio === null ? '' : `${cambio >= 0 ? '+' : ''}${cambio}&nbsp;% frente a ${MES[prev.m - 1]}`]
      ]).replace('class="cifras"', `class="cifras" style="--c:${x.color};--g:linear-gradient(120deg,${x.g[0]},${x.g[1]})"`) + `
      <section><div class="wrap dos${modo === 'todo' ? ' una' : ''}">
        <div class="panel graf" style="--g:linear-gradient(90deg,${x.g[0]},${x.g[1]})">
          <div class="chart-top"><div><h3 style="margin:0;font-size:18px;font-weight:600">${modo === '6m' ? 'Últimos 6 meses' : `Cada mes desde ${desde}`}</h3>${resumenG}</div>
            <div class="seg" role="group" aria-label="Periodo del gráfico"><button data-graf="6m" class="${modo === '6m' ? 'on' : ''}">Últimos 6 meses</button><button data-graf="todo" class="${modo === 'todo' ? 'on' : ''}">Todo el contrato</button></div></div>
          <div class="graf-c" id="g-main"></div>
          <p class="nota">${extra}</p>
        </div>
        <div class="panel viva" style="--c:${x.color};--g:linear-gradient(90deg,${x.g[0]},${x.g[1]})">
          <div class="cab"><h3>Detalle de los últimos 6 meses</h3><span class="tag gris">${uni === 't' ? 't CO2' : k === 'ahorro' ? 'CLP' : 'MWh'}</span></div>
          <div class="filas">${seis.slice().reverse().map((r, i, arr) => { const p = h[h.length - 2 - i]; return `
            <div class="fila6"><b>${MES[r.m - 1]} ${r.y}</b><span class="mbar"><i style="width:${ancho(r[campo], max6)}%"></i></span><span class="v">${val(r[campo])}</span>${p ? varTag(pct(r[campo], p[campo])) : '<span></span>'}</div>`; }).join('')}</div>
        </div>
      </div></section>
      ${perspectiva(c, k, x, h, val)}`;
    Graf.montar($('g-main'), { tipo: modo === '6m' ? 'anillos' : 'mapa', datos: datosG, g: x.g, fmt: corto, fmtTip: val, fmtCorto: val, total: val(s6), totalSub: 'en 6 meses' });
    document.querySelectorAll('[data-graf]').forEach(b => b.onclick = () => { st.graf = b.dataset.graf; vistaSub(c, k); });
    alAbrirDocs();
  }

  // Documentos en una ventana aparte, con tabla para ver y descargar
  function abrirDocs(c, titulo, docs) {
    $('dlg').classList.add('ancho');
    $('dlg-t').textContent = titulo;
    $('dlg-p').textContent = docs.length ? `${docs.length} documentos, del más reciente al más antiguo.` : 'Aún no hay documentos publicados.';
    $('dlg-b').innerHTML = `<div class="scroll dlg-tabla"><table class="stack"><thead><tr><th>Documento</th><th>Periodo</th><th>Publicado</th><th></th></tr></thead><tbody>${docs.map((d, i) => `<tr><td>${pdf()}<b>${esc(d.nombre)}</b></td><td>${esc(d.periodo)}</td><td>${fecha(d.fecha)}</td><td class="acc"><button class="btn" data-dv="${i}">Ver</button><button class="btn pri" data-dd="${i}">Descargar</button></td></tr>`).join('')}</tbody></table></div><p class="nota" id="dlg-aviso" hidden>En el piloto los documentos son de ejemplo. Con SharePoint conectado, este botón abrirá o descargará el PDF original.</p>`;
    $('dlg-b').querySelectorAll('[data-dv],[data-dd]').forEach(b => b.onclick = () => {
      const bajar = b.dataset.dd !== undefined, url = F.urlDocumento(c.codigo, docs[+(bajar ? b.dataset.dd : b.dataset.dv)].id);
      if (url) abrirArchivo(url, bajar); else $('dlg-aviso').hidden = false;
    });
    if (!$('dlg').open) $('dlg').showModal();
  }

  /* ---------- Facturas ---------- */
  function vistaFacturas(c) {
    const ult = c.facturas[0]; // vienen de la más nueva a la más antigua
    const desde = ult ? `${+ult.emision.slice(0, 4) - 1}${ult.emision.slice(4)}` : '';
    const ultimoAnio = c.facturas.filter(f => f.emision > desde);
    const lista = c.facturas.filter(f => st.estadoFac === 'Todas' || f.estado === st.estadoFac);
    $('app').innerHTML = hero({ migas: [...migaCli(c), ['Facturas', '']], volver: volverCli(c), titulo: 'Facturas', g: ['#0CB5FF', '#0071E9'], texto: 'Todas las facturas de tu empresa. Cada una se abre en PDF.' }) +
      cifras([
        [`Facturado en ${PERIODO}`, mm(suma(ultimoAnio.map(f => f.total))), 'IVA incluido'],
        ...(c.conEstadoPago ? [['Por pagar', clp(c.montoPorPagar), c.porPagar ? `${c.porPagar} factura${c.porPagar > 1 ? 's' : ''}` : 'Estás al día']] : []),
        ['Última factura', ult ? clp(ult.total) : '–', ult ? `Vence ${fecha(ult.vence)}` : 'Aún no hay facturas']
      ]) + `
      <section><div class="wrap"><div class="panel">
        ${c.conEstadoPago ? `<div class="filtros"><div class="seg" role="group" aria-label="Estado">${['Todas', 'Por pagar', 'Pagada'].map(e => `<button data-est="${e}" class="${st.estadoFac === e ? 'on' : ''}">${e === 'Pagada' ? 'Pagadas' : e}</button>`).join('')}</div></div>` : ''}
        <div class="scroll"><table class="stack">
          <thead><tr><th>Folio</th><th>Periodo</th><th>Emisión</th><th>Vencimiento</th><th class="n">Energía (MWh)</th><th class="n">Total</th>${c.conEstadoPago ? '<th>Estado</th>' : ''}<th></th></tr></thead>
          <tbody>${lista.map(f => `<tr><td><b>${esc(f.folio)}</b></td><td>${esc(f.periodo)}</td><td>${fecha(f.emision)}</td><td>${fecha(f.vence)}</td><td class="n">${num(f.mwh)}</td><td class="n">${clp(f.total)}</td>
            ${c.conEstadoPago ? `<td>${f.estado ? `<span class="tag ${f.estado === 'Pagada' ? 'ok' : 'pend'}">${esc(f.estado)}</span>` : ''}</td>` : ''}<td><button class="btn" data-fac="${esc(f.id)}" style="min-height:36px">PDF</button></td></tr>`).join('')}</tbody>
        </table></div>
        ${lista.length ? '' : `<p class="vacio">${c.facturas.length ? 'No hay facturas con ese estado.' : 'Aún no hay facturas publicadas.'}</p>`}
        <div class="pie"><span>${lista.length} facturas</span><span>${ficticio('Montos de ejemplo.')}</span></div>
      </div></div></section>`;
    document.querySelectorAll('[data-est]').forEach(b => b.onclick = () => { st.estadoFac = b.dataset.est; vistaFacturas(c); });
    document.querySelectorAll('[data-fac]').forEach(b => b.onclick = () => { const f = c.facturas.find(x => x.id === b.dataset.fac); verDoc(c, f.id, `Factura folio ${f.folio}`); });
  }

  /* ---------- Certificados I-REC (condicional) ---------- */
  function vistaIrec(c) {
    $('app').innerHTML = hero({ migas: [...migaCli(c), ['Certificados I-REC', '']], volver: volverCli(c), titulo: 'Certificados I-REC', g: ['#6ED42B', '#18A223'], texto: 'Cada certificado acredita 1 MWh de energía renovable entregada a tu empresa y redimido a su nombre.' }) +
      cifras([
        ['Energía certificada', num(c.mwhIrec) + ' MWh', c.certIrec.length ? esc(`${c.certIrec.at(-1).periodo} a ${c.certIrec[0].periodo}`) : ''],
        ['Certificados emitidos', num(c.certIrec.length), 'uno por trimestre'],
        ['Planta de origen', esc([...new Set(c.certIrec.map(x => x.planta))].join(', ') || '–')]
      ]) + `
      <section><div class="wrap"><div class="panel">
        <div class="scroll"><table class="stack">
          <thead><tr><th>Certificado</th><th>Periodo</th><th>Planta</th><th class="n">Energía (MWh)</th><th>Redención</th><th>Estado</th><th></th></tr></thead>
          <tbody>${c.certIrec.map((x, i) => `<tr><td><b>${esc(x.id)}</b></td><td>${esc(x.periodo)}</td><td>${esc(x.planta)}</td><td class="n">${num(x.mwh)}</td><td>${fecha(x.fecha)}</td><td><span class="tag ok">${esc(x.estado)}</span></td><td><button class="btn" data-irec="${i}" style="min-height:36px">PDF</button></td></tr>`).join('')}</tbody>
        </table></div>
        ${c.certIrec.length ? '' : '<p class="vacio">Aún no hay certificados publicados.</p>'}
        <div class="pie"><span>${c.certIrec.length} certificados</span><span>${ficticio('Certificados de ejemplo.')}</span></div>
      </div></div></section>`;
    document.querySelectorAll('[data-irec]').forEach(b => b.onclick = () => { const x = c.certIrec[+b.dataset.irec]; verDoc(c, x.id, `Certificado ${x.id}`); });
  }

  // Abre el archivo si Fuente entrega una dirección; en la demo no hay archivos y se muestra un aviso.
  function abrirArchivo(url, bajar) {
    const a = Object.assign(document.createElement('a'), { href: url + (bajar ? '?descargar=1' : ''), target: '_blank', rel: 'noopener' });
    a.click();
  }
  function verDoc(c, id, titulo) {
    const url = F.urlDocumento(c.codigo, id);
    if (url) abrirArchivo(url); else abrir(titulo);
  }
  function abrir(nombre, texto = 'En el piloto los documentos son de ejemplo. Cuando se conecte SharePoint, este botón abrirá el PDF original desde la carpeta del cliente.') {
    $('dlg').classList.remove('ancho'); $('dlg-b').innerHTML = '';
    $('dlg-t').textContent = nombre;
    $('dlg-p').textContent = texto;
    $('dlg').showModal();
  }
  $('dlg-c').onclick = () => $('dlg').close();

  /* ---------- Carga y navegación ---------- */
  let turno = 0; // si el usuario cambia de pantalla mientras algo carga, se descarta la respuesta vieja
  async function render() {
    const t = ++turno, h = location.hash.slice(1);
    const m = h.match(/^(c-\d+)(?:-(contratos|energia|facturas|irec))?(?:-(co2|consumo|ahorro))?$/);
    // Un cliente solo puede ver sus propias pantallas: cualquier otra dirección lo lleva a su inicio.
    // Esto es comodidad de uso; quien protege los datos es el servidor, que no entrega fichas ajenas.
    if (!esAtlas() && (!m || m[1] !== rol())) { location.replace('#' + rol()); return; }
    const espera = setTimeout(() => { if (t === turno) $('app').innerHTML = '<div class="wrap estado" role="status">Cargando…</div>'; }, 250);
    try {
      const c = m && await F.cliente(m[1]);
      logoHero = c?.logo || '';
      const todos = !c && esAtlas() ? await F.clientes() : null;
      if (t !== turno) return;
      clearTimeout(espera);
      if (simulado() && c) { $('simula-txt').textContent = `Simulación: estás viendo el portal como lo ve ${c.nombre}.`; $('usr-correo').textContent = c.correo || ''; }
      if (!c) { if (todos) return vistaGlobal(todos); throw Object.assign(new Error('Ficha no disponible'), { codigo: 404 }); }
      if (m[3] && m[2] === 'energia') vistaSub(c, m[3]);
      else if (m[2] === 'contratos') vistaContratos(c);
      else if (m[2] === 'energia') vistaEnergia(c);
      else if (m[2] === 'facturas') vistaFacturas(c);
      else if (m[2] === 'irec' && c.irec) vistaIrec(c);
      else if (m[2] === 'irec') { location.replace('#' + c.codigo); return; }
      else vistaCliente(c);
    } catch (e) {
      clearTimeout(espera);
      if (t !== turno) return;
      if (e.codigo === 401) { sesion = null; mostrar(); err('Tu sesión terminó. Vuelve a ingresar.'); return; }
      console.error(e);
      $('app').innerHTML = `<div class="wrap estado" role="alert"><h2>No pudimos cargar tu información</h2><p>${e.codigo === 404 ? 'Tu portal todavía no está disponible. Contacta a tu ejecutivo de Atlas.' : 'Puede ser un problema momentáneo de conexión.'}</p><button class="btn pri" id="reintentar">Reintentar</button></div>`;
      $('reintentar').onclick = render;
    }
  }

  const portal = [$('app'), document.querySelector('header'), document.querySelector('footer')];
  // Preferencias de esta pestaña (correo recordado y simulación). Nunca deciden permisos.
  const ss = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } };

  // Sin dirección (o sin sesión) se muestra el login.
  function mostrar() {
    const enLogin = !sesion || location.hash.slice(1) === '';
    $('login').hidden = !enLogin;
    portal.forEach(e => e.hidden = enLogin);
    $('simula').hidden = enLogin || !simulado();
    if (enLogin) { turno++; $('correo').value ||= ss('correo') || ''; return; }
    $('usr-correo').textContent = simulado() ? '' : sesion.correo;
    $('logo').setAttribute('href', esAtlas() ? '#clientes' : '#' + rol());
    render();
  }

  /* ---------- Login ----------
     La clave y el rol los revisa Fuente: en la demo es una cortina, con servidor es una verificación real. */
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
    try {
      sesion = await F.entrar(correo, clave);
      err(''); $('clave').value = ''; ss('correo', correo); ss('simula', null);
      const destino = sesion.rol === 'atlas' ? 'clientes' : sesion.codigo;
      if (location.hash.slice(1) === destino) mostrar(); else location.hash = destino; // crea un paso en el historial: Volver regresa al login
    } catch (e) {
      const MENSAJE = { 401: 'El correo o la contraseña no son correctos.', 403: 'Este correo no tiene acceso al portal. Revisa que sea el registrado en tu contrato.', 429: 'Demasiados intentos. Espera unos minutos y vuelve a probar.' };
      err(MENSAJE[e.codigo] || 'No pudimos conectarnos. Revisa tu conexión e intenta de nuevo.');
      if (e.codigo === 403) $('correo').focus(); else $('clave').select();
    } finally { btn.disabled = false; btn.textContent = 'Ingresar'; }
  });
  $('cerrar-sesion').onclick = async () => {
    try { await F.salir(); } catch (e) { abrir('No pudimos cerrar la sesión', 'Revisa tu conexión e intenta de nuevo.'); return; }
    sesion = null; ss('simula', null); location.hash = ''; $('app').innerHTML = ''; mostrar();
  };
  $('simula-salir').onclick = () => { const c = rol(); ss('simula', null); if (location.hash === '#' + c) mostrar(); else location.hash = c; };

  // Frase del login: una al azar cada vez que se abre la página
  const FRASES = [
    'Tu realidad como cliente al alcance de un solo click.',
    'Acierta es transparente con sus clientes, por eso tenemos toda tu información de manera accesible.',
    'Toda la energía renovable de tu empresa, clara y a la vista.',
    'Los documentos clave para tu empresa, siempre disponibles para ti.',
    'Sigue mes a mes el impacto de tu energía limpia.',
    'Información clara de tu contrato, sin tener que pedirla.'
  ];
  $('frase').textContent = FRASES[Math.floor(Math.random() * FRASES.length)];

  // Cuentas de prueba (solo piloto): llenan el correo del login.
  F.cuentasDemo().then(cuentas => {
    document.querySelector('.lg-demo').hidden = !cuentas.length;
    $('demo-cuentas').innerHTML = cuentas.map(([co, d]) => `<button type="button" data-correo="${esc(co)}">${esc(co)}<small>${esc(d)}</small></button>`).join('');
    document.querySelectorAll('[data-correo]').forEach(b => b.onclick = () => { $('correo').value = b.dataset.correo; $('clave').focus(); });
  }).catch(() => { document.querySelector('.lg-demo').hidden = true; });

  let ultimoHash = location.hash;
  addEventListener('hashchange', () => { if (location.hash !== ultimoHash) { ultimoHash = location.hash; st.estadoFac = 'Todas'; scrollTo(0, 0); } mostrar(); });
  // Al abrir la página: recupera la sesión, si existe, antes de mostrar nada.
  F.sesion().then(s => { sesion = s; }).catch(() => { err('No pudimos conectarnos. Revisa tu conexión y recarga la página.'); }).then(mostrar);
}
