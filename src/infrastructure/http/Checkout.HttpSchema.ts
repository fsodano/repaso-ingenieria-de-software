import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { OrderStatus } from "../../domain/Order";
import { z } from "zod";

extendZodWithOpenApi(z);

export const LinkSchema = z
  .object({
    href: z.string().describe("Ruta relativa del recurso."),
  })
  .openapi("Link");

export const OrderItemHttpSchema = z
  .object({
    productId: z.string(),
    productName: z.string(),
    unitPrice: z.number(),
    quantity: z.number().int(),
    lineTotal: z.number(),
  })
  .openapi("OrderItem");

export const OrderLinksSchema = z
  .object({
    self: LinkSchema,
    applyCoupon: LinkSchema.optional().describe(
      "Sólo aparece si la orden está pendiente de pago.",
    ),
  })
  .openapi("OrderLinks");

export const OrderHttpSchema = z
  .object({
    orderId: z.string(),
    status: z.enum(OrderStatus),
    currency: z.string(),
    subtotal: z.number(),
    discountAmount: z.number(),
    total: z.number(),
    appliedCouponCode: z.string().nullable(),
    items: z.array(OrderItemHttpSchema),
    _links: OrderLinksSchema,
  })
  .openapi("Order");

export const ApplyCouponRequestSchema = z
  .object({
    code: z.string().min(1).describe("Código del cupón a aplicar."),
  })
  .openapi("ApplyCouponRequest");

export const ApplyCouponLinksSchema = z
  .object({
    order: LinkSchema,
  })
  .openapi("ApplyCouponLinks");

export const ApplyCouponAppliedSchema = z
  .object({
    orderId: z.string(),
    originalTotal: z.number(),
    finalTotal: z.number(),
    appliedCode: z.string(),
    message: z.string(),
    _links: ApplyCouponLinksSchema,
  })
  .openapi("CouponApplied");

export const ApplyCouponRejectedSchema = z
  .object({
    orderId: z.string(),
    originalTotal: z.number(),
    finalTotal: z.number(),
    message: z.string(),
    _links: ApplyCouponLinksSchema,
  })
  .openapi("CouponRejected");

export const OrderNotFoundSchema = z
  .object({
    orderId: z.string(),
    message: z.string(),
  })
  .openapi("OrderNotFound");

export const BadRequestSchema = z
  .object({
    message: z.string(),
  })
  .openapi("BadRequest");

export type OrderHttpBody = z.infer<typeof OrderHttpSchema>;
export type ApplyCouponRequest = z.infer<typeof ApplyCouponRequestSchema>;
export type ApplyCouponAppliedBody = z.infer<typeof ApplyCouponAppliedSchema>;
export type ApplyCouponRejectedBody = z.infer<typeof ApplyCouponRejectedSchema>;
export type OrderNotFoundBody = z.infer<typeof OrderNotFoundSchema>;
export type BadRequestBody = z.infer<typeof BadRequestSchema>;
