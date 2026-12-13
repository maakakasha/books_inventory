/**
 * Layer: Presentation (Ordering - NestJS Module Facade)
 */

import { Injectable } from '@nestjs/common';
import {
  AdminOrdersFilterInput,
  OrderDto,
  PlaceOrderInput,
  UpdateOrderStatusInput,
} from '../../application/ordering/dtos/order.dtos';
import { GetAllOrdersForAdminUseCase } from '../../application/ordering/use-cases/get-all-orders-for-admin.use-case';
import { GetOrderByIdForAdminUseCase } from '../../application/ordering/use-cases/get-order-by-id-for-admin.use-case';
import { GetUserOrderByIdUseCase } from '../../application/ordering/use-cases/get-user-order-by-id.use-case';
import { GetUserOrderHistoryUseCase } from '../../application/ordering/use-cases/get-user-order-history.use-case';
import { PlaceCashOrderUseCase } from '../../application/ordering/use-cases/place-cash-order.use-case';
import { UpdateOrderStatusUseCase } from '../../application/ordering/use-cases/update-order-status.use-case';
import { Result } from '../../shared/kernel';

@Injectable()
export class OrdersService {
  public constructor(
    private readonly placeCashOrderUseCase: PlaceCashOrderUseCase,
    private readonly updateOrderStatusUseCase: UpdateOrderStatusUseCase,
    private readonly getUserOrderHistoryUseCase: GetUserOrderHistoryUseCase,
    private readonly getUserOrderByIdUseCase: GetUserOrderByIdUseCase,
    private readonly getAllOrdersForAdminUseCase: GetAllOrdersForAdminUseCase,
    private readonly getOrderByIdForAdminUseCase: GetOrderByIdForAdminUseCase,
  ) {}

  public placeCashOrder(input: PlaceOrderInput): Promise<Result<OrderDto>> {
    return this.placeCashOrderUseCase.execute(input);
  }

  public updateOrderStatus(input: UpdateOrderStatusInput): Promise<Result<OrderDto>> {
    return this.updateOrderStatusUseCase.execute(input);
  }

  public getUserOrderHistory(userId: string): Promise<Result<ReadonlyArray<OrderDto>>> {
    return this.getUserOrderHistoryUseCase.execute(userId);
  }

  public getUserOrderById(userId: string, orderId: string): Promise<Result<OrderDto>> {
    return this.getUserOrderByIdUseCase.execute(userId, orderId);
  }

  public getAllOrdersForAdmin(
    filter?: AdminOrdersFilterInput,
  ): Promise<Result<ReadonlyArray<OrderDto>>> {
    return this.getAllOrdersForAdminUseCase.execute(filter);
  }

  public getOrderByIdForAdmin(orderId: string): Promise<Result<OrderDto>> {
    return this.getOrderByIdForAdminUseCase.execute(orderId);
  }
}
