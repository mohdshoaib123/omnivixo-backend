import { IsMongoId } from "class-validator";

export class CatalogIdParamsDto {
  @IsMongoId()
  id!: string;
}

export class ProductIdParamsDto {
  @IsMongoId()
  productId!: string;
}

export class ShopIdParamsDto {
  @IsMongoId()
  shopId!: string;
}

export class ServiceIdParamsDto {
  @IsMongoId()
  serviceId!: string;
}
