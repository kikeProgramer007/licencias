import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../common/admin.guard.js';
import { SistemasService } from './sistemas.service.js';
import { crearSistemaSchema, editarSistemaSchema, type CrearSistemaDto, type EditarSistemaDto } from './sistemas.schemas.js';

@ApiTags('Administración: sistemas')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/sistemas')
export class SistemasController {
  constructor(private readonly sistemas: SistemasService) {}

  @ApiOperation({ summary: 'Registrar un sistema que se vende (clave, nombre y prefijo de sus seriales)' })
  @Post()
  crear(@Body({ schema: crearSistemaSchema }) dto: CrearSistemaDto) {
    return this.sistemas.crear(dto);
  }

  @ApiOperation({ summary: 'Listar sistemas (con cuántas licencias y versiones tiene cada uno)' })
  @Get()
  listar() {
    return this.sistemas.listar();
  }

  @ApiOperation({ summary: 'Editar nombre o descripción, o desactivar (activo: false)' })
  @Patch(':id')
  editar(@Param('id', ParseIntPipe) id: number, @Body({ schema: editarSistemaSchema }) dto: EditarSistemaDto) {
    return this.sistemas.editar(id, dto);
  }
}
