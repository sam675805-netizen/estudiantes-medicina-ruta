// Autoprueba de la revisión: rompe una regla a propósito en una copia y exige
// que la revisión marque FALLA en ese punto y salga con código 1.
// Uso: node test/autoprueba.mjs
import { cpSync, readFileSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const raiz = new URL('..', import.meta.url).pathname;
const casos = [
  {
    nombre: 'el expediente vuelve al navegador',
    romper: (dir) => {
      const p = join(dir, 'index.html');
      let h = readFileSync(p, 'utf8');
      const antes = h;
      h = h.replace("let raw=JSON.stringify(state);escribirDatos(raw);", "let raw=JSON.stringify(state);localStorage.setItem(KEY,raw);");
      if (h === antes) throw new Error('no pude aplicar la rotura');
      writeFileSync(p, h);
    },
    punto: '7. La app no escribe el expediente en el navegador',
  },
  {
    nombre: 'una pregunta se queda sin fuente',
    romper: (dir) => {
      const p = join(dir, 'index.html');
      let h = readFileSync(p, 'utf8');
      const antes = h;
      h = h.replace('"source": "pcos"', '"source": ""');
      if (h === antes) throw new Error('no pude aplicar la rotura');
      writeFileSync(p, h);
    },
    punto: '13. Cada pregunta trae fuente y explicación de cada opción',
  },
  {
    nombre: 'el catálogo se desincroniza del archivo',
    romper: (dir) => {
      const p = join(dir, 'textos/es-MX.json');
      const c = JSON.parse(readFileSync(p, 'utf8'));
      c.claves['nav.Hoy'] = 'Hoy cambiado sin tocar la app';
      writeFileSync(p, JSON.stringify(c));
    },
    punto: '4. El catálogo dentro de la app es idéntico al archivo',
  },
];

let fallas = 0;
for (const caso of casos) {
  const dir = mkdtempSync(join(tmpdir(), 'autoprueba-'));
  try {
    cpSync(raiz, dir, { recursive: true });
    caso.romper(dir);
    const r = spawnSync(process.execPath, [join(dir, 'test/revisar.mjs'), dir], { encoding: 'utf8', timeout: 180000 });
    const salida = (r.stdout || '') + (r.stderr || '');
    const linea = salida.split('\n').find((l) => l.startsWith('FALLA ' + caso.punto));
    const ok = r.status === 1 && !!linea;
    console.log((ok ? 'PASA  ' : 'FALLA ') + 'autoprueba: ' + caso.nombre + ' -> código ' + r.status + (linea ? ' · ' + linea.trim() : ' · no marcó el punto'));
    if (!ok) fallas++;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
console.log('');
console.log(fallas ? fallas + ' autoprueba(s) fallaron' : 'La revisión detecta las roturas y sale con 1.');
process.exit(fallas ? 1 : 0);
