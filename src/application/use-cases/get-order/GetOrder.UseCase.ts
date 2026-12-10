import { Order } from "../../../domain/Order";
import { IOrderRepository } from "../../ports/IOrder.Repository";
import { GetOrderInputDTO, IGetOrderUseCase } from "./IGetOrder.UseCase";

export class GetOrderUseCase implements IGetOrderUseCase {
  constructor(private readonly orderRepo: IOrderRepository) {}

  async execute(input: GetOrderInputDTO): Promise<Order | null> {
    return this.orderRepo.findById(input.orderId);
  }
}
