import { randomUUID } from "node:crypto";
import { NextFunction, Request, Response } from "express";
import {
  runWithWideEvent,
  WideEventFields,
} from "./WideEvent.Context";
import { writeWideEvent } from "./WideEvent.Log";

/**
 * Un solo evento por request, escrito al final, con todo el contexto
 * adentro. En vez de diez console.log sueltos que después no podés
 * cruzar, tenés una línea con request_id, status, duración, la orden,
 * el cupón y lo que tardó la base.
 *
 * El orden importa: los campos que ya conocés se cargan al principio y
 * el resto se va agregando (controller, repositorio) sobre el mismo
 * objeto. Cuando `finish` dispara, se escribe una única línea.
 */
export function wideEventMiddleware() {
  return (req: Request, res: Response, next: NextFunction): void => {
    const startedAt = process.hrtime.bigint();

    const event: WideEventFields = {
      ts: new Date().toISOString(),
      request_id: randomUUID(),
      service: "checkout-api",
      version: process.env.APP_VERSION ?? "dev",
      method: req.method,
      path: req.originalUrl,
    };

    // Le devolvemos el id al cliente: con ese id buscás la línea exacta.
    res.setHeader("x-request-id", String(event.request_id));

    // Todo lo que corra dentro de este callback ve el mismo evento.
    runWithWideEvent(event, () => {
      res.on("finish", () => {
        event.status_code = res.statusCode;
        event.outcome = res.statusCode >= 500 ? "error" : "success";
        event.duration_ms =
          Number(process.hrtime.bigint() - startedAt) / 1_000_000;

        // No se espera: la respuesta ya salió, esto es telemetría.
        void writeWideEvent(event).catch((error: unknown) => {
          console.error("No se pudo escribir el wide event", error);
        });
      });

      next();
    });
  };
}
