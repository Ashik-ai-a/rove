// Runs the production server locally (built dist/ + API on one origin) for a final check.
// Usage: npm run build && node scripts/prod-local.js
import { fileURLToPath } from "node:url";

process.env.PORT = "4000";
process.env.DATABASE_FILE ??= fileURLToPath(new URL("../data/rove-prod-local.db", import.meta.url));
await import("../server/index.js");
