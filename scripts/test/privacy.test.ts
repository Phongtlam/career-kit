import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadProfile } from "../src/lib/profile-load";
import { type CareerProfile } from "../src/lib/profile";
import { SURFACES, privacyFilter, type Surface } from "../src/lib/privacy";

const FIXTURE = join(__dirname, "..", "..", "fixtures", "jane-doe", "profile.json");
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const jane = (): CareerProfile => clone(loadProfile(FIXTURE));

/** Fixture with explicit privacy removed so the built-in defaults apply. */
const withDefaults = (): CareerProfile => {
  const p = jane();
  delete p["x-careerkit"]!.privacy;
  return p;
};

const PUBLIC: Surface[] = ["site", "resumeJson", "pdf"];

describe("privacyFilter defaults", () => {
  it.each(PUBLIC)("strips phone and address from %s", (surface) => {
    const out = privacyFilter(withDefaults(), surface);
    expect(out.basics.phone).toBeUndefined();
    expect(out.basics.location?.address).toBeUndefined();
    expect(out.basics.location?.postalCode).toBeUndefined();
  });

  it.each(PUBLIC)("keeps email and city on %s", (surface) => {
    const out = privacyFilter(withDefaults(), surface);
    expect(out.basics.email).toBe("jane@example.com");
    expect(out.basics.location?.city).toBe("Springfield");
  });

  it("keeps phone and address on the resume", () => {
    const out = privacyFilter(withDefaults(), "resume");
    expect(out.basics.phone).toBe("(555) 010-0199");
    expect(out.basics.location?.address).toBe("100 Example Street");
  });

  it("applies the same behaviour when the fixture's explicit flags are used", () => {
    expect(privacyFilter(jane(), "site").basics.phone).toBeUndefined();
  });
});

describe("privacyFilter opt-ins", () => {
  it("keeps phone on the site when the user opts in", () => {
    const p = withDefaults();
    p["x-careerkit"]!.privacy = { phone: { site: true } };
    const out = privacyFilter(p, "site");
    expect(out.basics.phone).toBe("(555) 010-0199");
    expect(privacyFilter(p, "pdf").basics.phone).toBeUndefined();
  });

  it("removes email from a surface when opted out", () => {
    const p = withDefaults();
    p["x-careerkit"]!.privacy = { email: { resumeJson: false } };
    expect(privacyFilter(p, "resumeJson").basics.email).toBeUndefined();
    expect(privacyFilter(p, "site").basics.email).toBe("jane@example.com");
  });

  it("removes the whole location when location is opted out", () => {
    const p = withDefaults();
    p["x-careerkit"]!.privacy = { location: { site: false } };
    expect(privacyFilter(p, "site").basics.location).toBeUndefined();
  });

  it("keeps address on a public surface when opted in", () => {
    const p = withDefaults();
    p["x-careerkit"]!.privacy = { address: { site: true } };
    expect(privacyFilter(p, "site").basics.location?.address).toBe("100 Example Street");
  });
});

describe("privacyFilter public output", () => {
  it.each(PUBLIC)("drops the sources and privacy blocks on %s", (surface) => {
    const ext = privacyFilter(jane(), surface)["x-careerkit"]!;
    expect(ext.sources).toBeUndefined();
    expect(ext.privacy).toBeUndefined();
  });

  it.each(PUBLIC)("keeps only site settings and writing in x-careerkit on %s", (surface) => {
    const ext = privacyFilter(jane(), surface)["x-careerkit"]!;
    expect(ext.site?.theme).toBe("professional");
    const { version, ...rest } = ext;
    expect(version).toBe("1");
    expect(Object.keys(rest).sort()).toEqual(["site", "writing"].filter((k) => k in rest));
    for (const gone of ["targetRoles", "sources", "privacy", "work", "resume"]) expect(ext).not.toHaveProperty(gone);
  });

  it.each(PUBLIC)("drops references on %s but keeps them on the resume", (surface) => {
    const p = jane();
    p.references = [{ name: "Ref Person", reference: "Great colleague" }];
    expect(privacyFilter(p, surface).references).toBeUndefined();
    expect(privacyFilter(p, "resume").references).toBeDefined();
  });

  it("keeps sources and privacy on the resume surface", () => {
    const ext = privacyFilter(jane(), "resume")["x-careerkit"]!;
    expect(ext.sources).toBeDefined();
    expect(ext.privacy).toBeDefined();
  });

  it("does not mutate its input", () => {
    const p = jane();
    const before = clone(p);
    privacyFilter(p, "site");
    expect(p).toEqual(before);
  });
});

