/* Interfaz del portal. Solo lee datos a través de window.Fuente (datos.js). */
{
  const F = window.Fuente;
  const $ = id => document.getElementById(id);
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Math.round(n).toLocaleString('es-CL');
  const fecha = f => { const [y, m, d] = f.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const CAT = {
    PPA: { color: 'var(--ppa)', ink: 'var(--ppa-ink)', titulo: 'Contratos PPA' },
    'Energía': { color: 'var(--en)', ink: 'var(--en-ink)', titulo: 'Reportes de energía' },
    CO2: { color: 'var(--co2)', ink: 'var(--co2-ink)', titulo: 'Certificados de CO2 evitado' }
  };

  // Estado de la página (no se guarda: es un piloto)
  const st = { q: '', region: '', vistaCliente: false, cat: 'Todos', serie: 'en' };
  try { st.vistaCliente = sessionStorage.getItem('vistaCliente') === '1'; } catch (e) {}

  const icono = cat => `<svg viewBox="0 0 36 44" aria-hidden="true"><path d="M3 2h20l10 10v29a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" fill="var(--soft)" stroke="var(--line)" stroke-width="1.5"/><path d="M23 2v10h10" fill="none" stroke="var(--line)" stroke-width="1.5"/><rect x="2" y="26" width="26" height="11" rx="2" fill="${CAT[cat].color}"/><text x="15" y="34.5" font-size="8" font-weight="800" text-anchor="middle" fill="${cat === 'Energía' ? '#111418' : '#fff'}" font-family="Figtree,sans-serif">PDF</text></svg>`;

  /* ---------- Vista interna: todos los clientes ---------- */
  function vistaLista() {
    const todos = F.clientes();
    const regiones = [...new Set(todos.map(c => c.region))].sort();
    const q = st.q.toLowerCase();
    const lista = todos.filter(c => (!q || c.nombre.toLowerCase().includes(q) || c.rut.includes(q)) && (!st.region || c.region === st.region));
    const sum = k => lista.reduce((a, c) => a + c[k], 0);
    $('nav').innerHTML = `<a class="btn on" href="#clientes">Clientes</a><a class="btn" href="#como-funciona">Cómo funciona</a>`;
    $('app').innerHTML = `
    <section class="band"><div class="wrap">
      <span class="pill">Vista interna Atlas</span>
      <h1 style="margin-top:12px">${num(todos.length)} clientes, cada uno con su página</h1>
      <p class="mut">Busca un cliente para ver su página tal como la verá él: su energía, su CO2 evitado, sus contratos PPA y sus documentos.</p>
      <div class="search">
        <input id="q" type="search" placeholder="Buscar por nombre o RUT" value="${esc(st.q)}" aria-label="Buscar cliente">
        <select id="region" aria-label="Filtrar por región"><option value="">Todas las regiones</option>${regiones.map(r => `<option ${r === st.region ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>
      </div>
      <div class="totales">
        <div class="tot"><b>${num(lista.length)}</b><span class="mut">clientes mostrados</span></div>
        <div class="tot"><b style="color:var(--en-ink)">${num(sum('mwh') / 1000)} GWh</b><span class="mut">energía en ${F.periodo}</span></div>
        <div class="tot"><b style="color:var(--co2-ink)">${num(sum('co2'))} t</b><span class="mut">CO2 evitado en ${F.periodo}</span></div>
        <div class="tot"><b style="color:var(--ppa-ink)">${num(sum('nDocs'))}</b><span class="mut">documentos publicados</span></div>
      </div>
    </div></section>
    <section class="band" style="padding-top:0"><div class="wrap">
      <div class="grid" id="lista">${lista.map(c => `
        <a class="card" href="#${esc(c.codigo)}">
          <h3>${esc(c.nombre)}</h3><span class="small">${esc(c.rut)} · ${esc(c.region)}</span>
          <div class="mini">
            <span><b>${num(c.mwh)}</b><i class="dot" style="background:var(--en)"></i>MWh</span>
            <span><b>${num(c.co2)}</b><i class="dot" style="background:var(--co2)"></i>t CO2</span>
            <span><b>${c.nContratos}</b><i class="dot" style="background:var(--ppa)"></i>PPA</span>
          </div>
        </a>`).join('') || '<p class="mut">Ningún cliente coincide con la búsqueda.</p>'}</div>
      <p class="ficticio">Nombres, RUT y cifras son ficticios.</p>
    </div></section>`;
    const qi = $('q');
    qi.addEventListener('input', () => { st.q = qi.value; const p = qi.selectionStart; render(); const n = $('q'); n.focus(); n.setSelectionRange(p, p); });
    $('region').addEventListener('change', e => { st.region = e.target.value; render(); });
  }

  /* ---------- Página personal de un cliente ---------- */
  function vistaCliente(codigo) {
    const c = F.cliente(codigo);
    if (!c) { $('app').innerHTML = `<section class="band wrap"><h1>Cliente no encontrado</h1><p><a href="#clientes">Volver a la lista</a></p></section>`; return; }
    $('nav').innerHTML = st.vistaCliente
      ? `<span class="pill">Conectado como ${esc(c.nombre)}</span><button class="btn" id="salir">Salir de la vista cliente</button>`
      : `<a class="btn" href="#clientes">← Todos los clientes</a><button class="btn" id="comoCliente">Ver como cliente</button>`;
    const ultimo = c.energia[11], previo = c.energia[10];
    const cambio = Math.round(((ultimo - previo) / previo) * 100);
    const cats = ['Todos', ...Object.keys(CAT)];
    const docs = c.documentos.filter(d => st.cat === 'Todos' || d.cat === st.cat);
    const hoy = new Date();
    $('app').innerHTML = `
    <section class="band"><div class="wrap hero">
      <div>
        <span class="pill">${esc(c.rut)} · ${esc(c.region)}</span>
        <h1 style="margin-top:12px">${esc(c.nombre)}</h1>
        <p class="mut">Tu energía renovable en ${F.periodo}. En noviembre recibiste ${num(ultimo)} MWh, ${cambio >= 0 ? cambio + '&nbsp;% más' : Math.abs(cambio) + '&nbsp;% menos'} que en octubre.</p>
        <div class="kpis">
          <div class="kpi k-en"><b>${num(c.mwh)}</b><span>MWh de energía</span></div>
          <div class="kpi k-co2"><b>${num(c.co2)}</b><span>toneladas de CO2 evitado</span></div>
          <div class="kpi k-ppa"><b>${c.contratos.length}</b><span>${c.contratos.length === 1 ? 'contrato PPA vigente' : 'contratos PPA vigentes'}</span></div>
        </div>
      </div>
      <div class="chart">
        <div class="chart-top"><b>Últimos 12 meses</b>
          <div class="seg" role="group" aria-label="Serie del gráfico">
            <button id="s-en" class="${st.serie === 'en' ? 'on' : ''}">Energía</button>
            <button id="s-co2" class="${st.serie === 'co2' ? 'on' : ''}">CO2 evitado</button>
          </div></div>
        <div class="bars" id="bars"></div>
        <p class="small" style="margin:10px 0 0">${st.serie === 'en' ? 'MWh suministrados por mes.' : `Toneladas de CO2 evitadas por mes, con un factor de ejemplo de ${String(F.FACTOR_CO2).replace('.', ',')} t/MWh.`}</p>
      </div>
    </div></section>

    <section class="band sec"><div class="wrap">
      <h2>Tus contratos PPA</h2>
      <p class="mut">Plazo, energía contratada y avance de cada contrato.</p>
      <div class="ppas">${c.contratos.map(p => {
        const [yi, mi] = p.inicio.split('-').map(Number), yt = +p.termino.slice(0, 4);
        const total = (yt - yi) * 12 + (12 - mi + 1), hecho = (hoy.getFullYear() - yi) * 12 + (hoy.getMonth() + 1 - mi);
        const pct = Math.max(0, Math.min(100, Math.round((hecho / total) * 100)));
        return `<article class="ppa">
          <span class="small">${esc(p.id)} · ${esc(p.estado)}</span>
          <h3>${esc(p.planta)}</h3>
          <dl><dt>Tipo</dt><dd>${esc(p.tipo)}</dd><dt>Energía contratada</dt><dd>${num(p.mwhAnio)} MWh/año</dd><dt>Inicio</dt><dd>${fecha(p.inicio)}</dd><dt>Término</dt><dd>${fecha(p.termino)} (${p.plazo} años)</dd></dl>
          <div class="track" aria-label="Avance del contrato"><i style="width:${pct}%"></i></div>
          <span class="small">${pct}&nbsp;% del plazo cumplido</span>
        </article>`; }).join('')}</div>
    </div></section>

    <section class="band sec"><div class="wrap">
      <h2>Tus documentos</h2>
      <p class="mut">${c.documentos.length} documentos. Toca uno para abrirlo.</p>
      <div class="tabs" role="group" aria-label="Filtrar documentos">${cats.map(k => {
        const n = k === 'Todos' ? c.documentos.length : c.documentos.filter(d => d.cat === k).length;
        return `<button class="btn ${st.cat === k ? 'on' : ''}" data-cat="${esc(k)}">${k === 'Todos' ? 'Todos' : `<i class="dot" style="background:${CAT[k].color}"></i>${CAT[k].titulo}`} <span class="mut">${n}</span></button>`; }).join('')}</div>
      <div class="docs" id="docs">${docs.map((d, i) => `
        <button class="doc" data-i="${i}">${icono(d.cat)}<span><b>${esc(d.nombre)}</b><span class="small">${esc(d.periodo)} · publicado ${fecha(d.fecha)}</span></span></button>`).join('')}</div>
      <p class="ficticio">Cliente, cifras y documentos de ejemplo.</p>
    </div></section>`;

    // Gráfico de barras
    const serie = st.serie === 'en' ? c.energia : c.co2Mes;
    const max = Math.max(...serie), col = st.serie === 'en' ? 'var(--en)' : 'var(--co2)';
    $('bars').innerHTML = serie.map((v, k) => `<div class="bar" title="${F.meses[k]}: ${num(v)}"><small>${num(v)}</small><i style="height:${(v / max) * 82}%;background:${col}"></i><em>${F.meses[k]}</em></div>`).join('');

    $('s-en').onclick = () => { st.serie = 'en'; render(); };
    $('s-co2').onclick = () => { st.serie = 'co2'; render(); };
    document.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { st.cat = b.dataset.cat; render(); });
    document.querySelectorAll('.doc').forEach(b => b.onclick = () => abrir(docs[+b.dataset.i]));
    const cc = $('comoCliente'), sl = $('salir');
    if (cc) cc.onclick = () => modo(true);
    if (sl) sl.onclick = () => modo(false);
  }

  function modo(v) {
    st.vistaCliente = v;
    try { sessionStorage.setItem('vistaCliente', v ? '1' : '0'); } catch (e) {}
    render();
  }

  function abrir(d) {
    const url = F.urlDocumento(d);
    $('dlg-t').textContent = d.nombre;
    $('dlg-p').textContent = url ? '' : 'En el piloto los documentos son de ejemplo. Cuando se conecte SharePoint, este botón abrirá el PDF original desde la carpeta del cliente.';
    $('dlg').showModal();
  }
  $('dlg-c').onclick = () => $('dlg').close();

  /* ---------- Cómo funciona (para el equipo) ---------- */
  function vistaComo() {
    $('nav').innerHTML = `<a class="btn" href="#clientes">Clientes</a><a class="btn on" href="#como-funciona">Cómo funciona</a>`;
    $('app').innerHTML = `
    <section class="band"><div class="wrap">
      <h1>Cada cliente ve solo su carpeta</h1>
      <p class="mut">El portal es una vitrina sobre SharePoint. Atlas sube los documentos a la carpeta de cada cliente y el portal los muestra ordenados, solo a ese cliente.</p>
      <div class="flow">
        <div class="step"><b>1. Atlas sube documentos</b>En SharePoint, una carpeta por cliente con tres subcarpetas: <code>PPA</code>, <code>CO2</code> y <code>Energia</code>.</div>
        <div class="step"><b>2. El portal los lee</b>Una tarea lee las carpetas con Microsoft Graph y arma la página de cada cliente.</div>
        <div class="step"><b>3. El cliente inicia sesión</b>Con su correo. Su cuenta queda ligada a un solo código de cliente.</div>
        <div class="step"><b>4. Ve solo lo suyo</b>Su energía, su CO2 evitado, sus PPA y sus documentos. Nada de otros clientes.</div>
      </div>
    </div></section>
    <section class="band sec"><div class="wrap">
      <h2>Estructura de carpetas propuesta</h2>
      <pre style="background:var(--soft);padding:16px;border-radius:14px;font-size:14px;overflow-x:auto">Clientes/
  c-001_Nombre del cliente/
    PPA/        Contrato PPA-001-1.pdf, anexos
    CO2/        Certificado CO2 evitado T3 2026.pdf
    Energia/    Reporte energía dic 2026.pdf
    datos.json  ficha y energía mensual (o un Excel maestro)</pre>
      <p class="mut">Las cifras de energía y CO2 pueden venir de un Excel maestro con una fila por cliente y mes, en vez de un archivo por carpeta. Hay que decidirlo al ver el SharePoint real.</p>
    </div></section>`;
  }

  function render() {
    const h = location.hash.slice(1);
    $('logo').setAttribute('href', st.vistaCliente ? location.hash || '#' : '#clientes');
    if (/^c-\d{3}$/.test(h)) vistaCliente(h);
    else if (st.vistaCliente) { modo(false); return; }
    else if (h === 'como-funciona') vistaComo();
    else vistaLista();
  }
  let ultimoHash = location.hash;
  addEventListener('hashchange', () => { if (location.hash !== ultimoHash) { ultimoHash = location.hash; st.cat = 'Todos'; scrollTo(0, 0); } mostrar(); });
  addEventListener('claude:export', e => e.detail.setRows('#lista', F.clientes().map(c => ({ Cliente: c.nombre, RUT: c.rut, 'Región': c.region, MWh: c.mwh, 't CO2': c.co2, PPA: c.nContratos, Documentos: c.nDocs }))));
  // Login del piloto. Acepta cualquier correo válido + la clave de demo (ver acceso.js).
  // En producción esto lo reemplaza el login real (Microsoft / servidor), nunca el navegador.
  const huella = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const portal = ['banner', 'app'].map($).concat([document.querySelector('header'), document.querySelector('footer')]);
  const sesion = () => { if (!window.ACCESO_HUELLA) return true; try { return sessionStorage.getItem('acceso') === window.ACCESO_HUELLA; } catch (e) { return false; } };

  // Cada pantalla tiene su propia dirección (#clientes, #c-001...), así el botón Volver del navegador
  // va paso a paso. Sin dirección (o sin sesión) se muestra el login.
  function mostrar() {
    const enLogin = !sesion() || location.hash.slice(1) === '';
    $('login').hidden = !enLogin;
    portal.forEach(e => e.hidden = enLogin);
    if (enLogin) { try { $('correo').value ||= sessionStorage.getItem('correo') || ''; } catch (e) {} }
    else render();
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
    try { sessionStorage.setItem('acceso', window.ACCESO_HUELLA); sessionStorage.setItem('correo', correo); } catch (x) {}
    location.hash = 'clientes'; // crea un paso en el historial: Volver regresa al login
  });
  $('cerrar-sesion').onclick = () => {
    try { sessionStorage.removeItem('acceso'); } catch (x) {}
    st.vistaCliente = false; try { sessionStorage.removeItem('vistaCliente'); } catch (x) {}
    location.hash = '';
    mostrar();
  };
  mostrar();
}
