/**
 * Layer: Presentation (Cart)
 */

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ShoppingCartDto } from '../../application/cart/dtos/cart.dtos';
import { AuthTokenPayload } from '../../application/identity/abstractions/token-service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { unwrapResultOrThrow } from '../common/result-http.mapper';
import { CartService } from './cart.service';
import { AddCartItemRequestDto, UpdateCartItemRequestDto } from './dtos/cart-request.dto';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  public constructor(private readonly cartService: CartService) {}

  @Get()
  public async getCart(@CurrentUser() user: AuthTokenPayload): Promise<ShoppingCartDto> {
    const result = await this.cartService.getCart(user.sub);
    return unwrapResultOrThrow(result);
  }

  @Post('items')
  @HttpCode(HttpStatus.OK)
  public async addItem(
    @CurrentUser() user: AuthTokenPayload,
    @Body() body: AddCartItemRequestDto,
  ): Promise<ShoppingCartDto> {
    const result = await this.cartService.addItem({
      userId: user.sub,
      bookId: body.bookId,
      quantity: body.quantity,
    });
    return unwrapResultOrThrow(result);
  }

  @Patch('items/:bookId')
  public async updateItemQuantity(
    @CurrentUser() user: AuthTokenPayload,
    @Param('bookId') bookId: string,
    @Body() body: UpdateCartItemRequestDto,
  ): Promise<ShoppingCartDto> {
    const result = await this.cartService.updateItemQuantity({
      userId: user.sub,
      bookId,
      quantity: body.quantity,
    });
    return unwrapResultOrThrow(result);
  }

  @Delete('items/:bookId')
  public async removeItem(
    @CurrentUser() user: AuthTokenPayload,
    @Param('bookId') bookId: string,
  ): Promise<ShoppingCartDto> {
    const result = await this.cartService.removeItem(user.sub, bookId);
    return unwrapResultOrThrow(result);
  }

  @Delete()
  public async clearCart(@CurrentUser() user: AuthTokenPayload): Promise<ShoppingCartDto> {
    const result = await this.cartService.clearCart(user.sub);
    return unwrapResultOrThrow(result);
  }
}
