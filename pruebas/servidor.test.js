/* node --test pruebas/*.test.js : comprueba que ningún cliente pueda ver datos de otro. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { crearServidor } = require('../servidor/servidor.js');
const fuente = require('../servidor/fuente-demo.js');
const { documentos, completar, resumen } = globalThis.Modelo;

const CLAVE = 'clave-de-prueba';
let servidor, base, reloj = Date.now();
const pedir = (ruta, cookie, op = {}) => fetch(base + ruta, { ...op, headers: { ...(cookie && { cookie }), ...op.headers } });
const login = (correo, clave = CLAVE) => pedir('/api/sesion', null, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ correo, clave }) });
const cookieDe = async correo => { const r = await login(correo); assert.equal(r.status, 200); return r.headers.get('set-cookie').split(';')[0]; };
let A, B, cA, atlas;

before(async () => {
  servidor = crearServidor({ fuente, clave: CLAVE, ahora: () => reloj });
  await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${servidor.address().port}`;
  [A, B] = [await fuente.cliente('c-001'), await fuente.cliente('c-004')];
  cA = await cookieDe(A.correo);
  atlas = await cookieDe('atlas@atlasren.com');
});
after(() => servidor.close());

test('sin sesión no se entrega nada', async () => {
  for (const r of ['/api/clientes', '/api/clientes/c-001', `/api/clientes/c-001/documentos/${A.contratos[0].id}`]) assert.equal((await pedir(r)).status, 401, r);
  assert.equal((await pedir('/api/clientes', 'portal=inventada')).status, 401);
  assert.equal((await pedir('/api/sesion')).status, 204);
});

test('un cliente ve su ficha', async () => {
  const r = await pedir('/api/clientes/c-001', cA);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).nombre, A.nombre);
});

test('un cliente no ve la lista ni la ficha de ningún otro', async () => {
  assert.equal((await pedir('/api/clientes', cA)).status, 403);
  for (const c of await fuente.clientes()) if (c.codigo !== 'c-001') assert.equal((await pedir(`/api/clientes/${c.codigo}`, cA)).status, 404, c.codigo);
});

test('un cliente no abre documentos ajenos, tampoco usando su propia ruta', async () => {
  for (const { id } of documentos(B)) {
    assert.equal((await pedir(`/api/clientes/c-004/documentos/${id}`, cA)).status, 404, id);
    assert.equal((await pedir(`/api/clientes/c-001/documentos/${id}`, cA)).status, 404, id);
  }
});

test('un cliente abre todos sus documentos', async () => {
  for (const { id } of documentos(A)) {
    const r = await pedir(`/api/clientes/c-001/documentos/${id}`, cA);
    assert.equal(r.status, 200, id);
    assert.match(await r.text(), /^%PDF/);
  }
});

test('Atlas ve a todos, y los resúmenes no traen contratos ni precios', async () => {
  const l = await (await pedir('/api/clientes', atlas)).json();
  assert.equal(l.length, 150);
  assert.ok(!('precio' in l[0]) && !('contratos' in l[0]));
  assert.equal((await pedir('/api/clientes/c-004', atlas)).status, 200);
});

test('cerrar sesión y el vencimiento invalidan la cookie', async () => {
  const c = await cookieDe(B.correo);
  assert.equal((await pedir('/api/sesion', c, { method: 'DELETE' })).status, 204);
  assert.equal((await pedir('/api/clientes/c-004', c)).status, 401);
  const d = await cookieDe(B.correo);
  reloj += 9 * 3600 * 1000;
  assert.equal((await pedir('/api/clientes/c-004', d)).status, 401);
});

test('no se publican archivos internos', async () => {
  for (const r of ['/datos-demo.js', '/acceso.js', '/servidor/servidor.js', '/README.md', '/.git/config', '/..%2f..%2fetc/passwd', '/img/../servidor/servidor.js']) assert.equal((await pedir(r)).status, 404, r);
  assert.match(await (await pedir('/config.js')).text(), /api: '\/api'/);
});

test('correo desconocido y clave mala responden igual, y se bloquean los intentos repetidos', async () => {
  const estados = [];
  for (let i = 0; i < 6; i++) estados.push((await login(i % 2 ? 'nadie@ejemplo.cl' : A.correo, i % 2 ? CLAVE : 'mala')).status);
  assert.deepEqual(estados, [401, 401, 401, 401, 401, 429]);
  assert.equal((await login('x@atlasren.com.ejemplo.cl')).status, 429);
  reloj += 11 * 60 * 1000;
  assert.equal((await login('x@atlasren.com.ejemplo.cl')).status, 401);
  assert.equal((await login(A.correo)).status, 200);
});

test('una ficha vacía o sin estado de pago no rompe los cálculos ni inventa deudas', () => {
  const v = completar({ codigo: 'c-999', nombre: 'Cliente nuevo' });
  assert.deepEqual([v.mwh, v.nPPA, v.porPagar, v.conEstadoPago, v.irec], [0, 0, 0, false, false]);
  const s = resumen({ codigo: 'c-998', facturas: [{ id: 'F1', emision: '2026-01-05', total: 100 }] });
  assert.deepEqual([s.porPagar, s.montoPorPagar, s.conEstadoPago], [0, 0, false]);
});
