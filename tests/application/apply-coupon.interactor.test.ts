import { describe, expect, it } from "vitest";
import { ApplyCouponInteractor } from "../../src/application/use-cases/apply-coupon/apply-coupon.interactor";
import { Coupon } from "../../src/domain/coupon";
import { Order, OrderItem } from "../../src/domain/order";
import {
  InMemoryCouponRepository,
  InMemoryOrderRepository,
} from "../support/in-memory.repositories";

const IN_30_DAYS = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
const YESTERDAY = new Date(Date.now() - 24 * 60 * 60 * 1000);

function pendingOrder(id = "o-1"): Order {
  return Order.create({
    id,
    customerId: "c-1",
    items: [
      new OrderItem({
        productId: "p-1",
        productName: "Teclado mecánico",
        unitPrice: 100,
        quantity: 2,
      }),
    ],
  });
}

function buildInteractor(orders: Order[] = [], coupons: Coupon[] = []) {
  const orderRepo = new InMemoryOrderRepository(orders);
  const couponRepo = new InMemoryCouponRepository(coupons);
  return { interactor: new ApplyCouponInteractor(orderRepo, couponRepo), orderRepo };
}

describe("ApplyCouponInteractor", () => {
  it("aplica el cupón, persiste la orden y devuelve totales", async () => {
    const coupon = new Coupon({
      code: "LAUNCH10",
      percentOff: 10,
      expiresAt: IN_30_DAYS,
      active: true,
    });
    const { interactor, orderRepo } = buildInteractor([pendingOrder()], [coupon]);

    const output = await interactor.execute({ orderId: "o-1", couponCode: "LAUNCH10" });

    expect(output).toEqual({
      status: "APPLIED",
      orderId: "o-1",
      originalTotal: 200,
      finalTotal: 180,
      appliedCode: "LAUNCH10",
    });

    const saved = await orderRepo.findById("o-1");
    expect(saved?.total).toBe(180);
    expect(saved?.appliedCouponCode).toBe("LAUNCH10");
  });

  it("devuelve ORDER_NOT_FOUND sin tocar los repositorios de cupones", async () => {
    const { interactor } = buildInteractor();

    const output = await interactor.execute({ orderId: "o-404", couponCode: "LAUNCH10" });

    expect(output).toEqual({ status: "ORDER_NOT_FOUND", orderId: "o-404" });
  });

  it("devuelve INVALID_COUPON si el código no existe", async () => {
    const { interactor } = buildInteractor([pendingOrder()]);

    const output = await interactor.execute({ orderId: "o-1", couponCode: "NOPE" });

    expect(output).toEqual({
      status: "INVALID_COUPON",
      orderId: "o-1",
      originalTotal: 200,
      finalTotal: 200,
      attemptedCode: "NOPE",
    });
  });

  it("devuelve INVALID_COUPON si el cupón venció", async () => {
    const expired = new Coupon({
      code: "LAUNCH10",
      percentOff: 10,
      expiresAt: YESTERDAY,
      active: true,
    });
    const { interactor, orderRepo } = buildInteractor([pendingOrder()], [expired]);

    const output = await interactor.execute({ orderId: "o-1", couponCode: "LAUNCH10" });

    expect(output.status).toBe("INVALID_COUPON");
    const saved = await orderRepo.findById("o-1");
    expect(saved?.discountAmount).toBe(0);
  });

  it("devuelve INVALID_COUPON si no se alcanza el mínimo del cupón", async () => {
    const coupon = new Coupon({
      code: "BIGBUY",
      percentOff: 20,
      expiresAt: IN_30_DAYS,
      active: true,
      minSubtotal: 500,
    });
    const { interactor } = buildInteractor([pendingOrder()], [coupon]);

    const output = await interactor.execute({ orderId: "o-1", couponCode: "BIGBUY" });

    expect(output.status).toBe("INVALID_COUPON");
  });
});
