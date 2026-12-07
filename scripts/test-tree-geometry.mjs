// Checks the passive tree overlay: the diff between trees of a build (synthetic build file, no personal data), the
// geometry on a small made-up tree and, when Path of Building 2 is installed on this computer, every node position and
// connector of its real tree.json against PoB2's own formula (orbitAnglesByOrbit, sin/−cos, BuildConnector).
// Usage: npm run test:tree
import fs from 'node:fs';
import path from 'node:path';
import { createRequire, registerHooks } from 'node:module';

// The app imports TypeScript files without extension.
registerHooks({
  resolve: (spec, ctx, next) => (spec.startsWith('./') && !path.extname(spec) && ctx.parentURL?.endsWith('.ts') ? next(spec + '.ts', ctx) : next(spec, ctx)),
});
const geo = await import('../renderer/src/web/passive-tree/tree-geometry.ts');
const diffMod = await import('../renderer/src/web/passive-tree/tree-diff.ts');
const sceneMod = await import('../renderer/src/web/passive-tree/tree-scene.ts');
const cal = await import('../renderer/src/web/passive-tree/tree-calibrate.ts');

const root = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const buildData = require(path.join(root, 'main/src/pob/pob-build-data.cjs'));
const pob2 = require(path.join(root, 'main/src/pob/pob2-data.cjs'));

let errors = 0;
let checked = 0;
const ok = (cond, msg) => {
  checked++;
  if (!cond && ++errors <= 30) console.log('ERRO: ' + msg);
};
const same = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const near = (a, b, msg, eps = 1e-6) => ok(Math.abs(a - b) <= eps, `${msg}: ${a} != ${b}`);

/* Follow the drag: the drawing moves by the cursor delta only while a press that started on the game is held */
{
  const { PAN_IDLE, PAN_DEAD_ZONE, panStep } = require(path.join(root, 'main/src/windowing/tree-pan.cjs'));
  const run = (inputs) => {
    let st = PAN_IDLE;
    const out = [];
    for (const i of inputs) {
      const r = panStep(st, { active: true, canStart: true, ...i });
      st = r.state;
      out.push([r.dx, r.dy, r.end]);
    }
    return out;
  };
  same(run([{ down: true, x: 100, y: 100 }, { down: true, x: 110, y: 95 }, { down: true, x: 130, y: 95 }, { down: false, x: 130, y: 95 }]), [[0, 0, false], [10, -5, false], [20, 0, false], [0, 0, true]], 'arrastar no jogo move o desenho junto');
  same(run([{ down: true, x: 5, y: 5, canStart: false }, { down: true, x: 50, y: 50 }, { down: false, x: 50, y: 50 }]), [[0, 0, false], [0, 0, false], [0, 0, false]], 'clique que começou na barra não move');
  same(run([{ down: true, x: 5, y: 5, active: false }, { down: true, x: 50, y: 50 }]), [[0, 0, false], [0, 0, false]], 'cadeado aberto ou jogo sem foco: não move');
  same(run([{ down: true, x: 0, y: 0 }, { down: false, x: 0, y: 0 }]), [[0, 0, false], [0, 0, false]], 'clique parado não salva');
  same(run([{ down: true, x: 0, y: 0 }, { down: true, x: 4, y: 0 }, { down: true, x: 9, y: 0, active: false }, { down: true, x: 30, y: 0 }]), [[0, 0, false], [4, 0, false], [0, 0, true], [0, 0, false]], 'jogo perdeu o foco no meio: para e salva');
  same(run([{ down: false, x: 0, y: 0 }, { down: true, x: 3, y: 3 }, { down: true, x: 5, y: 8 }]), [[0, 0, false], [0, 0, false], [2, 5, false]], 'novo clique começa do ponto do clique');
  // Dead zone: a click that wobbles a pixel or two (allocating a node) does not nudge the drawing.
  same(run([{ down: true, x: 50, y: 50 }, { down: true, x: 52, y: 51 }, { down: true, x: 49, y: 52 }, { down: false, x: 49, y: 52 }]), [[0, 0, false], [0, 0, false], [0, 0, false], [0, 0, false]], 'clique com tremida pequena não move nem salva');
  // Leaving the dead zone: the first move carries the whole way from the press point; after that, every pixel counts.
  same(run([{ down: true, x: 50, y: 50 }, { down: true, x: 52, y: 50 }, { down: true, x: 56, y: 53 }, { down: true, x: 57, y: 53 }, { down: true, x: 57, y: 54 }, { down: false, x: 57, y: 54 }]), [[0, 0, false], [0, 0, false], [6, 3, false], [1, 0, false], [0, 1, false], [0, 0, true]], 'saiu da zona morta: move tudo desde o clique, depois cada pixel');
  same(PAN_DEAD_ZONE, 4, 'zona morta de 4 px');
  // Only the left button is read: right-button presses never reach panStep (down = left held), left+right pans as usual.
  same(run([{ down: false, x: 0, y: 0 }, { down: false, x: 40, y: 40 }]), [[0, 0, false], [0, 0, false]], 'botão direito sozinho não move');
}

