import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, ArrayUnique, IsArray, IsDate, IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from "class-validator";

export enum Order {
  ASC = 'ascending',
  DESC = 'descending',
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
  sortBy: string = SortBy.UPDATED_AT

  @IsOptional()
  @IsEnum(Order)
  order: string = Order.DESC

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