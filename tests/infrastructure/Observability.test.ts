import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { buildHttpApp } from "../../src/infrastructure/http/Express.App";
import {
  DemoDatabase,
  InMemoryMySQLClient,
} from "../../src/infrastructure/persistence/InMemoryMySQL.Client";

const IN_30_DAYS = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

function seed(): DemoDatabase {
  return {
    orders: [
      {
        id: "o-1",
        customer_id: "c-1",
        status: "PENDING",
        currency: "USD",
        applied_coupon_code: null,
        discount_amount: 0,
        created_at: new Date(),
      },
    ],
    orderItems: [
      {
        order_id: "o-1",
        product_id: "p-1",
        product_name: "Teclado mecánico",
        unit_price: 100,
        quantity: 2,
      },
    ],
    coupons: [
      {
        code: "LAUNCH10",
        percent_off: 10,
        expires_at: IN_30_DAYS,
        active: true,
        min_subtotal: null,
      },
    ],
  };
}

async function readEvents(path: string): Promise<Record<string, unknown>[]> {
  // El evento se escribe después de que sale la respuesta, así que se
  // espera a que aparezca la línea en vez de asumir que ya está.
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const content = await readFile(path, "utf8");
      const lines = content.trim().split("\n").filter(Boolean);
      if (lines.length > 0) {
        return lines.map((line) => JSON.parse(line));
      }
    } catch {
      // todavía no existe
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("el wide event no se escribió");
}

describe("wide event de una transacción", () => {
  let logFile: string;

  beforeEach(async () => {
    const directory = await mkdtemp(join(tmpdir(), "checkout-api-"));
    logFile = join(directory, "observability.ndjson");
    process.env.OBSERVABILITY_LOG_FILE = logFile;
  });

  it("escribe una sola línea con el contexto de la request", async () => {
    const res = await request(buildHttpApp(new InMemoryMySQLClient(seed())))
      .post("/orders/o-1/coupon")
      .send({ code: "LAUNCH10" });

    expect(res.headers["x-request-id"]).toBeDefined();

    const [event] = await readEvents(logFile);

    expect(event).toMatchObject({
      service: "checkout-api",
      method: "POST",
      path: "/orders/o-1/coupon",
      status_code: 200,
      outcome: "success",
      order_id: "o-1",
      coupon_code: "LAUNCH10",
      coupon_status: "APPLIED",
      total_before: 200,
      total_after: 180,
      db: { queries: 4 },
    });
    expect(event?.request_id).toBe(res.headers["x-request-id"]);
    expect(typeof event?.duration_ms).toBe("number");
  });

  it("registra el 404 con el mismo formato", async () => {
    await request(buildHttpApp(new InMemoryMySQLClient(seed())))
      .post("/orders/o-404/coupon")
      .send({ code: "LAUNCH10" });

    const [event] = await readEvents(logFile);

    expect(event).toMatchObject({
      status_code: 404,
      order_id: "o-404",
      coupon_status: "ORDER_NOT_FOUND",
    });
  });
});
