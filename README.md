# Portal de clientes (piloto)

Molde base del portal donde cada cliente de Atlas ve su página personal: energía, CO2 evitado, contratos PPA y sus documentos.

## Archivos
- `index.html`: estructura y estilos.
- `app.js`: interfaz (lista interna de clientes, página por cliente, "Cómo funciona"). Solo lee datos a través de `window.Fuente`.
- `datos.js`: capa de datos. Hoy genera 150 clientes ficticios. Es el único archivo que hay que cambiar para conectar SharePoint.

- `img/`: foto de fondo del login (versión escritorio y móvil).
- `acceso.js`: huella (SHA-256) de la clave de demo. El login acepta cualquier correo válido con esa clave. La clave no está en el código. Es solo una cortina para mostrar la maqueta: en un sitio estático no es seguridad real.

Se abre directamente con `index.html` en el navegador (no necesita servidor ni compilación).

## Publicación
El sitio se publica con GitHub Pages desde la rama `main` (carpeta raíz). Cada cambio que se sube a `main` se publica solo en uno o dos minutos.

**Solo datos ficticios.** No subir contratos, consumos ni datos reales de clientes a este repositorio ni a GitHub Pages. Los datos reales quedan para la versión que apruebe TI (Azure + SharePoint de Atlas).

## Contrato de datos (lo que la interfaz espera)
- `Fuente.clientes()` → `[{codigo, nombre, rut, region, mwh, co2, nDocs, nContratos}]`
- `Fuente.cliente(codigo)` → lo anterior + `contratos[]`, `energia[12]` (MWh por mes), `co2Mes[12]`, `documentos[]`
  - contrato: `{id, planta, inicio, termino, plazo, mwhAnio, tipo, estado}`
  - documento: `{cat: 'PPA'|'Energía'|'CO2', nombre, periodo, fecha}`
- `Fuente.urlDocumento(doc)` → enlace al archivo en SharePoint (hoy `null`).

## Estructura de SharePoint propuesta
```
Clientes/
  c-001_Nombre del cliente/
    PPA/        contratos y anexos
    CO2/        certificados de CO2 evitado
    Energia/    reportes mensuales
```
Las cifras mensuales pueden venir de un Excel maestro (una fila por cliente y mes) en vez de leerlas de cada carpeta. Por decidir al ver el SharePoint real.

## Pendiente para pasar a producción
1. Ver el SharePoint real y ajustar `datos.js` (Microsoft Graph o un script que exporte a JSON).
2. Login de clientes y regla "cada cuenta ve un solo código de cliente", aplicada en el servidor, no en el navegador.
3. Factor de CO2 oficial (hoy 0,35 t/MWh de ejemplo).
4. Logo, colores y textos definitivos de Atlas.