/* Diff on the synthetic build: spec 1 = 100,200,300; spec 2 = 100..500 */
const xml = fs.readFileSync(path.join(root, 'scripts/fixtures/pob2-build-sintetica.xml'), 'utf8');
const specs = buildData.parseTreeSpecs(xml);
same(specs.length, 2, 'duas árvores na build');
same(diffMod.diffSpecs(specs[1].nodes, specs[0].nodes), { added: [400, 500], kept: [100, 200, 300], removed: [] }, 'árvore 2 contra a 1');
same(diffMod.diffSpecs(specs[0].nodes, null), { added: [100, 200, 300], kept: [], removed: [] }, 'primeira árvore: tudo novo');
same(diffMod.diffSpecs(specs[0].nodes, specs[1].nodes), { added: [], kept: [100, 200, 300], removed: [400, 500] }, 'árvore 1 contra a 2');
same(diffMod.diffSpecs([1, 2, 2, 3], [3, 4]), { added: [1, 2], kept: [3], removed: [4] }, 'repetidos contam uma vez');
same(diffMod.startIndex(specs), 1, 'começa na árvore ativa');
same(diffMod.startIndex([{ title: '', active: false, nodes: [] }, { title: '', active: false, nodes: [] }]), 1, 'sem ativa: a última');
same([diffMod.stepIndex(0, -1, 2), diffMod.stepIndex(0, 1, 2), diffMod.stepIndex(1, 1, 2), diffMod.stepIndex(0, 1, 0)], [0, 1, 1, 0], 'Q/E param nas pontas');
same(['kept,kept', 'kept,added', 'added,added', 'kept,removed', 'removed,added'].map((p) => diffMod.edgeState(...p.split(','))), ['kept', 'added', 'added', 'removed', 'removed'], 'cor das linhas');
const cls = [{ id: 2, startNode: 50459, ascendancies: [{ id: 'Deadeye', name: 'Deadeye' }, { id: 'Pathfinder', name: 'Pathfinder' }] }];
same([diffMod.ascendancyOf(cls, 2, 2), diffMod.ascendancyOf(cls, 2, 0), diffMod.ascendancyOf(cls, 3, 1)], ['Pathfinder', null, null], 'ascensão da árvore');

