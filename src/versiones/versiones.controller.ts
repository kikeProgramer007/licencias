import { rm } from 'node:fs/promises';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { diskStorage } from 'multer';
import { AdminGuard } from '../common/admin.guard.js';
import { urlBase } from '../common/url.js';
import { config } from '../config.js';
import { compararVersiones } from '../firma/formatos.js';
import { VersionesService } from './versiones.service.js';
import {
  editarVersionSchema,
  listarVersionesSchema,
  subirVersionSchema,
  ultimaVersionSchema,
  type EditarVersionDto,
  type ListarVersionesDto,
  type UltimaVersionDto,
} from './versiones.schemas.js';

// Lo que usa cada sistema instalado (público).
@ApiTags('Sistemas instalados')
@Controller('v1')
export class VersionesPublicasController {
  constructor(private readonly versiones: VersionesService) {}

  @ApiOperation({ summary: 'Última versión publicada de un sistema (y si hay una más nueva que la instalada)' })
  @Get('versiones/ultima')
  async ultima(@Query({ schema: ultimaVersionSchema }) q: UltimaVersionDto, @Req() req: Request) {
    const v = await this.versiones.ultima(q.sistema);
    if (!v) return { version: null, hayNueva: false };
    return {
      version: v.version,
      notas: v.notas,
      obligatoria: v.obligatoria,
      publicadaEn: v.publicadaEn,
      tamano: v.tamano,
      sha256: v.sha256,
      descarga: `${urlBase(req)}/api/v1/descargas/${q.sistema}/${v.version}`,
      hayNueva: q.actual ? compararVersiones(v.version, q.actual) > 0 : true,
    };
  }

  @ApiOperation({ summary: 'Descargar el instalador de una versión publicada' })
  @Get('descargas/:sistema/:version')
  async descargar(@Param('sistema') sistema: string, @Param('version') version: string, @Res() res: Response) {
    const { ruta, nombre } = await this.versiones.paraDescargar(sistema, version);
    res.download(ruta, nombre);
  }
}

// Administración (token de administrador).
@ApiTags('Administración: versiones')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/versiones')
export class VersionesAdminController {
  constructor(private readonly versiones: VersionesService) {}

  @ApiOperation({ summary: 'Subir el instalador de una versión nueva de un sistema (.exe, .msi o .zip)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['archivo', 'sistema', 'version'],
      properties: {
        archivo: { type: 'string', format: 'binary' },
        sistema: { type: 'string', example: 'farmacia' },
        version: { type: 'string', example: '2.3.0' },
        notas: {
          type: 'string',
          format: 'textarea',
          maxLength: 5000,
          description: 'Notas de la versión. Puedes pegar varias líneas.',
          example: '- Mejoras en ventas.\n- Nuevos reportes.',
        },
        publicar: { type: 'string', enum: ['true', 'false'], default: 'false' },
        obligatoria: { type: 'string', enum: ['true', 'false'], default: 'false' },
      },
    },
  })
  @Post()
  @UseInterceptors(
    FileInterceptor('archivo', {
      // Multer usa un nombre aleatorio en el mismo volumen que el instalador final.
      // Así rename sigue siendo atómico aunque /tmp pertenezca a otro montaje.
      storage: diskStorage({ destination: config().dirVersiones }),
      limits: { fileSize: config().maxInstaladorBytes, files: 1 },
    }),
  )
  async subir(@UploadedFile() archivo: Express.Multer.File | undefined, @Body() campos: unknown) {
    // @Body({ schema }) sustituye el esquema multipart de @ApiBody y oculta el archivo.
    // Multer ya escribió el temporal cuando validamos los campos de texto.
    const resultado = subirVersionSchema.safeParse(campos);
    if (!resultado.success) {
      if (archivo) await rm(archivo.path, { force: true });
      throw new BadRequestException({
        message: 'Datos no válidos',
        errores: resultado.error.issues.map((issue) => ({ campo: issue.path.join('.'), mensaje: issue.message })),
      });
    }
    return this.versiones.subir(archivo, resultado.data);
  }

  @ApiOperation({ summary: 'Listar versiones (publicadas y no publicadas); filtrar por sistema' })
  @Get()
  listar(@Query({ schema: listarVersionesSchema }) q: ListarVersionesDto) {
    return this.versiones.listar(q.sistema);
  }

  @ApiOperation({ summary: 'Publicar / ocultar una versión, marcarla obligatoria o editar sus notas' })
  @Patch(':id')
  editar(@Param('id', ParseIntPipe) id: number, @Body({ schema: editarVersionSchema }) dto: EditarVersionDto) {
    return this.versiones.editar(id, dto);
  }

  @ApiOperation({ summary: 'Eliminar una versión y su archivo' })
  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.versiones.eliminar(id);
  }
}
