# Portal de clientes (piloto)

Molde base del portal donde cada cliente de Atlas ve su página personal: energía, CO2 evitado, contratos PPA y sus documentos.

## Archivos
- `index.html`: estructura y estilos.
- `graficos.js`: gráficos SVG propios (barras, curva y mini gráficos), sin librerías.
- `app.js`: interfaz (lista interna de clientes, página por cliente, "Cómo funciona"). Solo lee datos a través de `window.Fuente`.
- `datos.js`: capa de datos. Hoy genera 150 clientes ficticios. Es el único archivo que hay que cambiar para conectar SharePoint.

- `img/`: foto de fondo del login (versión escritorio y móvil).
- `acceso.js`: huella (SHA-256) de la clave de demo.

## Acceso en el piloto
- Correos `@atlasren.com` entran a la vista global (equipo Atlas).
- Correos de clientes (campo `correo` en `datos.js`) entran solo a su propio portal; cualquier otra dirección los devuelve a su inicio.
- Desde la vista Atlas, "Ver como cliente" simula la vista de un cliente, con una barra para volver.
- El login muestra cuentas de prueba. Quitar antes de producción, donde el acceso lo valida el servidor. La clave no está en el código. Es solo una cortina para mostrar la maqueta: en un sitio estático no es seguridad real.

Se abre directamente con `index.html` en el navegador (no necesita servidor ni compilación).

## Publicación
El sitio se publica con GitHub Pages desde la rama `main` (carpeta raíz). Cada cambio que se sube a `main` se publica solo en uno o dos minutos.

**Solo datos ficticios.** No subir contratos, consumos ni datos reales de clientes a este repositorio ni a GitHub Pages. Los datos reales quedan para la versión que apruebe TI (Azure + SharePoint de Atlas).

## Pantallas (cada una con su dirección)
- `#clientes`: vista global con todos los clientes y su resumen.
- `#c-001`: inicio del cliente con sus secciones.
- `#c-001-contratos`: PPA y adendas.
- `#c-001-energia` y sus carpetas `-co2`, `-consumo` y `-ahorro`.
- `#c-001-facturas`: facturas con estado de pago.
- `#c-001-irec`: certificados I-REC. Solo aparece si el cliente los pidió (campo `irec` en los datos).

Cada pantalla tiene su botón "Volver" a la sección anterior, además de las migas de pan.

## Estructura de SharePoint propuesta
```
Clientes/
  c-001_Nombre del cliente/
    Contratos/                 PPA y adendas
    Energia y Finanzas/
      CO2 evitado/
      Consumo de energia/
      Ahorro economico/
    Facturas/
    Certificados I-REC/        solo si el cliente los pidió
```
Las cifras mensuales (consumo, CO2, ahorro, facturas) pueden venir de un Excel maestro. Por decidir al ver el SharePoint real.

## Pendiente para pasar a producción
1. Ver el SharePoint real y ajustar `datos.js` (Microsoft Graph o un script que exporte a JSON).
2. Login de clientes y regla "cada cuenta ve un solo código de cliente", aplicada en el servidor, no en el navegador.
3. Factor de CO2 oficial (hoy 0,35 t/MWh de ejemplo) y método oficial para calcular el ahorro (hoy: precio PPA frente a una tarifa de referencia de ejemplo).
4. Logo, colores y textos definitivos de Atlas.
