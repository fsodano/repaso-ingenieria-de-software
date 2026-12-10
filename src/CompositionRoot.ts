import { ApplyCouponUseCase } from "./application/use-cases/apply-coupon/ApplyCoupon.UseCase";
import { GetOrderUseCase } from "./application/use-cases/get-order/GetOrder.UseCase";
import { ApplyCouponHttpMapper } from "./infrastructure/http/ApplyCoupon.HttpMapper";
import { CheckoutController } from "./infrastructure/http/Checkout.Controller";
import { OrderHttpMapper } from "./infrastructure/http/Order.HttpMapper";
import { MySQLCouponRepository } from "./infrastructure/persistence/MySQLCoupon.Repository";
import {
  MySQLClient,
  MySQLOrderRepository,
} from "./infrastructure/persistence/MySQLOrder.Repository";

export function buildCheckoutController(db: MySQLClient): CheckoutController {
  const orderRepository = new MySQLOrderRepository(db);
  const couponRepository = new MySQLCouponRepository(db);
  const applyCouponUseCase = new ApplyCouponUseCase(
    orderRepository,
    couponRepository,
  );
  const getOrderUseCase = new GetOrderUseCase(orderRepository);

  return new CheckoutController(
    applyCouponUseCase,
    getOrderUseCase,
    new ApplyCouponHttpMapper(),
    new OrderHttpMapper(),
  );
}
