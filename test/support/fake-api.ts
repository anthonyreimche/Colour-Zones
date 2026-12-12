// A stand-in Safelight API for unit tests, over real React and zustand. It has
// only what this extension uses: reading any other member throws, naming it,
// so a test shows what to add here when the extension starts using more.
//
// The photo's edit is a param bag in a zustand store, so a panel re-renders
// when it changes. Reads fall back to the defaults of the registered stages'
// uniforms, as Safelight's do. Core's Slider is a stub that keeps the props it
// was last drawn with, so a test can drive a drag and its release. Core's
// NodeCurveEditor is a stub too: it keeps its props, so a test can call its
// gestures' callbacks, and after each render it paints through the caller's
// paint callbacks onto a context that logs what was drawn, over the plot
// core lays out at the panel's starting width. The UI kit
// pieces the panel uses are plain DOM (a <label>, a <select>, buttons), so
// Testing Library can drive them. The develop store holds the same bag, with
// what the header's reset and the picker use. `getParams` reads the bag as it
// is now, as the host's does, which a drag faster than React's renders
// relies on. A test can open the panel as a mask's (`maskId`), set the
// displayed image rect, hand the picker a frame, and hold the live captures
// back, as a capture whose program is still being built.

import * as React from "react";
import { create } from "zustand";
import { gradients } from "./gradients";
import type {
  ButtonProps,
  PickerButtonProps,
  CanvasTool,
  DevelopParams,
  FieldProps,
  HandleShapeProps,
  LiveFloatCaptureOptions,
  LoadingDotsProps,
  CurvePoint,
  FloatFrame,
  NodeCurveEditorProps,
  NodeCurvePlot,
  PanelContribution,
  ParamScope,
  ProcessingStageContribution,
  ResolvedTokens,
  RowProps,
  SafelightAPI,
  SegmentedControlProps,
  SelectProps,
  SliderProps,
  SlotContribution,
  StackProps,
  ToggleProps,
} from "../../src/safelight";
import { EXT_ID as EXTENSION_ID } from "../../src/params";

/** The members of SafelightAPI this fake implements, typed against the real thing. */
type FakeMembers = Pick<
  SafelightAPI,
  | "version"
  | "extensionId"
  | "react"
  | "registerPanel"
  | "registerProcessingStage"
  | "unregisterProcessingStage"
  | "registerSlot"
  | "unregisterSlot"
  | "i18n"
> & {
  components: Pick<SafelightAPI["components"], "Slider" | "PickerIcon" | "NodeCurveEditor">;
  cursors: Pick<SafelightAPI["cursors"], "resolve">;
  develop: Pick<
    SafelightAPI["develop"],
    "useParamScope" | "useDevelopOverlay" | "captureFloatFrame" | "setCanvasTool" | "useCanvasToolHeld" | "framePoint" | "HandleShape"
  >;
  ui: Pick<SafelightAPI["ui"], "Button" | "PickerButton" | "Field" | "LoadingDots" | "Row" | "SegmentedControl" | "Select" | "Stack" | "Toggle" | "gradients" | "tokens" | "useDelayedFlag" | "useResolvedTokens">;
  stores: Pick<SafelightAPI["stores"], "create" | "useDevelopStore">;
};

/** What a paint callback drew: each property it set, and each method it
 *  called, in order. */
export interface PaintLog {
  sets: [string, unknown][];
  calls: string[];
}

/** The theme's muted text colour, as the fake resolves it. */
export const MUTED_INK = "#9c9c9c";
/** The theme's primary text colour, as the fake resolves it. */
export const PRIMARY_INK = "#e6e6e6";
/** The theme's darkest surface, as the fake resolves it. */
export const SURFACE_INK = "#1a1a1a";

export interface FloatCapture {
  params: DevelopParams;
  options: LiveFloatCaptureOptions | undefined;
}

