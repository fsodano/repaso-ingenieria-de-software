export enum OrderStatus {
  PENDING = "PENDING",
  PAID = "PAID",
  CANCELLED = "CANCELLED",
}

export interface OrderItemProps {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
}

export class OrderItem {
  public readonly productId: string;
  public readonly productName: string;
  public readonly unitPrice: number;
  public readonly quantity: number;

  constructor(props: OrderItemProps) {
    if (props.quantity <= 0) {
      throw new Error("Order item quantity must be greater than zero.");
    }
    if (props.unitPrice < 0) {
      throw new Error("Order item unit price cannot be negative.");
    }

    this.productId = props.productId;
    this.productName = props.productName;
    this.unitPrice = props.unitPrice;
    this.quantity = props.quantity;
  }

  get lineTotal(): number {
    return Number((this.unitPrice * this.quantity).toFixed(2));
  }
}

export interface OrderProps {
  id: string;
  customerId: string;
  items: OrderItem[];
  status: OrderStatus;
  currency: string;
  appliedCouponCode: string | null;
  discountAmount: number;
  createdAt: Date;
}

export class Order {
  public readonly id: string;
  public readonly customerId: string;
  private _items: OrderItem[];
  private _status: OrderStatus;
  public readonly currency: string;
  private _appliedCouponCode: string | null;
  private _discountAmount: number;
  public readonly createdAt: Date;

  private constructor(props: OrderProps) {
    this.id = props.id;
    this.customerId = props.customerId;
    this._items = props.items;
    this._status = props.status;
    this.currency = props.currency;
    this._appliedCouponCode = props.appliedCouponCode;
    this._discountAmount = props.discountAmount;
    this.createdAt = props.createdAt;
  }

  static create(params: {
    id: string;
    customerId: string;
    items: OrderItem[];
    currency?: string;
    now?: Date;
  }): Order {
    if (params.items.length === 0) {
      throw new Error("An order must contain at least one item.");
    }

    return new Order({
      id: params.id,
      customerId: params.customerId,
      items: params.items,
      status: OrderStatus.PENDING,
      currency: params.currency ?? "USD",
      appliedCouponCode: null,
      discountAmount: 0,
      createdAt: params.now ?? new Date(),
    });
  }

  static reconstitute(props: OrderProps): Order {
    return new Order(props);
  }

  get items(): readonly OrderItem[] {
    return this._items;
  }

  get status(): OrderStatus {
    return this._status;
  }

  get appliedCouponCode(): string | null {
    return this._appliedCouponCode;
  }

  get discountAmount(): number {
    return this._discountAmount;
  }

  get subtotal(): number {
    const sum = this._items.reduce((acc, item) => acc + item.lineTotal, 0);
    return Number(sum.toFixed(2));
  }

  get total(): number {
    return Math.max(0, Number((this.subtotal - this._discountAmount).toFixed(2)));
  }

  applyCoupon(code: string, percentOff: number): void {
    if (this._status !== OrderStatus.PENDING) {
      throw new Error(`Cannot apply coupon to an order with status "${this._status}".`);
    }

    const rawDiscount = (this.subtotal * percentOff) / 100;
    this._discountAmount = Number(rawDiscount.toFixed(2));
    this._appliedCouponCode = code;
  }
}
