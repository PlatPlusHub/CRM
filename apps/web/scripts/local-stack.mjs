// The local Supabase stack, read through its own CLI. Keys stay in this process; nothing here prints or stores them.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * The repository root, where supabase/config.toml lives, found upward from the working directory. No import.meta:
 * Playwright loads this file through its CommonJS transform.
 */
function findRoot(dir = process.cwd()) {
  if (existsSync(join(dir, "supabase", "config.toml"))) return dir;
  const parent = dirname(dir);
  if (parent === dir) throw new Error("Run this inside the repository: no supabase/config.toml above the working directory");
  return findRoot(parent);
}

const repoRoot = findRoot();

/** The pinned CLI from the root devDependency when installed, else the one on PATH; SUPABASE_CLI overrides both. */
function cli() {
  if (process.env.SUPABASE_CLI) return process.env.SUPABASE_CLI;
  const bin = join(repoRoot, "node_modules", "supabase", "bin", process.platform === "win32" ? "supabase.exe" : "supabase");
  return existsSync(bin) ? bin : "supabase";
}

/** @returns {{ apiUrl: string, publishableKey: string, secretKey: string }} */
export function stackStatus() {
  let out;
  try {
    out = execFileSync(cli(), ["status", "-o", "json"], { cwd: repoRoot, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch {
    throw new Error("The local Supabase stack is not running. Start it from the repository root: supabase start");
  }
  const s = JSON.parse(out.slice(out.indexOf("{")));
  if (!s.API_URL || !s.PUBLISHABLE_KEY || !s.SECRET_KEY) throw new Error("supabase status did not report the API URL and keys");
  return { apiUrl: s.API_URL, publishableKey: s.PUBLISHABLE_KEY, secretKey: s.SECRET_KEY };
}

/** Runs SQL as postgres inside the stack's own database container. */
export function psql(sql) {
  execFileSync("docker", ["exec", "-i", "supabase_db_ORVION", "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-q"], {
    input: sql,
    stdio: ["pipe", "ignore", "pipe"],
  });
}
