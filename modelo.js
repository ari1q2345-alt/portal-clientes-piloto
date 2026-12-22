/*
  Reglas de cálculo comunes al navegador y al servidor, para que una cifra se calcule en un solo lugar.
  completar(ficha) acepta fichas con partes vacías (cliente nuevo, sin facturas, etc.) y agrega los totales.
*/
{
  const suma = a => a.reduce((x, y) => x + (y || 0), 0);

  function completar(f) {
    const c = {
      ...f,
      contratos: (f.contratos || []).map(p => ({ ...p, adendas: p.adendas || [] })),
      historia: [...(f.historia || [])].sort((a, b) => a.y - b.y || a.m - b.m), // de más antiguo a más nuevo
      facturas: [...(f.facturas || [])].sort((a, b) => b.emision.localeCompare(a.emision)), // de más nueva a más antigua
      certIrec: f.certIrec || [],
      docs: { co2: [], consumo: [], ahorro: [], ...f.docs }
    };
    const ult12 = c.historia.slice(-12);
    // Una factura sin estado no se cuenta como deuda: solo significa que no hay dato de cobranza.
    const porPagar = c.facturas.filter(x => x.estado === 'Por pagar');
    return {
      ...c, irec: !!f.irec,
      mwh: suma(ult12.map(r => r.mwh)), tco2: suma(ult12.map(r => r.co2)), ahorroTotal: suma(ult12.map(r => r.ahorro)),
      nPPA: c.contratos.length, nAdendas: suma(c.contratos.map(p => p.adendas.length)),
      mwhIrec: suma(c.certIrec.map(x => x.mwh)),
      conEstadoPago: c.facturas.some(x => x.estado),
      porPagar: porPagar.length, montoPorPagar: suma(porPagar.map(x => x.total))
    };
  }

  const CAMPOS_RESUMEN = ['codigo', 'nombre', 'rut', 'region', 'ejecutivo', 'mwh', 'tco2', 'ahorroTotal', 'nPPA', 'nAdendas', 'irec', 'mwhIrec', 'conEstadoPago', 'porPagar', 'montoPorPagar'];
  const resumen = f => { const c = completar(f); return Object.fromEntries(CAMPOS_RESUMEN.map(k => [k, c[k]])); };

  // Todos los ids de documentos de una ficha: el servidor solo entrega archivos que estén en esta lista.
  function documentos(f) {
    const c = completar(f);
    return [
      ...c.contratos.flatMap(p => [{ id: p.id, nombre: `Contrato ${p.id}` }, ...p.adendas.map(a => ({ id: a.id, nombre: `Adenda ${a.numero} ${p.id}` }))]),
      ...c.facturas.map(x => ({ id: x.id, nombre: `Factura ${x.folio}` })),
      ...c.certIrec.map(x => ({ id: x.id, nombre: `Certificado ${x.id}` })),
      ...Object.values(c.docs).flat().map(d => ({ id: d.id, nombre: d.nombre }))
    ];
  }

  globalThis.Modelo = { completar, resumen, documentos };
}
