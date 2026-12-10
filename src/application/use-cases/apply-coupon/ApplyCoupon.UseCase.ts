import { IOrderRepository } from "../../ports/IOrder.Repository";
import { ICouponRepository } from "../../ports/ICoupon.Repository";
import { ApplyCouponInputDTO, ApplyCouponOutputDTO } from "./ApplyCoupon.DTO";
import { IApplyCouponUseCase } from "./IApplyCoupon.UseCase";

export class ApplyCouponUseCase implements IApplyCouponUseCase {
  constructor(
    private readonly orderRepo: IOrderRepository,
    private readonly couponRepo: ICouponRepository,
  ) {}

  async execute(input: ApplyCouponInputDTO): Promise<ApplyCouponOutputDTO> {
    const order = await this.orderRepo.findById(input.orderId);
    if (!order) {
      return {
        status: "ORDER_NOT_FOUND",
        orderId: input.orderId,
      };
    }

    const coupon = await this.couponRepo.findByCode(input.couponCode);
    if (!coupon || !coupon.isApplicable(order.subtotal)) {
      return {
        status: "INVALID_COUPON",
        orderId: order.id,
        originalTotal: order.subtotal,
        finalTotal: order.total,
        attemptedCode: input.couponCode,
      };
    }

    const originalTotal = order.subtotal;
    order.applyCoupon(coupon.code, coupon.percentOff);
    await this.orderRepo.save(order);

    return {
      status: "APPLIED",
      orderId: order.id,
      originalTotal,
      finalTotal: order.total,
      appliedCode: coupon.code,
    };
  }
}
