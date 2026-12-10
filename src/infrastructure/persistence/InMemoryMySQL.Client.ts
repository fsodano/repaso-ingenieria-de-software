import { MySQLClient } from "./MySQLOrder.Repository";

/**
 * Cliente MySQL de mentira, sólo para levantar el ejemplo sin una base.
 * Entiende las cuatro queries que hacen los repositorios y nada más.
 * En un proyecto real acá va el driver (mysql2, pg, el que uses).
 */
export interface DemoDatabase {
  orders: Array<Record<string, unknown>>;
  orderItems: Array<Record<string, unknown>>;
  coupons: Array<Record<string, unknown>>;
}

export class InMemoryMySQLClient implements MySQLClient {
  constructor(private readonly db: DemoDatabase) {}

  async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    const [first] = params;

    if (sql.includes("FROM orders")) {
      return this.db.orders.filter((row) => row.id === first) as T[];
    }

    if (sql.includes("FROM order_items")) {
      return this.db.orderItems.filter((row) => row.order_id === first) as T[];
    }

    if (sql.includes("FROM coupons")) {
      return this.db.coupons.filter((row) => row.code === first) as T[];
    }

    if (sql.startsWith("UPDATE orders")) {
      const [status, currency, appliedCouponCode, discountAmount, id] = params;
      const row = this.db.orders.find((order) => order.id === id);
      if (row) {
        Object.assign(row, {
          status,
          currency,
          applied_coupon_code: appliedCouponCode,
          discount_amount: discountAmount,
        });
      }
      return [] as T[];
    }

    throw new Error(`InMemoryMySQLClient no entiende esta query: ${sql}`);
  }
}
