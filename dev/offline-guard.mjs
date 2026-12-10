// Preloaded into `next build` (NODE_OPTIONS=--import) by dev/test-leak-site.mjs: records every outbound request to a host other than
// localhost into the file named by CK_NETWORK_LOG, so the test can prove a build makes no external requests. Dev tooling only.
import { appendFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";

const LOG = process.env.CK_NETWORK_LOG;
const LOCAL = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const record = (host) => {
  if (LOG && host && !LOCAL.has(host)) appendFileSync(LOG, `${host}\n`);
};

const realFetch = globalThis.fetch;
globalThis.fetch = (input, init) => {
  try {
    record(new URL(typeof input === "string" || input instanceof URL ? input : input.url).hostname);
  } catch {
    // relative or invalid urls make no network request to record
  }
  return realFetch(input, init);
};

for (const mod of [http, https]) {
  for (const method of ["request", "get"]) {
    const real = mod[method];
    mod[method] = function patched(...args) {
      const first = args[0];
      const host = typeof first === "string" ? new URL(first).hostname : first instanceof URL ? first.hostname : (first?.hostname ?? first?.host);
      record(host);
      return real.apply(this, args);
    };
  }
}
