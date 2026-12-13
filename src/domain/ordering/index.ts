/**
 * Layer: Domain (Ordering)
 */

export { Order, ReconstituteOrderProps } from './entities/order.entity';
export { OrderErrors } from './errors/order.errors';
export { OrderId } from './value-objects/order-id.value-object';
export { OrderItem, OrderItemProps } from './value-objects/order-item.value-object';
export { OrderStatus, OrderStatusValue } from './value-objects/order-status.value-object';
export { PaymentMethod, PaymentMethodValue } from './value-objects/payment-method.value-object';
export { ShippingAddress } from './value-objects/shipping-address.value-object';
export {
  OrderPlacedDomainEvent,
  OrderStatusChangedDomainEvent,
} from './events/order.domain-events';
export {
  OrderPlacementDomainService,
  PlaceOrderFromCartParams,
  PlaceOrderFromCartOutcome,
} from './services/order-placement.domain-service';
export {
  OrderStatusTransitionDomainService,
  TransitionOrderStatusParams,
  TransitionOrderStatusOutcome,
} from './services/order-status-transition.domain-service';
export { OrderRepository } from './repositories/order.repository';
