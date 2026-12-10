import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Campos del wide event de la request en curso. Se arma durante todo el
 * ciclo (middleware, controller, repositorio) y se escribe una sola vez
 * al final, cuando la respuesta termina.
 */
export type WideEventFields = Record<string, unknown>;

/**
 * Todos los que participan de una request leen y escriben el mismo
 * evento sin pasarlo como parámetro: lo abre el middleware de Express,
 * lo completa el controller y el cliente de MySQL, y se escribe al
 * final. El caso de uso no se entera de nada de esto.
 */
const storage = new AsyncLocalStorage<WideEventFields>();

export function runWithWideEvent<T>(
  fields: WideEventFields,
  callback: () => T,
): T {
  return storage.run(fields, callback);
}

export function currentWideEvent(): WideEventFields | undefined {
  return storage.getStore();
}