/* Geometry on a made-up tree: one group at (1000, 2000), orbit radii 0/100, 4 slots (0° up, 90° right...) */
const toy = {
  constants: { orbitRadii: [0, 100, 200], skillsPerOrbit: [1, 4, 16] },
  groups: { 1: { x: 1000, y: 2000 }, 2: { x: 5000, y: 2000 } },
  nodes: {
    1: { id: 1, group: 1, orbit: 0, orbitIndex: 0, connections: [{ id: 2, orbit: 0 }], classesStart: ['Ranger'] },
    2: { id: 2, group: 1, orbit: 1, orbitIndex: 0, connections: [{ id: 3, orbit: 0 }] },
    3: { id: 3, group: 1, orbit: 1, orbitIndex: 1, connections: [{ id: 4, orbit: 0 }], notable: true },
    4: { id: 4, group: 2, orbit: 2, orbitIndex: 2, connections: [{ id: 5, orbit: 2 }] },
    5: { id: 5, group: 2, orbit: 2, orbitIndex: 8, connections: [] },
    6: { id: 6, group: 2, orbit: 0, orbitIndex: 0, connections: [], ascendancy: 'Pathfinder', ascendancyStart: true },
  },
};
const pos = (id) => geo.nodePosition(toy, toy.nodes[id]);
same(pos(1), { x: 1000, y: 2000 }, 'nó no centro do grupo');
near(pos(2).x, 1000, 'slot 0 em cima (x)');
near(pos(2).y, 1900, 'slot 0 em cima (y)');
near(pos(3).x, 1100, 'slot 1 à direita (x)');
near(pos(3).y, 2000, 'slot 1 à direita (y)');
// 16-slot orbit: slot 2 = 45°, slot 8 = 180° (special table).
near(pos(4).x, 5000 + 200 * Math.sin(Math.PI / 4), 'órbita de 16: 45° (x)');
near(pos(5).y, 2200, 'órbita de 16: 180° embaixo');
same(geo.nodePosition(toy, { id: 9, group: null, orbit: 0, orbitIndex: 0, connections: [] }), null, 'nó sem grupo');
const arc = geo.connector(toy, toy.nodes[2], toy.nodes[3], 0);
same(arc.kind, 'arc', 'mesmo grupo e órbita: arco');
near(arc.r, 100, 'arco no raio da órbita');
near(arc.end - arc.start, Math.PI / 2, 'arco curto, sentido horário');
same(arc.ccw, false, 'arco horário');
const back = geo.connector(toy, toy.nodes[3], toy.nodes[2], 0);
same(back.ccw, true, 'arco ao contrário: anti-horário');
same(geo.connector(toy, toy.nodes[3], toy.nodes[4], 0).kind, 'line', 'grupos diferentes: linha');
// Orbit 2 connection between two points 2·r·sin(67.5°) apart: an arc of radius 200 through both ends.
const oc = geo.connector(toy, toy.nodes[4], toy.nodes[5], 2);
same(oc.kind, 'arc', 'ligação com órbita: arco');
for (const [p, label] of [[pos(4), 'início'], [pos(5), 'fim']]) near(Math.hypot(p.x - oc.cx, p.y - oc.cy), 200, `arco da ligação passa no ${label}`);
near(oc.cx + 200 * Math.cos(oc.start), pos(4).x, 'arco começa no primeiro nó');
near(oc.cy + 200 * Math.sin(oc.end), pos(5).y, 'arco termina no segundo nó');
ok(Math.abs(oc.end - oc.start) <= Math.PI + 1e-9, 'arco da ligação pelo lado curto');

/* Scene: kept/new/removed nodes, lines, start marked, ascendancy apart */
const sc = sceneMod.buildScene(toy, diffMod.diffSpecs([2, 3, 4], [2, 5, 6]), null, 1);
same(sc.nodes.map((n) => `${n.id}:${n.state}:${n.kind}`).sort(), ['1:kept:start', '2:kept:normal', '3:added:notable', '4:added:normal', '5:removed:normal'], 'nós da cena');
same(sc.edges.map((e) => e.state), ['removed', 'added', 'added'], 'linhas da cena (removidas primeiro)');
same(sc.origin, { x: 1000, y: 2000 }, 'origem no início da classe');
const asc = sceneMod.buildScene(toy, diffMod.diffSpecs([2, 6], [2]), 'Pathfinder', sceneMod.ascendancyStartOf(toy, 'Pathfinder'));
same(asc.nodes.map((n) => `${n.id}:${n.state}`), ['6:added'], 'vista da ascensão só com a ascensão');
same(sceneMod.buildScene(toy, diffMod.diffSpecs([2, 6], []), null, null).nodes.map((n) => n.id), [2], 'ascensão fora da árvore principal');

