/**
 * Layer: Presentation (Ordering - Admin)
 */

import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { OrderDto } from '../../application/ordering/dtos/order.dtos';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { unwrapResultOrThrow } from '../common/result-http.mapper';
import { AdminOrdersQueryDto, UpdateOrderStatusRequestDto } from './dtos/order-request.dto';
import { OrdersService } from './orders.service';

@Controller('admin/orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminOrdersController {
  public constructor(private readonly ordersService: OrdersService) {}

  @Get()
  public async listAllOrders(
    @Query() query: AdminOrdersQueryDto,
  ): Promise<ReadonlyArray<OrderDto>> {
    const result = await this.ordersService.getAllOrdersForAdmin({
      status: query.status,
      userId: query.userId,
    });
    return unwrapResultOrThrow(result);
  }

  @Get(':id')
  public async getOrderById(@Param('id') id: string): Promise<OrderDto> {
    const result = await this.ordersService.getOrderByIdForAdmin(id);
    return unwrapResultOrThrow(result);
  }

  @Patch(':id/status')
  public async updateStatus(
    @Param('id') id: string,
    @Body() body: UpdateOrderStatusRequestDto,
  ): Promise<OrderDto> {
    const result = await this.ordersService.updateOrderStatus({
      orderId: id,
      status: body.status,
    });
    return unwrapResultOrThrow(result);
  }
}
