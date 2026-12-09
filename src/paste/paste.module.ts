import { Module } from '@nestjs/common';
import { PasteController } from './paste.controller.js';
import { PasteService } from './paste.service.js';

@Module({
  controllers: [PasteController],
  providers: [PasteService],
})
export class PasteModule {}
