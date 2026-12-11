import { Injectable, type OnModuleInit } from '@nestjs/common';
import type { KeyObject } from 'node:crypto';
import { config } from '../config.js';
import { clavePublicaPem, firmarCertificado, leerClavePrivada, type ContenidoCertificado } from './certificado.js';

@Injectable()
export class FirmaService implements OnModuleInit {
  private privada: KeyObject;
  private publicaPem: string;

  onModuleInit() {
    this.privada = leerClavePrivada(config().clavePrivada);
    this.publicaPem = clavePublicaPem(this.privada);
  }

  emitir(datos: Omit<ContenidoCertificado, 'v' | 'emitido'>): string {
    return firmarCertificado({ v: 1, ...datos, emitido: new Date().toISOString() }, this.privada);
  }

  /** La que se copia a cada sistema para verificar certificados. */
  clavePublica(): string {
    return this.publicaPem;
  }
}
