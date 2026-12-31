import { Transform, Type } from "class-transformer";
import { IsDate, IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";

export enum Order {
  ASC = 'asc',
  DESC = 'desc',
}

export enum SortBy {
  NAME = 'name',
  UPDATED_AT = 'updatedAt',
  CREATED_AT = 'createdAt'
}

export class ListRolesDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) => (typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined))
  keyword?: string

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20

  @IsOptional()
  @IsEnum(SortBy)
  sortBy: SortBy = SortBy.UPDATED_AT

  @IsOptional()
  @IsEnum(Order)
  order: Order = (this.sortBy === SortBy.UPDATED_AT ||  this.sortBy === SortBy.CREATED_AT) ? Order.DESC : Order.ASC

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  createdFrom?: Date

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  createdTo?: Date 

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  updatedFrom?: Date 

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  updatedTo?: Date

}