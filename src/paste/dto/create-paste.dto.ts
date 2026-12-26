import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const PASTE_VISIBILITIES = ['public', 'unlisted'] as const;
export type PasteVisibility = (typeof PASTE_VISIBILITIES)[number];

export class CreatePasteDto {
  @ApiProperty({
    description: 'Paste content',
    minLength: 1,
    maxLength: 100_000,
    example: 'console.log("hello")',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(100_000)
  content: string;

  @ApiPropertyOptional({
    description: 'Optional title',
    maxLength: 200,
    example: 'Hello world',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({
    description: 'Language hint',
    maxLength: 50,
    example: 'typescript',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  language?: string;

  @ApiPropertyOptional({
    description: 'Visibility of the paste',
    enum: [...PASTE_VISIBILITIES],
    default: 'public',
    example: 'public',
  })
  @IsOptional()
  @IsIn(PASTE_VISIBILITIES)
  visibility: PasteVisibility = 'public';

  @ApiPropertyOptional({
    description: 'Time to live in seconds (60..604800)',
    minimum: 60,
    maximum: 604_800,
    example: 3600,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(60)
  @Max(604_800)
  expiresInSeconds?: number;
}
