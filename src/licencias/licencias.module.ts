import { Module } from '@nestjs/common';
import { LicenciasController } from './licencias.controller.js';
import { LicenciasService } from './licencias.service.js';

@Module({ controllers: [LicenciasController], providers: [LicenciasService] })
export class LicenciasModule {}
