import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq, type SQL } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { isRecord } from '../common/type-guards.util';
import { DRIZZLE_DB, type DatabaseClient, toReturnedRows } from '../database/database.provider';
import { pages } from '../database/schema';
import { StaticExportService } from '../static-export/static-export.service';

export type PageStatus = 'draft' | 'published';

export interface PageRecord {
  readonly id: string;
  readonly title: string;
  readonly content: string;
  readonly type: string;
  readonly lang: string;
  readonly status?: PageStatus;
  readonly hiddenFromNav?: boolean;
  readonly location?: string;
  readonly metadata?: Record<string, unknown>;
}

export interface PageFilter {
  readonly type?: string;
  readonly lang?: string;
  readonly status?: PageStatus;
}

export interface CreatePageInput {
  readonly id?: string;
  readonly title: string;
  readonly content: string;
  readonly type: string;
  readonly lang: string;
  readonly status?: PageStatus;
  readonly hiddenFromNav?: boolean;
  readonly location?: string;
  readonly metadata?: Record<string, unknown>;
}

export interface UpdatePageInput {
  readonly title?: string;
  readonly content?: string;
  readonly type?: string;
  readonly lang?: string;
  readonly status?: PageStatus;
  readonly hiddenFromNav?: boolean;
  readonly location?: string;
  readonly metadata?: Record<string, unknown>;
}

export interface UpdateStatusByLocationInput {
  readonly type: string;
  readonly location: string;
  readonly status: PageStatus;
}

@Injectable()
export class PagesService {
  constructor(
    @Inject(DRIZZLE_DB) private readonly db: DatabaseClient,
    @Inject(StaticExportService)
    private readonly staticExport: StaticExportService,
  ) {}

  async findAll(filter?: PageFilter): Promise<PageRecord[]> {
    const condition = buildPageFilter(filter);
    const query = this.db.select().from(pages);
    const rows = condition ? await query.where(condition) : await query;
    return rows.map(toPageRecord);
  }

  async findOne(id: string): Promise<PageRecord> {
    const rows = await this.db.select().from(pages).where(eq(pages.id, id)).limit(1);
    if (rows.length === 0) {
      throw new NotFoundException(`Page ${id} not found`);
    }
    return toPageRecord(rows[0]);
  }

  async findAllRendered(filter?: PageFilter): Promise<PageRecord[]> {
    return this.toRendered(await this.findAll(filter));
  }

  async findOneRendered(id: string): Promise<PageRecord> {
    const [rendered] = await this.toRendered([await this.findOne(id)]);
    return rendered;
  }

  async create(payload: CreatePageInput): Promise<PageRecord> {
    const id = payload.id?.trim() || randomUUID();
    const raw = await this.db
      .insert(pages)
      .values({
        id,
        title: payload.title,
        content: payload.content,
        type: payload.type,
        lang: payload.lang,
        status: payload.status ?? 'published',
        hiddenFromNav: payload.hiddenFromNav ?? false,
        location: payload.location ?? null,
        metadata: payload.metadata ?? null,
      })
      .returning();
    const rows = toReturnedRows(raw);
    await this.staticExport.exportAll();
    return toPageRecord(rows[0]);
  }

  async update(id: string, payload: UpdatePageInput): Promise<PageRecord> {
    const patch = buildPagePatch(payload);
    const raw = await this.db
      .update(pages)
      .set(patch)
      .where(eq(pages.id, id))
      .returning();
    const rows = toReturnedRows(raw);
    if (rows.length === 0) {
      throw new NotFoundException(`Page ${id} not found`);
    }
    await this.staticExport.exportAll();
    return toPageRecord(rows[0]);
  }

  async updateStatusByLocation(input: UpdateStatusByLocationInput): Promise<PageRecord[]> {
    const rows = await this.db.transaction(async (tx) => {
      const raw = await tx
        .update(pages)
        .set({ status: input.status })
        .where(and(eq(pages.type, input.type), eq(pages.location, input.location)))
        .returning();
      return toReturnedRows(raw);
    });
    await this.staticExport.exportAll();
    return rows.map(toPageRecord);
  }

  async remove(id: string): Promise<void> {
    const raw = await this.db.delete(pages).where(eq(pages.id, id)).returning();
    const rows = toReturnedRows(raw);
    if (rows.length === 0) {
      throw new NotFoundException(`Page ${id} not found`);
    }
    await this.staticExport.exportAll();
  }

  private async toRendered(records: readonly PageRecord[]): Promise<PageRecord[]> {
    const html = await this.staticExport.renderPictures(records.map((record) => record.content));
    return records.map((record, index) => ({ ...record, content: html[index] }));
  }
}

function buildPageFilter(filter?: PageFilter): SQL | undefined {
  if (!filter) {
    return undefined;
  }
  const conditions: SQL[] = [];
  if (filter.type !== undefined) {
    conditions.push(eq(pages.type, filter.type));
  }
  if (filter.lang !== undefined) {
    conditions.push(eq(pages.lang, filter.lang));
  }
  if (filter.status !== undefined) {
    conditions.push(eq(pages.status, filter.status));
  }
  if (conditions.length === 0) {
    return undefined;
  }
  return conditions.length === 1 ? conditions[0] : and(...conditions);
}

function buildPagePatch(payload: UpdatePageInput): Partial<typeof pages.$inferInsert> {
  return {
    ...(payload.title !== undefined ? { title: payload.title } : {}),
    ...(payload.content !== undefined ? { content: payload.content } : {}),
    ...(payload.type !== undefined ? { type: payload.type } : {}),
    ...(payload.lang !== undefined ? { lang: payload.lang } : {}),
    ...(payload.status !== undefined ? { status: payload.status } : {}),
    ...(payload.hiddenFromNav !== undefined ? { hiddenFromNav: payload.hiddenFromNav } : {}),
    ...(payload.location !== undefined ? { location: payload.location } : {}),
    ...(payload.metadata !== undefined ? { metadata: payload.metadata } : {}),
  };
}

function toPageRecord(row: Record<string, unknown>): PageRecord {
  const location = typeof row['location'] === 'string' ? row['location'] : undefined;
  const metadata = isRecord(row['metadata']) ? row['metadata'] : undefined;
  const status: PageStatus = row['status'] === 'draft' ? 'draft' : 'published';
  return {
    id: typeof row['id'] === 'string' ? row['id'] : '',
    title: typeof row['title'] === 'string' ? row['title'] : '',
    content: typeof row['content'] === 'string' ? row['content'] : '',
    type: typeof row['type'] === 'string' ? row['type'] : '',
    lang: typeof row['lang'] === 'string' ? row['lang'] : '',
    status,
    hiddenFromNav: row['hiddenFromNav'] === true || row['hidden_from_nav'] === true,
    ...(location !== undefined ? { location } : {}),
    ...(metadata !== undefined ? { metadata } : {}),
  };
}
