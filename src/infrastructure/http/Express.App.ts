import express, { Express } from "express";
import { z } from "zod";
import { buildCheckoutController } from "../../CompositionRoot";
import { wideEventMiddleware } from "../observability/WideEvent.Middleware";
import { InstrumentedMySQLClient } from "../persistence/InstrumentedMySQL.Client";
import { MySQLClient } from "../persistence/MySQLOrder.Repository";
import { ApplyCouponRequestSchema } from "./Checkout.HttpSchema";
import { buildOpenApiDocument } from "./Checkout.OpenApi";

const orderIdParamSchema = z.object({ orderId: z.string().min(1) });

/**
 * El adaptador HTTP: recibe el request, valida la forma, el controller lo
 * traduce a DTO y el caso de uso decide. Los links de las respuestas
 * (HATEOAS) dicen qué se puede hacer después.
 */
export function buildHttpApp(db: MySQLClient): Express {
  const controller = buildCheckoutController(new InstrumentedMySQLClient(db));
  const app = express();

  app.use(wideEventMiddleware());
  app.use(express.json());

  app.get("/orders/:orderId", async (req, res) => {
    const params = orderIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ message: "Invalid orderId." });
      return;
    }

    const response = await controller.handleGetOrder(params.data.orderId);
    res.status(response.httpStatus).json(response.body);
  });

  app.post("/orders/:orderId/coupon", async (req, res) => {
    const params = orderIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ message: "Invalid orderId." });
      return;
    }

    const body = ApplyCouponRequestSchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ message: "Invalid request body." });
      return;
    }

    const response = await controller.handleApplyCoupon(
      params.data.orderId,
      body.data,
    );
    res.status(response.httpStatus).json(response.body);
  });

  app.get("/openapi.json", (_req, res) => {
    res.json(buildOpenApiDocument());
  });

  return app;
}
