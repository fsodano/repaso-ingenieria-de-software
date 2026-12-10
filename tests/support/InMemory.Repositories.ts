import { ICouponRepository } from "../../src/application/ports/ICoupon.Repository";
import { IOrderRepository } from "../../src/application/ports/IOrder.Repository";
import { Coupon } from "../../src/domain/Coupon";
import { Order } from "../../src/domain/Order";

/**
 * Dobles de prueba en memoria: implementan los mismos puertos que MySQL
 * pero guardan en un Map. El caso de uso no nota la diferencia.
 */
export class InMemoryOrderRepository implements IOrderRepository {
  private readonly orders = new Map<string, Order>();

  constructor(seed: Order[] = []) {
    for (const order of seed) {
      this.orders.set(order.id, order);
    }
  }

  async findById(id: string): Promise<Order | null> {
    return this.orders.get(id) ?? null;
  }

  async save(order: Order): Promise<void> {
    this.orders.set(order.id, order);
  }
}

export class InMemoryCouponRepository implements ICouponRepository {
  private readonly coupons = new Map<string, Coupon>();

  constructor(seed: Coupon[] = []) {
    for (const coupon of seed) {
      this.coupons.set(coupon.code, coupon);
    }
  }

  async findByCode(code: string): Promise<Coupon | null> {
    return this.coupons.get(code) ?? null;
  }
}
