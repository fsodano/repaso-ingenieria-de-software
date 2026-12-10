import { buildHttpApp } from "./infrastructure/http/Express.App";
import { InMemoryMySQLClient } from "./infrastructure/persistence/InMemoryMySQL.Client";

const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

const db = new InMemoryMySQLClient({
  orders: [
    {
      id: "o-1",
      customer_id: "c-1",
      status: "PENDING",
      currency: "USD",
      applied_coupon_code: null,
      discount_amount: 0,
      created_at: new Date(),
    },
  ],
  orderItems: [
    {
      order_id: "o-1",
      product_id: "p-1",
      product_name: "Teclado mecánico",
      unit_price: 100,
      quantity: 2,
    },
  ],
  coupons: [
    {
      code: "LAUNCH10",
      percent_off: 10,
      expires_at: in30Days,
      active: true,
      min_subtotal: null,
    },
  ],
});

const port = Number(process.env.PORT ?? 3000);

buildHttpApp(db).listen(port, () => {
  console.log(`Escuchando en http://localhost:${port}`);
  console.log(`Contrato: http://localhost:${port}/openapi.json`);
  console.log(
    `Probá con: curl http://localhost:${port}/orders/o-1 y después curl -X POST http://localhost:${port}/orders/o-1/coupon -H "content-type: application/json" -d '{"code":"LAUNCH10"}'`,
  );
});
