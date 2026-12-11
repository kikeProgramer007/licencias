import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service.js';

const INICIO = Date.now();

/** GET /api/salud — para Docker y monitores: el servicio y la base responden. */
@ApiTags('Salud')
@Controller('salud')
export class SaludController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async revisar() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException({ estado: 'error', baseDeDatos: 'sin respuesta' });
    }
    return { estado: 'ok', baseDeDatos: 'ok', activoDesdeSegundos: Math.round((Date.now() - INICIO) / 1000) };
  }
}
