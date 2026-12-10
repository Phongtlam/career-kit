import type { Metadata } from "next";
import { theme } from "@theme";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFoundPage() {
  const { NotFound } = theme;
  return <NotFound />;
}
