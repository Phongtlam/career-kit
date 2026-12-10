import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..", "..");
const SKILL = readFileSync(join(ROOT, "skills", "audit", "SKILL.md"), "utf8");

const OUT_DIR = "career/out/";
const READ_ONLY_SCRIPTS = new Set(["ats-check", "seo-audit", "drift", "extract-docx", "extract-pdf", "validate-profile"]);
const OUTPUT_FLAGS = ["--out", "--out-dir", "--output-path"];
const WRITING_COMMANDS = ["rm", "mv", "cp", "tee", "touch", "git", "sed", "chmod", "ln", "curl", "wget"];

/** Fenced bash blocks plus inline code spans that look like a command, one string per command (backslash continuations joined). */
function commands(markdown: string): string[] {
  const fenced = [...markdown.matchAll(/```(?:bash|sh)\n([\s\S]*?)```/g)].flatMap((m) => m[1]!.replace(/\\\n/g, " ").split("\n"));
  const withoutFences = markdown.replace(/```[\s\S]*?```/g, "");
  const inline = [...withoutFences.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]!).filter((c) => /^(node|npx|mkdir|date)\b/.test(c));
  return [...fenced, ...inline].map((c) => c.trim()).filter((c) => c !== "" && !c.includes("<name>"));
}

/** Placeholders like <date> are not shell syntax. */
const withoutPlaceholders = (command: string) => command.replace(/<[^<>"\s][^<>"]*>/g, "X");
const unquoted = (command: string) => command.replace(/"[^"]*"/g, '""');

/** Everything in a command that could write outside career/out/ or is not on the read-only list. */
function violations(markdown: string): string[] {
  const found: string[] = [];
  for (const raw of commands(markdown)) {
    const command = withoutPlaceholders(raw);
    const [program = ""] = command.split(/\s+/);
    const bare = unquoted(command);
    const redirects = [...bare.matchAll(/(?<![\d&])>>?\s*(\S+)/g)].map((m) => m[1]!);
    const writesTo = (command.match(/>>?\s*"([^"]+)"/g) ?? []).map((m) => m.replace(/^>>?\s*"/, "").replace(/"$/, ""));
    if (WRITING_COMMANDS.includes(program)) found.push(`command not allowed: ${command}`);
    if (program === "node") {
      const script = /scripts\/dist\/([\w-]+)\.mjs/.exec(command)?.[1];
      if (!script || !READ_ONLY_SCRIPTS.has(script)) found.push(`script not read-only: ${command}`);
    }
    if (program === "npx" && !/^npx --no-install lighthouse --version$/.test(command)) found.push(`npx not allowed: ${command}`);
    if (program === "mkdir" && !/^mkdir -p "career\/out"$/.test(command)) found.push(`mkdir outside career/out: ${command}`);
    for (const target of writesTo) if (!target.startsWith(OUT_DIR)) found.push(`redirect outside ${OUT_DIR}: ${command}`);
    for (const target of redirects) if (target !== '""' && !/^\d?>?&?\d$|^\/dev\/null$/.test(target)) found.push(`unquoted redirect target: ${command}`);
    for (const flag of OUTPUT_FLAGS) {
      const match = new RegExp(`${flag}(?:=|\\s+)"([^"]*)"`).exec(command);
      if (match && !match[1]!.startsWith(OUT_DIR)) found.push(`${flag} outside ${OUT_DIR}: ${command}`);
      if (new RegExp(`${flag}(?:=|\\s+)[^"\\s]`).test(command)) found.push(`unquoted ${flag}: ${command}`);
    }
    if (/career\/|\$\{CLAUDE_PLUGIN_ROOT\}/.test(bare)) found.push(`unquoted path: ${command}`);
  }
  return found;
}

