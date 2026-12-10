import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import {
  ApplyCouponAppliedSchema,
  ApplyCouponRejectedSchema,
  ApplyCouponRequestSchema,
  BadRequestSchema,
  OrderHttpSchema,
  OrderNotFoundSchema,
} from "./Checkout.HttpSchema";

const orderIdParam = z.object({
  orderId: z.string().describe("Identificador de la orden."),
});

const json = (schema: z.ZodType) => ({
  "application/json": { schema },
});

export function buildOpenApiDocument() {
  const registry = new OpenAPIRegistry();

  registry.registerPath({
    method: "get",
    path: "/orders/{orderId}",
    summary: "Obtiene una orden con sus totales",
    description:
      "Devuelve la orden con los links a lo que se puede hacer después. Si la orden está pendiente, incluye el link para aplicarle un cupón.",
    request: { params: orderIdParam },
    responses: {
      200: { description: "Orden encontrada.", content: json(OrderHttpSchema) },
      404: {
        description: "La orden no existe.",
        content: json(OrderNotFoundSchema),
      },
    },
  });

  registry.registerPath({
    method: "post",
    path: "/orders/{orderId}/coupon",
    summary: "Aplica un cupón a una orden pendiente",
    description:
      "Crea la aplicación del cupón sobre la orden. Si el cupón no existe, venció o no alcanza el mínimo, devuelve 400 con la orden intacta.",
    request: {
      params: orderIdParam,
      body: {
        required: true,
        content: json(ApplyCouponRequestSchema),
      },
    },
    responses: {
      200: {
        description: "Cupón aplicado.",
        content: json(ApplyCouponAppliedSchema),
      },
      400: {
        description:
          "Cupón inválido, vencido o no aplicable a esta orden, o body con otra forma.",
        content: json(
          z.union([ApplyCouponRejectedSchema, BadRequestSchema]),
        ),
      },
      404: {
        description: "La orden no existe.",
        content: json(OrderNotFoundSchema),
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/openapi.json",
    summary: "El contrato de esta API",
    responses: {
      200: { description: "Documento OpenAPI 3.1." },
    },
  });

  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: "3.1.0",
    info: {
      title: "Checkout API",
      version: "1.0.0",
      description:
        "Ejemplo de Clean Architecture: órdenes y cupones con links en las respuestas.",
    },
  });
}