export interface Rig {
  api: SafelightAPI;
  panels: PanelContribution[];
  stages: ProcessingStageContribution[];
  slots: SlotContribution[];
  /** The photo's param bag, by qualified key, without defaults. */
  params(): Readonly<Record<string, unknown>>;
  /** The labels of the undo steps the extension made, in order. */
  commits: string[];
  /** The detail each commit gave, in order, "" for none. */
  details: string[];
  /** The latest props of each slider drawn in `root`, in document order. */
  sliders(root: ParentNode): SliderProps[];
  /** The stage ids and slot ids unregistered, in order. */
  unregistered: string[];
  /** Replaces the photo's bag from outside the panel, as an undo would. */
  replace(params: Record<string, unknown>): void;
  /** Panels drawn from now on edit this mask's scope (null: the photo's). */
  setMask(maskId: string | null): void;
  /** The displayed image rect the canvas overlay sees. */
  setImageRect(rect: { x: number; y: number; w: number; h: number } | null): void;
  /** What captureFloatFrame answers, and what it was asked. */
  setFloatFrame(frame: FloatFrame | null): void;
  floatCaptures: FloatCapture[];
  /** Live captures from now on wait until releaseCaptures. */
  holdCaptures(): void;
  releaseCaptures(): void;
  /** The canvas tool the extension holds, or null. */
  canvasTool(): CanvasTool | null;
  /** Another extension takes the canvas: the held tool is let go. */
  releaseCanvasTool(): void;
  /** Marks a settled render, as the host's histogram update does. */
  settle(): void;
  /** The elements framePoint was asked to map a pointer into, in order. */
  framePointed: Element[];
  /** The latest props of the node-curve editor, or null before one is drawn. */
  curveEditor(): NodeCurveEditorProps<CurvePoint> | null;
  /** The plot the node-curve editor lays out, in its canvas's CSS px. */
  plot: NodeCurvePlot;
  /** What the editor's last paint drew. */
  painted(): PaintLog;
  /** Colour in controls, as the editor hands it to the painters; on by default. */
  setDecorativeColour(on: boolean): void;
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
}

