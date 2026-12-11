import { Module } from '@nestjs/common';
import { ActivacionAdminController, ActivacionPublicaController } from './activacion.controller.js';
import { ActivacionService } from './activacion.service.js';

@Module({ controllers: [ActivacionPublicaController, ActivacionAdminController], providers: [ActivacionService] })
export class ActivacionModule {}
