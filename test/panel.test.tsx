// The panel over the photo's curves: darktable's color zones controls, the
// tabs that pick the curve to edit, the presets, the graph on core's
// node-curve editor (what it is handed, and what its gestures write), and
// edit by area over it. Every gesture is one undo step; drags write the bag
// live and commit on release.

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AREA_RADIUS, MIN_X_DISTANCE } from "../src/curve-edit";
import { BASE_LCH, PLOT_ASPECT, axisBackground, backgroundCells, barColours, pickedSpan } from "../src/graph-model";
import { activate } from "../src/index";
import {
  CHANNELS,
  DEFAULT_PARAMS,
  INTERPOLATIONS,
  MAX_NODES,
  MODES,
  curveOf,
  defaultCurve,
  resetParams,
  withCurve,
  type Channel,
  type Curve,
  type Params,
} from "../src/model";
import { ColourZonesPanel } from "../src/Panel";
import { bagPatch, qualified, readParams } from "../src/params";
import { PRESETS } from "../src/presets";
import { React } from "../src/rt";
import { store } from "../src/store";
import { gradients } from "./support/gradients";
import { MUTED_INK, PRIMARY_INK, SURFACE_INK, fakeApi } from "./support/fake-api";

const lightnessCurve: Curve = {
  interpolation: INTERPOLATIONS.centripetal,
  nodes: [{ x: 0, y: 0.5 }, { x: 0.5, y: 0.7 }, { x: 1, y: 0.5 }],
};

/** Select by lightness, `curve` on the edited channel. */
const byLightness = (channel: Channel, curve: Curve = lightnessCurve): Params => withCurve(resetParams(CHANNELS.lightness), channel, curve);

function setup(initial: Params = byLightness(CHANNELS.chroma), channel: Channel = CHANNELS.chroma, mask: string | null = null) {
  const rig = fakeApi(bagPatch(initial));
  activate(rig.api);
  rig.setMask(mask);
  store().getState().setChannel(channel);
  const view = render(<ColourZonesPanel />);
  const editor = () => {
    const props = rig.curveEditor();
    if (!props) throw new Error("no node-curve editor drawn");
    return props;
  };
  const params = () => readParams(rig.params());
  const curve = () => params().curves[store().getState().channel];
  return { rig, view, editor, params, curve };
}

afterEach(cleanup);

