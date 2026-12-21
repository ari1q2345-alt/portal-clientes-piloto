# Portal de clientes (piloto)

Molde base del portal donde cada cliente de Atlas ve su página personal: energía, CO2 evitado, contratos PPA y sus documentos.

## Archivos
- `index.html`: estructura y estilos.
- `app.js`: interfaz. Solo lee datos a través de `window.Fuente`.
- `graficos.js`: gráficos SVG propios, sin librerías.
- `config.js`: elige de dónde vienen los datos (demo o servidor).
- `datos.js`: capa de datos (`window.Fuente`), con sus dos versiones: demo en el navegador y servidor.
- `modelo.js`: cálculo de totales, compartido por el navegador y el servidor.
- `datos-demo.js`: genera los 150 clientes ficticios. No va a producción.
- `acceso.js`: huella (SHA-256) de la clave de la demo. No va a producción.
- `servidor/`: servidor de prueba que entrega a cada cuenta solo lo suyo.
- `pruebas/`: pruebas de que un cliente no puede ver datos de otro.
- `CONTRATO-DATOS.md`: formato exacto que debe entregar el servidor real.

## Dos formas de abrirlo
**Demo** (como en GitHub Pages): abrir `index.html`. No necesita servidor ni compilación. El acceso es solo una cortina.

**Con servidor de prueba** (Node 18 o superior, sin instalar nada más):
```
PORTAL_CLAVE=una-clave node servidor/servidor.js
```
Abrir http://127.0.0.1:8080 y entrar con el correo de un cliente ficticio o con `atlas@atlasren.com`. Las pantallas son las mismas, pero los datos, el permiso y los PDF los entrega el servidor. Solo escucha en el propio computador; no es para publicar.

Pruebas: `node --test pruebas/*.test.js`

## Acceso
- Correos `@atlasren.com` entran a la vista global. Correos de clientes entran solo a su portal. Cualquier otro no entra.
- "Ver como cliente" solo cambia lo que ve alguien de Atlas; no cambia permisos.
- En la demo todo ocurre en el navegador, así que **no protege datos reales**. Con servidor, cada pedido se revisa ahí: pedir la ficha o un documento ajeno responde igual que si no existiera.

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
1. Ver el SharePoint real y escribir el proceso que lo lee y arma las fichas de `CONTRATO-DATOS.md`.
2. Publicar el servidor en Azure y reemplazar el login de prueba por Microsoft Entra External ID.
3. Factor de CO2 oficial (hoy 0,35 t/MWh de ejemplo) y método oficial para calcular el ahorro.
4. Poner `datosFicticios: false` en `config.js` y cambiar el pie de página y la nota del login en `index.html`.
5. Logo, colores y textos definitivos de Atlas.
