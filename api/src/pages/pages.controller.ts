import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { isRecord } from '../common/type-guards.util';
import {
  type CreatePageInput,
  type PageRecord,
  type PageStatus,
  PagesService,
  type UpdatePageInput,
  type UpdateStatusByLocationInput,
} from './pages.service';

@Controller(['api/v1/pages', 'api/pages'])
export class PagesController {
  constructor(@Inject(PagesService) private readonly pagesService: PagesService) {}

  @Get()
  findAll(
    @Query('type') type?: string,
    @Query('lang') lang?: string,
    @Query('status') status?: string,
    @Query('rendered') rendered?: string,
  ): Promise<PageRecord[]> {
    const parsedStatus = status !== undefined ? parsePageStatus(status) : undefined;
    const filter = {
      type,
      lang,
      ...(parsedStatus !== undefined ? { status: parsedStatus } : {}),
    };
    return rendered === 'true'
      ? this.pagesService.findAllRendered(filter)
      : this.pagesService.findAll(filter);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Query('rendered') rendered?: string): Promise<PageRecord> {
    return rendered === 'true'
      ? this.pagesService.findOneRendered(id)
      : this.pagesService.findOne(id);
  }

  @Post()
  create(@Body() body: unknown): Promise<PageRecord> {
    return this.pagesService.create(validateCreatePage(body));
  }

  @Patch('status/by-location')
  updateStatusByLocation(@Body() body: unknown): Promise<PageRecord[]> {
    return this.pagesService.updateStatusByLocation(validateUpdateStatusByLocation(body));
  }

  @Patch(':id')
  patch(@Param('id') id: string, @Body() body: unknown): Promise<PageRecord> {
    return this.pagesService.update(id, validateUpdatePage(body));
  }

  @Put(':id')
  replace(@Param('id') id: string, @Body() body: unknown): Promise<PageRecord> {
    return this.pagesService.update(id, validateUpdatePage(body));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.pagesService.remove(id);
  }
}

function parsePageStatus(value: unknown): PageStatus {
  if (value === 'draft' || value === 'published') {
    return value;
  }
  throw new BadRequestException("Page status must be 'draft' or 'published'");
}

function validateCreatePage(body: unknown): CreatePageInput {
  if (!isRecord(body)) {
    throw new BadRequestException('Page payload must be an object');
  }
  const { id, title, content, type, lang, status, hiddenFromNav, location, metadata } = body;
  if (
    typeof title !== 'string' ||
    typeof content !== 'string' ||
    typeof type !== 'string' ||
    typeof lang !== 'string'
  ) {
    throw new BadRequestException('Page requires title, content, type, and lang strings');
  }
  return {
    ...(typeof id === 'string' ? { id } : {}),
    title,
    content,
    type,
    lang,
    ...(status !== undefined ? { status: parsePageStatus(status) } : {}),
    ...(typeof hiddenFromNav === 'boolean' ? { hiddenFromNav } : {}),
    ...(typeof location === 'string' ? { location } : {}),
    ...(isRecord(metadata) ? { metadata } : {}),
  };
}

function validateUpdatePage(body: unknown): UpdatePageInput {
  if (!isRecord(body)) {
    throw new BadRequestException('Page payload must be an object');
  }
  const { title, content, type, lang, status, hiddenFromNav, location, metadata } = body;
  return {
    ...(typeof title === 'string' ? { title } : {}),
    ...(typeof content === 'string' ? { content } : {}),
    ...(typeof type === 'string' ? { type } : {}),
    ...(typeof lang === 'string' ? { lang } : {}),
    ...(status !== undefined ? { status: parsePageStatus(status) } : {}),
    ...(typeof hiddenFromNav === 'boolean' ? { hiddenFromNav } : {}),
    ...(typeof location === 'string' ? { location } : {}),
    ...(isRecord(metadata) ? { metadata } : {}),
  };
}

function validateUpdateStatusByLocation(body: unknown): UpdateStatusByLocationInput {
  if (!isRecord(body)) {
    throw new BadRequestException('Status payload must be an object');
  }
  const { type, location, status } = body;
  if (typeof type !== 'string' || type.length === 0 || typeof location !== 'string' || location.length === 0) {
    throw new BadRequestException('Status update requires non-empty type and location strings');
  }
  return {
    type,
    location,
    status: parsePageStatus(status),
  };
}