/** Fills `{name}` placeholders the way core does; plural forms aren't needed here. */
const fill = (text: string, values?: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

export function fakeApi(
  initial: Record<string, unknown> = {},
  { language = "en", messages = {} as Record<string, string> } = {},
): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  const panels: PanelContribution[] = [];
  const stages: ProcessingStageContribution[] = [];
  const slots: SlotContribution[] = [];
  const commits: string[] = [];
  const details: string[] = [];
  const defaults = new Map<string, unknown>();
  const photo = create<{ params: Record<string, unknown>; histogram: object }>()(() => ({ params: { ...initial }, histogram: {} }));
  const sliderProps = new Map<number, SliderProps>();
  const unregistered: string[] = [];
  const floatCaptures: FloatCapture[] = [];
  let captureGate: { held: Promise<void>; release: () => void } | null = null;
  const framePointed: Element[] = [];
  const canvas = create<{ held: CanvasTool | null }>()(() => ({ held: null }));
  let floatFrame: FloatFrame | null = null;
  let maskId: string | null = null;
  let imageRect: { x: number; y: number; w: number; h: number } | null = null;
  let nextSlider = 0;

  const setBag = (patch: Record<string, unknown>) =>
    photo.setState((s) => {
      const next = { ...s.params, ...patch };
      for (const [key, value] of Object.entries(patch)) if (value === undefined) delete next[key];
      return { params: next };
    });

  function useParamScope(): ParamScope {
    const params = photo((s) => s.params);
    return {
      maskId,
      getParam: (key) => (key in params ? params[key] : defaults.get(key)),
      getParams: () => photo.getState().params,
      setParams: setBag,
      commit: (label, options) => void (commits.push(label), details.push(options?.detail ?? "")),
    };
  }

  let editorProps: NodeCurveEditorProps<CurvePoint> | null = null;
  let paintLog: PaintLog = { sets: [], calls: [] };
  const plotWidth = 252 - 16;
  const plotHeight = Math.round(plotWidth * 0.6);
  const plot: NodeCurvePlot = {
    left: 8,
    top: 8,
    width: plotWidth,
    height: plotHeight,
    x: (v) => 8 + v * plotWidth,
    y: (v) => 8 + (1 - v) * plotHeight,
    decorativeColour: true,
  };

  function NodeCurveEditor<N extends CurvePoint = CurvePoint>(props: NodeCurveEditorProps<N>) {
    editorProps = props as unknown as NodeCurveEditorProps<CurvePoint>;
    React.useEffect(() => {
      paintLog = { sets: [], calls: [] };
      const ctx = loggingContext(paintLog);
      props.paintBackground?.(ctx, plot);
      props.paintOverlay?.(ctx, plot);
    });
    return React.createElement("canvas", { "aria-label": props.label });
  }

  function Slider(props: SliderProps) {
    const id = React.useRef(nextSlider++).current;
    sliderProps.set(id, props);
    return React.createElement("div", { "data-slider": id }, `${props.label} ${props.value}`);
  }

  // The develop state the extension reads, over the same bag.
  const developParams = {} as DevelopParams;
  const developState = () => ({
    photoId: "photo-1",
    params: developParams,
    previewParams: null,
    paramBag: photo.getState().params,
    histogram: photo.getState().histogram,
    setDynParams: setBag,
    commitEdit: async (label: string, options?: { detail?: string }) => void (commits.push(label), details.push(options?.detail ?? "")),
  });
  type DevelopView = ReturnType<typeof developState>;
  const developStore = {
    getState: developState,
    subscribe: (fn: (state: DevelopView, prev: DevelopView) => void) => {
      let prev = developState();
      return photo.subscribe(() => {
        const next = developState();
        fn(next, prev);
        prev = next;
      });
    },
  };

  const members: FakeMembers = {
    version: 1,
    extensionId: EXTENSION_ID,
    react: React,
    registerPanel: (c) => void panels.push(c),
    registerProcessingStage: (c) => {
      stages.push(c);
      for (const u of c.uniforms) defaults.set(`${c.id}.${u.key}`, u.default);
    },
    unregisterProcessingStage: (id) => void unregistered.push(id),
    registerSlot: (c) => void slots.push(c),
    unregisterSlot: (id) => void unregistered.push(id),
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
    components: { Slider, NodeCurveEditor, PickerIcon: () => React.createElement("i", { "data-icon": "picker" }) },
    cursors: { resolve: (token) => token },
    develop: {
      useParamScope,
      useDevelopOverlay: () => ({ rect: imageRect, nonce: 0 }) as ReturnType<SafelightAPI["develop"]["useDevelopOverlay"]>,
      useCanvasToolHeld: () => canvas((s) => s.held !== null),
      setCanvasTool: (tool) => canvas.setState({ held: tool }),
      framePoint: (el, clientX, clientY) => {
        framePointed.push(el);
        const box = el.getBoundingClientRect();
        return { x: clientX - box.left, y: clientY - box.top };
      },
      HandleShape,
      captureFloatFrame: async (params, options) => {
        floatCaptures.push({ params, options });
        if (captureGate) await captureGate.held;
        return floatFrame;
      },
    },
    ui: { ...ui, useResolvedTokens: () => ({ textMuted: MUTED_INK, textPrimary: PRIMARY_INK, surface0: SURFACE_INK }) as ResolvedTokens } as unknown as FakeMembers["ui"],
    stores: { create, useDevelopStore: developStore as unknown as SafelightAPI["stores"]["useDevelopStore"] },
  };

  return {
    api: strict(members, "api") as unknown as SafelightAPI,
    panels,
    stages,
    slots,
    params: () => photo.getState().params,
    commits,
    details,
    unregistered,
    replace: (params) => photo.setState({ params: { ...params } }),
    setMask: (id) => void (maskId = id),
    setImageRect: (rect) => void (imageRect = rect),
    setFloatFrame: (frame) => void (floatFrame = frame),
    floatCaptures,
    holdCaptures: () => {
      let release = () => {};
      const held = new Promise<void>((resolve) => (release = resolve));
      captureGate = { held, release };
    },
    releaseCaptures: () => {
      captureGate?.release();
      captureGate = null;
    },
    canvasTool: () => canvas.getState().held,
    releaseCanvasTool: () => canvas.setState({ held: null }),
    settle: () => photo.setState({ histogram: {} }),
    framePointed,
    curveEditor: () => editorProps,
    plot,
    painted: () => paintLog,
    setDecorativeColour: (on) => void (plot.decorativeColour = on),
    asked,
    sliders: (root) =>
      [...root.querySelectorAll("[data-slider]")].map((el) => {
        const props = sliderProps.get(Number(el.getAttribute("data-slider")));
        if (!props) throw new Error("a slider without props");
        return props;
      }),
  };
}

