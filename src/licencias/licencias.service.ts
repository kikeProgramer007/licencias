import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SistemasService } from '../sistemas/sistemas.service.js';
import { nuevoSerial } from '../firma/formatos.js';
import type { CrearLicenciaDto, EditarLicenciaDto, ListarLicenciasDto } from './licencias.schemas.js';

const SISTEMA = { select: { clave: true, nombre: true } } as const;

@Injectable()
export class LicenciasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sistemas: SistemasService,
  ) {}

  async crear({ sistema: clave, ...datos }: CrearLicenciaDto) {
    const sistema = await this.sistemas.porClave(clave, { exigirActivo: true });
    // El serial es aleatorio; si (muy rara vez) ya existe, se genera otro.
    for (let intento = 0; intento < 5; intento++) {
      const serial = nuevoSerial(sistema.prefijoSerial);
      if (await this.prisma.licencia.findUnique({ where: { serial }, select: { id: true } })) continue;
      return this.prisma.licencia.create({ data: { ...datos, serial, sistemaId: sistema.id }, include: { sistema: SISTEMA } });
    }
    throw new Error('No se pudo generar un serial único');
  }

  async listar(f: ListarLicenciasDto) {
    const licencias = await this.prisma.licencia.findMany({
      where: {
        estado: f.estado,
        ...(f.sistema ? { sistema: { clave: f.sistema } } : {}),
        ...(f.buscar
          ? {
              OR: [
                { empresa: { contains: f.buscar, mode: 'insensitive' } },
                { serial: { contains: f.buscar.toUpperCase() } },
                { contacto: { contains: f.buscar, mode: 'insensitive' } },
                { telefono: { contains: f.buscar } },
              ],
            }
          : {}),
      },
      orderBy: { creadaEn: 'desc' },
      include: {
        sistema: SISTEMA,
        activaciones: { where: { liberadaEn: null }, select: { id: true, nombrePc: true, version: true, ultimaVezEn: true } },
      },
    });
    return licencias.map(({ activaciones, ...l }) => ({ ...l, activacionesVigentes: activaciones.length, equipos: activaciones }));
  }

  async obtener(id: number) {
    const l = await this.prisma.licencia.findUnique({
      where: { id },
      include: { sistema: SISTEMA, activaciones: { orderBy: { activadaEn: 'desc' } } },
    });
    if (!l) throw new NotFoundException('No existe esa licencia');
    return l;
  }

  async editar(id: number, dto: EditarLicenciaDto) {
    await this.obtener(id);
    return this.prisma.licencia.update({ where: { id }, data: dto, include: { sistema: SISTEMA } });
  }
}
