import { Coupon } from "../../domain/Coupon";

export interface ICouponRepository {
  findByCode(code: string): Promise<Coupon | null>;
}