describe("controls", () => {
  it("offers darktable's choices", () => {
    setup();
    const options = (label: string) => [...(screen.getByLabelText(label) as HTMLSelectElement).options].map((o) => o.textContent);
    expect(options("Select by")).toEqual(["Lightness", "Chroma", "Hue"]);
    expect(options("Process mode")).toEqual(["Smooth", "Strong"]);
    expect(options("Interpolation method")).toEqual(["Cubic spline", "Centripetal spline", "Monotonic spline"]);
    expect(options("Colour Zones preset")).toEqual(["Presets", ...PRESETS.map((p) => p.label)]);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Lightness", "Chroma", "Hue"]);
  });

  it("starts every curve over for a new axis, as darktable does", () => {
    const edited = withCurve({ ...byLightness(CHANNELS.chroma), strength: 40, mode: MODES.strong }, CHANNELS.hue, lightnessCurve);
    const { rig, params } = setup(edited);
    act(() => {
      fireEvent.change(screen.getByLabelText("Select by"), { target: { value: String(CHANNELS.hue) } });
    });
    expect(params()).toEqual(DEFAULT_PARAMS);
    expect(rig.commits).toEqual(["Colour Zones select by"]);
    expect(rig.details).toEqual(["Hue"]);
  });

  it("keeps the edit when Select by's current axis is picked again", () => {
    const edited = withCurve({ ...byLightness(CHANNELS.chroma), strength: 50, mode: MODES.strong }, CHANNELS.hue, { ...lightnessCurve, interpolation: INTERPOLATIONS.cubic });
    const { rig, params } = setup(edited);
    act(() => {
      fireEvent.change(screen.getByLabelText("Select by"), { target: { value: String(CHANNELS.lightness) } });
    });
    expect(params()).toEqual(edited);
    expect(rig.commits).toEqual([]);
  });

  it("sets the process mode, and the edited curve's interpolation alone, as one step each", () => {
    const { rig, params } = setup();
    act(() => {
      fireEvent.change(screen.getByLabelText("Process mode"), { target: { value: String(MODES.strong) } });
    });
    act(() => {
      fireEvent.change(screen.getByLabelText("Interpolation method"), { target: { value: String(INTERPOLATIONS.monotone) } });
    });
    expect(params().mode).toBe(MODES.strong);
    expect(params().curves.map((c) => c.interpolation)).toEqual([INTERPOLATIONS.centripetal, INTERPOLATIONS.monotone, INTERPOLATIONS.centripetal]);
    expect(rig.commits).toEqual(["Colour Zones process mode", "Colour Zones interpolation"]);
  });

  it("shows the edited curve's interpolation, following the tab", () => {
    setup(withCurve(byLightness(CHANNELS.chroma), CHANNELS.hue, { ...lightnessCurve, interpolation: INTERPOLATIONS.cubic }));
    const interpolation = () => (screen.getByLabelText("Interpolation method") as HTMLSelectElement).value;
    expect(interpolation()).toBe(String(INTERPOLATIONS.centripetal));
    act(() => {
      fireEvent.click(screen.getByRole("tab", { name: "Hue" }));
    });
    expect(store().getState().channel).toBe(CHANNELS.hue);
    expect(interpolation()).toBe(String(INTERPOLATIONS.cubic));
    expect(screen.getByLabelText("Hue curve")).toBeTruthy();
  });

  it("drags the mix live and commits it on release", () => {
    const { rig, view, params } = setup();
    const mix = () => rig.sliders(view.container).find((s) => s.label === "Mix");
    expect(mix()).toMatchObject({ value: 0, min: -200, max: 200, defaultValue: 0 });
    act(() => mix()?.onChange(55));
    expect(params().strength).toBe(55);
    expect(rig.commits).toEqual([]);
    act(() => mix()?.onCommit?.());
    expect(rig.commits).toEqual(["Colour Zones mix"]);
  });

  it("snaps a typed mix to the slider's whole-number step", () => {
    const { rig, view, params } = setup();
    const mix = () => rig.sliders(view.container).find((s) => s.label === "Mix");
    act(() => mix()?.onChange(12.6));
    expect(params().strength).toBe(13);
    expect(mix()?.value).toBe(13);
  });

  it("shows a stored fractional mix at the slider's step", () => {
    const { rig, view } = setup({ ...byLightness(CHANNELS.chroma), strength: 40.4 });
    expect(rig.sliders(view.container).find((s) => s.label === "Mix")?.value).toBe(40);
  });

  it("holds a typed mix to the slider's range: core's field lets a typed value pass the track", () => {
    const { rig, view } = setup();
    const mix = () => rig.sliders(view.container).find((s) => s.label === "Mix");
    const stored = () => rig.params()[qualified("strength")];
    act(() => mix()?.onChange(-999));
    expect(stored()).toBe(-200);
    act(() => mix()?.onChange(999));
    expect(stored()).toBe(200);
    act(() => mix()?.onChange(150.6));
    expect(stored()).toBe(151);
  });

  it("insets its body by Channel Mixer's 12 px in the dock, and leaves a mask's card to inset it", () => {
    const { view } = setup();
    expect((view.container.firstElementChild as HTMLElement).style.padding).toBe("12px");
    cleanup();
    const masked = setup(undefined, CHANNELS.chroma, "mask-1");
    expect((masked.view.container.firstElementChild as HTMLElement).style.padding).toBe("");
  });

  it("draws Create curve as a plain button, without the picker's eyedropper", () => {
    setup();
    expect(screen.getByRole("button", { name: "Create curve" }).querySelector("svg")).toBeNull();
  });

  it("keeps each picker button's label on one line, wrapping the row instead", () => {
    setup();
    for (const name of [/Picker/, /Create curve/]) {
      const button = screen.getByRole("button", { name });
      expect(button.style.whiteSpace).toBe("nowrap");
      expect(button.parentElement?.hasAttribute("data-wrap")).toBe(true);
    }
  });

  it("explains each control in a tooltip", () => {
    const { rig, view } = setup();
    for (const label of ["Select by", "Process mode", "Interpolation method"]) {
      expect(screen.getByLabelText(label).closest("label")?.title).toMatch(/\w/);
    }
    expect(rig.sliders(view.container).find((s) => s.label === "Mix")?.title).toMatch(/\w/);
    expect(screen.getByLabelText("Edit by area").closest("label")?.title).toMatch(/\w/);
  });

  it("labels the colour-showing tool Picker in core's button, its tooltip saying what the pick shows", () => {
    setup();
    const picker = screen.getByRole("button", { name: "Picker" });
    expect(picker.title).toBe("Show a colour from the image on the graph. Click a point or drag an area; Esc cancels.");
    expect(screen.queryByRole("button", { name: /Show colour/ })).toBeNull();
  });

  it("names everything that starts a curve's interpolation over, and writes negatives with the minus sign", () => {
    const { rig, view } = setup();
    const interpolation = screen.getByLabelText("Interpolation method").closest("label")?.title ?? "";
    for (const resetter of ["Create curve", "double-click", "Select by", "Reset to defaults", "Centripetal"]) {
      expect(interpolation).toContain(resetter);
    }
    expect(interpolation).toMatch(/preset/i);
    const mix = rig.sliders(view.container).find((s) => s.label === "Mix")?.title ?? "";
    expect(mix).toContain("−100");
    expect(mix).toContain("−200");
    expect(mix).not.toMatch(/-\d/);
  });

  it("says Select by also puts Process mode back to Smooth and Mix back to 0", () => {
    setup();
    const selectBy = screen.getByLabelText("Select by").closest("label")?.title ?? "";
    expect(selectBy).toContain("every curve");
    expect(selectBy).toMatch(/Process mode.*Smooth/);
    expect(selectBy).toMatch(/Mix.*0/);
  });

  it("shows the picker at work while it waits for its first sample", () => {
    setup();
    act(() => {
      store().getState().setPicker("show");
      store().getState().setAwaitingSample(true);
    });
    expect(screen.getByRole("button", { name: /Picker/ }).querySelector("[data-loading]")).not.toBeNull();
    expect(screen.getByRole("button", { name: /Create curve/ }).querySelector("[data-loading]")).toBeNull();
    act(() => store().getState().setAwaitingSample(false));
    expect(screen.getByRole("button", { name: /Picker/ }).querySelector("[data-loading]")).toBeNull();
  });

  it("applies a preset as one step", () => {
    const { rig, params } = setup();
    act(() => {
      fireEvent.change(screen.getByLabelText("Colour Zones preset"), { target: { value: "bw-film" } });
    });
    expect(params()).toEqual(PRESETS.find((p) => p.id === "bw-film")?.params);
    expect(rig.commits).toEqual(["Colour Zones preset"]);
    expect(rig.details).toEqual(["B&W: film"]);
  });

  it("offers the pickers on the photo's panel, not a mask's", () => {
    setup();
    expect(screen.getByRole("button", { name: /Picker/ })).toBeTruthy();
    cleanup();
    setup(undefined, CHANNELS.chroma, "mask-1");
    expect(screen.queryByRole("button", { name: /Picker/ })).toBeNull();
  });

  it("toggles a picker from its button, one at a time", () => {
    setup();
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: /Picker/ }));
    });
    expect(store().getState().picker).toBe("show");
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: /Create curve/ }));
    });
    expect(store().getState().picker).toBe("create");
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: /Create curve/ }));
    });
    expect(store().getState().picker).toBeNull();
  });
});

