/**
 * Layer: Application (Cart)
 */

export interface AddCartItemInput {
  readonly userId: string;
  readonly bookId: string;
  readonly quantity: number;
}

export interface UpdateCartItemInput {
  readonly userId: string;
  readonly bookId: string;
  readonly quantity: number;
}

export interface CartItemDto {
  readonly bookId: string;
  readonly title: string;
  readonly author: string;
  readonly category: string;
  readonly unitPrice: number;
  readonly unitPriceCents: number;
  readonly currency: string;
  readonly quantity: number;
  readonly lineTotal: number;
  readonly lineTotalCents: number;
  readonly availableStock: number;
}

export interface ShoppingCartDto {
  readonly userId: string;
  readonly items: ReadonlyArray<CartItemDto>;
  readonly itemCount: number;
  readonly totalAmount: number;
  readonly totalAmountCents: number;
  readonly currency: string;
  readonly updatedAtUtc: string | null;
}
