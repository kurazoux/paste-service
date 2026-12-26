import { ApiProperty } from '@nestjs/swagger';
import { PASTE_VISIBILITIES } from './create-paste.dto.js';
import type { PasteVisibility } from './create-paste.dto.js';

export class CreatePasteResponse {
  @ApiProperty({
    description: 'Short url-safe paste id',
    example: 'aBcDeFgHiJ',
  })
  id: string;

  @ApiProperty({
    description:
      'Secret delete token. Returned only once — store it to delete the paste.',
    example: 'M7bq0wq1mYtV4l0m8Vd1hQzK',
  })
  deleteToken: string;

  @ApiProperty({ type: String, nullable: true, example: 'Hello world' })
  title: string | null;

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
}
