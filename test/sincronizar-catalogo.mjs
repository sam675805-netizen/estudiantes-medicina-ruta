// Mete textos/es-MX.json dentro de index.html, entre los marcadores del catálogo.
// El archivo es la fuente; el HTML lleva la copia que lee la app cuando no hay servidor.
import { readFileSync, writeFileSync } from 'node:fs';

const RUTA_HTML = new URL('../index.html', import.meta.url);
const RUTA_JSON = new URL('../textos/es-MX.json', import.meta.url);
const INICIO = '/*CATALOGO-INICIO*/';
const FIN = '/*CATALOGO-FIN*/';

const catalogo = JSON.parse(readFileSync(RUTA_JSON, 'utf8'));
let html = readFileSync(RUTA_HTML, 'utf8');

const i = html.indexOf(INICIO);
const f = html.indexOf(FIN);
if (i < 0 || f < i) {
  console.error('No encontré los marcadores del catálogo en index.html');
  process.exit(1);
}
const bloque = `${INICIO}window.TEXTOS=${JSON.stringify(catalogo)};${FIN}`;
const nuevo = html.slice(0, i) + bloque + html.slice(f + FIN.length);
if (nuevo !== html) writeFileSync(RUTA_HTML, nuevo);
console.log(`Catálogo sincronizado: ${Object.keys(catalogo.claves).length} claves.`);
