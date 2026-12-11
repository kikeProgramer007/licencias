import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CrearSistemaDto, EditarSistemaDto } from './sistemas.schemas.js';

@Injectable()
export class SistemasService {
  constructor(private readonly prisma: PrismaService) {}

  async crear(dto: CrearSistemaDto) {
    if (await this.prisma.sistema.findFirst({ where: { OR: [{ clave: dto.clave }, { prefijoSerial: dto.prefijoSerial }] } })) {
      throw new ConflictException('Ya existe un sistema con esa clave o ese prefijo de serial');
    }
    return this.prisma.sistema.create({ data: dto });
  }

  async listar() {
    const sistemas = await this.prisma.sistema.findMany({ orderBy: { nombre: 'asc' }, include: { _count: { select: { licencias: true, versiones: true } } } });
    return sistemas.map(({ _count, ...s }) => ({ ...s, licencias: _count.licencias, versiones: _count.versiones }));
  }

  async editar(id: number, dto: EditarSistemaDto) {
    if (!(await this.prisma.sistema.findUnique({ where: { id } }))) throw new NotFoundException('No existe ese sistema');
    return this.prisma.sistema.update({ where: { id }, data: dto });
  }

  /** Busca un sistema por su clave (ej: "farmacia"). */
  async porClave(clave: string, { exigirActivo = false } = {}) {
    const s = await this.prisma.sistema.findUnique({ where: { clave: clave.trim().toLowerCase() } });
    if (!s) throw new NotFoundException(`No existe el sistema "${clave}"`);
    if (exigirActivo && !s.activo) throw new BadRequestException(`El sistema "${s.nombre}" está desactivado`);
    return s;
  }
}
