/**
 * Layer: Presentation (Ordering)
 */

import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthTokenPayload } from '../../application/identity/abstractions/token-service';
import { OrderDto } from '../../application/ordering/dtos/order.dtos';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { unwrapResultOrThrow } from '../common/result-http.mapper';
import { PlaceOrderRequestDto } from './dtos/order-request.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  public constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  public async placeOrder(
    @CurrentUser() user: AuthTokenPayload,
    @Body() body: PlaceOrderRequestDto,
  ): Promise<OrderDto> {
    const result = await this.ordersService.placeCashOrder({
      userId: user.sub,
      shippingAddress: body.shippingAddress,
      paymentMethod: body.paymentMethod,
    });
    return unwrapResultOrThrow(result);
  }

  @Get()
  public async getMyOrderHistory(
    @CurrentUser() user: AuthTokenPayload,
  ): Promise<ReadonlyArray<OrderDto>> {
    const result = await this.ordersService.getUserOrderHistory(user.sub);
    return unwrapResultOrThrow(result);
  }

  @Get(':id')
  public async getMyOrderById(
    @CurrentUser() user: AuthTokenPayload,
    @Param('id') id: string,
  ): Promise<OrderDto> {
    const result = await this.ordersService.getUserOrderById(user.sub, id);
    return unwrapResultOrThrow(result);
  }
}
