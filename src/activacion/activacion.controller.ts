import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AdminGuard } from '../common/admin.guard.js';
import { LimiteIntentos } from '../common/limite.js';
import { ipDe } from '../common/url.js';
import { FirmaService } from '../firma/firma.service.js';
import { ActivacionService } from './activacion.service.js';
import { activacionManualSchema, activarSchema, type ActivacionManualDto, type ActivarDto } from './activacion.schemas.js';

// Lo que usa cada sistema instalado (público).
@ApiTags('Sistemas instalados')
@Controller('v1')
export class ActivacionPublicaController {
  private readonly limite = new LimiteIntentos(10, 15 * 60_000);

  constructor(
    private readonly activacion: ActivacionService,
    private readonly firma: FirmaService,
  ) {}

  @ApiOperation({ summary: 'Activar un serial en esta PC (lo llama el sistema instalado una sola vez)' })
  @Post('activar')
  @HttpCode(200)
  async activar(@Body({ schema: activarSchema }) dto: ActivarDto, @Req() req: Request) {
    const ip = ipDe(req);
    this.limite.verificar(ip);
    try {
      const r = await this.activacion.activar({ ...dto, ip, origen: 'en_linea' });
      this.limite.registrarExito(ip);
      return r;
    } catch (error) {
      this.limite.registrarFallo(ip);
      throw error;
    }
  }

  @ApiOperation({ summary: 'Clave pública para verificar certificados (se copia a cada sistema)' })
  @Get('clave-publica')
  clavePublica() {
    return { clavePublica: this.firma.clavePublica() };
  }
}

// Administración (token de administrador).
@ApiTags('Administración: activaciones')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/activaciones')
export class ActivacionAdminController {
  constructor(private readonly activacion: ActivacionService) {}

  @ApiOperation({ summary: 'Plan B: generar la activación con el código de equipo que mandó el cliente' })
  @Post('manual')
  @HttpCode(200)
  manual(@Body({ schema: activacionManualSchema }) dto: ActivacionManualDto, @Req() req: Request) {
    return this.activacion.activar({ ...dto, sistema: null, instalacion: '', version: '', ip: ipDe(req), origen: 'manual' });
  }

  @ApiOperation({ summary: 'Liberar una activación (el cliente cambió de PC)' })
  @Post(':id/liberar')
  @HttpCode(200)
  liberar(@Param('id', ParseIntPipe) id: number) {
    return this.activacion.liberar(id);
  }
}