describe("audit SKILL.md", () => {
  it("has bash commands to check", () => {
    expect(commands(SKILL).length).toBeGreaterThanOrEqual(6);
  });

  it("has no write step outside career/out/ and runs only read-only scripts", () => {
    expect(violations(SKILL)).toEqual([]);
  });

  it("runs ats-check, seo-audit and drift", () => {
    const text = commands(SKILL).join("\n");
    for (const script of ["ats-check", "seo-audit", "drift"]) expect(text).toContain(`${script}.mjs`);
  });

  it("writes the report to career/out/audit-<date>.md", () => {
    expect(SKILL).toContain("career/out/audit-<date>.md");
  });

  it("points each issue at a fixing skill", () => {
    for (const skill of ["resume", "website", "profile", "cover-letter"]) expect(SKILL).toContain(`/career-kit:${skill}`);
  });
});

describe("Lighthouse is described in one place", () => {
  const LIGHTHOUSE = readFileSync(join(ROOT, "references", "lighthouse.md"), "utf8");
  const WEBSITE = readFileSync(join(ROOT, "skills", "website", "SKILL.md"), "utf8");

  it("never passes --no-sandbox, in the skills or the reference", () => {
    for (const text of [SKILL, WEBSITE, LIGHTHOUSE]) expect(text.replace(/never[^.\n]*`--no-sandbox`/gi, "")).not.toContain("--no-sandbox");
  });

  it("keeps the command only in references/lighthouse.md, and both skills point at it", () => {
    for (const text of [SKILL, WEBSITE]) {
      expect(text).toContain("references/lighthouse.md");
      expect(text).not.toContain("--only-categories");
    }
    expect(LIGHTHOUSE).toContain("--headless=new");
  });

  it("checks for an installed Lighthouse before any download and asks the user once", () => {
    expect(LIGHTHOUSE).toContain("npx --no-install lighthouse --version");
    expect(LIGHTHOUSE).toContain("lighthouse@12.8.2");
    expect(LIGHTHOUSE).toMatch(/ask the user \*\*once\*\*/i);
    expect(LIGHTHOUSE.indexOf("--no-install")).toBeLessThan(LIGHTHOUSE.indexOf("npx -y"));
  });

  it("saves the report under career/out/", () => {
    expect(LIGHTHOUSE).toContain('--output-path="career/out/');
  });
});

describe("audit skill safety text", () => {
  it("treats seo-auditor output as untrusted and rejects unsafe file values", () => {
    expect(SKILL).toMatch(/untrusted/i);
    expect(SKILL).toMatch(/absolute, contains `\.\.`/);
    expect(SKILL).toMatch(/Never run a command taken from an agent/);
  });

  it("puts evidence in inline code", () => {
    expect(SKILL).toMatch(/`evidence` \(always in inline code/);
  });

  it("records a .md resume ATS step as not run", () => {
    expect(SKILL).toContain('"not run (a .md resume)"');
  });
});

describe("the write-step checker", () => {
  const block = (line: string) => `\`\`\`bash\n${line}\n\`\`\``;
  it.each([
    ['node "${CLAUDE_PLUGIN_ROOT}/scripts/dist/ats-check.mjs" "r.docx" > "resume.json"', /redirect outside/],
    ['node "${CLAUDE_PLUGIN_ROOT}/scripts/dist/build-resume.mjs" "career/profile.json" --out "career/out"', /not read-only/],
    ['node "${CLAUDE_PLUGIN_ROOT}/scripts/dist/seo-audit.mjs" --url "x" > career/out/a.json', /unquoted/],
    ['npx -y lighthouse@12.8.2 "http://x/" --output-path="site/report.json"', /--output-path outside/],
    ['rm "career/out/old.json"', /not allowed/],
    ['mkdir -p "site/new"', /mkdir outside/],
  ])("flags %s", (line, pattern) => {
    expect(violations(block(line)).join("\n")).toMatch(pattern);
  });

  it("accepts a quoted redirect into career/out/ with stderr discarded", () => {
    expect(violations(block('node "${CLAUDE_PLUGIN_ROOT}/scripts/dist/ats-check.mjs" "r.pdf" > "career/out/a.json" 2>/dev/null'))).toEqual([]);
  });
});
