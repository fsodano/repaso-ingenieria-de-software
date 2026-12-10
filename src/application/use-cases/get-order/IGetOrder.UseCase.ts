import { Order } from "../../../domain/Order";

export interface GetOrderInputDTO {
  orderId: string;
}

export interface IGetOrderUseCase {
  execute(input: GetOrderInputDTO): Promise<Order | null>;
}
