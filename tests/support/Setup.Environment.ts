import { join } from "node:path";
import { tmpdir } from "node:os";

// Los tests no escriben logs en el repo: cada worker usa un archivo temporal.
process.env.OBSERVABILITY_LOG_FILE = join(
  tmpdir(),
  `checkout-api-tests-${process.pid}.ndjson`,
);
