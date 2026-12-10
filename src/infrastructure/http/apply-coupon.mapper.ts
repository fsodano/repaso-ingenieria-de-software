import {
  ApplyCouponInputDTO,
  ApplyCouponOutputDTO,
} from "../../application/use-cases/apply-coupon/apply-coupon.dto";

export interface ApplyCouponHttpRequestDTO {
  orderId: string;
  coupon_code: string;
}

export interface ApplyCouponHttpResponseDTO {
  httpStatus: number;
  body: {
    orderId: string;
    message: string;
    originalTotal?: number;
    finalTotal?: number;
    appliedCode?: string;
  };
}

export class ApplyCouponHttpMapper {
  toInputDTO(req: ApplyCouponHttpRequestDTO): ApplyCouponInputDTO {
    return {
      orderId: req.orderId,
      couponCode: req.coupon_code,
    };
  }

  toHttpResponseDTO(output: ApplyCouponOutputDTO): ApplyCouponHttpResponseDTO {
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
          },
        };
    }
  }
}
