// Two-click calibration of the tree overlay: the player clicks the centre of the class start and of one keystone on the
// game's own tree, and the drawing's place and size follow from those two points (nothing is read from the screen).
import { nodePosition, type GeoNode, type GeoTree, type Point } from './tree-geometry';

/** The keystone must be at least this far from the class start (tree units): a short distance magnifies a click's error. */
export const CALIB_MIN_DISTANCE = 1500;
/** Largest angle (degrees) between the two clicks and the real direction start → keystone; more = wrong node clicked. */
export const CALIB_MAX_ANGLE = 12;

export interface CalibTarget {
  id: number;
  name: string;
  pos: Point;
}

/** Nearest keystone to the class start that is far enough away (keystones are big and named: easy to find in the game). */
export function calibTarget(tree: GeoTree & { nodes: Readonly<Record<string, GeoNode & { name?: string }>> }, startId: number | null): CalibTarget | null {
  if (startId == null) return null;
  const start = nodePosition(tree, tree.nodes[String(startId)]);
  if (!start) return null;
  let best: CalibTarget | null = null;
  let bestD = Infinity;
  for (const n of Object.values(tree.nodes)) {
    if (!n.keystone || n.ascendancy) continue;
    const p = nodePosition(tree, n);
    if (!p) continue;
    const d = Math.hypot(p.x - start.x, p.y - start.y);
    if (d >= CALIB_MIN_DISTANCE && d < bestD) {
      bestD = d;
      best = { id: n.id, name: n.name ?? '', pos: p };
    }
  }
  return best;
}

export interface CalibView {
  /** Window size in page px. */
  w: number;
  h: number;
  /** Page zoom (page px × zoom = DIP). */
  zoom: number;
  gameHeight: number;
}

export type CalibResult = { ok: true; pos: Point; scale: number } | { ok: false; reason: 'close' | 'angle' | 'scale' };

/**
 * Place and zoom from the two clicks (page px): `c1` on the class start, `c2` on the keystone.
 * The overlay draws `unit = gameHeight / 10000 × scale / zoom` page px per tree unit, with the start at
 * `w/2 + pos.x / zoom`; both are solved here. Refuses clicks that do not match the tree (wrong node, too close).
 */
export function calibrate(start: Point, target: Point, c1: Point, c2: Point, view: CalibView, scaleMin: number, scaleMax: number): CalibResult {
  const tx = target.x - start.x;
  const ty = target.y - start.y;
  const sx = c2.x - c1.x;
  const sy = c2.y - c1.y;
  const dTree = Math.hypot(tx, ty);
  const dScreen = Math.hypot(sx, sy);
  if (!(dTree > 0) || dScreen < 20) return { ok: false, reason: 'close' };
  const cos = (tx * sx + ty * sy) / (dTree * dScreen);
  const angle = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  if (angle > CALIB_MAX_ANGLE) return { ok: false, reason: 'angle' };
  const unit = dScreen / dTree;
  const scale = (unit * view.zoom) / (view.gameHeight / 10000);
  if (!(scale >= scaleMin && scale <= scaleMax)) return { ok: false, reason: 'scale' };
  return {
    ok: true,
    pos: { x: Math.round((c1.x - view.w / 2) * view.zoom), y: Math.round((c1.y - view.h / 2) * view.zoom) },
    scale: Math.round(scale * 1000) / 1000,
  };
}
