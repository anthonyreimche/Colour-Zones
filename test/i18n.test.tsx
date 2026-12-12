// Colour Zones in the interface's language (Safelight 3.2.11, #326). Its text
// is keyed by the English: the panel and the graph read it through api.i18n,
// and what it registers (the panel's title) Safelight translates under the
// same key. Every locale file translates every key the extension shows.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import manifest from "../safelight.json";
import { activate } from "../src/index";
import { CHANNEL_LIST, CHANNELS } from "../src/model";
import { ColourZonesPanel } from "../src/Panel";
import { PRESETS } from "../src/presets";
import { React } from "../src/rt";
import { store } from "../src/store";
import { fakeApi } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> => JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

afterEach(cleanup);

/** Every key Colour Zones shows: what it registers, and what the panel and
 *  its graph ask for on each curve, with edit by area on, with the create
 *  picker waiting for its sample, and as a mask's panel. */
function shownKeys(): Set<string> {
  const keys = new Set<string>();
  const rig = fakeApi();
  activate(rig.api);
  for (const p of rig.panels) keys.add(p.title);
  keys.add(manifest.name);
  for (const channel of CHANNEL_LIST) {
    act(() => store().getState().setChannel(channel));
    render(<ColourZonesPanel />);
    cleanup();
  }
  act(() => {
    store().getState().setEditByArea(true);
    store().getState().setPicker("create");
    store().getState().setAwaitingSample(true);
  });
  render(<ColourZonesPanel />);
  cleanup();
  act(() => store().getState().setPicker(null));
  rig.setMask("mask-1");
  render(<ColourZonesPanel />);
  for (const k of rig.asked) keys.add(k);
  return keys;
}

describe("Colour Zones in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels the controls, presets and graph in the language in use", () => {
    const fr = locale("fr");
    const rig = fakeApi({}, { language: "fr", messages: fr });
    activate(rig.api);
    act(() => store().getState().setChannel(CHANNELS.hue));
    render(<ColourZonesPanel />);
    const options = (label: string) => [...(screen.getByLabelText(label) as HTMLSelectElement).options].map((o) => o.textContent);
    expect(options(fr["Select by"])).toEqual([fr.Lightness, fr.Chroma, fr.Hue]);
    expect(options(fr["Colour Zones preset"])).toEqual([fr.Presets, ...PRESETS.map((p) => fr[p.label])]);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual([fr.Lightness, fr.Chroma, fr.Hue]);
    expect(rig.sliders(document.body)[0].label).toBe(fr.Mix);
    expect(rig.curveEditor()?.label).toBe(fr["Hue curve"]);
    expect(screen.getByRole("button", { name: fr["Create curve"] })).toBeTruthy();
  });

  it("keeps Undo's step names in English", () => {
    const de = locale("de");
    const rig = fakeApi({}, { language: "de", messages: de });
    activate(rig.api);
    render(<ColourZonesPanel />);
    act(() => {
      fireEvent.change(screen.getByLabelText(de["Select by"]), { target: { value: String(CHANNELS.lightness) } });
    });
    expect(rig.commits).toEqual(["Colour Zones select by"]);
    expect(rig.details).toEqual(["Lightness"]);
  });
});
