// Revisión de la app: puntos concretos, PASA o FALLA en cada uno, código 1 si algo falla.
// Uso: node test/revisar.mjs [ruta-del-proyecto]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { abrirNavegador } from './navegador.mjs';

const raiz = resolve(process.argv[2] || new URL('..', import.meta.url).pathname);
const ruta = (f) => join(raiz, f);
const leer = (f) => readFileSync(ruta(f), 'utf8');

const resultados = [];
const anota = (r) => { resultados.push(r); console.log((r.ok ? 'PASA  ' : 'FALLA ') + r.nombre + (r.detalle ? '  ·  ' + r.detalle : '')); };
const punto = (nombre, fn) => {
  try { anota({ ok: true, nombre, detalle: fn() || '' }); }
  catch (e) { anota({ ok: false, nombre, detalle: e.message }); }
};
const exigir = (cond, msg) => { if (!cond) throw new Error(msg); };
const puntoAsync = async (nombre, fn) => {
  try { anota({ ok: true, nombre, detalle: (await fn()) || '' }); }
  catch (e) { anota({ ok: false, nombre, detalle: e.message }); }
};

punto('0. La máquina tiene lo que la revisión necesita', () => {
  const faltan = [];
  if (!existsSync('/usr/bin/google-chrome') && !process.env.CHROME_BIN) faltan.push('Chrome o Chromium (define CHROME_BIN si está en otra ruta)');
  const py = spawnSync('python3', ['--version'], { encoding: 'utf8' });
  if (py.status !== 0) faltan.push('python3 (para servir la app)');
  if (Number(process.versions.node.split('.')[0]) < 18) faltan.push('Node 18 o más nuevo');
  exigir(faltan.length === 0, 'falta: ' + faltan.join(', '));
  return 'node ' + process.version + ', python3 y Chrome';
});

let html = '';
punto('1. index.html existe y pesa más de 1 MB', () => {
  exigir(existsSync(ruta('index.html')), 'no existe index.html');
  html = leer('index.html');
  exigir(html.length > 1_000_000, 'pesa ' + html.length + ' bytes');
  return (html.length / 1e6).toFixed(2) + ' MB';
});

punto('2. El código no tiene errores de sintaxis', () => {
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  exigir(scripts.length >= 2, 'esperaba al menos dos bloques de script');
  scripts.forEach((s, i) => {
    const tmp = join('/tmp', 'revision-script-' + i + '.js');
    writeFileSync(tmp, s);
    const r = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
    exigir(r.status === 0, 'bloque ' + (i + 1) + ': ' + (r.stderr || '').split('\n').slice(0, 3).join(' '));
  });
  return scripts.length + ' bloques';
});

let catalogo = null;
punto('3. El catálogo de textos es JSON válido y sin claves vacías', () => {
  catalogo = JSON.parse(leer('textos/es-MX.json'));
  const claves = Object.entries(catalogo.claves || {});
  exigir(claves.length > 20, 'solo ' + claves.length + ' claves');
  const vacias = claves.filter(([, v]) => typeof v !== 'string' || !v.trim());
  exigir(vacias.length === 0, 'vacías: ' + vacias.map(([k]) => k).join(', '));
  return claves.length + ' claves';
});

