// The Colour Zones panel in darktable's order and wording: a preset menu;
// the lightness, chroma and hue tabs that pick the curve to edit, with the
// two pickers; the graph; edit by area; then select by, process mode, mix
// and the edited curve's interpolation method. Choosing another axis starts
// every curve over, as darktable's select-by does (_reset_parameters). A
// drag writes the scope live and commits on release, so one gesture is one
// undo step.
//
// It edits whatever useParamScope hands it: the photo's bag in the dock, a
// mask's in the Masking panel's Adjust tab. The pickers read and write the
// photo, so a mask's panel doesn't show them.

import { ZonesGraph } from "./Graph";
import {
  CHANNELS,
  INTERPOLATIONS,
  MODES,
  STRENGTH_LIMIT,
  resetParams,
  withCurve,
  type Channel,
  type Interpolation,
  type Mode,
  type Params,
} from "./model";
import { bagPatch, readParams } from "./params";
import { PRESETS } from "./presets";
import { React, api } from "./rt";
import { store, type PickerMode } from "./store";

const CHANNEL_OPTIONS = [
  { value: String(CHANNELS.lightness), label: "Lightness" },
  { value: String(CHANNELS.chroma), label: "Chroma" },
  { value: String(CHANNELS.hue), label: "Hue" },
];

const MODE_OPTIONS = [
  { value: String(MODES.smooth), label: "Smooth" },
  { value: String(MODES.strong), label: "Strong" },
];

const INTERPOLATION_OPTIONS = [
  { value: String(INTERPOLATIONS.cubic), label: "Cubic spline" },
  { value: String(INTERPOLATIONS.centripetal), label: "Centripetal spline" },
  { value: String(INTERPOLATIONS.monotone), label: "Monotonic spline" },
];

const TIPS = {
  selectBy:
    "What each pixel is placed on the curves by: its lightness, chroma or hue. Hue wraps around, so the curves' ends meet. Changing it starts everything over: every curve, Process mode back to Smooth and Mix back to 0.",
  mode: "Smooth: selecting by hue, the lightness and hue curves fade out towards grey, where hue means little. Strong: every curve applies in full.",
  mix: "Stretches every curve away from the centre line: 100 doubles the curves' effect, −100 flattens them and −200 turns them upside down.",
  interpolation:
    "How the edited curve runs between its nodes. Cubic is the smoothest and can overshoot them, Monotonic never overshoots. Each curve keeps its own until something replaces it: Create curve, a double-click on the graph, Select by and Reset to defaults start it over at Centripetal, and a preset sets its own.",
  editByArea: "Drag on the graph to pull every node near the pointer towards it; the wheel sizes the circle.",
} as const;

/** A picker button shares its row while both fit, else takes a row of its
 *  own, its label never wrapping (Colour Mapping's row buttons). */
const ROW_BUTTON = { flex: "1 1 0px", minWidth: "max-content", whiteSpace: "nowrap" } as const;

const PICKER_TIPS: Record<Exclude<PickerMode, null>, string> = {
  show: "Show a colour from the image on the graph. Click a point or drag an area; Esc cancels.",
  create:
    "Create the curve from an area of the image. Drag for a flat curve, Alt+drag to raise it, Shift+drag to lower it; Esc cancels.",
};

/** Core's value field lets a typed number pass the track's range. */
const clampStrength = (v: number): number => Math.min(STRENGTH_LIMIT, Math.max(-STRENGTH_LIMIT, v));

