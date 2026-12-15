import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ParseObjectIdPipe } from "@nestjs/mongoose";
import { ProductsService } from "./product.service.js";
import { PaginationQueryDto, ProductQueryDto } from "./dto/product.query.ts.js";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard.js";
import { RolesGuard } from "../common/guards/roles.guard.js";
import { Roles } from "../common/decorators/roles.decorator.js";
import type{ AuthenticatedRequest } from "../common/types/auth.type.js";
import { CreateProductDto, CreateProductVariantDto,  UpdateProductDto, UpdateProductVariantDto, VendorProductsQueryDto } from "./dto/product.dto.js";



/* ===================== PUBLIC ===================== */



@Controller("catalog/products")
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(@Query() query: ProductQueryDto) {
    return this.productsService.findAll(query);
  }

  @Get(":id")
  findOne(@Param("id", ParseObjectIdPipe) id: string) {
    return this.productsService.findOne(id);
  }

  @Get(":id/variants")
  listVariants(@Param("id", ParseObjectIdPipe) id: string) {
    return this.productsService.findProductVariants(id);
  }

  @Get(":id/media")
  listMedia(@Param("id",ParseObjectIdPipe) id:string ) {
    return this.productsService.findProductMedia(id);
  }

 @Get(":id/reviews")
findProductReviews(
  @Param("id", ParseObjectIdPipe) id: string,
  @Query() query: PaginationQueryDto,
) {
  return this.productsService.findProductReviews(id, query);
}
}

/* ===================== VENDOR ===================== */

@Controller("vendor/products")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("vendor")
export class VendorProductsController {
  constructor(private readonly productsService: ProductsService) {}

 @Get()
findVendorProducts(
  @Req() request: AuthenticatedRequest,
  @Query() query: VendorProductsQueryDto,
) {
  return this.productsService.findVendorProducts(request.user.sub, query);
}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateProductDto,
  ) {
    return this.productsService.createVendorProduct(request.user.sub, dto);
  }

  @Get(":id")
 findVendorProduct(@Req() request: AuthenticatedRequest,  @Param("id", ParseObjectIdPipe) id: string) {
    return this.productsService.findVendorProduct(request.user.sub, id);
  }

 @Patch(":id")
updateVendorProduct(
  @Req() request: AuthenticatedRequest,
  @Param("id", ParseObjectIdPipe) id: string,
  @Body() dto: UpdateProductDto,
) {
  return this.productsService.updateVendorProduct(request.user.sub, id, dto);
}

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  archive(
    @Req() request: AuthenticatedRequest,
    @Param("id", ParseObjectIdPipe) id: string,
  ): Promise<void> {
    return this.productsService.archive(request.user.sub, id);
  }

  @Get(":productId/variants")
  getProductVariants(
    @Req() request: AuthenticatedRequest,
    @Param("productId", ParseObjectIdPipe) productId: string,
  ) {
    return this.productsService.getProductVariants(
      request.user.sub,
      productId,
    );
  }

  @Post(":productId/variants")
  createVariant(
    @Req() request: AuthenticatedRequest,
    @Param("productId", ParseObjectIdPipe) productId: string,
    @Body() dto: CreateProductVariantDto,
  ) {
    return this.productsService.createVariant(request.user.sub, productId, dto);
  }

  @Get(":productId/variants/:variantId")
  getProductVariant(
    @Req() request: AuthenticatedRequest,
    @Param("productId", ParseObjectIdPipe) productId: string,
    @Param("variantId", ParseObjectIdPipe) variantId: string,
  ) {
    return this.productsService.getProductVariant(
      request.user.sub,
      productId,
      variantId,
    );
  }
@Patch(":productId/variants/:variantId")
updateVendorVariant(
  @Req() request: AuthenticatedRequest,
  @Param("productId", ParseObjectIdPipe) productId: string,
  @Param("variantId", ParseObjectIdPipe) variantId: string,
  @Body() dto: UpdateProductVariantDto,
) {
  return this.productsService.updateVendorVariant(request.user.sub, productId, variantId, dto);
}

  @Delete(":productId/variants/:variantId")
  @HttpCode(HttpStatus.NO_CONTENT)
  archiveVariant(
    @Req() request: AuthenticatedRequest,
    @Param("productId", ParseObjectIdPipe) productId: string,
    @Param("variantId", ParseObjectIdPipe) variantId: string,
  ): Promise<void> {
    return this.productsService.archiveVariant(
      request.user.sub,
      productId,
      variantId,
    );
  }
}
