import { CouponRepository } from "../../src/application/ports/coupon.repository";
import { OrderRepository } from "../../src/application/ports/order.repository";
import { Coupon } from "../../src/domain/coupon";
import { Order } from "../../src/domain/order";

/**
 * Dobles de prueba en memoria: implementan los mismos puertos que MySQL
 * pero guardan en un Map. El caso de uso no nota la diferencia.
 */
export class InMemoryOrderRepository implements OrderRepository {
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

export class InMemoryCouponRepository implements CouponRepository {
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
