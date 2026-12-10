import { describe, expect, it } from "vitest";
import { Order, OrderItem, OrderStatus } from "../../src/domain/Order";

function createSampleItem(overrides: Partial<ConstructorParameters<typeof OrderItem>[0]> = {}) {
  return new OrderItem({
    productId: "p-1",
    productName: "Teclado mecánico",
    unitPrice: 100,
    quantity: 2,
    ...overrides,
  });
}

describe("OrderItem", () => {
  it("calcula el total de la línea", () => {
    expect(createSampleItem().lineTotal).toBe(200);
  });

  it("rechaza cantidades no positivas", () => {
    expect(() => createSampleItem({ quantity: 0 })).toThrow(
      "Order item quantity must be greater than zero.",
    );
  });

  it("rechaza precios negativos", () => {
    expect(() => createSampleItem({ unitPrice: -1 })).toThrow(
      "Order item unit price cannot be negative.",
    );
  });
});

describe("Order", () => {
  it("nace PENDING y sin descuento", () => {
    const order = Order.create({
      id: "o-1",
      customerId: "c-1",
      items: [createSampleItem()],
    });

    expect(order.status).toBe("PENDING");
    expect(order.total).toBe(order.subtotal);
    expect(order.discountAmount).toBe(0);
    expect(order.appliedCouponCode).toBeNull();
  });

  it("rechaza órdenes sin ítems", () => {
    expect(() =>
      Order.create({ id: "o-1", customerId: "c-1", items: [] }),
    ).toThrow("An order must contain at least one item.");
  });

  it("aplica un cupón sobre el subtotal", () => {
    const order = Order.create({
      id: "o-1",
      customerId: "c-1",
      items: [createSampleItem({ unitPrice: 100, quantity: 2 })],
    });

    order.applyCoupon("LAUNCH10", 10);

    expect(order.subtotal).toBe(200);
    expect(order.discountAmount).toBe(20);
    expect(order.total).toBe(180);
    expect(order.appliedCouponCode).toBe("LAUNCH10");
  });

  it("no aplica cupones a una orden que ya no está PENDING", () => {
    const order = Order.reconstitute({
      id: "o-1",
      customerId: "c-1",
      items: [createSampleItem()],
      status: OrderStatus.PAID,
      currency: "USD",
      appliedCouponCode: null,
      discountAmount: 0,
      createdAt: new Date("2026-01-01T00:00:00Z"),
    });

    expect(() => order.applyCoupon("LAUNCH10", 10)).toThrow(
      'Cannot apply coupon to an order with status "PAID".',
    );
  });

  it("nunca deja el total por debajo de cero", () => {
    const order = Order.reconstitute({
      id: "o-1",
      customerId: "c-1",
      items: [createSampleItem({ unitPrice: 50, quantity: 1 })],
      status: OrderStatus.PENDING,
      currency: "USD",
      appliedCouponCode: "PROMO",
      discountAmount: 999,
      createdAt: new Date("2026-01-01T00:00:00Z"),
    });

    expect(order.total).toBe(0);
  });

  it("reconstituye una orden existente sin volver a validar reglas de creación", () => {
    const createdAt = new Date("2026-01-01T00:00:00Z");
    const order = Order.reconstitute({
      id: "o-9",
      customerId: "c-1",
      items: [createSampleItem()],
      status: OrderStatus.PAID,
      currency: "ARS",
      appliedCouponCode: "LAUNCH10",
      discountAmount: 20,
      createdAt,
    });

    expect(order.id).toBe("o-9");
    expect(order.status).toBe("PAID");
    expect(order.currency).toBe("ARS");
    expect(order.createdAt).toBe(createdAt);
  });
});
