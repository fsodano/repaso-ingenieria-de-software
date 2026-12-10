import { Coupon } from "../../domain/coupon";

export interface CouponRepository {
  findByCode(code: string): Promise<Coupon | null>;
}