describe("graph", () => {
  it("hands core's node-curve editor the edited curve, its spline before the mix, and the axis's rules", () => {
    const { editor } = setup({ ...byLightness(CHANNELS.chroma), strength: 80 });
    const props = editor();
    expect(props.label).toBe("Chroma curve");
    expect(props.nodes).toEqual(lightnessCurve.nodes);
    expect(props.baseline).toBe(0.5);
    expect(props.periodic).toBe(false);
    expect(props.minGap).toBe(MIN_X_DISTANCE);
    expect(props.minNodes).toBe(1);
    expect(props.maxNodes).toBe(MAX_NODES);
    expect(props.aspect).toBe(PLOT_ASPECT);
    const flat = curveOf(byLightness(CHANNELS.chroma), CHANNELS.chroma);
    for (const x of [0.1, 0.5, 0.8]) expect(props.evaluate?.(x)).toBeCloseTo(flat(x), 12);
  });

  it("wraps the curve's ends when selecting by hue", () => {
    const { editor } = setup(DEFAULT_PARAMS, CHANNELS.hue);
    expect(editor().periodic).toBe(true);
    expect(editor().label).toBe("Hue curve");
  });

  it("writes the edited curve, and only that curve, live, committing nothing until the gesture ends", () => {
    const { rig, editor, params } = setup(withCurve(byLightness(CHANNELS.chroma), CHANNELS.hue, lightnessCurve));
    const moved = [{ x: 0, y: 0.5 }, { x: 0.4, y: 0.9 }, { x: 1, y: 0.5 }];
    act(() => editor().onChange(moved));
    expect(params().curves[CHANNELS.chroma].nodes).toEqual(moved);
    expect(params().curves[CHANNELS.hue]).toEqual(lightnessCurve);
    expect(rig.commits).toEqual([]);
    expect(editor().nodes).toEqual(moved);
  });

  it("names each gesture's undo step", () => {
    const { rig, editor } = setup();
    act(() => {
      editor().onCommit("move");
      editor().onCommit("add");
      editor().onCommit("remove");
      editor().onCommit("flatten");
    });
    expect(rig.commits).toEqual(["Colour Zones move node", "Colour Zones add node", "Colour Zones remove node", "Colour Zones reset node"]);
    expect(rig.details).toEqual(Array(4).fill("Chroma curve"));
  });

  it("resets the edited curve and its interpolation, leaving the rest", () => {
    const edited = withCurve({ ...byLightness(CHANNELS.chroma, { ...lightnessCurve, interpolation: INTERPOLATIONS.cubic }), strength: 30 }, CHANNELS.hue, lightnessCurve);
    const { rig, editor, params } = setup(edited);
    act(() => editor().onReset?.());
    expect(params().curves[CHANNELS.chroma]).toEqual(defaultCurve(CHANNELS.lightness));
    expect(params().curves[CHANNELS.hue]).toEqual(lightnessCurve);
    expect(params().strength).toBe(30);
    expect(rig.commits).toEqual(["Colour Zones reset curve"]);
  });

  it("edits the curve of the tab that is open", () => {
    const { editor } = setup(byLightness(CHANNELS.lightness), CHANNELS.lightness);
    expect(editor().nodes).toEqual(lightnessCurve.nodes);
    act(() => store().getState().setChannel(CHANNELS.hue));
    expect(editor().nodes).toEqual(defaultCurve(CHANNELS.lightness).nodes);
  });

  it("follows the bag when something else changes it", () => {
    const { rig, editor } = setup();
    act(() => rig.replace(bagPatch(resetParams(CHANNELS.lightness))));
    expect(editor().nodes).toEqual(defaultCurve(CHANNELS.lightness).nodes);
  });

  it("names the select-by axis under the plot, and marks a picked colour on it", () => {
    const { editor } = setup();
    const bar = (base: typeof BASE_LCH) => gradients.bands(barColours(CHANNELS.lightness, base));
    expect(editor().axisGradient).toBe(axisBackground(bar(BASE_LCH), null));
    const picked = { mean: [50, 20, 0.3] as const, min: [30, 10, 0.2] as const, max: [70, 40, 0.4] as const };
    act(() => {
      store().getState().setPicker("show");
      store().getState().setPicked(picked, null);
    });
    expect(editor().axisGradient).toBe(axisBackground(bar(picked.mean), pickedSpan(CHANNELS.lightness, picked)));
  });

  it("paints what the curve does to colours behind it, with the other two curves faint", () => {
    const { rig } = setup();
    const fills = rig.painted().sets.filter(([k]) => k === "fillStyle").map(([, v]) => v);
    const strokes = rig.painted().sets.filter(([k]) => k === "strokeStyle").map(([, v]) => v);
    expect(fills).toEqual(expect.arrayContaining([...backgroundCells(CHANNELS.lightness, CHANNELS.chroma)]));
    expect(strokes).toContain(PRIMARY_INK);
    expect(rig.painted().sets).toContainEqual(["globalAlpha", 0.35]);
    expect(rig.painted().calls.filter((c) => c === "stroke")).toHaveLength(2);
  });

  it("leaves the colour cells out while Colour in controls is off, keeping the curves and marks", () => {
    const { rig } = setup();
    rig.setDecorativeColour(false);
    act(() => {
      store().getState().setPicker("show");
      store().getState().setPicked({ mean: [50, 20, 0.3], min: [30, 10, 0.2], max: [70, 40, 0.4] }, null);
    });
    const cells = new Set<unknown>(backgroundCells(CHANNELS.lightness, CHANNELS.chroma, [50, 20, 0.3]));
    const fills = rig.painted().sets.filter(([k]) => k === "fillStyle").map(([, v]) => v);
    expect(fills.some((v) => cells.has(v))).toBe(false);
    expect(fills).toContain(PRIMARY_INK);
    expect(rig.painted().calls.filter((c) => c === "stroke")).toHaveLength(2);
  });

  it("outlines the picked colour's line in the theme's darkest surface so it shows over pale cells", () => {
    const { rig } = setup();
    act(() => {
      store().getState().setPicker("show");
      store().getState().setPicked({ mean: [50, 20, 0.3], min: [30, 10, 0.2], max: [70, 40, 0.4] }, null);
    });
    const fills = rig.painted().sets.filter(([k]) => k === "fillStyle").map(([, v]) => v);
    expect(fills).toContain(SURFACE_INK);
    expect(fills.lastIndexOf(PRIMARY_INK)).toBeGreaterThan(fills.lastIndexOf(SURFACE_INK));
  });

  it("draws its marks over the colour cells in the theme's ink, never a fixed colour", () => {
    const { rig, view } = setup();
    act(() => {
      fireEvent.click(screen.getByLabelText("Edit by area"));
      store().getState().setPicker("show");
      store().getState().setPicked({ mean: [50, 20, 0.3], min: [30, 10, 0.2], max: [70, 40, 0.4] }, null);
    });
    const layer = view.container.querySelector("[data-edit-by-area]");
    if (!(layer instanceof HTMLElement)) throw new Error("no edit-by-area layer");
    act(() => {
      fireEvent.pointerMove(layer, { clientX: rig.plot.x(0.5), clientY: rig.plot.y(0.6), pointerId: 1 });
    });
    const picked = store().getState().picked;
    if (!picked) throw new Error("nothing picked");
    const cells = new Set<unknown>(backgroundCells(CHANNELS.lightness, CHANNELS.chroma, picked.mean));
    const marks = rig.painted().sets.filter(([k, v]) => (k === "strokeStyle" || k === "fillStyle") && !cells.has(v));
    expect(marks.length).toBeGreaterThan(4);
    expect(marks.filter(([, v]) => v !== PRIMARY_INK && v !== MUTED_INK && v !== SURFACE_INK)).toEqual([]);
  });
});

