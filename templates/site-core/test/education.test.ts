import { describe, expect, it } from "vitest";
import { degreeLabel } from "@/lib/profile";

describe("degreeLabel (K6)", () => {
  it("joins degree and field with 'in'", () => {
    expect(degreeLabel({ studyType: "BSc", area: "Maths" })).toBe("BSc in Maths");
  });
  it("is empty when there is neither, so views can skip the leading comma", () => {
    expect(degreeLabel({})).toBe("");
  });
  it("uses one part alone", () => {
    expect(degreeLabel({ area: "Maths" })).toBe("Maths");
  });
});
