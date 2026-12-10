import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Campos del wide event de la request en curso. Se arma durante todo el
 * ciclo (middleware, controller, repositorio) y se escribe una sola vez
 * al final, cuando la respuesta termina.
 */
export type WideEventFields = Record<string, unknown>;

/**
 * AsyncLocalStorage es la forma de que todos los que participan de una
 * request accedan al mismo evento sin pasarlo por parámetro de punta a
 * punta. El caso de uso sigue sin saber que existe un logger: el
 * contexto lo abren y lo leen los adaptadores.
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
