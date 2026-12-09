import { describe, expect, it } from "vitest";
import { fromDateTimeLocal, isParseableDate, toDateTimeLocal } from "./datetime";

describe("datetime helpers", () => {
  it("converts an ISO string to a datetime-local value", () => {
    const iso = new Date(2026, 11, 9, 16, 45).toISOString();
    expect(toDateTimeLocal(iso)).toBe("2026-12-09T16:45");
  });

  it("returns an empty string for null or unparseable input", () => {
    expect(toDateTimeLocal(null)).toBe("");
    expect(toDateTimeLocal("ไม่ทราบ")).toBe("");
  });

  it("round-trips through datetime-local", () => {
    const iso = new Date(2026, 11, 9, 9, 30).toISOString();
    expect(fromDateTimeLocal(toDateTimeLocal(iso))).toBe(iso);
  });

  it("returns null for an empty or invalid datetime-local value", () => {
    expect(fromDateTimeLocal("")).toBeNull();
    expect(fromDateTimeLocal("not-a-date")).toBeNull();
  });

  it("detects parseable dates", () => {
    expect(isParseableDate("2026-12-09T09:30:00+07:00")).toBe(true);
    expect(isParseableDate("9 ธ.ค. 2569")).toBe(false);
    expect(isParseableDate(null)).toBe(false);
  });
});