punto('4. El catálogo dentro de la app es idéntico al archivo', () => {
  const m = html.match(/\/\*CATALOGO-INICIO\*\/window\.TEXTOS=([\s\S]*?);\/\*CATALOGO-FIN\*\//);
  exigir(m, 'no encontré el catálogo embebido');
  const embebido = JSON.parse(m[1]);
  exigir(JSON.stringify(embebido) === JSON.stringify(catalogo), 'la copia de la app no coincide con textos/es-MX.json; corre node test/sincronizar-catalogo.mjs');
  return 'sincronizado';
});

punto('5. Cada clave del catálogo se usa en el código', () => {
  const sinUso = [];
  for (const k of Object.keys(catalogo.claves)) {
    if (k.startsWith('nav.')) continue; // se usan como T('nav.'+pestaña)
    if (!html.includes("T('" + k + "'") && !html.includes('data-texto="' + k + '"')) sinUso.push(k);
  }
  exigir(sinUso.length === 0, 'sin usar: ' + sinUso.join(', '));
  return 'todas en uso';
});

punto('6. Las pestañas se pintan desde el catálogo', () => {
  exigir(!html.includes("document.getElementById('nav').innerHTML=["), 'el nav se pinta con una lista de textos escrita en el código');
  exigir(html.includes('PESTANAS.map'), 'no encontré el pintado desde PESTANAS');
  const m = html.match(/const PESTANAS=\[([^\]]+)\]/);
  exigir(m, 'no encontré PESTANAS');
  const pestañas = m[1].split(',').map((x) => x.trim().replace(/^'|'$/g, ''));
  exigir(pestañas.length === 19, 'son ' + pestañas.length + ', esperaba 19');
  const faltan = pestañas.filter((p) => !catalogo.claves['nav.' + p]);
  exigir(faltan.length === 0, 'sin texto en el catálogo: ' + faltan.join(', '));
  return pestañas.length + ' pestañas';
});

punto('7. La app no escribe el expediente en el navegador', () => {
  const escrituras = (html.match(/localStorage\.setItem/g) || []).length;
  exigir(escrituras === 0, escrituras + ' escrituras a localStorage');
  return 'cero escrituras';
});

punto('8. La única lectura del navegador es la importación del progreso viejo', () => {
  const lecturas = (html.match(/localStorage\.getItem/g) || []).length;
  exigir(lecturas === 1, lecturas + ' lecturas; solo se permite la de importarProgresoViejo');
  const i = html.indexOf('localStorage.getItem');
  const contexto = html.slice(Math.max(0, i - 400), i + 100);
  exigir(contexto.includes('function progresoViejoEnNavegador'), 'la lectura no está en la importación');
  return 'una, en la importación';
});

punto('9. El pie ya no dice que los datos viven en el navegador', () => {
  exigir(!/datos solo en este navegador/i.test(html), 'sigue el aviso viejo');
  exigir(/no en el navegador/i.test(html), 'no aparece el aviso nuevo');
  return 'aviso correcto';
});

punto('10. El almacén en carpeta existe y es la fuente de verdad', () => {
  for (const pieza of ['ARCHIVO_DATOS', 'function escribirDatos(', 'function elegirCarpeta(', 'function usarCarpeta(', 'function iniciarAlmacen(']) {
    exigir(html.includes(pieza), 'falta ' + pieza);
  }
  exigir(/escribirDatos\(raw\)/.test(html), 'las escrituras no pasan por escribirDatos');
  return 'carpeta primero';
});

punto('11. Sin fechas en formato gringo en los textos de la app', () => {
  const malas = [];
  for (const [k, v] of Object.entries(catalogo.claves)) {
    if (/\b\d{1,2}\/\d{1,2}\/\d{4}\b/.test(v)) malas.push(k + ': ' + v);
  }
  exigir(malas.length === 0, malas.join(' | '));
  return 'ninguna';
});

let datos = null;
punto('12. El banco tiene 231 preguntas', () => {
  const i = html.indexOf('const DATA=');
  exigir(i > 0, 'no encontré DATA');
  let j = html.indexOf('{', i), prof = 0, k = j, enCadena = false, esc = false;
  for (; k < html.length; k++) {
    const c = html[k];
    if (enCadena) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') enCadena = false; }
    else if (c === '"') enCadena = true;
    else if (c === '{') prof++;
    else if (c === '}') { prof--; if (prof === 0) break; }
  }
  datos = JSON.parse(html.slice(j, k + 1));
  exigir(Array.isArray(datos.questions), 'sin preguntas');
  exigir(datos.questions.length === 231, 'tiene ' + datos.questions.length);
  return datos.questions.length + ' preguntas';
});