export function ColourZonesPanel() {
  const { useEffect } = React;
  const { Slider } = api.components;
  const { Button, PickerButton, Field, LoadingDots, Row, SegmentedControl, Select, Stack, Toggle, useDelayedFlag } = api.ui;
  const t = api.i18n.useT();
  const scope = api.develop.useParamScope();
  const channel = store()((s) => s.channel);
  const editByArea = store()((s) => s.editByArea);
  const picker = store()((s) => s.picker);
  const waiting = useDelayedFlag(store()((s) => s.awaitingSample));
  const inMask = scope.maskId !== null;
  const p = readParams(scope.getParams());
  const live = (): Params => readParams(scope.getParams());
  const apply = (next: Params) => scope.setParams(bagPatch(next));
  const commit = (what: string, detail?: string) => scope.commit(`Colour Zones ${what}`, { detail });

  // A picker belongs to the dock's panel: closing it ends the picker.
  useEffect(() => {
    if (inMask) return;
    return () => store().getState().setPicker(null);
  }, [inMask]);

  const translated = (options: { value: string; label: string }[]) => options.map((o) => ({ ...o, label: t(o.label) }));

  const choice = (label: string, title: string, value: number, options: { value: string; label: string }[], pick: (v: number) => void) => (
    <Field label={t(label)} title={t(title)}>
      <Select ariaLabel={t(label)} value={String(value)} options={translated(options)} onChange={(v) => pick(Number(v))} />
    </Field>
  );

  const togglePicker = (mode: Exclude<PickerMode, null>) => store().getState().setPicker(picker === mode ? null : mode);

  // A mask's copy sits in the mask card, which insets its body already.
  return (
    <Stack gap={6} style={inMask ? undefined : { padding: 12 }}>
      <Select
        ariaLabel={t("Colour Zones preset")}
        value=""
        placeholder={t("Presets")}
        options={PRESETS.map((pr) => ({ value: pr.id, label: t(pr.label) }))}
        onChange={(id) => {
          const preset = PRESETS.find((pr) => pr.id === id);
          if (!preset) return;
          apply(preset.params);
          commit("preset", preset.label);
        }}
      />
      <SegmentedControl
        size="sm"
        value={String(channel)}
        options={translated(CHANNEL_OPTIONS)}
        onChange={(v) => store().getState().setChannel(Number(v) as Channel)}
      />
      {inMask ? null : (
        <Row gap={6} wrap>
          <PickerButton
            style={ROW_BUTTON}
            active={picker === "show"}
            busy={picker === "show" && waiting}
            title={t(PICKER_TIPS.show)}
            onClick={() => togglePicker("show")}
          />
          <Button
            size="sm"
            style={ROW_BUTTON}
            active={picker === "create"}
            title={t(PICKER_TIPS.create)}
            aria-pressed={picker === "create"}
            onClick={() => togglePicker("create")}
          >
            {picker === "create" && waiting ? <LoadingDots label={t("Create curve")} /> : t("Create curve")}
          </Button>
        </Row>
      )}
      <ZonesGraph />
      <Toggle label={t("Edit by area")} title={t(TIPS.editByArea)} checked={editByArea} onChange={(on) => store().getState().setEditByArea(on)} />
      {choice("Select by", TIPS.selectBy, p.selectBy, CHANNEL_OPTIONS, (v) => {
        if (v === live().selectBy) return;
        apply(resetParams(v as Channel));
        commit("select by", CHANNEL_OPTIONS[v].label);
      })}
      {choice("Process mode", TIPS.mode, p.mode, MODE_OPTIONS, (v) => {
        apply({ ...live(), mode: v as Mode });
        commit("process mode");
      })}
      <Slider
        label={t("Mix")}
        value={Math.round(p.strength)}
        min={-STRENGTH_LIMIT}
        max={STRENGTH_LIMIT}
        step={1}
        defaultValue={0}
        title={t(TIPS.mix)}
        onChange={(v) => apply({ ...live(), strength: clampStrength(Math.round(v)) })}
        onCommit={() => commit("mix")}
      />
      {choice("Interpolation method", TIPS.interpolation, p.curves[channel].interpolation, INTERPOLATION_OPTIONS, (v) => {
        const cur = live();
        apply(withCurve(cur, channel, { ...cur.curves[channel], interpolation: v as Interpolation }));
        commit("interpolation");
      })}
    </Stack>
  );
}
