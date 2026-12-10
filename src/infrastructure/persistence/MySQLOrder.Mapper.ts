import { Order, OrderItem, OrderStatus } from "../../domain/Order";

export interface MySQLOrderRow {
  id: string;
  customer_id: string;
  status: OrderStatus;
  currency: string;
  applied_coupon_code: string | null;
  discount_amount: number;
  created_at: Date;
}

export interface MySQLOrderItemRow {
  order_id: string;
  product_id: string;
  product_name: string;
  unit_price: number;
  quantity: number;
}

export class MySQLOrderMapper {
  static mapToDomain(orderRow: MySQLOrderRow, itemRows: MySQLOrderItemRow[]): Order {
    const items = itemRows.map(
      (row) =>
        new OrderItem({
          productId: row.product_id,
          productName: row.product_name,
          unitPrice: Number(row.unit_price),
          quantity: row.quantity,
        }),
    );

    return Order.reconstitute({
      id: orderRow.id,
      customerId: orderRow.customer_id,
      items,
      status: orderRow.status,
      currency: orderRow.currency,
      appliedCouponCode: orderRow.applied_coupon_code,
      discountAmount: Number(orderRow.discount_amount),
      createdAt: new Date(orderRow.created_at),
    });
  }

  static mapToOrderRow(order: Order): MySQLOrderRow {
    return {
      id: order.id,
      customer_id: order.customerId,
      status: order.status,
      currency: order.currency,
      applied_coupon_code: order.appliedCouponCode,
      discount_amount: order.discountAmount,
      created_at: order.createdAt,
    };
  }
}
