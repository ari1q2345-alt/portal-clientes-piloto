/*
  Origen de datos del servidor de prueba: los mismos clientes ficticios de la demo.
  Para usar SharePoint se escribe otro archivo con estas mismas cuatro funciones (ver CONTRATO-DATOS.md).
*/
require('../datos-demo.js');
const D = globalThis.DatosDemo;

// PDF mínimo de una página, para comprobar que los archivos viajan por el servidor.
function pdf(texto) {
  const limpio = texto.normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/[\\()]/g, '\\$&');
  const flujo = `BT /F1 18 Tf 60 760 Td (${limpio}) Tj 0 -30 Td /F1 12 Tf (Documento ficticio del piloto) Tj ET`;
  const partes = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${flujo.length}>>stream\n${flujo}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  let s = '%PDF-1.4\n';
  const pos = partes.map((p, i) => { const o = s.length; s += `${i + 1} 0 obj${p}endobj\n`; return o; });
  const xref = s.length;
  s += `xref\n0 6\n0000000000 65535 f \n${pos.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(s, 'latin1');
}

module.exports = {
  clientes: async () => D.clientes(),
  cliente: async codigo => D.cliente(codigo),
  cuenta: async correo => {
    if (/^[^@\s]+@atlasren\.com$/i.test(correo)) return { rol: 'atlas', codigo: null };
    const codigo = D.buscarCuenta(correo);
    return codigo ? { rol: 'cliente', codigo } : null;
  },
  documento: async (codigo, doc) => ({ tipo: 'application/pdf', contenido: pdf(`${doc.nombre} - ${D.cliente(codigo).nombre}`) })
};
