import {
  ApplyCouponInputDTO,
  ApplyCouponOutputDTO,
} from "../../application/use-cases/apply-coupon/ApplyCoupon.DTO";
import {
  ApplyCouponAppliedBody,
  ApplyCouponRejectedBody,
  OrderNotFoundBody,
} from "./Checkout.HttpSchema";

export type ApplyCouponHttpResponse =
  | { httpStatus: 200; body: ApplyCouponAppliedBody }
  | { httpStatus: 400; body: ApplyCouponRejectedBody }
  | { httpStatus: 404; body: OrderNotFoundBody };

export class ApplyCouponHttpMapper {
  mapToInputDTO(orderId: string, body: { code: string }): ApplyCouponInputDTO {
    return {
      orderId,
      couponCode: body.code,
    };
  }

  mapToHttpResponseDTO(
    orderId: string,
    output: ApplyCouponOutputDTO,
  ): ApplyCouponHttpResponse {
    const orderLink = { order: { href: `/orders/${orderId}` } };

    switch (output.status) {
      case "ORDER_NOT_FOUND":
        return {
          httpStatus: 404,
          body: {
            orderId: output.orderId,
            message: `Order "${output.orderId}" was not found.`,
          },
        };

      case "INVALID_COUPON":
        return {
          httpStatus: 400,
          body: {
            orderId: output.orderId,
            originalTotal: output.originalTotal,
            finalTotal: output.finalTotal,
            message: `Coupon "${output.attemptedCode}" is invalid or not applicable.`,
            _links: orderLink,
          },
        };

      case "APPLIED":
        return {
          httpStatus: 200,
          body: {
            orderId: output.orderId,
            originalTotal: output.originalTotal,
            finalTotal: output.finalTotal,
            appliedCode: output.appliedCode,
            message: `Coupon ${output.appliedCode} applied.`,
            _links: orderLink,
          },
        };
    }
  }
}
