import { describe, expect, it } from "vitest";
import type { WorkEntry } from "../lib/profile";
import { timelineEntries, timelineSpan } from "../modules/timeline/entries";

const job = (name: string, startDate: string, endDate?: string): WorkEntry => ({ name, position: `Role at ${name}`, startDate, ...(endDate ? { endDate } : {}) });

describe("timelineEntries", () => {
  it("orders entries oldest first regardless of input order", () => {
    const entries = timelineEntries([job("C", "2021-05"), job("A", "2012-01", "2016-06"), job("B", "2016-07", "2021-04")]);
    expect(entries.map((e) => e.company)).toEqual(["A", "B", "C"]);
  });
  it("breaks start-date ties by end date, current roles last", () => {
    const entries = timelineEntries([job("Open", "2020-01"), job("Closed", "2020-01", "2020-12")]);
    expect(entries.map((e) => e.company)).toEqual(["Closed", "Open"]);
  });
  it("carries role, company, a readable date range and machine dates", () => {
    const [entry] = timelineEntries([job("Acme", "2019-03", "2022-08")]);
    expect(entry).toMatchObject({ role: "Role at Acme", company: "Acme", start: "2019-03", end: "2022-08", range: "Mar 2019 – Aug 2022", startYear: 2019, endYear: 2022 });
  });
  it("marks a role with no end date as current", () => {
    const [entry] = timelineEntries([job("Acme", "2019-03")]);
    expect(entry).toMatchObject({ current: true, range: "Mar 2019 – Present", endYear: undefined });
  });
  it("gives every entry a unique key even for the same company and start", () => {
    const keys = timelineEntries([job("Acme", "2019-03", "2019-09"), job("Acme", "2019-03", "2020-01")]).map((e) => e.key);
    expect(new Set(keys).size).toBe(2);
  });
  it("returns nothing for no work", () => {
    expect(timelineEntries([])).toEqual([]);
  });
});

describe("timelineSpan", () => {
  it("runs from the first start year to the current year when a role is current", () => {
    expect(timelineSpan(timelineEntries([job("A", "2012-01", "2016-06"), job("B", "2016-07")]), 2025)).toEqual({ from: 2012, to: 2025, label: "2012 – Present" });
  });
  it("ends at the last end year when nothing is current", () => {
    expect(timelineSpan(timelineEntries([job("A", "2012-01", "2016-06")]), 2025)?.label).toBe("2012 – 2016");
  });
  it("is undefined for an empty timeline", () => {
    expect(timelineSpan([], 2025)).toBeUndefined();
  });
});
