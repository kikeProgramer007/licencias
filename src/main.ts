import 'dotenv/config';
import { swaggerOptions } from './common/swagger.js';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { config } from './config.js';
import { crearPipeValidacion } from './common/validacion.js';

async function bootstrap() {
  const c = config(); // valida el .env antes de arrancar
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Detrás de Nginx/Traefik (VPS): la IP real del cliente llega en X-Forwarded-For.
  if (c.trustProxy) app.set('trust proxy', 1);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(crearPipeValidacion());
  app.enableShutdownHooks();

  // Panel de administración: /docs (Swagger). Pulsa "Authorize" y pega el ADMIN_TOKEN.
  if (c.swagger) {
    const doc = new DocumentBuilder()
      .setTitle('Licencias - Bitsys')
      .setDescription(
        'Licencias, versiones y descargas de todos los sistemas.\n\n' +
          '1. **Sistemas**: registra cada producto (clave, nombre y prefijo de serial).\n' +
          '2. **Licencias**: una por empresa cliente; genera el serial.\n' +
          '3. **Versiones**: sube y publica los instaladores.\n\n' +
          '- **Sistemas instalados**: rutas públicas que usa cada instalación.\n' +
          '- **Administración**: pulsa **Authorize** y pega tu `ADMIN_TOKEN`.',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, doc), {
      customSiteTitle: 'Licencias - Bitsys',
      swaggerOptions,
    });
  }

  await app.listen(c.puerto, '0.0.0.0');
  console.log(`Servicio de licencias en el puerto ${c.puerto}${c.swagger ? ` (panel: /docs)` : ''}`);
}
await bootstrap();
