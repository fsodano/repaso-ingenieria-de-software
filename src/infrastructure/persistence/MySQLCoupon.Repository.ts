import { ICouponRepository } from "../../application/ports/ICoupon.Repository";
import { Coupon } from "../../domain/Coupon";
import { MySQLClient } from "./MySQLOrder.Repository";

interface MySQLCouponRow {
  code: string;
  percent_off: number;
  expires_at: Date;
  active: boolean | number;
  min_subtotal: number | null;
}

export class MySQLCouponRepository implements ICouponRepository {
  constructor(private readonly db: MySQLClient) {}

  async findByCode(code: string): Promise<Coupon | null> {
    const rows = await this.db.query<MySQLCouponRow>(
      "SELECT code, percent_off, expires_at, active, min_subtotal FROM coupons WHERE code = ? LIMIT 1",
      [code],
    );

    const row = rows[0];
    if (!row) {
      return null;
    }

    return new Coupon({
      code: row.code,
      percentOff: Number(row.percent_off),
      expiresAt: new Date(row.expires_at),
      active: Boolean(row.active),
      minSubtotal: row.min_subtotal !== null ? Number(row.min_subtotal) : 0,
    });
  }
}
