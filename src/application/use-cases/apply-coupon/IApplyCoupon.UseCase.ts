import { ApplyCouponInputDTO, ApplyCouponOutputDTO } from "./ApplyCoupon.DTO";

export interface IApplyCouponUseCase {
  execute(input: ApplyCouponInputDTO): Promise<ApplyCouponOutputDTO>;
}
