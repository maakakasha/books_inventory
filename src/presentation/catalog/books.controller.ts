/**
 * Layer: Presentation (Catalog)
 */

import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  BookDto,
  CategorySummaryDto,
  PaginatedBooksDto,
} from '../../application/catalog/dtos/catalog.dtos';
import { unwrapResultOrThrow } from '../common/result-http.mapper';
import { CatalogService } from './catalog.service';
import { BrowseBooksQueryDto } from './dtos/book-request.dto';

@Controller('books')
export class BooksController {
  public constructor(private readonly catalogService: CatalogService) {}

  @Get()
  public async browseOrSearch(@Query() query: BrowseBooksQueryDto): Promise<PaginatedBooksDto> {
    const result = await this.catalogService.browseOrSearchBooks({
      category: query.category,
      search: query.search,
      title: query.title,
      author: query.author,
      page: query.page,
      limit: query.limit,
    });
    return unwrapResultOrThrow(result);
  }

  @Get('categories')
  public async listCategories(): Promise<ReadonlyArray<CategorySummaryDto>> {
    const result = await this.catalogService.listCategories();
    return unwrapResultOrThrow(result);
  }

  @Get(':id')
  public async getBookById(@Param('id') id: string): Promise<BookDto> {
    const result = await this.catalogService.getBookById(id);
    return unwrapResultOrThrow(result);
  }
}