/* Two-click calibration: a made-up game place and zoom is found back from where the two nodes appear on screen. */
{
  const view = { w: 1600, h: 900, zoom: 1.2, gameHeight: 1440 };
  const start = { x: -1000, y: 500 };
  const key = { x: 1200, y: -800 };
  const truth = { pos: { x: 240, y: -120 }, scale: 1.7 };
  const unit = ((view.gameHeight / 10000) * truth.scale) / view.zoom;
  const at = (p) => ({ x: view.w / 2 + truth.pos.x / view.zoom + (p.x - start.x) * unit, y: view.h / 2 + truth.pos.y / view.zoom + (p.y - start.y) * unit });
  const r = cal.calibrate(start, key, at(start), at(key), view, 0.3, 4);
  ok(r.ok && Math.abs(r.scale - truth.scale) < 0.002 && Math.abs(r.pos.x - truth.pos.x) <= 1 && Math.abs(r.pos.y - truth.pos.y) <= 1, 'calibração acha o lugar e o zoom: ' + JSON.stringify(r));
  const c2 = at(key);
  const off = { x: c2.x + 6, y: c2.y - 5 };
  const r2 = cal.calibrate(start, key, at(start), off, view, 0.3, 4);
  ok(r2.ok && Math.abs(r2.scale - truth.scale) / truth.scale < 0.02, 'clique 6 px fora: erro de zoom abaixo de 2%');
  const wrong = at({ x: start.x - 1500, y: start.y + 900 });
  same(cal.calibrate(start, key, at(start), wrong, view, 0.3, 4), { ok: false, reason: 'angle' }, 'keystone errado é recusado');
  same(cal.calibrate(start, key, at(start), { x: at(start).x + 5, y: at(start).y }, view, 0.3, 4), { ok: false, reason: 'close' }, 'cliques colados são recusados');
  const tiny = { x: at(start).x + 30 * Math.cos(Math.atan2(key.y - start.y, key.x - start.x)), y: at(start).y + 30 * Math.sin(Math.atan2(key.y - start.y, key.x - start.x)) };
  same(cal.calibrate(start, key, at(start), tiny, view, 0.3, 4), { ok: false, reason: 'scale' }, 'zoom impossível é recusado');
}