const e = React.createElement;

/** Core's outline, as a plain path through its points that keeps what it was
 *  given; a mark only, as the picker draws it. */
const HandleShape = ({ points, closed, filled, dashed, hot, selected }: HandleShapeProps) =>
  e("path", {
    "data-handle": "shape",
    d: points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ") + (closed ? " Z" : ""),
    "data-filled": String(filled === true),
    "data-dashed": String(dashed === true),
    "data-hot": String(hot === true),
    "data-selected": String(selected === true),
    "pointer-events": "none",
  });

const ui = {
  Button: ({ active, size: _size, variant: _variant, full: _full, ...rest }: ButtonProps) =>
    e("button", { ...rest, "data-active": active ? "true" : "false" }),
  PickerButton: ({ active, size: _size, busy, ...rest }: PickerButtonProps) =>
    e("button", { ...rest, "data-active": active ? "true" : "false" }, busy ? e("span", { "data-loading": "" }, "Picker…") : "Picker"),
  Field: (props: FieldProps) => e("label", { title: props.title }, props.label, props.children),
  LoadingDots: (props: LoadingDotsProps) => e("span", { "data-loading": "" }, `${props.label ?? ""}…`),
  Row: (props: RowProps) => e("div", { "data-wrap": props.wrap ? "" : undefined, style: props.style }, props.children),
  SegmentedControl: (props: SegmentedControlProps) =>
    e(
      "div",
      { role: "tablist" },
      ...props.options.map((o) =>
        e("button", { key: o.value, role: "tab", "aria-selected": o.value === props.value, onClick: () => props.onChange(o.value) }, o.label),
      ),
    ),
  Select: (props: SelectProps) =>
    e(
      "select",
      { "aria-label": props.ariaLabel, title: props.title, value: props.value, onChange: (ev: React.ChangeEvent<HTMLSelectElement>) => props.onChange(ev.target.value) },
      props.placeholder !== undefined ? e("option", { value: "" }, props.placeholder) : null,
      ...(props.options ?? []).map((o) => e("option", { key: o.value, value: o.value }, o.label)),
    ),
  Stack: (props: StackProps) => e("div", { style: props.style }, props.children),
  Toggle: (props: ToggleProps) =>
    e(
      "label",
      { title: props.title },
      props.label,
      e("input", { type: "checkbox", checked: props.checked, onChange: (ev: React.ChangeEvent<HTMLInputElement>) => props.onChange(ev.target.checked) }),
    ),
  gradients,
  tokens: { textSecondary: "var(--color-text-secondary)" },
  useDelayedFlag: (active: boolean) => active,
};

/** A 2D context that only logs: every property set and method call goes into
 *  `log`, and every method returns nothing. */
function loggingContext(log: PaintLog): CanvasRenderingContext2D {
  const target: Record<string, unknown> = {};
  return new Proxy(target, {
    get(obj, key) {
      if (typeof key === "symbol") return undefined;
      if (key in obj) return obj[key];
      return () => void log.calls.push(key);
    },
    set(obj, key, value: unknown) {
      if (typeof key === "symbol") return false;
      obj[key] = value;
      log.sets.push([key, value]);
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

/** Wraps a plain object so reading a member it lacks throws, naming the member. */
function strict<T extends object>(target: T, path: string): T {
  return new Proxy(target, {
    get(obj, key, receiver) {
      if (typeof key === "symbol" || key === "then" || key === "toJSON") return Reflect.get(obj, key, receiver);
      if (!(key in obj)) throw new Error(`The fake API has no ${path}.${key}. Add it to test/support/fake-api.ts.`);
      const value: unknown = Reflect.get(obj, key, receiver);
      const isPlainObject = typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
      return isPlainObject && key !== "react" ? strict(value, `${path}.${key}`) : value;
    },
  });
}
