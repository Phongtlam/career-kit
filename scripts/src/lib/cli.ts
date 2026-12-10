// Shared command-line plumbing for every script in scripts/src.
//
// Exit codes (the same for all scripts; skills rely on them):
//   0  ok
//   1  a check rejected the input: a JSON report with ok:false is on stdout (read it and revise)
//   2  usage error: wrong or missing arguments
//   3  runtime or I/O error: unreadable file, missing dependency, crash (report it to the user and stop)
import { realpathSync } from "node:fs";
import { parseArgs as nodeParseArgs } from "node:util";
import { fileURLToPath } from "node:url";

export const EXIT = { ok: 0, rejected: 1, usage: 2, runtime: 3 } as const;

/** Letters, digits and hyphens: safe to put in a file name. */
export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]*$/i;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Today as YYYY-MM-DD (UTC). */
export const today = (): string => new Date().toISOString().slice(0, 10);

/** True when the module is the process entry point. Compares real paths, so symlinked temp dirs still match. */
export function isMain(metaUrl: string): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}

/** Thrown for wrong arguments; mapped to exit code 2. */
export class UsageError extends Error {}

export interface ArgSpec {
  /** Flags that take one value: `--out dir`. */
  string?: string[];
  /** Flags without a value: `--apply`. */
  boolean?: string[];
  /** Flags that take a value and may repeat: `--source a --source b`. */
  multiple?: string[];
  /** Allowed number of positional arguments (default: any). */
  positionals?: { min?: number; max?: number };
  /** Printed with the error when the arguments are wrong. */
  usage?: string;
}
export interface ParsedArgs {
  strings: Record<string, string | undefined>;
  flags: Record<string, boolean>;
  lists: Record<string, string[]>;
  positionals: string[];
}

const withUsage = (message: string, usage?: string) => new UsageError(usage ? `${message}\n${usage}` : message);

/** Parses flags and positionals in any order. Unknown flags, a missing value or a wrong positional count throw UsageError. */
export function parseArgs(argv: string[], spec: ArgSpec = {}): ParsedArgs {
  const options: Record<string, { type: "string" | "boolean"; multiple?: boolean }> = {};
  for (const name of spec.string ?? []) options[name] = { type: "string" };
  for (const name of spec.boolean ?? []) options[name] = { type: "boolean" };
  for (const name of spec.multiple ?? []) options[name] = { type: "string", multiple: true };
  let parsed;
  try {
    parsed = nodeParseArgs({ args: argv, options, allowPositionals: true, strict: true });
  } catch (err) {
    throw withUsage((err as Error).message, spec.usage);
  }
  const { min = 0, max = Number.POSITIVE_INFINITY } = spec.positionals ?? {};
  if (parsed.positionals.length < min || parsed.positionals.length > max) throw withUsage("wrong number of arguments", spec.usage);
  const result: ParsedArgs = { strings: {}, flags: {}, lists: {}, positionals: parsed.positionals };
  for (const [name, value] of Object.entries(parsed.values)) {
    if (Array.isArray(value)) result.lists[name] = value as string[];
    else if (typeof value === "string") result.strings[name] = value;
    else if (value === true) result.flags[name] = true;
  }
  return result;
}

/** Runs a script body and turns what it throws into an exit code: UsageError gives 2, anything else prints "✘ message" and gives 3. */
export async function execute(body: () => number | Promise<number>): Promise<number> {
  try {
    return await body();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(err instanceof UsageError ? message : `✘ ${message}`);
    return err instanceof UsageError ? EXIT.usage : EXIT.runtime;
  }
}

/** Entry point of a script: runs `main` with the process arguments and sets the process exit code. */
export async function runMain(main: (argv: string[]) => number | Promise<number>): Promise<void> {
  process.exitCode = await execute(() => main(process.argv.slice(2)));
}

const HTTP_PROTOCOLS = new Set(["http:", "https:"]);

/** The origin of an http(s) URL given to `--<flag>`; anything else is a usage error. */
export function parseHttpOrigin(value: string, flag: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new UsageError(`--${flag} must be an http or https URL, got "${value}"`);
  }
  if (!HTTP_PROTOCOLS.has(url.protocol)) throw new UsageError(`--${flag} must be http or https, got "${url.protocol}//"`);
  return url.origin;
}

/** A positive integer given to `--<flag>`, or `fallback` when the flag is absent. */
export function parsePositiveInt(value: string | undefined, flag: string, fallback: number): number {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0) throw new UsageError(`--${flag} must be a positive integer, got "${value}"`);
  return number;
}
