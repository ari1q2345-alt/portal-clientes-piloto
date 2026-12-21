/*
  Capa de datos del portal de clientes (piloto).

  HOY: genera 150 clientes FICTICIOS de forma determinista (siempre los mismos).
  MAÑANA: reemplazar solo las funciones de `Fuente` para leer desde SharePoint
  (Microsoft Graph) con la estructura de carpetas:

    /Clientes/{codigo}_{nombre}/
        PPA/            contratos y anexos (PDF)
        CO2/            certificados de CO2 evitado / I-REC
        Energia/        reportes mensuales de energía (PDF o Excel)
        datos.json      ficha del cliente + series mensuales (opcional, ver README)

  La interfaz (app.js) solo usa:
    Fuente.clientes()            -> lista resumida de clientes
    Fuente.cliente(codigo)       -> ficha completa de un cliente
    Fuente.urlDocumento(doc)     -> enlace al archivo (en SharePoint)
*/
{
  // Generador pseudoaleatorio con semilla, para que los datos de ejemplo no cambien.
  let s = 20261221;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const pick = a => a[Math.floor(rnd() * a.length)];
  const entre = (a, b) => a + Math.floor(rnd() * (b - a + 1));

  const prefijos = ['Agrícola', 'Minera', 'Viña', 'Frutícola', 'Inmobiliaria', 'Hospital', 'Retail', 'Logística', 'Pesquera', 'Industrial', 'Clínica', 'Supermercados', 'Packing', 'Cementos', 'Universidad'];
  const nombres = ['Cerro Alto', 'Río Claro', 'Los Quillayes', 'Pampa Sur', 'Valle Hondo', 'Puerto Lindo', 'Altamira', 'Las Brisas', 'Monte Verde', 'El Roble', 'Tres Lagunas', 'Piedra Azul', 'San Ignacio', 'Costa Austral', 'La Estancia', 'Bosque Nativo', 'Mirador', 'Cumbres', 'Aguas Claras', 'Los Aromos'];
  const sociedad = ['S.A.', 'SpA', 'Ltda.'];
  const regiones = ['Antofagasta', 'Atacama', 'Coquimbo', 'Valparaíso', 'Metropolitana', "O'Higgins", 'Maule', 'Ñuble', 'Biobío', 'Los Lagos'];
  const plantas = ['Parque Solar Desierto', 'Parque Solar Llano', 'Parque Eólico Costa', 'Solar + BESS Norte', 'Parque Solar Quebrada'];
  const ejecutivos = ['Ejecutivo A', 'Ejecutiva B', 'Ejecutivo C', 'Ejecutiva D'];
  // Últimos 12 meses cerrados: dic 2025 a nov 2026
  const meses = ['dic', 'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov'];
  const periodo = k => `${meses[k]} ${k === 0 ? 2025 : 2026}`;

  // Factor de emisión DE EJEMPLO (tCO2/MWh). Reemplazar por el oficial que use Atlas.
  const FACTOR_CO2 = 0.35;

  const lista = [];
  const usados = new Set();
  for (let i = 1; i <= 150; i++) {
    let nombre;
    do nombre = `${pick(prefijos)} ${pick(nombres)}`; while (usados.has(nombre));
    usados.add(nombre);
    const codigo = 'c-' + String(i).padStart(3, '0');
    const nContratos = rnd() < 0.8 ? 1 : 2;
    const base = entre(80, 2400); // MWh/mes aprox
    // 12 meses (dic 2025 a nov 2026), con estacionalidad solar suave
    const energia = meses.map((m, k) => {
      const est = 1 + 0.18 * Math.cos(((k - 0) / 12) * 2 * Math.PI - 0.5);
      return Math.round(base * est * (0.92 + rnd() * 0.16));
    });
    const contratos = Array.from({ length: nContratos }, (_, j) => {
      const inicio = entre(2019, 2025);
      const plazo = pick([5, 8, 10, 12, 15]);
      return {
        id: `PPA-${String(i).padStart(3, '0')}-${j + 1}`,
        planta: pick(plantas),
        inicio: `${inicio}-${String(entre(1, 12)).padStart(2, '0')}-01`,
        termino: `${inicio + plazo}-12-31`,
        plazo,
        mwhAnio: Math.round((base * 12) / nContratos / 10) * 10,
        tipo: pick(['Precio fijo', 'Precio indexado', 'Precio fijo con tramo']),
        estado: 'Vigente'
      };
    });
    const docs = [];
    contratos.forEach(c => {
      docs.push({ cat: 'PPA', nombre: `Contrato ${c.id}.pdf`, periodo: c.inicio.slice(0, 4), fecha: c.inicio });
      if (rnd() < 0.5) docs.push({ cat: 'PPA', nombre: `Anexo 1 ${c.id}.pdf`, periodo: String(+c.inicio.slice(0, 4) + 1), fecha: `${+c.inicio.slice(0, 4) + 1}-06-15` });
    });
    for (let k = 11; k >= 0; k--) {
      docs.push({ cat: 'Energía', nombre: `Reporte energía ${periodo(k)}.pdf`, periodo: periodo(k), fecha: `2026-${String(k + 1).padStart(2, '0')}-10` });
    }
    ['T4 2025', 'T1 2026', 'T2 2026', 'T3 2026'].forEach((t, k) => {
      docs.push({ cat: 'CO2', nombre: `Certificado CO2 evitado ${t}.pdf`, periodo: t, fecha: ['2026-01-20', '2026-04-20', '2026-07-20', '2026-10-20'][k] });
    });
    lista.push({
      codigo,
      nombre: `${nombre} ${pick(sociedad)}`,
      rut: `${entre(76, 99)}.${entre(100, 999)}.${entre(100, 999)}-${pick('0123456789K')}`,
      region: pick(regiones),
      ejecutivo: pick(ejecutivos),
      contratos,
      energia, // MWh por mes, dic 2025..nov 2026
      documentos: docs.sort((a, b) => b.fecha.localeCompare(a.fecha))
    });
  }

  const resumen = c => {
    const mwh = c.energia.reduce((a, b) => a + b, 0);
    return { codigo: c.codigo, nombre: c.nombre, rut: c.rut, region: c.region, mwh, co2: Math.round(mwh * FACTOR_CO2), nDocs: c.documentos.length, nContratos: c.contratos.length };
  };

  window.Fuente = {
    FACTOR_CO2,
    meses,
    periodo: 'los últimos 12 meses',
    origen: 'Datos ficticios generados en el navegador',
    clientes: () => lista.map(resumen),
    cliente: codigo => {
      const c = lista.find(x => x.codigo === codigo);
      return c ? { ...c, ...resumen(c), co2Mes: c.energia.map(m => Math.round(m * FACTOR_CO2)) } : null;
    },
    // En producción: webUrl del archivo en SharePoint (Graph: /drives/{id}/items/{id}).
    urlDocumento: () => null
  };
}