punto('13. Cada pregunta trae fuente y explicación de cada opción', () => {
  const malas = datos.questions.filter((q) => !q.source || !Array.isArray(q.why) || q.why.length !== q.options.length || q.why.some((w) => !w || !w.trim()));
  exigir(malas.length === 0, malas.length + ' sin fuente o sin explicación por opción: ' + malas.slice(0, 3).map((q) => q.id).join(', '));
  return 'todas con fuente y ' + datos.questions[0].options.length + ' explicaciones';
});

punto('14. Cada pregunta tiene una sola respuesta correcta válida', () => {
  const malas = datos.questions.filter((q) => !Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length);
  exigir(malas.length === 0, malas.length + ' con índice de respuesta inválido');
  return 'todas';
});

let manifiesto = null;
punto('15. El manifiesto permite instalar la app', () => {
  manifiesto = JSON.parse(leer('manifest.webmanifest'));
  for (const campo of ['name', 'short_name', 'start_url', 'display', 'icons']) exigir(manifiesto[campo], 'falta ' + campo);
  exigir(manifiesto.display === 'standalone', 'display=' + manifiesto.display);
  const tamaños = manifiesto.icons.map((i) => i.sizes);
  exigir(tamaños.includes('192x192') && tamaños.includes('512x512'), 'faltan iconos 192 y 512');
  manifiesto.icons.forEach((i) => exigir(existsSync(ruta(i.src.replace('./', ''))), 'no existe ' + i.src));
  return 'standalone con 2 iconos';
});

punto('16. El service worker guarda la app para usarla sin conexión', () => {
  const sw = leer('sw.js');
  for (const pieza of ['install', 'activate', 'fetch', 'index.html', 'caches.open']) exigir(sw.includes(pieza), 'falta ' + pieza);
  exigir(html.includes("navigator.serviceWorker.register('./sw.js')"), 'la app no registra el service worker');
  return 'registrado';
});

