/**
 * Layer: Presentation (Catalog - Admin)
 */

import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { BookDto } from '../../application/catalog/dtos/catalog.dtos';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { unwrapResultOrThrow } from '../common/result-http.mapper';
import { CatalogService } from './catalog.service';
import { CreateBookRequestDto, UpdateBookRequestDto } from './dtos/book-request.dto';

@Controller('admin/books')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminBooksController {
  public constructor(private readonly catalogService: CatalogService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  public async createBook(@Body() body: CreateBookRequestDto): Promise<BookDto> {
    const result = await this.catalogService.createBook({
      title: body.title,
      author: body.author,
      category: body.category,
      price: body.price,
      currency: body.currency,
      stock: body.stock,
      isbn: body.isbn,
      description: body.description,
    });
    return unwrapResultOrThrow(result);
  }

  @Patch(':id')
  public async updateBook(
    @Param('id') id: string,
    @Body() body: UpdateBookRequestDto,
  ): Promise<BookDto> {
    const result = await this.catalogService.updateBook({
      bookId: id,
      title: body.title,
      author: body.author,
      category: body.category,
      price: body.price,
      currency: body.currency,
      stock: body.stock,
      isbn: body.isbn,
      description: body.description,
    });
    return unwrapResultOrThrow(result);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async deleteBook(@Param('id') id: string): Promise<void> {
    const result = await this.catalogService.deleteBook(id);
    unwrapResultOrThrow(result);
  }
}
