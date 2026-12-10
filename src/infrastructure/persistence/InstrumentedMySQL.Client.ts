import { MySQLClient } from "./MySQLOrder.Repository";
import { currentWideEvent } from "../observability/WideEvent.Context";

interface QueryStats {
  queries: number;
  time_ms: number;
}

/**
 * Decorador del cliente de MySQL: no cambia el comportamiento, sólo suma
 * cuántas queries hizo la request y cuánto tardaron. Es la forma de tener
 * tiempos de base sin ensuciar los repositorios con logging.
 */
export class InstrumentedMySQLClient implements MySQLClient {
  constructor(private readonly inner: MySQLClient) {}

  async query<T>(sql: string, params?: unknown[]): Promise<T[]> {
    const startedAt = performance.now();

    try {
      return await this.inner.query<T>(sql, params);
    } finally {
      const event = currentWideEvent();
      if (event) {
        const stats = (event.db ??= { queries: 0, time_ms: 0 }) as QueryStats;
        stats.queries += 1;
        stats.time_ms = Number(
          (stats.time_ms + (performance.now() - startedAt)).toFixed(2),
        );
      }
    }
  }
}
