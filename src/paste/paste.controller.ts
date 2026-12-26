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
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiGoneResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CreatePasteDto } from './dto/create-paste.dto.js';
import { CreatePasteResponse } from './dto/paste-response.dto.js';
import { PasteDetailResponse } from './dto/paste-detail.dto.js';
import { ListPastesQueryDto } from './dto/list-pastes-query.dto.js';
import { PasteListResponse } from './dto/paste-list.dto.js';
import { PasteService } from './paste.service.js';

@ApiTags('pastes')
@Controller('api/pastes')
export class PasteController {
  constructor(private readonly pasteService: PasteService) {}

  @Post()
  @ApiTooManyRequestsResponse({
    description: 'Rate limit exceeded (TOO_MANY_REQUESTS)',
  })
  @ApiOperation({ summary: 'Create a paste' })
  @ApiCreatedResponse({
    type: CreatePasteResponse,
    description: 'Paste created. deleteToken is returned only once.',
  })
  @ApiBadRequestResponse({
    description: 'Validation failed (VALIDATION_ERROR)',
  })
  create(@Body() dto: CreatePasteDto): Promise<CreatePasteResponse> {
    return this.pasteService.create(dto);
  }

  @Get(':id/raw')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @ApiTooManyRequestsResponse({
    description: 'Rate limit exceeded (TOO_MANY_REQUESTS)',
  })
  @ApiOperation({ summary: 'Get paste content as plain text' })
  @ApiParam({ name: 'id', description: 'Paste id', example: 'aBcDeFgHiJ' })
  @ApiOkResponse({
    description: 'Raw paste content',
    content: { 'text/plain': { schema: { type: 'string' } } },
  })
  @ApiNotFoundResponse({ description: 'Paste not found (PASTE_NOT_FOUND)' })
  @ApiGoneResponse({ description: 'Paste expired (PASTE_EXPIRED)' })
  async findRaw(@Param('id') id: string): Promise<string> {
    const paste = await this.pasteService.findOne(id);
    return paste.content;
  }

  @Get(':id')
  @ApiTooManyRequestsResponse({
    description: 'Rate limit exceeded (TOO_MANY_REQUESTS)',
  })
  @ApiOperation({ summary: 'Get paste detail (increments views)' })
  @ApiParam({ name: 'id', description: 'Paste id', example: 'aBcDeFgHiJ' })
  @ApiOkResponse({ type: PasteDetailResponse })
  @ApiNotFoundResponse({ description: 'Paste not found (PASTE_NOT_FOUND)' })
  @ApiGoneResponse({ description: 'Paste expired (PASTE_EXPIRED)' })
  async findOne(@Param('id') id: string): Promise<PasteDetailResponse> {
    const paste = await this.pasteService.view(id);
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
  @ApiTooManyRequestsResponse({
    description: 'Rate limit exceeded (TOO_MANY_REQUESTS)',
  })
  @ApiOperation({ summary: 'Delete a paste' })
  @ApiParam({ name: 'id', description: 'Paste id', example: 'aBcDeFgHiJ' })
  @ApiHeader({
    name: 'X-Delete-Token',
    description: 'Secret delete token returned when the paste was created',
    required: true,
  })
  @ApiNoContentResponse({ description: 'Paste deleted' })
  @ApiUnauthorizedResponse({
    description: 'Missing X-Delete-Token (MISSING_DELETE_TOKEN)',
  })
  @ApiForbiddenResponse({
    description: 'Invalid delete token (INVALID_DELETE_TOKEN)',
  })
  @ApiNotFoundResponse({ description: 'Paste not found (PASTE_NOT_FOUND)' })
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
  @ApiTooManyRequestsResponse({
    description: 'Rate limit exceeded (TOO_MANY_REQUESTS)',
  })
  @ApiOperation({ summary: 'List public, non-expired pastes' })
  @ApiOkResponse({ type: PasteListResponse })
  @ApiBadRequestResponse({
    description: 'Validation failed (VALIDATION_ERROR)',
  })
  async findAll(
    @Query() query: ListPastesQueryDto,
  ): Promise<PasteListResponse> {
    return this.pasteService.findAll(query);
  }
}
