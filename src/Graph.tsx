// The curve graph, after color zones' drawing area, on core's node-curve
// editor: behind the plot the LCh cells of the edited curve and the other two
// curves, faint, as darktable draws them before the mix; the picked colour
// while a picker is on; under the plot the colour bar of the select-by axis.
// The marks over the cells take the theme's text ink, faded. Core inks its own
// curve and nodes from a curve colour the kit's tokens don't carry, so the two
// differ in a theme whose curve colour isn't its text ink (Ivory, Solarized
// Light).
// The editor owns the node gestures; each change starts from the bag the
// scope holds now, as drags outrun renders, and each gesture commits one
// undo step.
//
// Edit by area is darktable's own gesture, so it is a layer over the editor
// while it is on: a drag pulls the nodes near the pointer towards it (the
// wheel sizes the circle), the arrows under the plot slide a node along the
// axis, Ctrl+click adds a node on the curve and double-click resets it.

import type { MouseEvent, PointerEvent } from "react";
import { MIN_X_DISTANCE, addNode, areaEdit, moveNode, nearestX, stepRadius } from "./curve-edit";
import {
  BASE_LCH,
  CELLS_X,
  CELLS_Y,
  PLOT_ASPECT,
  axisBackground,
  backgroundCells,
  barColours,
  belowPlot,
  pickedSpan,
  toCurve,
} from "./graph-model";
import { CHANNEL_LIST, CHANNELS, MAX_NODES, curveOf, defaultCurve, withCurve, type CurveNode, type Params } from "./model";
import { bagPatch, readParams } from "./params";
import { React, api } from "./rt";
import type { NodeCurveEdit, NodeCurvePlot } from "./safelight";
import { store } from "./store";

const CURVE_SAMPLES = 256;
const CHANNEL_NAMES = ["Lightness", "Chroma", "Hue"];
/** The editor's name for each channel's curve, an English key. */
const CURVE_LABELS = ["Lightness curve", "Chroma curve", "Hue curve"];
const ARROW_WIDTH = 7;
const OTHER_CURVE_ALPHA = 0.35;
const PICKED_BAND_ALPHA = 0.25;
const PICKED_LINE_ALPHA = 0.95;
const AREA_BAND_ALPHA = 0.3;
const AREA_CIRCLE_ALPHA = 0.7;

const EDIT_LABELS: Record<NodeCurveEdit, string> = {
  add: "add node",
  move: "move node",
  remove: "remove node",
  flatten: "reset node",
};

const AREA_TIP =
  "Drag to pull the curve towards the pointer; the wheel sizes the circle. Drag an arrow under the plot to slide its node. Ctrl+click adds a node; double-click resets the curve.";

interface AreaDrag {
  /** The node whose arrow is being slid, or -1 while pulling the curve. */
  node: number;
  /** Node minus pointer at the grab, so the node doesn't jump to the pointer. */
  dx: number;
  moved: boolean;
}

function strokeCurve(ctx: CanvasRenderingContext2D, plot: NodeCurvePlot, curve: (x: number) => number): void {
  ctx.beginPath();
  for (let k = 0; k < CURVE_SAMPLES; k++) {
    const x = k / (CURVE_SAMPLES - 1);
    if (k === 0) ctx.moveTo(plot.x(x), plot.y(curve(x)));
    else ctx.lineTo(plot.x(x), plot.y(curve(x)));
  }
  ctx.stroke();
}

