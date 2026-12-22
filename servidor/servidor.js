/*
  Servidor de PRUEBA del portal, sin dependencias. Demuestra la regla central: cada cuenta recibe
  solo lo suyo y eso lo decide el servidor, no el navegador.

    PORTAL_CLAVE=una-clave node servidor/servidor.js      ->  http://127.0.0.1:8080

  No es el servidor de producción. Solo escucha en este computador, usa datos ficticios, una clave
  compartida y sesiones en memoria. En producción el login lo hace Microsoft Entra External ID.
*/
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
require('../modelo.js');
const { resumen, documentos } = globalThis.Modelo;

const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
// Lista cerrada: nada fuera de estos archivos se puede descargar. datos-demo.js y acceso.js quedan fuera a propósito.
const PUBLICOS = new Set(['index.html', 'app.js', 'datos.js', 'modelo.js', 'graficos.js', 'img/fondo.jpg', 'img/fondo-movil.jpg', 'img/logo-acierta.png', 'img/logo-acierta-claro.png', 'img/logo-acierta-blanco.png', 'img/isotipo.png', 'img/favicon.png', 'img/ornamento.svg', 'img/anillo.svg', 'img/clientes/c-001.svg']);
const CONFIG = "window.PORTAL_CONFIG = { api: '/api', datosFicticios: true };\n";
const DURACION = 8 * 3600 * 1000;
const MAX_FALLOS = 5, ESPERA = 10 * 60 * 1000;

const igual = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());

function crearServidor({ fuente, clave, ahora = Date.now }) {
  if (!clave) throw new Error('Falta la clave del servidor de prueba.');
  const sesiones = new Map(), fallos = new Map();

  const json = (res, estado, cuerpo) => { res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(cuerpo)); };
  const vacio = (res, estado) => { res.writeHead(estado); res.end(); };
  const idSesion = req => /(?:^|;\s*)portal=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
  const leerSesion = req => {
    const id = idSesion(req), s = id && sesiones.get(id);
    if (s && s.vence > ahora()) return s;
    if (id) sesiones.delete(id);
    return null;
  };
  const cuerpo = req => new Promise((ok, mal) => {
    let t = '';
    req.setEncoding('utf8');
    req.on('data', d => { t += d; if (t.length > 4096) { mal(new Error('grande')); req.destroy(); } });
    req.on('end', () => ok(t)); req.on('error', mal);
  });

  async function entrar(req, res) {
    // Exigir JSON impide que un formulario de otro sitio inicie sesión en nombre del usuario.
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return vacio(res, 415);
    let correo, claveDada;
    try { ({ correo, clave: claveDada } = JSON.parse(await cuerpo(req))); } catch (e) { return vacio(res, 400); }
    if (typeof correo !== 'string' || typeof claveDada !== 'string') return vacio(res, 400);
    const origen = req.socket.remoteAddress, f = fallos.get(origen);
    if (f && f.n >= MAX_FALLOS && ahora() - f.t < ESPERA) return vacio(res, 429);
    const cuenta = await fuente.cuenta(correo.trim());
    // Misma respuesta para clave mala y correo inexistente: no revela quién es cliente.
    if (!igual(claveDada, clave) || !cuenta) {
      fallos.set(origen, { n: f && ahora() - f.t < ESPERA ? f.n + 1 : 1, t: ahora() });
      return vacio(res, 401);
    }
    fallos.delete(origen);
    const id = crypto.randomBytes(32).toString('base64url');
    const datos = { rol: cuenta.rol, codigo: cuenta.codigo, correo: correo.trim() };
    for (const [k, s] of sesiones) if (s.vence <= ahora()) sesiones.delete(k);
    sesiones.set(id, { ...datos, vence: ahora() + DURACION });
    // En producción (https) agregar "; Secure".
    res.setHeader('Set-Cookie', `portal=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${DURACION / 1000}`);
    json(res, 200, datos);
  }

  async function api(req, res, ruta, url) {
    res.setHeader('Cache-Control', 'no-store');
    const s = leerSesion(req);
    if (ruta === '/api/sesion') {
      if (req.method === 'GET') return s ? json(res, 200, { rol: s.rol, codigo: s.codigo, correo: s.correo }) : vacio(res, 204);
      if (req.method === 'POST') return entrar(req, res);
      if (req.method === 'DELETE') { sesiones.delete(idSesion(req)); res.setHeader('Set-Cookie', 'portal=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'); return vacio(res, 204); }
      return vacio(res, 405);
    }
    if (!s) return vacio(res, 401);
    if (req.method !== 'GET') return vacio(res, 405);
    if (ruta === '/api/clientes') return s.rol === 'atlas' ? json(res, 200, (await fuente.clientes()).map(resumen)) : vacio(res, 403);

    const m = ruta.match(/^\/api\/clientes\/([\w-]+)(?:\/documentos\/([\w-]+))?$/);
    // LA REGLA: un cliente solo accede a su propio código. Lo ajeno responde igual que lo inexistente.
    if (!m || (s.rol !== 'atlas' && m[1] !== s.codigo)) return vacio(res, 404);
    const ficha = await fuente.cliente(m[1]);
    if (!ficha) return vacio(res, 404);
    if (!m[2]) return json(res, 200, ficha);

    const doc = documentos(ficha).find(d => d.id === m[2]); // tiene que ser un documento de ESTE cliente
    if (!doc) return vacio(res, 404);
    const { tipo, contenido } = await fuente.documento(m[1], doc);
    res.writeHead(200, { 'Content-Type': tipo, 'Content-Disposition': `${url.searchParams.has('descargar') ? 'attachment' : 'inline'}; filename="${doc.id}.pdf"` });
    res.end(contenido);
  }

  return http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    try {
      const url = new URL(req.url, 'http://local'), ruta = url.pathname;
      if (ruta.startsWith('/api/')) return await api(req, res, ruta, url);
      if (req.method !== 'GET') return vacio(res, 405);
      const archivo = ruta === '/' ? 'index.html' : ruta.slice(1);
      if (archivo === 'config.js') { res.writeHead(200, { 'Content-Type': TIPOS['.js'], 'Cache-Control': 'no-cache' }); return res.end(CONFIG); }
      if (!PUBLICOS.has(archivo)) return vacio(res, 404);
      const contenido = await fs.promises.readFile(path.join(RAIZ, archivo));
      res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)], 'Cache-Control': 'no-cache' });
      res.end(contenido);
    } catch (e) {
      console.error(e);
      if (!res.headersSent) vacio(res, 500); else res.destroy();
    }
  });
}

module.exports = { crearServidor };

if (require.main === module) {
  const clave = process.env.PORTAL_CLAVE || crypto.randomBytes(6).toString('base64url');
  const puerto = +process.env.PORT || 8080;
  crearServidor({ fuente: require('./fuente-demo.js'), clave }).listen(puerto, '127.0.0.1', () => {
    console.log(`Portal de prueba en http://127.0.0.1:${puerto}`);
    if (!process.env.PORTAL_CLAVE) console.log(`Clave para esta ejecución: ${clave}`);
  });
}
