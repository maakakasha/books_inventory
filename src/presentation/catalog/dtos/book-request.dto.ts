/**
 * Layer: Presentation (Catalog)
 */

import { Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class BrowseBooksQueryDto {
  @IsOptional()
  @IsString()
  public category?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  public page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  public limit?: number;
}

export class SearchBooksQueryDto {
  @IsOptional()
  @IsString()
  public search?: string;

  @IsOptional()
  @IsString()
  public title?: string;

  @IsOptional()
  @IsString()
  public author?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  public page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  public limit?: number;
}

export class CreateBookRequestDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  public title!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(150)
  public author!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  public category!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  public price!: number;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(3)
  public currency?: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  public stock!: number;

  @IsOptional()
  @IsString()
  public isbn?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  public description?: string;
}

export class UpdateBookRequestDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  public title?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  public author?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  public category?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  public price?: number;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(3)
  public currency?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  public stock?: number;

  @IsOptional()
  @IsString()
  public isbn?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  public description?: string;
}
