// Writes apps/web/.env.local (gitignored) for the running local stack: the API URL and the publishable key only.
// The secret key never leaves the stack; the app has no use for it.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stackStatus } from "./local-stack.mjs";

const { apiUrl, publishableKey } = stackStatus();
const file = join(dirname(fileURLToPath(import.meta.url)), "..", ".env.local");
writeFileSync(file, `SUPABASE_URL=${apiUrl}\nSUPABASE_PUBLISHABLE_KEY=${publishableKey}\n`);
console.log(`Wrote .env.local for ${apiUrl}`);
