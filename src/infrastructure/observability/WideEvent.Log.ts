import { appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { WideEventFields } from "./WideEvent.Context";

/**
 * Un archivo NDJSON, una línea JSON por evento. En prod esto va a un
 * colector (Loki, CloudWatch, Datadog).
 */
export function resolveLogFile(): string {
  return process.env.OBSERVABILITY_LOG_FILE ?? "logs/observability.ndjson";
}

export async function writeWideEvent(event: WideEventFields): Promise<void> {
  const path = resolveLogFile();
  await mkdir(dirname(path), { recursive: true });
  await appendFile(path, `${JSON.stringify(event)}\n`, "utf8");
}