describe("edit by area", () => {
  function areaSetup() {
    const s = setup();
    expect(s.view.container.querySelector("[data-edit-by-area]")).toBeNull();
    act(() => {
      fireEvent.click(screen.getByLabelText("Edit by area"));
    });
    expect(store().getState().editByArea).toBe(true);
    const layer = s.view.container.querySelector("[data-edit-by-area]");
    if (!(layer instanceof HTMLElement)) throw new Error("no edit-by-area layer");
    const { plot } = s.rig;
    const at = (x: number, y: number) => ({ clientX: plot.x(x), clientY: plot.y(y), pointerId: 1 });
    const below = (x: number) => ({ clientX: plot.x(x), clientY: plot.top + plot.height + 4, pointerId: 1 });
    return { ...s, layer, at, below };
  }

  it("maps the pointer through core's framePoint", () => {
    const { rig, layer, at } = areaSetup();
    act(() => {
      fireEvent.pointerMove(layer, at(0.5, 0.7));
    });
    expect(rig.framePointed).toContain(layer);
  });

  it("pulls the nodes near the pointer towards it while dragging, as one step", () => {
    const { rig, layer, at, curve } = areaSetup();
    act(() => {
      fireEvent.pointerDown(layer, { ...at(0.5, 0.2), button: 0 });
      fireEvent.pointerMove(layer, { ...at(0.5, 0.2), buttons: 1 });
    });
    expect(curve().nodes[1]).toEqual({ x: 0.5, y: expect.closeTo(0.2, 6) });
    expect(curve().nodes[0].y).toBeCloseTo(0.5, 3);
    act(() => {
      fireEvent.pointerUp(layer, at(0.5, 0.2));
    });
    expect(rig.commits).toEqual(["Colour Zones edit by area"]);
  });

  it("slides the node whose arrow is under the pointer along the axis", () => {
    const { rig, layer, below, curve } = areaSetup();
    act(() => {
      fireEvent.pointerMove(layer, below(0.48));
      fireEvent.pointerDown(layer, { ...below(0.48), button: 0 });
      fireEvent.pointerMove(layer, { ...below(0.6), buttons: 1 });
      fireEvent.pointerUp(layer, below(0.6));
    });
    expect(curve().nodes[1].x).toBeCloseTo(0.62, 6);
    expect(curve().nodes[1].y).toBe(0.7);
    expect(rig.commits).toEqual(["Colour Zones move node"]);
  });

  it("adds a node on the curve with Ctrl+click", () => {
    const { rig, layer, at, curve } = areaSetup();
    act(() => {
      fireEvent.pointerDown(layer, { ...at(0.25, 0.1), button: 0, ctrlKey: true });
      fireEvent.pointerUp(layer, at(0.25, 0.1));
    });
    expect(curve().nodes).toHaveLength(4);
    expect(curve().nodes[1].x).toBeCloseTo(0.25, 6);
    expect(curve().nodes[1].y).toBeGreaterThan(0.5);
    expect(rig.commits).toEqual(["Colour Zones add node"]);
  });

  it("resets the curve on double-click", () => {
    const { rig, layer, at, curve } = areaSetup();
    act(() => {
      fireEvent.doubleClick(layer, at(0.3, 0.3));
    });
    expect(curve()).toEqual(defaultCurve(CHANNELS.lightness));
    expect(rig.commits).toEqual(["Colour Zones reset curve"]);
  });

  it("sizes the circle with the wheel", () => {
    const { layer } = areaSetup();
    act(() => {
      layer.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, cancelable: true }));
    });
    expect(store().getState().radius).toBeCloseTo(AREA_RADIUS * 1.1, 12);
  });

  it("inks the arrows under the plot with the theme's muted text colour", () => {
    const { rig } = areaSetup();
    const inks = rig.painted().sets.filter(([k, v]) => (k === "strokeStyle" || k === "fillStyle") && v === MUTED_INK);
    expect(inks.length).toBeGreaterThan(0);
  });
});
