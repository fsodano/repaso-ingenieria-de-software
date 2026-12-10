import { ApplyCouponInputDTO, ApplyCouponOutputDTO } from "./apply-coupon.dto";

export interface ApplyCouponUseCase {
  execute(input: ApplyCouponInputDTO): Promise<ApplyCouponOutputDTO>;
}
