import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module.js';
import { FirmaModule } from './firma/firma.module.js';
import { SistemasModule } from './sistemas/sistemas.module.js';
import { LicenciasModule } from './licencias/licencias.module.js';
import { ActivacionModule } from './activacion/activacion.module.js';
import { VersionesModule } from './versiones/versiones.module.js';
import { SaludController } from './salud/salud.controller.js';

@Module({
  imports: [PrismaModule, FirmaModule, SistemasModule, LicenciasModule, ActivacionModule, VersionesModule],
  controllers: [SaludController],
})
export class AppModule {}
