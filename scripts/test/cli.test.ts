import { describe, expect, it, vi } from "vitest";
import { EXIT, SLUG_PATTERN, UsageError, execute, parseArgs, today } from "../src/lib/cli";

describe("parseArgs", () => {
  const spec = { string: ["out"], boolean: ["apply"], multiple: ["source"] };

  it("reads flags before, between and after positionals", () => {
    const args = parseArgs(["--apply", "a.json", "--out", "x", "b.json", "--source", "s1", "--source", "s2"], spec);
    expect(args.positionals).toEqual(["a.json", "b.json"]);
    expect(args.strings["out"]).toBe("x");
    expect(args.flags["apply"]).toBe(true);
    expect(args.lists["source"]).toEqual(["s1", "s2"]);
  });

  it("throws a usage error with the usage text for an unknown flag", () => {
    expect(() => parseArgs(["--nope"], { ...spec, usage: "usage: tool" })).toThrow(/usage: tool/);
  });

  it("throws a usage error for a flag missing its value", () => {
    expect(() => parseArgs(["--out"], spec)).toThrow(UsageError);
  });

  it("enforces the positional count", () => {
    expect(() => parseArgs([], { positionals: { min: 1 } })).toThrow(UsageError);
    expect(() => parseArgs(["a", "b"], { positionals: { max: 1 } })).toThrow(UsageError);
  });
});

describe("execute", () => {
  it("passes the exit code of the body through", async () => {
    expect(await execute(() => EXIT.rejected)).toBe(1);
  });

  it("maps a usage error to 2 and any other error to 3, printing the message", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await execute(() => { throw new UsageError("bad args"); })).toBe(2);
    expect(await execute(() => { throw new Error("disk on fire"); })).toBe(3);
    expect(spy).toHaveBeenCalledWith("✘ disk on fire");
    spy.mockRestore();
  });
});

describe("shared helpers", () => {
  it("today is a YYYY-MM-DD date", () => {
    expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("SLUG_PATTERN accepts letters, digits and hyphens only", () => {
    expect(SLUG_PATTERN.test("acme-2")).toBe(true);
    expect(SLUG_PATTERN.test("../x")).toBe(false);
  });
});