/* Real tree of the PoB1 installed here (skipped without it): TreeData/<newest>/tree.lua */
const real = pob2.treeJson('');
if (!real.ok) {
  console.log(`(sem Path of Building (PoE1) neste computador: ${real.code}; parte da árvore real pulada)`);
} else {
  const t = real.data;
  const progDir = (() => {
    const cands = [process.env.APPDATA && path.join(process.env.APPDATA, 'Path of Building Community')].filter(Boolean);
    return cands.find((d) => fs.existsSync(path.join(d, 'TreeData', t.version, 'tree.lua')));
  })();
  if (!progDir) console.log('(árvore real lida, mas o tree.lua bruto não foi achado em %APPDATA%; comparação pulada)');
  else {
    const raw = pob2.parseLuaTable(fs.readFileSync(path.join(progDir, 'TreeData', t.version, 'tree.lua'), 'utf8'));
    const k = raw.constants;
    // PoB1 (Classes/PassiveTree.lua CalcOrbitAngles): 16 and 40 slots at fixed angles, other orbits even;
    // x = gx + sin(a)·r; y = gy − cos(a)·r.
    const A16 = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
    const A40 = [0, 10, 20, 30, 40, 45, 50, 60, 70, 80, 90, 100, 110, 120, 130, 135, 140, 150, 160, 170, 180, 190, 200, 210, 220, 225, 230, 240, 250, 260, 270, 280, 290, 300, 310, 315, 320, 330, 340, 350];
    const angle = (count, i) => ((count === 16 ? A16[i] : count === 40 ? A40[i] : (360 * i) / count) * Math.PI) / 180;
    const pobPos = (n) => {
      const g = raw.groups[String(n.group)];
      const a = angle(k.skillsPerOrbit[n.orbit ?? 0], n.orbitIndex ?? 0);
      const r = k.orbitRadii[n.orbit ?? 0];
      return { x: g.x + Math.sin(a) * r, y: g.y - Math.cos(a) * r };
    };
    raw.nodes = Object.fromEntries(Object.entries(raw.nodes).filter(([id]) => id !== 'root').map(([id, n]) => [id, { ...n, skill: n.skill ?? Number(id) }]));
    // Every class start has a keystone to calibrate with, far enough and on the main tree.
    for (const c of t.classes) {
      const target = cal.calibTarget(t, c.startNode);
      ok(!!target && target.name && !t.nodes[target.id].ascendancy, `classe ${c.name}: keystone para calibrar`);
      if (target) {
        const sp = geo.nodePosition(t, t.nodes[c.startNode]);
        ok(Math.hypot(target.pos.x - sp.x, target.pos.y - sp.y) >= cal.CALIB_MIN_DISTANCE, `classe ${c.name}: keystone longe o bastante`);
        console.log(`  calibrar ${c.name}: ${target.name} (${Math.round(Math.hypot(target.pos.x - sp.x, target.pos.y - sp.y))} unidades)`);
      }
    }
    let worst = 0;
    let count = 0;
    for (const n of Object.values(raw.nodes)) {
      if (n.group == null) continue;
      const mine = geo.nodePosition(t, t.nodes[n.skill]);
      const theirs = pobPos(n);
      if (!mine) {
        ok(false, `nó ${n.skill} sem posição`);
        continue;
      }
      worst = Math.max(worst, Math.abs(mine.x - theirs.x), Math.abs(mine.y - theirs.y));
      count++;
    }
    ok(count > 3000, `árvore real com ${count} nós`);
    ok(worst < 1e-6, `posição igual à do PoB1 em todos os nós (maior diferença ${worst})`);
    // A few fixed nodes, written out (class start of the Ranger and one node per kind of orbit).
    const sample = [50459, ...Object.values(raw.nodes).filter((n) => n.group != null && n.orbit > 0).filter((_, i) => i % 997 === 0).map((n) => n.skill)];
    for (const id of sample) {
      const a = geo.nodePosition(t, t.nodes[id]);
      const b = pobPos(raw.nodes[id]);
      near(a.x, b.x, `nó ${id} x`);
      near(a.y, b.y, `nó ${id} y`);
    }
    // Connectors: arc ends land on both nodes; arcs never go the long way.
    let arcs = 0;
    let lines = 0;
    for (const n of Object.values(t.nodes)) {
      for (const c of n.connections) {
        const to = t.nodes[c.id];
        if (!to) continue;
        const s = geo.connector(t, n, to, c.orbit);
        if (!s) continue;
        if (s.kind === 'line') {
          lines++;
          continue;
        }
        arcs++;
        const p1 = geo.nodePosition(t, n);
        const p2 = geo.nodePosition(t, to);
        const e1 = Math.hypot(s.cx + s.r * Math.cos(s.start) - p1.x, s.cy + s.r * Math.sin(s.start) - p1.y);
        const e2 = Math.hypot(s.cx + s.r * Math.cos(s.end) - p2.x, s.cy + s.r * Math.sin(s.end) - p2.y);
        ok(e1 < 1e-6 && e2 < 1e-6, `arco ${n.id}→${c.id} não termina nos nós (${e1}, ${e2})`);
        ok(Math.abs(s.end - s.start) <= Math.PI + 1e-9, `arco ${n.id}→${c.id} pelo lado longo`);
      }
    }
    ok(arcs > 500 && lines > 500, `ligações da árvore real: ${arcs} arcos, ${lines} linhas`);
    // Classes: each class has a start node; each ascendancy with nodes has an ascendancy start (variants such as
    // Abyssal Lich have no nodes of their own: the overlay then uses the ascendancy of the tree's nodes).
    for (const c of t.classes) {
      ok(c.startNode != null, `classe ${c.name} com início`);
      for (const a of c.ascendancies) {
        const has = Object.values(t.nodes).some((n) => n.ascendancy === a.id);
        if (has) ok(sceneMod.ascendancyStartOf(t, a.id) != null, `ascensão ${a.id} com início`);
      }
    }
    const juggNode = Object.values(t.nodes).find((n) => n.ascendancy === 'Juggernaut' && !n.ascendancyStart);
    same(sceneMod.ascendancyInNodes(t, [juggNode.id, 47175], 'Chieftain'), 'Juggernaut', 'ascensão pelos nós da árvore');
    same(sceneMod.ascendancyInNodes(t, [50459], 'Deadeye'), 'Deadeye', 'sem nó de ascensão: a da classe');
    same(diffMod.ascendancyOf(t.classes, 2, 2), 'Deadeye', 'Ranger 2 = Deadeye na árvore real do PoE1');
    console.log(`árvore real ${t.version}: ${count} nós iguais ao PoB1, ${arcs} arcos, ${lines} linhas`);
  }
}

console.log(errors ? `\n${errors} erro(s) em ${checked} checagens` : `ok: ${checked} checagens`);
process.exit(errors ? 1 : 0);
