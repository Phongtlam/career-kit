import { describe, expect, it } from "vitest";
import { iconInitial, isFontSafe, ogLines } from "@/lib/og-text";

const config = { url: "https://example.com" };

describe("og text (K3): never trigger dynamic font loading", () => {
  it.each(["Jane Doe", "José Núñez", "Łukasz Żółć", "Staff engineer, 10+ years – “quality”"])("treats Latin text as safe: %s", (text) => {
    expect(isFontSafe(text)).toBe(true);
  });
  it.each(["山田 太郎", "Иван Петров", "محمد", "Jane 🚀", "Ελένη"])("treats non-Latin or emoji text as unsafe: %s", (text) => {
    expect(isFontSafe(text)).toBe(false);
  });
  it("keeps the text when both lines are safe", () => {
    expect(ogLines(config, "Jane Doe", "Engineer")).toEqual({ headline: "Jane Doe", subline: "Engineer" });
  });
  it("falls back to the site hostname with no other text when any line is unsafe", () => {
    expect(ogLines(config, "山田 太郎", "Engineer")).toEqual({ headline: "example.com", subline: "" });
    expect(ogLines(config, "Jane Doe", "エンジニア")).toEqual({ headline: "example.com", subline: "" });
  });
  it("uses an ASCII hostname for an internationalised domain", () => {
    expect(ogLines({ url: "https://例え.example" }, "山田", "x").headline).toMatch(/^[\x20-\x7e]+$/);
  });
  it("gives the favicon an initial only for a safe first letter", () => {
    expect(iconInitial("jane doe")).toBe("J");
    expect(iconInitial("é")).toBe("É");
    expect(iconInitial("山田")).toBeUndefined();
    expect(iconInitial("🚀 Rocket")).toBeUndefined();
  });
});
