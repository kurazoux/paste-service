import { Body, Controller, Post } from '@nestjs/common';
import { CreatePasteDto } from '../dto/create-paste.dto.js';
import { PasteService } from './paste.service.js';
import { CreatePasteResponse } from '../dto/paste-response.dto.js';

@Controller('api/pastes')
export class PasteController {
  constructor(private readonly pasteService: PasteService) {}

  @Post()
  create(@Body() dto: CreatePasteDto): Promise<CreatePasteResponse> {
    return this.pasteService.create(dto);
  }
}
