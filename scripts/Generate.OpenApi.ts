import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { buildOpenApiDocument } from "../src/infrastructure/http/Checkout.OpenApi";

const outputPath = "docs/openapi.json";

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(
  outputPath,
  `${JSON.stringify(buildOpenApiDocument(), null, 2)}\n`,
  "utf8",
);

console.log(`OpenAPI generado en ${outputPath}`);
