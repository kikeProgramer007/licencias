import { Global, Module } from '@nestjs/common';
import { SistemasController } from './sistemas.controller.js';
import { SistemasService } from './sistemas.service.js';

@Global()
@Module({ controllers: [SistemasController], providers: [SistemasService], exports: [SistemasService] })
export class SistemasModule {}