describe("privacyFilter text redaction on public surfaces", () => {
  const REDACTION = "[redacted]";
  const leaky = (): CareerProfile => {
    const p = jane();
    p.basics.summary = "Reach me at 555 010 0199 or (555) 010-0199 or +1-555-010-0199, 100 Example Street, zip 00000.";
    p.work![0]!.highlights = ["Call 555.010.0199 for details", "Visit 100 EXAMPLE STREET"];
    p.projects = [{ name: "Demo", description: "Contact (555)010 0199", highlights: ["nested 5550100199 number"] }];
    return p;
  };
  const dump = (p: CareerProfile) => JSON.stringify(p);

  it.each(PUBLIC)("removes the hidden phone in any formatting from every string on %s", (surface) => {
    const out = dump(privacyFilter(leaky(), surface));
    expect(out).not.toMatch(/0100199|010[-. )]*0199|010 0199/);
    expect(out).toContain(REDACTION);
  });

  it.each(PUBLIC)("removes the hidden address and postal code from free text on %s", (surface) => {
    const out = dump(privacyFilter(leaky(), surface));
    expect(out.toLowerCase()).not.toContain("100 example street");
    expect(out).not.toContain("00000");
  });

  it("removes a hidden email from free text but keeps an allowed one", () => {
    const p = withDefaults();
    p["x-careerkit"]!.privacy = { email: { site: false } };
    p.basics.summary = "Write to jane@example.com please";
    expect(dump(privacyFilter(p, "site"))).not.toContain("jane@example.com");
    expect(privacyFilter(withDefaults(), "pdf").basics.email).toBe("jane@example.com");
  });

  it("leaves text alone on the resume surface and when the user opts in", () => {
    expect(privacyFilter(leaky(), "resume").basics.summary).toContain("555 010 0199");
    const p = leaky();
    p["x-careerkit"]!.privacy = { phone: { site: true } };
    expect(privacyFilter(p, "site").basics.summary).toContain("555 010 0199");
  });

  it("does not redact unrelated numbers", () => {
    const p = jane();
    p.basics.summary = "Shipped 1.2M requests per day with 99.95% uptime in 2024.";
    expect(privacyFilter(p, "site").basics.summary).toBe(p.basics.summary);
  });
});

describe("privacyFilter phone redaction across formats", () => {
  const phoneOnSite = (phone: string, text: string): string => {
    const p = jane();
    p.basics.phone = phone;
    p.basics.summary = text;
    return privacyFilter(p, "site").basics.summary ?? "";
  };
  const INTERNATIONAL = "+1 555 010 0199";

  it.each(["(555) 010-0199", "555.010.0199", "555-010-0199", "5550100199", "+1 555 010 0199", "+1-555-010-0199", "001 555 010 0199", "1 (555) 010-0199"])(
    "redacts %s when the phone is stored in international format",
    (written) => {
      const out = phoneOnSite(INTERNATIONAL, `Call ${written} now`);
      expect(out).not.toMatch(/555|0199/);
      expect(out).toBe("Call [redacted] now");
    },
  );

  it("redacts a phone embedded in a wa.me link", () => {
    expect(phoneOnSite(INTERNATIONAL, "https://wa.me/15550100199")).not.toContain("0100199");
  });

  it("redacts the + country prefix together with the number (no + left over)", () => {
    expect(phoneOnSite("(555) 010-0199", "Phone +1 555 010 0199.")).toBe("Phone [redacted].");
  });

  it("redacts a national number written with a country code the profile omits", () => {
    expect(phoneOnSite("555 010 0199", "tel:+15550100199")).not.toMatch(/0100199/);
  });

  it("does not eat neighbouring words or longer digit runs", () => {
    expect(phoneOnSite(INTERNATIONAL, "ID 95550100199123 stays")).toContain("95550100199123");
  });
});

describe("privacyFilter surface guard", () => {
  it("rejects an unknown surface at runtime", () => {
    expect(() => privacyFilter(jane(), "newsletter" as unknown as Surface)).toThrow(/unknown surface "newsletter"/);
  });

  it("lists the four supported surfaces", () => {
    expect([...SURFACES]).toEqual(["resume", "site", "resumeJson", "pdf"]);
  });

  it("rejects an unknown surface at compile time", () => {
    // @ts-expect-error "newsletter" is not a Surface
    const call = () => privacyFilter(jane(), "newsletter");
    expect(call).toThrow();
  });
});
