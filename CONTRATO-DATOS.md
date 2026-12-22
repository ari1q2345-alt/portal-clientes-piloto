# Contrato de datos

Lo que la interfaz espera recibir. Si el servidor real cumple esto, las pantallas no se tocan.

## Direcciones
| Pedido | Respuesta | Quién |
|---|---|---|
| `GET /api/sesion` | `{rol, codigo, correo}`, o 204 si nadie ha entrado | todos |
| `POST /api/sesion` `{correo, clave}` | igual; 401 si falla, 429 si hay demasiados intentos | todos |
| `DELETE /api/sesion` | 204 | todos |
| `GET /api/clientes` | lista de resúmenes; 403 para clientes | Atlas |
| `GET /api/clientes/{codigo}` | ficha; 404 si no existe **o no es suya** | Atlas o ese cliente |
| `GET /api/clientes/{codigo}/documentos/{id}` | el archivo; `?descargar=1` lo baja | Atlas o ese cliente |

`rol` es `"atlas"` o `"cliente"`. Sin sesión, todo lo demás responde 401. Con Entra External ID el `POST` desaparece: el botón Ingresar lleva a la página de Microsoft y `GET /api/sesion` informa quién volvió.

## Ficha de un cliente
```json
{
  "codigo": "c-001", "nombre": "…", "correo": "…", "rut": "…", "region": "…", "ejecutivo": "…",
  "precio": 90000, "tarifaRef": 105000, "factorCO2": 0.35,
  "contratos": [{ "id": "PPA-001-1", "planta": "…", "modalidad": "…", "estado": "Vigente", "plazo": 10, "mwhAnio": 12000,
                  "firma": "2024-03-10", "inicio": "2024-04-01", "termino": "2034-12-31",
                  "adendas": [{ "id": "PPA-001-1-A1", "numero": 1, "motivo": "…", "firma": "2025-05-02" }] }],
  "historia": [{ "y": 2026, "m": 11, "mwh": 1000, "co2": 350, "ahorro": 15000000 }],
  "facturas": [{ "id": "FAC-100111", "folio": "100111", "periodo": "nov 2026", "mwh": 1000, "emision": "2026-12-05",
                 "vence": "2027-01-04", "neto": 90000000, "total": 107100000, "estado": "Por pagar" }],
  "irec": true,
  "certIrec": [{ "id": "IREC-001-2026-4", "periodo": "T3 2026", "fecha": "2026-10-30", "mwh": 3000, "planta": "…", "estado": "Redimido" }],
  "docs": { "co2": [{ "id": "CO2-001-T3-2026", "nombre": "…", "periodo": "T3 2026", "fecha": "2026-10-20" }], "consumo": [], "ahorro": [] }
}
```
- Fechas `AAAA-MM-DD`. Montos en pesos, sin formato. `historia` tiene una fila por mes.
- `logo` es opcional: dirección de una imagen servida por el mismo portal, nunca un enlace directo a SharePoint. Si falta, se muestra la foto.
- `certIrec` y `docs` van del más nuevo al más antiguo. `historia` y `facturas` se ordenan solas.
- Las listas pueden venir vacías o faltar: la pantalla muestra "Aún no hay…".
- `estado` de una factura es opcional (`"Pagada"` o `"Por pagar"`). Sin ese dato, el portal no muestra nada sobre pagos, en vez de suponer una deuda.
- Los totales no se envían: los calcula `modelo.js`. La lista de clientes usa `Modelo.resumen(ficha)`.
- Cada `id` es único dentro del cliente y usa solo letras, números, guion y guion bajo. No debe ser la ruta de SharePoint.

## Reglas que el servidor real debe cumplir
1. El código de cliente sale de la cuenta que entró, nunca de lo que pida el navegador.
2. Un documento se entrega solo si está en la ficha de ese cliente.
3. El navegador nunca recibe enlaces directos ni credenciales de SharePoint.
4. Antes de publicar una factura, comparar el RUT del XML con el RUT del cliente de la carpeta. Si no coinciden, no se publica y se avisa a Atlas. Ningún permiso detecta un archivo guardado en la carpeta equivocada.
5. Registrar quién abrió qué documento y cuándo.

## Conectar un origen distinto
`servidor/fuente-demo.js` tiene cuatro funciones: `clientes()`, `cliente(codigo)`, `cuenta(correo)` y `documento(codigo, doc)`. Para SharePoint se escribe otro archivo con las mismas cuatro. Conviene que lea fichas ya preparadas por un proceso programado y no SharePoint en cada visita: es más rápido y el portal sigue funcionando si SharePoint falla.
