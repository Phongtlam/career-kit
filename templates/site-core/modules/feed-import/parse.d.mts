export interface FeedItem {
  title: string;
  url: string;
  /** YYYY-MM-DD */
  date: string;
  description: string;
}
export function safeHttpUrl(value: unknown): string | undefined;
export function sanitizeText(input: unknown, max?: number): string;
export function parseFeed(xml: string, options?: { max?: number }): FeedItem[];
