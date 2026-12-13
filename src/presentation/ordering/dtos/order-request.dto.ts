/**
 * Layer: Presentation (Ordering)
 */

import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class PlaceOrderRequestDto {
  @IsString()
  @MinLength(5)
  @MaxLength(300)
  public shippingAddress!: string;

  /**
   * Optional payment method input. Only 'CASH' is accepted by domain rules;
   * omitting defaults to 'CASH', while non-cash methods are rejected by the domain.
   */
  @IsOptional()
  @IsString()
  public paymentMethod?: string;
}

export class AdminOrdersQueryDto {
  @IsOptional()
  @IsString()
  public status?: string;

  @IsOptional()
  @IsString()
  public userId?: string;
}

export class UpdateOrderStatusRequestDto {
  @IsString()
  public status!: string;
}
