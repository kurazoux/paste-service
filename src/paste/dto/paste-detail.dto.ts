import { ApiProperty } from '@nestjs/swagger';
import { PASTE_VISIBILITIES } from './create-paste.dto.js';
import type { PasteVisibility } from './create-paste.dto.js';

export class PasteDetailResponse {
  @ApiProperty({ example: 'aBcDeFgHiJ' })
  id: string;

  @ApiProperty({ type: String, nullable: true, example: 'Hello world' })
  title: string | null;

  @ApiProperty({
    description: 'Paste content',
    example: 'console.log("hello")',
  })
  content: string;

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

  @ApiProperty({ description: 'Number of detail views', example: 3 })
  views: number;
}
