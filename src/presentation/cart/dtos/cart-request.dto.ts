/**
 * Layer: Presentation (Cart)
 */

import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';

export class AddCartItemRequestDto {
  @IsString()
  @IsNotEmpty()
  public bookId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(99)
  public quantity!: number;
}

export class UpdateCartItemRequestDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(99)
  public quantity!: number;
}
