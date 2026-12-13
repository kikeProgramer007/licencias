// Ejecutar después de npm run build. Sin conexión a PostgreSQL.
import assert from 'node:assert/strict';
import { VersionesService } from '../dist/versiones/versiones.service.js';

let consultas = 0;
let publicada = true;
const sistema = { id: 1, clave: 'farmacia' };
const servicio = new VersionesService({
  version: {
    findMany: async () => {
      consultas++;
      return publicada ? [{ version: '2.3.3' }, { version: '2.3.10' }] : [];
    },
    findUnique: async () => ({ publicada }),
    update: async ({ data }) => {
      publicada = data.publicada;
      return { sistema };
    },
  },
}, { porClave: async () => sistema });

const ahora = Date.now;
try {
  let tiempo = ahora();
  Date.now = () => tiempo;
  const leer = () => servicio.ultima('farmacia');
  const resultados = await Promise.all(Array.from({ length: 100 }, leer));
  assert.ok(resultados.every(v => v.version === '2.3.10'));
  assert.equal(consultas, 1);
  tiempo += 299_999;
  await leer();
  assert.equal(consultas, 1);
  tiempo++;
  await leer();
  assert.equal(consultas, 2);
  await servicio.editar(1, { publicada: false });
  assert.equal(await leer(), null);
  assert.equal(await leer(), null);
  assert.equal(consultas, 3);
  await servicio.editar(1, { publicada: true });
  assert.equal((await leer()).version, '2.3.10');
  assert.equal(consultas, 4);
  console.log('OK: concurrencia, vencimiento, ocultar y volver a publicar.');
} finally {
  Date.now = ahora;
}
