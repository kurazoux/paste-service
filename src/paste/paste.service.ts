import {
  ForbiddenException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePasteDto } from './dto/create-paste.dto.js';
import { CreatePasteResponse } from './dto/paste-response.dto.js';
import { nanoid } from 'nanoid';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { Paste } from '@prisma/client';
import { ListPastesQueryDto } from './dto/list-pastes-query.dto.js';
import { PasteListResponse } from './dto/paste-list.dto.js';
import type { Prisma } from '@prisma/client';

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
    return this.findActive(id);
  }

  async remove(id: string, deleteToken: string): Promise<void> {
    const paste = await this.prisma.paste.findUnique({
      where: { id },
      select: { id: true, deleteTokenHash: true },
    });

    if (!paste) {
      throw new NotFoundException({
        code: 'PASTE_NOT_FOUND',
        message: 'Paste not found',
      });
    }

    const incomingHash = createHash('sha256').update(deleteToken).digest('hex');
    if (!safeEqualHex(incomingHash, paste.deleteTokenHash)) {
      throw new ForbiddenException({
        code: 'INVALID_DELETE_TOKEN',
        message: 'Invalid delete token',
      });
    }

    await this.prisma.paste.delete({ where: { id } });
  }

  async findAll(query: ListPastesQueryDto): Promise<PasteListResponse> {
    const now = new Date();
    const where: Prisma.PasteWhereInput = {
      visibility: 'public',
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.paste.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: query.offset,
        take: query.limit,
        select: {
          id: true,
          title: true,
          language: true,
          visibility: true,
          createdAt: true,
          expiresAt: true,
          views: true,
        },
      }),
      this.prisma.paste.count({ where }),
    ]);

    return {
      items: items.map((p) => ({
        id: p.id,
        title: p.title,
        language: p.language,
        visibility: p.visibility,
        createdAt: p.createdAt.toISOString(),
        expiresAt: p.expiresAt ? p.expiresAt.toISOString() : null,
        views: p.views,
      })),
      total,
      limit: query.limit,
      offset: query.offset,
    };
  }

  async view(id: string): Promise<Paste> {
    await this.findActive(id);

    return this.prisma.paste.update({
      where: { id },
      data: { views: { increment: 1 } },
    });
  }

  private async findActive(id: string): Promise<Paste> {
    const paste = await this.prisma.paste.findUnique({ where: { id } });

    if (!paste) {
      throw new NotFoundException({
        code: 'PASTE_NOT_FOUND',
        message: 'Paste not found',
      });
    }
    if (paste.expiresAt && paste.expiresAt.getTime() <= Date.now()) {
      throw new GoneException({
        code: 'PASTE_EXPIRED',
        message: 'Paste has expired',
      });
    }
    return paste;
  }
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}