export function ZonesGraph() {
  const { useEffect, useRef, useState } = React;
  const { NodeCurveEditor } = api.components;
  const ink = api.ui.useResolvedTokens();
  const t = api.i18n.useT();
  const scope = api.develop.useParamScope();
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const p = readParams(scope.getParams());
  const channel = store()((s) => s.channel);
  const editByArea = store()((s) => s.editByArea);
  const radius = store()((s) => s.radius);
  const picker = store()((s) => s.picker);
  const pickedState = store()((s) => s.picked);
  const [mouse, setMouse] = useState<{ x: number; y: number } | null>(null);
  const [xMove, setXMove] = useState(-1);
  const layerRef = useRef<HTMLDivElement | null>(null);
  const plotRef = useRef<NodeCurvePlot | null>(null);
  const dragRef = useRef<AreaDrag | null>(null);

  const picked = picker !== null ? pickedState : null;
  const base = picked ? picked.mean : BASE_LCH;
  const flat: Params = { ...p, strength: 0 };
  const curve = curveOf(flat, channel);
  const nodes = p.curves[channel].nodes;

  // The wheel sizes edit by area's circle. It is attached natively
  // (non-passive) so the dock doesn't scroll underneath; React's onWheel
  // can't preventDefault.
  useEffect(() => {
    const el = layerRef.current;
    if (!el || !editByArea) return;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      e.preventDefault();
      const ui = store().getState();
      const count = readParams(scopeRef.current.getParams()).curves[ui.channel].nodes.length;
      ui.setRadius(stepRadius(ui.radius, Math.sign(e.deltaY), count));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [editByArea]);

  const live = () => readParams(scope.getParams());
  const write = (next: readonly CurveNode[], cur: Params = live()) =>
    scope.setParams(bagPatch(withCurve(cur, channel, { ...cur.curves[channel], nodes: next })));
  const commit = (what: string) => scope.commit(`Colour Zones ${what}`, { detail: `${CHANNEL_NAMES[channel]} curve` });

  const reset = () => {
    const cur = live();
    scope.setParams(bagPatch(withCurve(cur, channel, defaultCurve(cur.selectBy))));
    commit("reset curve");
  };

  const area = editByArea && mouse && xMove < 0 ? mouse : null;

  const paintBackground = (ctx: CanvasRenderingContext2D, plot: NodeCurvePlot) => {
    if (plot.decorativeColour) {
      const cells = backgroundCells(p.selectBy, channel, base);
      const cw = plot.width / CELLS_X;
      const ch = plot.height / CELLS_Y;
      for (let j = 0; j < CELLS_Y; j++) {
        for (let i = 0; i < CELLS_X; i++) {
          ctx.fillStyle = cells[j * CELLS_X + i];
          ctx.fillRect(plot.left + i * cw, plot.top + j * ch, cw + 0.5, ch + 0.5);
        }
      }
    }
    ctx.save();
    ctx.fillStyle = ink.textPrimary;
    ctx.strokeStyle = ink.textPrimary;
    if (picked) {
      const span = pickedSpan(p.selectBy, picked);
      ctx.globalAlpha = PICKED_BAND_ALPHA;
      ctx.fillRect(plot.x(span.min), plot.top, Math.max(0, span.max - span.min) * plot.width, plot.height);
      ctx.globalAlpha = PICKED_LINE_ALPHA;
      ctx.fillStyle = ink.surface0;
      ctx.fillRect(plot.x(span.mean) - 2, plot.top, 4, plot.height);
      ctx.fillStyle = ink.textPrimary;
      ctx.fillRect(plot.x(span.mean) - 1, plot.top, 2, plot.height);
    }
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = OTHER_CURVE_ALPHA;
    for (const other of CHANNEL_LIST) {
      if (other === channel) continue;
      strokeCurve(ctx, plot, curveOf(flat, other));
    }
    if (area) {
      // The band the curve can be pulled across here: every node pulled all
      // the way up, and all the way down, around the pointer.
      const pulled = (y: number) => curveOf(withCurve(flat, channel, { ...p.curves[channel], nodes: areaEdit(nodes, area.x, y, radius) }), channel);
      const up = pulled(1);
      const down = pulled(0);
      ctx.beginPath();
      for (let k = 0; k < CURVE_SAMPLES; k++) {
        const v = k / (CURVE_SAMPLES - 1);
        if (k === 0) ctx.moveTo(plot.x(v), plot.y(down(v)));
        else ctx.lineTo(plot.x(v), plot.y(down(v)));
      }
      for (let k = CURVE_SAMPLES - 1; k >= 0; k--) {
        const v = k / (CURVE_SAMPLES - 1);
        ctx.lineTo(plot.x(v), plot.y(up(v)));
      }
      ctx.closePath();
      ctx.globalAlpha = AREA_BAND_ALPHA;
      ctx.fill();
    }
    ctx.restore();
  };

  const paintOverlay = (ctx: CanvasRenderingContext2D, plot: NodeCurvePlot) => {
    plotRef.current = plot;
    if (!editByArea) return;
    if (area) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(plot.x(area.x), plot.y(curve(area.x)), radius * plot.width, 0, 2 * Math.PI);
      ctx.lineWidth = 1;
      ctx.strokeStyle = ink.textPrimary;
      ctx.globalAlpha = AREA_CIRCLE_ALPHA;
      ctx.stroke();
      ctx.restore();
    }
    // The arrows sit in the inset under the plot, on the panel surface, so
    // they take its ink.
    const baseY = 2 * plot.top + plot.height - 1;
    ctx.lineWidth = 1;
    ctx.strokeStyle = ink.textMuted;
    ctx.fillStyle = ink.textMuted;
    nodes.forEach((n, k) => {
      ctx.beginPath();
      ctx.moveTo(plot.x(n.x) - ARROW_WIDTH / 2, baseY);
      ctx.lineTo(plot.x(n.x), baseY - ARROW_WIDTH);
      ctx.lineTo(plot.x(n.x) + ARROW_WIDTH / 2, baseY);
      ctx.closePath();
      if (k === xMove) ctx.fill();
      else ctx.stroke();
    });
  };

  const local = (e: { clientX: number; clientY: number; currentTarget: HTMLDivElement }) => {
    const plot = plotRef.current;
    if (!plot) return null;
    const pt = api.develop.framePoint(e.currentTarget, e.clientX, e.clientY);
    return { ...toCurve(plot, pt.x, pt.y), below: belowPlot(plot, pt.y) };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const at = local(e);
    if (!at) return;
    const cur = live();
    const curNodes = cur.curves[channel].nodes;
    if (e.ctrlKey || e.metaKey) {
      const added = addNode(curNodes, at.x, curveOf({ ...cur, strength: 0 }, channel)(at.x), cur.selectBy);
      if (added) {
        write(added.nodes, cur);
        commit("add node");
      }
      return;
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const k = at.below ? nearestX(curNodes, at.x) : -1;
    setXMove(k);
    dragRef.current = { node: k, dx: k >= 0 ? curNodes[k].x - at.x : 0, moved: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const at = local(e);
    if (!at) return;
    setMouse({ x: at.x, y: at.y });
    const cur = live();
    const curNodes = cur.curves[channel].nodes;
    const drag = dragRef.current;
    if (!drag) {
      setXMove(at.below ? nearestX(curNodes, at.x) : -1);
      return;
    }
    if (drag.node < 0) {
      write(areaEdit(curNodes, at.x, at.y, store().getState().radius), cur);
      drag.moved = true;
      return;
    }
    const n = curNodes[drag.node];
    if (!n) return;
    const next = moveNode(curNodes, drag.node, at.x + drag.dx, n.y, cur.selectBy);
    if (next === curNodes) return;
    write(next, cur);
    drag.moved = true;
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (!drag?.moved) return;
    commit(drag.node < 0 ? "edit by area" : "move node");
  };

  const onDoubleClick = () => {
    dragRef.current = null;
    reset();
  };

  return (
    <div style={{ position: "relative" }}>
      <NodeCurveEditor<CurveNode>
        label={t(CURVE_LABELS[channel])}
        nodes={nodes}
        onChange={(next) => write(next)}
        onCommit={(edit) => commit(EDIT_LABELS[edit])}
        onReset={reset}
        evaluate={curve}
        baseline={0.5}
        periodic={p.selectBy === CHANNELS.hue}
        minGap={MIN_X_DISTANCE}
        minNodes={1}
        maxNodes={MAX_NODES}
        aspect={PLOT_ASPECT}
        axisGradient={axisBackground(api.ui.gradients.bands(barColours(p.selectBy, base)), picked ? pickedSpan(p.selectBy, picked) : null)}
        paintBackground={paintBackground}
        paintOverlay={paintOverlay}
      />
      {editByArea ? (
        <div
          ref={layerRef}
          data-edit-by-area=""
          title={t(AREA_TIP)}
          style={{ position: "absolute", inset: 0, cursor: api.cursors.resolve("crosshair"), touchAction: "none" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={() => {
            if (dragRef.current) return;
            setMouse(null);
            setXMove(-1);
          }}
          onDoubleClick={onDoubleClick}
          onContextMenu={(e: MouseEvent<HTMLDivElement>) => e.preventDefault()}
        />
      ) : null}
    </div>
  );
}
