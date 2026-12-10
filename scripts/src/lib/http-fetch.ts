// The bounded, same-origin fetcher behind seo-audit and drift. Plain fetch, no JavaScript execution. Every response is read up to a
// byte limit, every request has a timeout, redirects are followed only inside the audited origin, and results are cached
// so a path fetched twice (with the same Accept header) costs one request.

export const DEFAULT_TIMEOUT_MS = 10_000;
export const DEFAULT_MAX_BYTES = 2_000_000;
/** Whole-crawl budget: no request starts or continues after this many milliseconds. */
export const DEFAULT_DEADLINE_MS = 120_000;
export const MARKDOWN_TYPE = "text/markdown";
const MAX_REDIRECTS = 3;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const USER_AGENT = "career-kit-seo-audit";

export interface Fetched {
  /** Path and query that was requested. */
  path: string;
  /** 0 when no response arrived. */
  status: number;
  contentType: string;
  /** Lower-cased header names. */
  headers: Record<string, string>;
  body: string;
  /** The body was cut at the byte limit. */
  truncated: boolean;
  /** Why no response arrived (timeout, refused, off-origin redirect). */
  error: string | undefined;
}

export interface CrawlOptions {
  timeoutMs?: number;
  maxBytes?: number;
  /** Overall budget for every request of this fetcher together. */
  deadlineMs?: number;
  fetchImpl?: typeof fetch;
}
export type Fetcher = (path: string, accept?: string) => Promise<Fetched>;

const failed = (path: string, error: string): Fetched => ({ path, status: 0, contentType: "", headers: {}, body: "", truncated: false, error });

async function readLimited(response: Response, maxBytes: number): Promise<{ body: string; truncated: boolean }> {
  const reader = response.body?.getReader();
  if (!reader) return { body: "", truncated: false };
  const chunks: Uint8Array[] = [];
  let size = 0;
  // One byte beyond the limit tells "exactly maxBytes" from "more than maxBytes".
  while (size <= maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  const truncated = size > maxBytes;
  if (truncated) await reader.cancel().catch(() => undefined);
  return { body: Buffer.concat(chunks).subarray(0, maxBytes).toString("utf8"), truncated };
}

/** Creates a fetcher for one origin. Paths are resolved against the origin; anything that would leave it is refused. */
export function createFetcher(origin: string, options: CrawlOptions = {}): Fetcher {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, maxBytes = DEFAULT_MAX_BYTES, deadlineMs = DEFAULT_DEADLINE_MS, fetchImpl = fetch } = options;
  const deadline = AbortSignal.timeout(deadlineMs);
  const cache = new Map<string, Promise<Fetched>>();

  async function get(path: string, accept: string): Promise<Fetched> {
    let url = new URL(path, origin);
    // One signal for every hop and the body read: the timeout covers the whole request, and the crawl deadline cuts it short.
    const signal = AbortSignal.any([AbortSignal.timeout(timeoutMs), deadline]);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      if (url.origin !== origin) return failed(path, `redirected to another origin (${url.origin}); only ${origin} is audited`);
      const response = await fetchImpl(url, { redirect: "manual", headers: { accept, "user-agent": USER_AGENT }, signal });
      const location = response.headers.get("location");
      if (!REDIRECT_STATUSES.has(response.status) || !location) return finish(path, response);
      await response.body?.cancel().catch(() => undefined);
      url = new URL(location, url);
    }
    return failed(path, `more than ${MAX_REDIRECTS} redirects`);
  }

  async function finish(path: string, response: Response): Promise<Fetched> {
    const headers: Record<string, string> = {};
    response.headers.forEach((value, name) => (headers[name.toLowerCase()] = value));
    const { body, truncated } = await readLimited(response, maxBytes);
    return { path, status: response.status, contentType: headers["content-type"] ?? "", headers, body, truncated, error: undefined };
  }

  return (path, accept = "*/*") => {
    const key = `${accept}\n${path}`;
    let result = cache.get(key);
    if (!result) {
      result = deadline.aborted ? Promise.resolve(failed(path, `crawl deadline of ${deadlineMs}ms reached`)) : get(path, accept).catch((err: unknown) => failed(path, describeError(err, timeoutMs, deadline.aborted ? deadlineMs : undefined)));
      cache.set(key, result);
    }
    return result;
  };
}

function describeError(err: unknown, timeoutMs: number, deadlineMs?: number): string {
  if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) return deadlineMs ? `crawl deadline of ${deadlineMs}ms reached` : `timed out after ${timeoutMs}ms`;
  const cause = err instanceof Error && err.cause instanceof Error ? `: ${err.cause.message}` : "";
  return `${err instanceof Error ? err.message : String(err)}${cause}`;
}
