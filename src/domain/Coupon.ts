export interface CouponProps {
  code: string;
  percentOff: number;
  expiresAt: Date;
  active: boolean;
  minSubtotal?: number;
}

export class Coupon {
  public readonly code: string;
  public readonly percentOff: number;
  public readonly expiresAt: Date;
  public readonly active: boolean;
  public readonly minSubtotal: number;

  constructor(props: CouponProps) {
    if (props.percentOff <= 0 || props.percentOff > 100) {
      throw new Error("Coupon discount percentage must be between 1 and 100.");
    }

    this.code = props.code;
    this.percentOff = props.percentOff;
    this.expiresAt = props.expiresAt;
    this.active = props.active;
    this.minSubtotal = props.minSubtotal ?? 0;
  }

  isApplicable(orderSubtotal: number, now: Date = new Date()): boolean {
    return (
      this.active &&
      now <= this.expiresAt &&
      orderSubtotal >= this.minSubtotal
    );
  }
}
