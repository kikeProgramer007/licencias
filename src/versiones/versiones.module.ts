import { Module } from '@nestjs/common';
import { VersionesAdminController, VersionesPublicasController } from './versiones.controller.js';
import { VersionesService } from './versiones.service.js';

@Module({ controllers: [VersionesPublicasController, VersionesAdminController], providers: [VersionesService] })
export class VersionesModule {}
