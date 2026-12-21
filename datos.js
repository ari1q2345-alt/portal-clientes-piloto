/*
  Capa de datos del portal de clientes (piloto).

  HOY: genera 150 clientes FICTICIOS de forma determinista (siempre los mismos).
  MAÑANA: reemplazar solo este archivo para leer desde SharePoint (Microsoft Graph),
  con una carpeta por cliente:

    /Clientes/{codigo}_{nombre}/
        Contratos/                 PPA y adendas (PDF)
        Energia y Finanzas/
            CO2 evitado/           certificados (PDF)
            Consumo de energia/    reportes mensuales (PDF o Excel)
            Ahorro economico/      reportes de ahorro (PDF o Excel)
        Facturas/                  facturas (PDF)
        Certificados I-REC/        solo si el cliente los pidió (PDF)

  La interfaz (app.js) solo usa:
    Fuente.clientes()          -> lista resumida de clientes
    Fuente.cliente(codigo)     -> ficha completa de un cliente
    Fuente.urlDocumento(doc)   -> enlace al archivo (en SharePoint); hoy null
*/
{
  // Generador pseudoaleatorio con semilla, para que los datos de ejemplo no cambien.
  let s = 20261221;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const pick = a => a[Math.floor(rnd() * a.length)];
  const entre = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const dd = n => String(n).padStart(2, '0');

  const prefijos = ['Agrícola', 'Minera', 'Viña', 'Frutícola', 'Inmobiliaria', 'Hospital', 'Retail', 'Logística', 'Pesquera', 'Industrial', 'Clínica', 'Supermercados', 'Packing', 'Cementos', 'Universidad'];
  const nombres = ['Cerro Alto', 'Río Claro', 'Los Quillayes', 'Pampa Sur', 'Valle Hondo', 'Puerto Lindo', 'Altamira', 'Las Brisas', 'Monte Verde', 'El Roble', 'Tres Lagunas', 'Piedra Azul', 'San Ignacio', 'Costa Austral', 'La Estancia', 'Bosque Nativo', 'Mirador', 'Cumbres', 'Aguas Claras', 'Los Aromos'];
  const sociedad = ['S.A.', 'SpA', 'Ltda.'];
  const regiones = ['Antofagasta', 'Atacama', 'Coquimbo', 'Valparaíso', 'Metropolitana', "O'Higgins", 'Maule', 'Ñuble', 'Biobío', 'Los Lagos'];
  const plantas = ['Parque Solar Desierto', 'Parque Solar Llano', 'Parque Eólico Costa', 'Solar + BESS Norte', 'Parque Solar Quebrada'];
  const ejecutivos = ['Ejecutivo A', 'Ejecutiva B', 'Ejecutivo C', 'Ejecutiva D'];
  const motivosAdenda = ['Ajuste de volumen contratado', 'Cambio de punto de suministro', 'Actualización de fórmula de indexación', 'Extensión de plazo', 'Incorporación de nueva instalación'];

  // Últimos 12 meses cerrados: dic 2025 a nov 2026
  const meses = ['dic', 'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov'];
  const anioMes = k => (k === 0 ? [2025, 12] : [2026, k]);
  const periodo = k => `${meses[k]} ${anioMes(k)[0]}`;

  // Valores DE EJEMPLO. Reemplazar por los oficiales de Atlas.
  const FACTOR_CO2 = 0.35; // tCO2 por MWh
  const IVA = 0.19;

  const lista = [];
  const usados = new Set();
  for (let i = 1; i <= 150; i++) {
    let nombre;
    do nombre = `${pick(prefijos)} ${pick(nombres)}`; while (usados.has(nombre));
    usados.add(nombre);
    const n3 = dd(i).padStart(3, '0');
    const codigo = 'c-' + n3;
    const base = entre(80, 2400); // MWh/mes aprox
    const precio = entre(78, 98) * 1000; // CLP/MWh del PPA (ejemplo)
    const tarifaRef = Math.round((precio * (1.12 + rnd() * 0.18)) / 1000) * 1000; // CLP/MWh tarifa de referencia sin PPA (ejemplo)

    const consumo = meses.map((m, k) => Math.round(base * (1 + 0.15 * Math.cos((k / 12) * 2 * Math.PI - 0.5)) * (0.92 + rnd() * 0.16)));
    const co2 = consumo.map(v => Math.round(v * FACTOR_CO2));
    const ahorro = consumo.map(v => Math.round((v * (tarifaRef - precio)) / 1000) * 1000);

    // Contratos: 1 o 2 PPA, cada uno con 0 a 2 adendas
    const contratos = [];
    const nPPA = rnd() < 0.8 ? 1 : 2;
    for (let j = 1; j <= nPPA; j++) {
      const ini = entre(2021, 2024), mi = entre(1, 12), plazo = pick([5, 8, 10, 12, 15]);
      const ppa = {
        id: `PPA-${n3}-${j}`, tipo: 'PPA', planta: pick(plantas),
        firma: `${ini}-${dd(mi)}-${dd(entre(1, 28))}`, inicio: `${ini}-${dd(mi)}-01`, termino: `${ini + plazo}-12-31`, plazo,
        mwhAnio: Math.round((base * 12) / nPPA / 10) * 10, modalidad: pick(['Precio fijo', 'Precio indexado', 'Precio fijo con tramo']),
        estado: 'Vigente', adendas: []
      };
      const nAd = entre(0, 2);
      for (let k = 1; k <= nAd; k++) {
        const y = Math.min(2026, ini + k * entre(1, 2));
        ppa.adendas.push({ id: `${ppa.id}-A${k}`, tipo: 'Adenda', numero: k, motivo: pick(motivosAdenda), firma: `${y}-${dd(entre(1, 11))}-${dd(entre(1, 28))}` });
      }
      contratos.push(ppa);
    }

    const alDia = rnd() > 0.35;
    // Facturas mensuales: se emiten el día 5 del mes siguiente, vencen a 30 días
    const facturas = consumo.map((v, k) => {
      const [y, m] = anioMes(k);
      const em = m === 12 ? [y + 1, 1] : [y, m + 1];
      const neto = Math.round((v * precio) / 1000) * 1000;
      return {
        folio: String(100000 + i * 100 + k), periodo: periodo(k), mwh: v,
        emision: `${em[0]}-${dd(em[1])}-05`, vence: `${em[1] === 12 ? em[0] + 1 : em[0]}-${dd(em[1] === 12 ? 1 : em[1] + 1)}-04`,
        neto, total: Math.round(neto * (1 + IVA)), estado: k === 11 && alDia === false ? 'Por pagar' : 'Pagada'
      };
    }).reverse();


    // Certificados I-REC: solo para clientes que los pidieron (condición ajustable)
    const irec = rnd() < 0.4;
    const trimestres = [['T4 2025', [0], '2026-01-30'], ['T1 2026', [1, 2, 3], '2026-04-30'], ['T2 2026', [4, 5, 6], '2026-07-30'], ['T3 2026', [7, 8, 9], '2026-10-30']];
    const certIrec = irec ? trimestres.map(([t, ks, f], k) => ({
      id: `IREC-${n3}-${2025 + (k > 0 ? 1 : 0)}-${k + 1}`, periodo: t, fecha: f,
      mwh: Math.round(ks.reduce((a, x) => a + consumo[x], 0)), planta: contratos[0].planta, estado: 'Redimido'
    })).reverse() : [];

    const slug = nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
    // Historial mensual desde el inicio del primer contrato hasta nov 2026.
    // Los últimos 12 meses coinciden con las series de arriba. Usa su propio generador para no alterar el resto.
    const r2 = (() => { let t = i * 7919 + 17; return () => ((t = (t * 48271) % 2147483647) / 2147483647); })();
    const [yi, mi] = contratos.map(p => p.inicio).sort()[0].split('-').map(Number);
    const historia = [];
    for (let y = yi, m = mi; y < 2026 || (y === 2026 && m <= 11); m === 12 ? (y++, m = 1) : m++) {
      const idx = (y - 2025) * 12 + m - 12; // dic 2025 -> 0 ... nov 2026 -> 11
      const mwh = idx >= 0 ? consumo[idx] : Math.round(base * (0.86 + 0.03 * (y - yi)) * (1 + 0.15 * Math.cos(((m % 12) / 12) * 2 * Math.PI - 0.5)) * (0.92 + r2() * 0.16));
      historia.push({ y, m, mwh, co2: Math.round(mwh * FACTOR_CO2), ahorro: idx >= 0 ? ahorro[idx] : Math.round((mwh * (tarifaRef - precio)) / 1000) * 1000 });
    }
    // Documentos: certificados e informes por trimestre completo, reportes de consumo por mes
    const trims = [];
    historia.forEach(h => { const t = `T${Math.ceil(h.m / 3)} ${h.y}`; const q = trims.find(x => x.t === t); q ? q.n++ : trims.push({ t, n: 1, y: h.y, q: Math.ceil(h.m / 3) }); });
    const pub = (q, dia) => { const mm = q.q * 3 + 1; return mm > 12 ? `${q.y + 1}-01-${dia}` : `${q.y}-${dd(mm)}-${dia}`; };
    const completos = trims.filter(q => q.n === 3);
    const docsH = {
      co2: completos.map(q => ({ nombre: `Certificado CO2 evitado ${q.t}`, periodo: q.t, fecha: pub(q, '20') })).reverse(),
      ahorro: completos.map(q => ({ nombre: `Informe de ahorro ${q.t}`, periodo: q.t, fecha: pub(q, '25') })).reverse(),
      consumo: historia.map(h => ({ nombre: `Reporte de consumo ${meses[h.m % 12]} ${h.y}`, periodo: `${meses[h.m % 12]} ${h.y}`, fecha: h.m === 12 ? `${h.y + 1}-01-10` : `${h.y}-${dd(h.m + 1)}-10` })).reverse()
    };

    lista.push({
      codigo, nombre: `${nombre} ${pick(sociedad)}`, correo: `contacto@${slug}.cl`,
      rut: `${entre(76, 99)}.${entre(100, 999)}.${entre(100, 999)}-${pick('0123456789K')}`,
      region: pick(regiones), ejecutivo: pick(ejecutivos), precio, tarifaRef,
      contratos, consumo, co2, ahorro, facturas, irec, certIrec,
      docs: docsH, historia
    });
  }

  const suma = a => a.reduce((x, y) => x + y, 0);
  const resumen = c => ({
    codigo: c.codigo, nombre: c.nombre, rut: c.rut, region: c.region, ejecutivo: c.ejecutivo,
    mwh: suma(c.consumo), tco2: suma(c.co2), ahorroTotal: suma(c.ahorro),
    nPPA: c.contratos.length, nAdendas: suma(c.contratos.map(p => p.adendas.length)),
    irec: c.irec, mwhIrec: suma(c.certIrec.map(x => x.mwh)),
    porPagar: c.facturas.filter(f => f.estado !== 'Pagada').length,
    montoPorPagar: suma(c.facturas.filter(f => f.estado !== 'Pagada').map(f => f.total))
  });

  window.Fuente = {
    FACTOR_CO2,
    meses,
    periodo: 'los últimos 12 meses',
    clientes: () => lista.map(resumen),
    cliente: codigo => {
      const c = lista.find(x => x.codigo === codigo);
      return c ? { ...c, ...resumen(c) } : null;
    },
    // Cuenta de acceso: correo -> código de cliente. En producción esto vive en el servidor.
    buscarCuenta: correo => lista.find(x => x.correo === correo.toLowerCase())?.codigo || null,
    correoDe: codigo => lista.find(x => x.codigo === codigo)?.correo || '',
    urlDocumento: () => null
  };
}
