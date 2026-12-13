// Ejecutar después de npm run build. Sin PostgreSQL ni archivos de clientes.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const directorio = await mkdtemp(join(tmpdir(), 'prueba-versiones-'));
Object.assign(process.env, { DIR_VERSIONES: directorio, DATABASE_URL: 'prueba', ADMIN_TOKEN: randomUUID(), LICENCIAS_CLAVE_PRIVADA: 'prueba' });
const { VersionesAdminController } = await import('../dist/versiones/versiones.controller.js');
const { VersionesService } = await import('../dist/versiones/versiones.service.js');
const { crearPipeValidacion } = await import('../dist/common/validacion.js');
const { swaggerOptions } = await import('../dist/common/swagger.js');
class Prueba {}
// Usamos el almacenamiento real y simulamos solo las consultas a la base.
let temporales;
const servicio = new VersionesService({
  version: {
    findUnique: async () => null,
    create: async ({ data }) => data,
  },
}, {
  async porClave(clave) {
    temporales = await readdir(directorio);
    return { id: 1, clave };
  },
});
Module({ controllers: [VersionesAdminController], providers: [{ provide: VersionesService, useValue: servicio }] })(Prueba);
const app = await NestFactory.create(Prueba, { logger: false, abortOnError: false });
try {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(crearPipeValidacion());
  const doc = SwaggerModule.createDocument(app, new DocumentBuilder().addBearerAuth().build());
  const ruta = '/api/admin/versiones';
  const schema = doc.paths[ruta].post.requestBody.content['multipart/form-data'].schema;
  console.log('Campos:', Object.keys(schema.properties));
  assert.equal(schema.properties.archivo?.format, 'binary');
  assert.ok(schema.required.includes('archivo'));
  assert.equal(schema.properties.notas.format, 'textarea');
  SwaggerModule.setup('docs', app, doc, { swaggerOptions });
  await app.listen(0, '127.0.0.1');
  const init = await fetch((await app.getUrl()) + '/docs/swagger-ui-init.js');
  assert.match(await init.text(), /JsonSchema_string_textarea/);
  const notas = 'Novedades\n\n- Ventas\n- Reportes';
  async function enviar(version) {
    const body = new FormData();
    body.set('archivo', new Blob(['prueba']), 'prueba.zip');
    body.set('sistema', 'Farmacia');
    body.set('version', version);
    body.set('notas', notas.replaceAll('\n', '\r\n'));
    body.set('publicar', 'true');
    body.set('obligatoria', 'false');
    return fetch((await app.getUrl()) + ruta, { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.ADMIN_TOKEN }, body });
  }
  const r = await enviar('2.3.3');
  assert.equal(r.status, 201);
  const datos = await r.json();
  assert.equal(temporales.length, 1, 'El temporal debe estar en DIR_VERSIONES antes del rename');
  assert.equal(datos.archivo, 'farmacia-2.3.3.zip');
  assert.notEqual(temporales[0], datos.archivo);
  assert.equal(await readFile(join(directorio, datos.archivo), 'utf8'), 'prueba');
  assert.equal(datos.version, '2.3.3');
  assert.equal(datos.notas, notas);
  assert.equal(datos.publicada, true);
  assert.equal(datos.obligatoria, false);
  assert.equal((await enviar('incorrecta')).status, 400);
  assert.deepEqual(await readdir(directorio), [datos.archivo]);
  console.log('OK: selector, temporal en el volumen de destino, archivo final, notas y validación.');
} finally {
  await app.close();
  await rm(directorio, { recursive: true, force: true });
}
