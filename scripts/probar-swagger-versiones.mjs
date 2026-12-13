// Ejecutar después de npm run build. Sin PostgreSQL ni archivos de clientes.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

Object.assign(process.env, { DATABASE_URL: 'prueba', ADMIN_TOKEN: randomUUID(), LICENCIAS_CLAVE_PRIVADA: 'prueba' });
const { VersionesAdminController } = await import('../dist/versiones/versiones.controller.js');
const { VersionesService } = await import('../dist/versiones/versiones.service.js');
const { crearPipeValidacion } = await import('../dist/common/validacion.js');
const { swaggerOptions } = await import('../dist/common/swagger.js');
class Prueba {}
const servicio = {
  async subir(archivo, datos) {
    try {
      return { contenido: await readFile(archivo.path, 'utf8'), ...datos };
    } finally {
      await rm(archivo.path, { force: true });
    }
  },
};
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
  assert.deepEqual(await r.json(), { contenido: 'prueba', sistema: 'farmacia', version: '2.3.3', notas, publicar: true, obligatoria: false });
  assert.equal((await enviar('incorrecta')).status, 400);
  console.log('OK: selector, archivo, notas multilínea y validación.');
} finally {
  await app.close();
}
