/*
  Capa de datos del portal. La interfaz (app.js) solo conoce window.Fuente:

    await Fuente.sesion()              -> { rol: 'atlas' | 'cliente', codigo, correo } o null si nadie ha entrado
    await Fuente.entrar(correo, clave) -> igual que sesion(); si falla lanza un error con .codigo
    await Fuente.salir()
    await Fuente.clientes()            -> resumen de todos los clientes (solo equipo Atlas)
    await Fuente.cliente(codigo)       -> ficha completa, o null si no existe o no es del usuario
    Fuente.urlDocumento(codigo, id)    -> dirección del archivo, o null si no hay archivos (demo)
    await Fuente.cuentasDemo()         -> cuentas de prueba para el login ([] fuera de la demo)

  Hay dos versiones con las mismas funciones y config.js elige cuál se usa:
    - demo: datos ficticios en el navegador. NO protege nada, es una maqueta.
    - servidor: pide todo a una API. El permiso lo decide el servidor en cada pedido.
*/
{
  const conf = window.PORTAL_CONFIG;
  const version = new URL(document.currentScript.src).search;
  const falla = (codigo, texto) => Object.assign(new Error(texto), { codigo });

  /* ---------- Servidor ---------- */
  function fuenteServidor(api) {
    const VIGENCIA = 5 * 60 * 1000; // evita pedir la misma ficha en cada pantalla
    const cache = new Map();
    async function pedir(ruta, opciones = {}) {
      let r;
      try { r = await fetch(api + ruta, { credentials: 'same-origin', signal: AbortSignal.timeout(20000), ...opciones }); }
      catch (e) { throw falla('red', 'No pudimos conectarnos con el servidor.'); }
      if (r.status === 204) return null;
      if (!r.ok) throw falla(r.status, `El servidor respondió ${r.status}.`);
      try { return await r.json(); } catch (e) { throw falla('red', 'La respuesta del servidor llegó incompleta.'); }
    }
    async function guardado(ruta) {
      const g = cache.get(ruta);
      if (g && Date.now() - g.t < VIGENCIA) return g.v;
      const v = await pedir(ruta);
      cache.set(ruta, { v, t: Date.now() });
      return v;
    }
    return {
      sesion: () => pedir('/sesion'),
      entrar: (correo, clave) => { cache.clear(); return pedir('/sesion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ correo, clave }) }); },
      salir: () => { cache.clear(); return pedir('/sesion', { method: 'DELETE' }); },
      clientes: () => guardado('/clientes'),
      cliente: async codigo => {
        try { return Modelo.completar(await guardado('/clientes/' + encodeURIComponent(codigo))); }
        catch (e) { if (e.codigo === 404) return null; throw e; }
      },
      urlDocumento: (codigo, id) => `${api}/clientes/${encodeURIComponent(codigo)}/documentos/${encodeURIComponent(id)}`,
      cuentasDemo: async () => []
    };
  }

  /* ---------- Demo en el navegador ---------- */
  function fuenteDemo() {
    const cargar = src => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src + version; s.onload = ok; s.onerror = () => mal(falla('red', 'No se pudieron cargar los datos de ejemplo.')); document.head.append(s); });
    let lista;
    const listo = () => (lista ||= Promise.all([cargar('datos-demo.js'), cargar('acceso.js')]).then(() => window.DatosDemo).catch(e => { lista = null; throw e; }));
    const huella = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
    const guardar = (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) { /* sin almacenamiento: la sesión dura lo que dure la página */ } };
    const leer = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
    // El rol sale siempre del correo. Un correo desconocido no entra a ninguna parte.
    const cuenta = (D, correo) => {
      if (/@atlasren\.com$/i.test(correo)) return { rol: 'atlas', codigo: null, correo };
      const codigo = D.buscarCuenta(correo);
      return codigo ? { rol: 'cliente', codigo, correo } : null;
    };
    return {
      sesion: async () => { const D = await listo(), correo = leer('correo'); return correo && leer('acceso') === window.ACCESO_HUELLA ? cuenta(D, correo) : null; },
      entrar: async (correo, clave) => {
        const D = await listo();
        if (await huella(clave.trim()) !== window.ACCESO_HUELLA) throw falla(401, 'Clave incorrecta.');
        const s = cuenta(D, correo);
        if (!s) throw falla(403, 'Correo sin acceso.');
        guardar('acceso', window.ACCESO_HUELLA); guardar('correo', correo);
        return s;
      },
      salir: async () => { guardar('acceso', null); },
      clientes: async () => (await listo()).clientes().map(Modelo.resumen),
      cliente: async codigo => { const f = (await listo()).cliente(codigo); return f && Modelo.completar(f); },
      urlDocumento: () => null,
      cuentasDemo: async () => {
        const D = await listo(), a = D.cliente('c-004'), b = D.cliente('c-001');
        return [['atlas@atlasren.com', 'Equipo Atlas: vista global'], [a.correo, `Cliente con I-REC: ${a.nombre}`], [b.correo, `Cliente sin I-REC: ${b.nombre}`]];
      }
    };
  }

  window.Fuente = conf.api ? fuenteServidor(conf.api) : fuenteDemo();
}
