import { ApplyCouponUseCase } from "../../application/use-cases/apply-coupon/apply-coupon.use-case";
import {
  ApplyCouponHttpMapper,
  ApplyCouponHttpRequestDTO,
  ApplyCouponHttpResponseDTO,
} from "./apply-coupon.mapper";

export class CheckoutController {
  constructor(
    private readonly applyCouponUseCase: ApplyCouponUseCase,
    private readonly mapper: ApplyCouponHttpMapper,
  ) {}

  async handleApplyCoupon(
    req: ApplyCouponHttpRequestDTO,
  ): Promise<ApplyCouponHttpResponseDTO> {
    const inputDTO = this.mapper.toInputDTO(req);
    const outputDTO = await this.applyCouponUseCase.execute(inputDTO);
    return this.mapper.toHttpResponseDTO(outputDTO);
  }
}
