import { Order, OrderStatus } from "../../domain/Order";
import { OrderHttpBody, OrderNotFoundBody } from "./Checkout.HttpSchema";

export type OrderHttpResponse =
  | { httpStatus: 200; body: OrderHttpBody }
  | { httpStatus: 404; body: OrderNotFoundBody };

export class OrderHttpMapper {
  mapToResponse(orderId: string, order: Order | null): OrderHttpResponse {
    if (!order) {
      return {
        httpStatus: 404,
        body: {
          orderId,
          message: `Order "${orderId}" was not found.`,
        },
      };
    }

    return {
      httpStatus: 200,
      body: {
        orderId: order.id,
        status: order.status,
        currency: order.currency,
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        total: order.total,
        appliedCouponCode: order.appliedCouponCode,
        items: order.items.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
        })),
        _links: {
          self: { href: `/orders/${order.id}` },
          ...(order.status === OrderStatus.PENDING
            ? { applyCoupon: { href: `/orders/${order.id}/coupon` } }
            : {}),
        },
      },
    };
  }
}
