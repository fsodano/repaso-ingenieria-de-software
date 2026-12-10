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
     * El contexto de negocio lo agrega la capa de afuera, no el caso de
     * uso: acá sabés qué orden, qué cupón y qué pasó con el descuento.
     * Eso es lo que después te deja preguntar "dame los rechazos de
     * cupón de la última hora" sin grep.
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
