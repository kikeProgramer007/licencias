import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../common/admin.guard.js';
import { LicenciasService } from './licencias.service.js';
import {
  crearLicenciaSchema,
  editarLicenciaSchema,
  listarLicenciasSchema,
  type CrearLicenciaDto,
  type EditarLicenciaDto,
  type ListarLicenciasDto,
} from './licencias.schemas.js';

@ApiTags('Administración: licencias')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/licencias')
export class LicenciasController {
  constructor(private readonly licencias: LicenciasService) {}

  @ApiOperation({ summary: 'Crear una licencia para una empresa (genera el serial con el prefijo del sistema)' })
  @Post()
  crear(@Body({ schema: crearLicenciaSchema }) dto: CrearLicenciaDto) {
    return this.licencias.crear(dto);
  }

  @ApiOperation({ summary: 'Listar licencias (filtrar por sistema; buscar por empresa, serial, contacto o teléfono)' })
  @Get()
  listar(@Query({ schema: listarLicenciasSchema }) filtros: ListarLicenciasDto) {
    return this.licencias.listar(filtros);
  }

  @ApiOperation({ summary: 'Ver una licencia con todas sus activaciones' })
  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.licencias.obtener(id);
  }

  @ApiOperation({ summary: 'Editar datos, cambiar el máximo de PCs o revocar (estado: "revocada")' })
  @Patch(':id')
  editar(@Param('id', ParseIntPipe) id: number, @Body({ schema: editarLicenciaSchema }) dto: EditarLicenciaDto) {
    return this.licencias.editar(id, dto);
  }
}
