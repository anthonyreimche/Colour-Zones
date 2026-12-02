// The README's control bullets say what each control really does, so a user
// is not surprised by what a reset or a change of axis takes away.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const README = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "README.md"), "utf8");

function bullet(name: string): string {
  const start = README.indexOf(`- **${name}**`);
  expect(start).toBeGreaterThanOrEqual(0);
  const ends = ["\n- ", "\n\n"].map((m) => README.indexOf(m, start + 1)).filter((i) => i >= 0);
  return README.slice(start, ends.length ? Math.min(...ends) : undefined).replace(/\s+/g, " ");
}

describe("README", () => {
  it("names everything that starts a curve's interpolation over", () => {
    const text = bullet("Interpolation method");
    for (const resetter of ["Create curve", "double-click", "Select by", "Reset to defaults"]) {
      expect(text).toContain(resetter);
    }
    expect(text).toMatch(/preset/i);
  });

  it("says picking the axis Select by already shows changes nothing", () => {
    expect(bullet("Select by")).toMatch(/already shows.*nothing|nothing.*already shows/);
  });

  it("says Select by also puts Process mode back to Smooth and Mix back to 0", () => {
    const text = bullet("Select by");
    expect(text).toMatch(/Process mode.*Smooth/);
    expect(text).toMatch(/Mix.*0/);
  });

  it("does not promise the box and the dots paint while the first reading is prepared", () => {
    expect(README.replace(/\s+/g, " ").includes("your box stays on the photo")).toBe(false);
  });
});
