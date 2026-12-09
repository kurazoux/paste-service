import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePasteDto } from '../dto/create-paste.dto.js';
import { CreatePasteResponse } from '../dto/paste-response.dto.js';
import { nanoid } from 'nanoid';
import { createHash, randomBytes } from 'crypto';

@Injectable()
export class PasteService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePasteDto): Promise<CreatePasteResponse> {
    const id = nanoid(10);
    const deleteToken = randomBytes(32).toString('base64url');
    const deleteTokenHash = createHash('sha256')
      .update(deleteToken)
      .digest('hex');

    const expiresAt = dto.expiresInSeconds
      ? new Date(Date.now() + dto.expiresInSeconds * 1000)
      : null;

    const paste = await this.prisma.paste.create({
      data: {
        id,
        content: dto.content,
        title: dto.title ?? null,
        language: dto.language ?? null,
        visibility: dto.visibility,
        expiresAt,
        deleteTokenHash,
      },
    });

    return {
      id: paste.id,
      deleteToken,
      title: paste.title,
      visibility: paste.visibility,
      createdAt: paste.createdAt.toISOString(),
      expiresAt: paste.expiresAt ? paste.expiresAt.toISOString() : null,
    };
  }
}
