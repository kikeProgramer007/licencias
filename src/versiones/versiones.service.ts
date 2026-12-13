import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Version } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SistemasService } from '../sistemas/sistemas.service.js';
import { config } from '../config.js';
import { compararVersiones } from '../firma/formatos.js';
import type { EditarVersionDto, SubirVersionDto } from './versiones.schemas.js';

/** Tipos de instalador que se aceptan. */
const EXTENSIONES = ['.exe', '.msi', '.zip'];
const SISTEMA = { select: { clave: true, nombre: true } } as const;

@Injectable()
export class VersionesService {
  // Una entrada por sistema. Compartir también la lectura en curso entre clientes.
  private readonly cache = new Map<string, { vence: number; lectura: Promise<Version | null> }>();
  private readonly log = new Logger('Versiones');

  constructor(
    private readonly prisma: PrismaService,
    private readonly sistemas: SistemasService,
  ) {}

  /** Guarda el instalador subido (ya está en una carpeta temporal) y registra la versión. */
  async subir(archivo: Express.Multer.File | undefined, dto: SubirVersionDto) {
    if (!archivo) throw new BadRequestException('Falta el archivo del instalador (campo "archivo")');
    try {
      const extension = extname(archivo.originalname).toLowerCase();
      if (!EXTENSIONES.includes(extension)) throw new BadRequestException(`El instalador debe ser ${EXTENSIONES.join(', ')}`);
      const sistema = await this.sistemas.porClave(dto.sistema);
      if (await this.prisma.version.findUnique({ where: { sistemaId_version: { sistemaId: sistema.id, version: dto.version } } })) {
        throw new ConflictException(`${sistema.nombre} ya tiene la versión ${dto.version}. Sube una versión nueva (no se reemplazan las ya entregadas).`);
      }
      // Se guarda como <sistema>-<versión>.<ext>; se descarga con el nombre original del archivo.
      const nombre = `${sistema.clave}-${dto.version}${extension}`;
      const nombreDescarga = archivo.originalname.replace(/[^\w.\- ]/g, '_');
      const sha256 = await calcularSha256(archivo.path);
      await mkdir(config().dirVersiones, { recursive: true });
      await rename(archivo.path, join(config().dirVersiones, nombre));
      const v = await this.prisma.version.create({
        data: {
          sistemaId: sistema.id,
          version: dto.version,
          notas: dto.notas,
          archivo: nombre,
          nombreDescarga,
          tamano: archivo.size,
          sha256,
          publicada: dto.publicar,
          obligatoria: dto.obligatoria,
          publicadaEn: dto.publicar ? new Date() : null,
        },
        include: { sistema: SISTEMA },
      });
      this.cache.delete(sistema.clave);
      this.log.log(`Subida ${sistema.clave} ${dto.version} (${Math.round(archivo.size / 1024 / 1024)} MB)${dto.publicar ? ', publicada' : ''}`);
      return v;
    } finally {
      if (existsSync(archivo.path)) await rm(archivo.path, { force: true });
    }
  }

  async listar(clave?: string) {
    const lista = await this.prisma.version.findMany({ where: clave ? { sistema: { clave } } : {}, include: { sistema: SISTEMA } });
    return lista.sort((a, b) => a.sistema.clave.localeCompare(b.sistema.clave) || compararVersiones(b.version, a.version));
  }

  async editar(id: number, dto: EditarVersionDto) {
    const v = await this.prisma.version.findUnique({ where: { id } });
    if (!v) throw new NotFoundException('No existe esa versión');
    const editada = await this.prisma.version.update({
      where: { id },
      data: { ...dto, publicadaEn: dto.publicada && !v.publicada ? new Date() : dto.publicada === false ? null : undefined },
      include: { sistema: SISTEMA },
    });
    this.cache.delete(editada.sistema.clave);
    return editada;
  }

  async eliminar(id: number) {
    const v = await this.prisma.version.findUnique({ where: { id } });
    if (!v) throw new NotFoundException('No existe esa versión');
    const eliminada = await this.prisma.version.delete({ where: { id }, include: { sistema: SISTEMA } });
    this.cache.delete(eliminada.sistema.clave);
    await rm(join(config().dirVersiones, v.archivo), { force: true });
    return { eliminada: v.version };
  }

  /** La versión publicada más nueva de un sistema (o null si todavía no hay ninguna). */
  async ultima(clave: string) {
    const key = clave.trim().toLowerCase();
    const previa = this.cache.get(key);
    if (previa && previa.vence > Date.now()) return previa.lectura;

    const lectura = this.leerUltima(key);
    this.cache.set(key, { vence: Date.now() + 5 * 60_000, lectura });
    try {
      return await lectura;
    } catch (error) {
      // No conservar fallos ni descartar una lectura posterior a una publicación.
      if (this.cache.get(key)?.lectura === lectura) this.cache.delete(key);
      throw error;
    }
  }

  private async leerUltima(clave: string): Promise<Version | null> {
    const sistema = await this.sistemas.porClave(clave);
    const publicadas = await this.prisma.version.findMany({ where: { sistemaId: sistema.id, publicada: true } });
    return publicadas.sort((a, b) => compararVersiones(b.version, a.version))[0] ?? null;
  }

  /** Archivo de una versión publicada, para descargar. Cuenta la descarga. */
  async paraDescargar(clave: string, version: string) {
    const sistema = await this.sistemas.porClave(clave);
    const v = await this.prisma.version.findUnique({ where: { sistemaId_version: { sistemaId: sistema.id, version } } });
    const ruta = v ? join(config().dirVersiones, v.archivo) : '';
    if (!v || !v.publicada || !existsSync(ruta)) throw new NotFoundException('Esa versión no está disponible');
    await this.prisma.version.update({ where: { id: v.id }, data: { descargas: { increment: 1 } } });
    return { ruta, nombre: v.nombreDescarga };
  }
}

function calcularSha256(ruta: string): Promise<string> {
  return new Promise((listo, fallo) => {
    const hash = createHash('sha256');
    createReadStream(ruta)
      .on('data', (trozo) => hash.update(trozo))
      .on('end', () => listo(hash.digest('hex')))
      .on('error', fallo);
  });
}
