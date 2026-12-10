import { OrderRepository } from "../../application/ports/order.repository";
import { Order } from "../../domain/order";
import {
  MySQLOrderItemRow,
  MySQLOrderMapper,
  MySQLOrderRow,
} from "./mysql-order.mapper";

// Minimal DB client interface so this compiles cleanly without tying to a specific driver
export interface MySQLClient {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
}

export class MySQLOrderRepository implements OrderRepository {
  constructor(private readonly db: MySQLClient) {}

  async findById(id: string): Promise<Order | null> {
    const orderRows = await this.db.query<MySQLOrderRow>(
      "SELECT id, customer_id, status, currency, applied_coupon_code, discount_amount, created_at FROM orders WHERE id = ? LIMIT 1",
      [id],
    );

    const orderRow = orderRows[0];
    if (!orderRow) {
      return null;
    }

    const itemRows = await this.db.query<MySQLOrderItemRow>(
      "SELECT order_id, product_id, product_name, unit_price, quantity FROM order_items WHERE order_id = ?",
      [id],
    );

    return MySQLOrderMapper.toDomain(orderRow, itemRows);
  }

  async save(order: Order): Promise<void> {
    const row = MySQLOrderMapper.toOrderRow(order);

    await this.db.query(
      `UPDATE orders
       SET status = ?, currency = ?, applied_coupon_code = ?, discount_amount = ?
       WHERE id = ?`,
      [row.status, row.currency, row.applied_coupon_code, row.discount_amount, row.id],
    );
  }
}
