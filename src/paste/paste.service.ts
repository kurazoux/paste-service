import { GoneException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePasteDto } from '../dto/create-paste.dto.js';
import { CreatePasteResponse } from '../dto/paste-response.dto.js';
import { nanoid } from 'nanoid';
import { createHash, randomBytes } from 'crypto';
import { Paste } from '@prisma/client';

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

  async findOne(id: string): Promise<Paste> {
    const paste = await this.prisma.paste.findUnique({ where: { id } });

    if (!paste) {
      throw new NotFoundException('Paste not found');
    }
    if (paste.expiresAt && paste.expiresAt.getTime() <= Date.now()) {
      throw new GoneException('Paste has expired');
    }
    return paste;
  }
}
