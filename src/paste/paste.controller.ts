import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { CreatePasteDto } from './dto/create-paste.dto.js';
import { PasteService } from './paste.service.js';
import { CreatePasteResponse } from './dto/paste-response.dto.js';
import { PasteDetailResponse } from './dto/paste-detail.dto.js';
import { ListPastesQueryDto } from './dto/list-pastes-query.dto.js';
import { PasteListResponse } from './dto/paste-list.dto.js';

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

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id') id: string,
    @Headers('x-delete-token') deleteToken: string | undefined,
  ): Promise<void> {
    if (!deleteToken) {
      throw new UnauthorizedException({
        code: 'MISSING_DELETE_TOKEN',
        message: 'X-Delete-Token header is required',
      });
    }
    await this.pasteService.remove(id, deleteToken);
  }

  @Get()
  async findAll(
    @Query() query: ListPastesQueryDto,
  ): Promise<PasteListResponse> {
    return this.pasteService.findAll(query);
  }
}
