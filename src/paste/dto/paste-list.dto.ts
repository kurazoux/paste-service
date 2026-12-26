import { ApiProperty } from '@nestjs/swagger';
import { PASTE_VISIBILITIES } from './create-paste.dto.js';
import type { PasteVisibility } from './create-paste.dto.js';

export class PasteListItem {
  @ApiProperty({ example: 'aBcDeFgHiJ' })
  id: string;

  @ApiProperty({ type: String, nullable: true, example: 'Hello world' })
  title: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'typescript' })
  language: string | null;

  @ApiProperty({ enum: [...PASTE_VISIBILITIES], example: 'public' })
  visibility: PasteVisibility;

  @ApiProperty({ format: 'date-time', example: '2026-12-22T10:00:00.000Z' })
  createdAt: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-22T11:00:00.000Z',
  })
  expiresAt: string | null;

  @ApiProperty({ example: 3 })
  views: number;
}

export class PasteListResponse {
  @ApiProperty({ type: [PasteListItem] })
  items: PasteListItem[];

  @ApiProperty({ example: 1 })
  total: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 0 })
  offset: number;
}
