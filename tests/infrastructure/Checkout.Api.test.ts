import request from "supertest";
import { describe, expect, it } from "vitest";
import { buildHttpApp } from "../../src/infrastructure/http/Express.App";
import {
  DemoDatabase,
  InMemoryMySQLClient,
} from "../../src/infrastructure/persistence/InMemoryMySQL.Client";

const IN_30_DAYS = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
const YESTERDAY = new Date(Date.now() - 24 * 60 * 60 * 1000);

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
      {
        code: "OLD10",
        percent_off: 10,
        expires_at: YESTERDAY,
        active: true,
        min_subtotal: null,
      },
    ],
  };
}

function buildApp(db: DemoDatabase = seed()) {
  return buildHttpApp(new InMemoryMySQLClient(db));
}

describe("GET /orders/:orderId", () => {
  it("devuelve la orden con totales y links", async () => {
    const res = await request(buildApp()).get("/orders/o-1");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      orderId: "o-1",
      status: "PENDING",
      currency: "USD",
      subtotal: 200,
      discountAmount: 0,
      total: 200,
      appliedCouponCode: null,
      items: [
        {
          productId: "p-1",
          productName: "Teclado mecánico",
          unitPrice: 100,
          quantity: 2,
          lineTotal: 200,
        },
      ],
      _links: {
        self: { href: "/orders/o-1" },
        applyCoupon: { href: "/orders/o-1/coupon" },
      },
    });
  });

  it("devuelve 404 cuando la orden no existe", async () => {
    const res = await request(buildApp()).get("/orders/o-404");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      orderId: "o-404",
      message: 'Order "o-404" was not found.',
    });
  });
});

describe("POST /orders/:orderId/coupon", () => {
  it("aplica el cupón y devuelve los totales con el link a la orden", async () => {
    const res = await request(buildApp())
      .post("/orders/o-1/coupon")
      .send({ code: "LAUNCH10" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      orderId: "o-1",
      originalTotal: 200,
      finalTotal: 180,
      appliedCode: "LAUNCH10",
      message: "Coupon LAUNCH10 applied.",
      _links: { order: { href: "/orders/o-1" } },
    });
  });

  it("persiste el descuento en la orden", async () => {
    const db = seed();
    await request(buildApp(db))
      .post("/orders/o-1/coupon")
      .send({ code: "LAUNCH10" });

    expect(db.orders[0]?.discount_amount).toBe(20);
    expect(db.orders[0]?.applied_coupon_code).toBe("LAUNCH10");
  });

  it("no incluye el link para aplicar cupón si la orden ya está paga", async () => {
    const db = seed();
    db.orders[0]!.status = "PAID";

    const res = await request(buildApp(db)).get("/orders/o-1");

    expect(res.body._links).toEqual({ self: { href: "/orders/o-1" } });
  });

  it("devuelve 404 cuando la orden no existe", async () => {
    const res = await request(buildApp())
      .post("/orders/o-404/coupon")
      .send({ code: "LAUNCH10" });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      orderId: "o-404",
      message: 'Order "o-404" was not found.',
    });
  });

  it("devuelve 400 con la orden intacta cuando el cupón venció", async () => {
    const res = await request(buildApp())
      .post("/orders/o-1/coupon")
      .send({ code: "OLD10" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      orderId: "o-1",
      originalTotal: 200,
      finalTotal: 200,
      message: 'Coupon "OLD10" is invalid or not applicable.',
      _links: { order: { href: "/orders/o-1" } },
    });
  });

  it("devuelve 400 cuando el body no tiene el código", async () => {
    const res = await request(buildApp()).post("/orders/o-1/coupon").send({});

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Invalid request body." });
  });
});
