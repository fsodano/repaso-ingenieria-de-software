export interface ApplyCouponInputDTO {
  orderId: string;
  couponCode: string;
}

export type ApplyCouponOutputDTO =
  | {
      status: "APPLIED";
      orderId: string;
      originalTotal: number;
      finalTotal: number;
      appliedCode: string;
    }
  | {
      status: "INVALID_COUPON";
      orderId: string;
      originalTotal: number;
      finalTotal: number;
      attemptedCode: string;
    }
  | {
      status: "ORDER_NOT_FOUND";
      orderId: string;
    };
