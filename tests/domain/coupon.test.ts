import { describe, expect, it } from "vitest";
import { Coupon } from "../../src/domain/coupon";

const NOW = new Date("2026-01-15T12:00:00Z");

function validCoupon(overrides: Partial<ConstructorParameters<typeof Coupon>[0]> = {}) {
  return new Coupon({
    code: "LAUNCH10",
    percentOff: 10,
    expiresAt: new Date("2026-02-01T00:00:00Z"),
    active: true,
    minSubtotal: 0,
    ...overrides,
  });
}

describe("Coupon", () => {
  it("es aplicable si está activo, vigente y supera el mínimo", () => {
    expect(validCoupon().isApplicable(100, NOW)).toBe(true);
  });

  it("no es aplicable si está inactivo", () => {
    expect(validCoupon({ active: false }).isApplicable(100, NOW)).toBe(false);
  });

  it("no es aplicable si venció", () => {
    const coupon = validCoupon({ expiresAt: new Date("2026-01-01T00:00:00Z") });
    expect(coupon.isApplicable(100, NOW)).toBe(false);
  });

  it("no es aplicable si el subtotal no llega al mínimo", () => {
    const coupon = validCoupon({ minSubtotal: 500 });
    expect(coupon.isApplicable(499.99, NOW)).toBe(false);
    expect(coupon.isApplicable(500, NOW)).toBe(true);
  });

  it("rechaza porcentajes fuera de rango", () => {
    expect(() => validCoupon({ percentOff: 0 })).toThrow(
      "Coupon discount percentage must be between 1 and 100.",
    );
    expect(() => validCoupon({ percentOff: 101 })).toThrow(
      "Coupon discount percentage must be between 1 and 100.",
    );
  });
});
