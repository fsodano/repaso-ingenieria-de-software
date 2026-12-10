import { IApplyCouponUseCase } from "../../application/use-cases/apply-coupon/IApplyCoupon.UseCase";
import { IGetOrderUseCase } from "../../application/use-cases/get-order/IGetOrder.UseCase";
import {
  ApplyCouponHttpMapper,
  ApplyCouponHttpResponse,
} from "./ApplyCoupon.HttpMapper";
import { ApplyCouponRequest } from "./Checkout.HttpSchema";
import { OrderHttpMapper, OrderHttpResponse } from "./Order.HttpMapper";

export class CheckoutController {
  constructor(
    private readonly applyCouponUseCase: IApplyCouponUseCase,
    private readonly getOrderUseCase: IGetOrderUseCase,
    private readonly applyCouponMapper: ApplyCouponHttpMapper,
    private readonly orderMapper: OrderHttpMapper,
  ) {}

  async handleGetOrder(orderId: string): Promise<OrderHttpResponse> {
    const order = await this.getOrderUseCase.execute({ orderId });
    return this.orderMapper.mapToResponse(orderId, order);
  }

  async handleApplyCoupon(
    orderId: string,
    body: ApplyCouponRequest,
  ): Promise<ApplyCouponHttpResponse> {
    const inputDTO = this.applyCouponMapper.mapToInputDTO(orderId, body);
    const outputDTO = await this.applyCouponUseCase.execute(inputDTO);
    return this.applyCouponMapper.mapToHttpResponseDTO(orderId, outputDTO);
  }
}
