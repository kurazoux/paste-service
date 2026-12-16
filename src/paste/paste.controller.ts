import { Body, Controller, Get, Header, Param, Post } from '@nestjs/common';
import { CreatePasteDto } from '../dto/create-paste.dto.js';
import { PasteService } from './paste.service.js';
import { CreatePasteResponse } from '../dto/paste-response.dto.js';
import { PasteDetailResponse } from '../dto/paste-detail.dto.js';

@Controller('api/pastes')
export class PasteController {
  constructor(private readonly pasteService: PasteService) {}

  @Post()
  create(@Body() dto: CreatePasteDto): Promise<CreatePasteResponse> {
    return this.pasteService.create(dto);
  }

  @Get(':id/raw')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  async findRaw(@Param('id') id: string): Promise<string> {
    const paste = await this.pasteService.findOne(id);
    return paste.content;
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<PasteDetailResponse> {
    const paste = await this.pasteService.findOne(id);
    return {
      id: paste.id,
      title: paste.title,
      content: paste.content,
      language: paste.language,
      visibility: paste.visibility,
      createdAt: paste.createdAt.toISOString(),
      expiresAt: paste.expiresAt ? paste.expiresAt.toISOString() : null,
      views: paste.views,
    };
  }
}
