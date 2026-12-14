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
import { BrowseBooksQueryDto, SearchBooksQueryDto } from './dtos/book-request.dto';

@Controller('books')
export class BooksController {
  public constructor(private readonly catalogService: CatalogService) {}

  @Get()
  public async browseByCategory(@Query() query: BrowseBooksQueryDto): Promise<PaginatedBooksDto> {
    const result = await this.catalogService.browseBooksByCategory({
      category: query.category,
      page: query.page,
      limit: query.limit,
    });
    return unwrapResultOrThrow(result);
  }

  @Get('search')
  public async search(@Query() query: SearchBooksQueryDto): Promise<PaginatedBooksDto> {
    const result = await this.catalogService.searchBooks({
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