punto('17. No hay llaves ni tokens dentro de la app', () => {
  const patrones = [/sk-[A-Za-z0-9]{20,}/, /ghp_[A-Za-z0-9]{20,}/, /AIza[0-9A-Za-z_-]{30,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/];
  const hallados = patrones.filter((p) => p.test(html));
  exigir(hallados.length === 0, 'encontré ' + hallados.length + ' patrón(es) de llave');
  return 'ninguna';
});

punto('18. Las fechas del ENARM 2026 están dentro de la app, con su fuente', () => {
  exigir(html.includes('28, 29 y 30 de septiembre de 2026'), 'no aparece la fecha del examen');
  exigir(/cifrhs\.salud\.gob\.mx\/site1\/enarm\/2026/.test(html), 'no hay enlace a la convocatoria 2026');
  exigir(html.includes("T('enarm.fechas')"), 'la fecha no sale del catálogo');
  return 'fecha y enlace';
});

punto('19. La app declara versión y fecha en la cabecera', () => {
  const v = catalogo.claves['app.eyebrow'];
  exigir(/v3\.1\d\d/.test(v), 'sin versión: ' + v);
  exigir(/22 dic 2026/.test(v), 'sin fecha: ' + v);
  return v;
});

// ---------- dinámicos ----------
const PUERTO = 8099 + (process.pid % 300);
const servidor = spawn('python3', ['-m', 'http.server', String(PUERTO), '--directory', raiz], { detached: true, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
let navegador = null;
const base = 'http://127.0.0.1:' + PUERTO + '/index.html';

try {
  navegador = await abrirNavegador({ puerto: PUERTO + 400 });

  await puntoAsync('20. Abre sin errores de consola', async () => {
    await navegador.ir(base + '?prueba=1');
    await navegador.evaluar('document.title');
    exigir(navegador.errores.length === 0, navegador.errores.slice(0, 2).join(' | '));
    return 'consola limpia';
  });

  await puntoAsync('21. Sin carpeta no guarda nada y pide la carpeta', async () => {
    const vista = await navegador.evaluar("document.getElementById('view').innerText");
    exigir(/Elige la carpeta/.test(vista), 'no aparece la pantalla de carpeta');
    const guardado = await navegador.evaluar('localStorage.length + sessionStorage.length');
    exigir(guardado === 0, 'hay ' + guardado + ' entradas en el navegador');
    return 'sin escrituras en el navegador';
  });

  await puntoAsync('22. Con carpeta, el expediente sobrevive a recargar y a limpiar el navegador', async () => {
    await navegador.evaluar('window.__usarCarpetaPrueba()');
    await navegador.esperar("document.getElementById('nav').children.length===19");
    await navegador.evaluar("state.level='Internado'; save(); 1");
    await new Promise((r) => setTimeout(r, 600));
    await navegador.ir(base + '?prueba=1&r=2');
    await navegador.evaluar('window.__usarCarpetaPrueba()');
    await navegador.esperar("state && state.level==='Internado'");
    const trasRecargar = await navegador.evaluar('state.level');
    exigir(trasRecargar === 'Internado', 'tras recargar el nivel es ' + trasRecargar);
    await navegador.evaluar('localStorage.clear(); sessionStorage.clear(); 1');
    await navegador.ir(base + '?prueba=1&r=3');
    await navegador.evaluar('window.__usarCarpetaPrueba()');
    await navegador.esperar("state && state.level==='Internado'");
    const trasLimpiar = await navegador.evaluar('state.level');
    exigir(trasLimpiar === 'Internado', 'tras limpiar el navegador el nivel es ' + trasLimpiar);
    return 'vive en la carpeta';
  });

  await puntoAsync('23. Las 19 pestañas pintan sin error', async () => {
    const malas = [];
    for (const t of ['Hoy','Ruta','Resumen','ENARM','Practicar','Errores','Cobertura','Tarjetas','PDF','Pizarra','Mi contenido','Recursos','Métodos','Asistente','IA','Mis páginas','Mis exámenes','Guía para la IA','Respaldo']) {
      await navegador.evaluar('go(' + JSON.stringify(t) + '); 1');
      const texto = await navegador.evaluar("document.getElementById('view').innerText.trim().length");
      if (texto < 20) malas.push(t + ' (' + texto + ')');
    }
    exigir(malas.length === 0, 'vacías: ' + malas.join(', '));
    exigir(navegador.errores.length === 0, navegador.errores.slice(0, 2).join(' | '));
    return '19 de 19';
  });

  await puntoAsync('24. La práctica corre, califica y cita la fuente', async () => {
    await navegador.evaluar("go('Practicar'); 1");
    await navegador.evaluar("[...document.querySelectorAll('#view button')].find(b=>b.textContent.includes('Práctica con corrección')).click(); 1");
    await navegador.esperar("document.querySelectorAll('#view button').length>3");
    const opciones = await navegador.evaluar("[...document.querySelectorAll('#view button')].filter(b=>/^[A-D] · /.test(b.textContent)).length");
    exigir(opciones === 4, 'la pregunta no trae 4 opciones (' + opciones + ')');
    await navegador.evaluar("[...document.querySelectorAll('#view button')].find(b=>/^A · /.test(b.textContent)).click(); 1");
    await navegador.esperar("/Correcta|Incorrecta/.test(document.getElementById('view').innerText)");
    const texto = await navegador.evaluar("document.getElementById('view').innerText");
    exigir(/Correcta|Incorrecta/.test(texto), 'no calificó');
    exigir(/openstax|OpenStax|pmc\.ncbi|who\.int|cifrhs/i.test(texto), 'no muestra la fuente citada');
    return 'calificó con fuente';
  });
} finally {
  if (navegador) await navegador.cerrar();
  try { process.kill(-servidor.pid); } catch {}
}

// ---------- resultado ----------
const fallas = resultados.filter((r) => !r.ok).length;
console.log('');
console.log((resultados.length - fallas) + '/' + resultados.length + ' puntos. ' + (fallas ? fallas + ' FALLA(N)' : 'Todo pasa.'));
process.exit(fallas ? 1 : 0);
