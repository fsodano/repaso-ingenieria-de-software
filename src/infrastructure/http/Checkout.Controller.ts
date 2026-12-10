import { IApplyCouponUseCase } from "../../application/use-cases/apply-coupon/IApplyCoupon.UseCase";
import { IGetOrderUseCase } from "../../application/use-cases/get-order/IGetOrder.UseCase";
import { currentWideEvent } from "../observability/WideEvent.Context";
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
    this.enrichWideEvent({ order_id: orderId });
    return this.orderMapper.mapToResponse(orderId, order);
  }

  async handleApplyCoupon(
    orderId: string,
    body: ApplyCouponRequest,
  ): Promise<ApplyCouponHttpResponse> {
    const inputDTO = this.applyCouponMapper.mapToInputDTO(orderId, body);
    const outputDTO = await this.applyCouponUseCase.execute(inputDTO);
    const response = this.applyCouponMapper.mapToHttpResponseDTO(
      orderId,
      outputDTO,
    );

    /**
     * Acá agregás la orden, el cupón y qué pasó con el descuento. Esos
     * campos son los que después te dejan filtrar por estado.
     */
    this.enrichWideEvent({
      order_id: orderId,
      coupon_code: body.code,
      coupon_status: outputDTO.status,
      ...("finalTotal" in outputDTO
        ? {
            total_before: outputDTO.originalTotal,
            total_after: outputDTO.finalTotal,
          }
        : {}),
    });

    return response;
  }

  private enrichWideEvent(fields: Record<string, unknown>): void {
    const event = currentWideEvent();
    if (event) {
      Object.assign(event, fields);
    }
  }
}
