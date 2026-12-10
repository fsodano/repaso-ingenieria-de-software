import { ApplyCouponInteractor } from "./application/use-cases/apply-coupon/apply-coupon.interactor";
import { ApplyCouponHttpMapper } from "./infrastructure/http/apply-coupon.mapper";
import { CheckoutController } from "./infrastructure/http/checkout.controller";
import { MySQLCouponRepository } from "./infrastructure/persistence/mysql-coupon.repository";
import { MySQLClient } from "./infrastructure/persistence/mysql-order.repository";
import { MySQLOrderRepository } from "./infrastructure/persistence/mysql-order.repository";

export function buildCheckoutController(db: MySQLClient): CheckoutController {
  const orderRepository = new MySQLOrderRepository(db);
  const couponRepository = new MySQLCouponRepository(db);
  const applyCouponInteractor = new ApplyCouponInteractor(
    orderRepository,
    couponRepository,
  );
  const mapper = new ApplyCouponHttpMapper();

  return new CheckoutController(applyCouponInteractor, mapper);
}
