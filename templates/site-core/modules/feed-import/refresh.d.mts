export const FETCH_TIMEOUT_MS: number;
export function readSiteConfig(source: string): any;
export function feedUrlFrom(config: unknown, override?: string): string | undefined;
export function refresh(options?: { cwd?: string; url?: string; fetchText?: (url: string) => Promise<string>; now?: () => Date }): Promise<{ status: number; message: string }>;
export function readCapped(response: Response, maxBytes: number): Promise<string>;
