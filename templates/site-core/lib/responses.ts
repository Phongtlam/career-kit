// Text responses for the route handlers. All of them are static: no request data is read.
export const TEXT_TYPES = {
  markdown: "text/markdown; charset=utf-8",
  plain: "text/plain; charset=utf-8",
  json: "application/json; charset=utf-8",
  rss: "application/rss+xml; charset=utf-8",
} as const;

export const textResponse = (body: string, contentType: string, status = 200) =>
  new Response(body, { status, headers: { "Content-Type": contentType } });
