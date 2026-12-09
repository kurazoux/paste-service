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
  @IsString()
  @MinLength(1)
  @MaxLength(100_000)
  content: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  language?: string;

  @IsOptional()
  @IsIn(PASTE_VISIBILITIES)
  visibility: PasteVisibility = 'public';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(60)
  @Max(604_800)
  expiresInSeconds?: number;
}
