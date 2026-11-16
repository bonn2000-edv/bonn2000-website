/**
 * Tabula: a Roman wax tablet. Two wooden leaves, each a raised frame round a
 * sunken field of wax, laced along one long edge by three loops; a stylus lies
 * in front. The lower leaf stays on the ground. The pointer scrubs the other:
 * where it is across the tablet sets how far the upper leaf is open, from
 * nearly shut to lying flat, on one spring. At rest the tablet stands ajar and
 * the spine, the line between the two halves, is bright; under the pointer
 * the swinging leaf takes the bright edge. The slider is the widest opening,
 * in degrees.
 *
 * The pattern: a scrub. One spring on one continuous value, a hit test on a
 * plane that never moves, a clamp at both ends, and a paint order that follows
 * the leaf as it swings past the viewer.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 36, L = 70, T = 3.4, R = 3, B = 1.1, F = 5.5, DIP = 1.2;
const MIN = 10, REST = 138, RHO = 4.4, LOOPS = [13, 35, 57];
/** The lines already written in the wax, across each leaf: [y, share of the full width]. The second leaf is barely begun. */
const RULES = [[15, 1], [23, 1], [31, 1], [39, 1]], NEXT = [[15, 1], [23, 0.55]];
/** The stylus: from its point to the end of its blade, on the ground in front. */
const SA = [-20, L + 18], SB = [31, L + 11];

/** A point of the upper leaf, u from the spine and w through its thickness, opened th degrees: its world [x, z]. */
function swing(u, w, th) {
  const s = Math.sin(rad(th)), c = Math.cos(rad(th));
  return [u * c - w * s, T + u * s + w * c];
}

/** The stylus, which never moves: a rod tapering to a point, and the flat blade that smooths the wax. */
function stylus(P, g) {
  const len = Math.hypot(SB[0] - SA[0], SB[1] - SA[1]), dx = (SB[0] - SA[0]) / len, dy = (SB[1] - SA[1]) / len;
  // s runs along it and t across; its top falls away towards the point, so the point is one, not an edge.
  const w = (s, t, z) => P(SA[0] + s * dx - t * dy, SA[1] + s * dy + t * dx, z * clamp(s / 10, 0.1, 1));
  const part = (shape, radii) => {
    const f = fillet(shape, radii);
    return poly(hull(f.map((p) => w(p[0], p[1], 0)).concat(f.map((p) => w(p[0], p[1], 2)))));
  };
  mk("path", { d: part([[0, 0], [10, -1.3], [len - 8, -1.3], [len - 8, 1.3], [10, 1.3]], [0.4, 1, 1, 1, 1]), class: "sil" }, g);
  mk("path", { d: seg(w(10, 0, 2), w(len - 11, 0, 2)), class: "nf lo" }, g);
  mk("path", { d: part([[len - 10, -1.3], [len, -3.8], [len, 3.8], [len - 10, 1.3]], [0.6, 1.2, 1.2, 0.6]), class: "sil" }, g);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, at = null;

  // The camera is fitted to the whole swing of the leaf, shut to flat, so no pose leaves the frame.
  const C = Cam(45, 0.5, 2.6);
  const box = [[0, 0, 0], [W, 0, 0], [W, L, 0], [0, L, 0], [SA[0], SA[1], 0], [SB[0], SB[1] + 4, 0]];
  for (let th = 90; th <= 180; th += 15) for (const y of [0, L]) for (const w of [0, T]) {
    const [x, z] = swing(W, w, th);
    box.push([x, y, z]);
  }
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);

  // The direction to the viewer, read from the camera: the one world direction that projects to nothing.
  const o = P(0, 0, 0), ax = (x, y, z) => { const p = P(x, y, z); return [p[0] - o[0], p[1] - o[1]]; };
  const ex = ax(1, 0, 0), ey = ax(0, 1, 0), ez = ax(0, 0, 1), cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  let V = [cross(ey, ez), cross(ez, ex), cross(ex, ey)];
  if (V[2] < 0) V = V.map((n) => -n);

  const g = mk("g", {}, svg);
  const [ring, inner] = rings(0, 0, W, L, R, B), wax = rrect(F, F, W - F, L - F, R - 1, 4);

  // The lower leaf: a board, its field of wax sunk into it, and the lines written there.
  const low = solid(g), x0 = F + 3.5, x1 = W - F - 3.5, zf = T - DIP;
  put(low, prism(P, front, ring, inner, 0, T));
  mk("path", { d: poly(ringAt(P, wax, T)), class: "nf" }, low.g);
  mk("path", { d: open(ringAt(P, run(wax, (q) => !front(q)), zf)), class: "nf lo" }, low.g);
  mk("path", { d: RULES.map(([y, f]) => seg(P(x1, y, zf), P(x1 - (x1 - x0) * f, y, zf))).join(""), class: "nf lo" }, low.g);

  // The spine and its loops, bright at rest; then the leaf that swings.
  const hinge = mk("path", { class: "nf hi" }, g);
  const up = solid(g), field = mk("path", { class: "nf" }, up.g), seam = mk("path", { class: "nf lo" }, up.g), lines = mk("path", { class: "nf lo" }, up.g);
  stylus(P, mk("g", {}, g));

  let drawn = NaN, order = -1;
  function draw(a) {
    const th = clamp(a, 0, 180);
    if (th === drawn) return;
    drawn = th;
    const s = Math.sin(rad(th)), c = Math.cos(rad(th));
    const on = (u, y, w) => P(u * c - w * s, y, T + u * s + w * c), pts = (rg, w) => rg.map((q) => on(q.u, q.v, w));
    /** Whether the leaf's edge at q faces the viewer, and whether its wax does. */
    const side = (q) => q.nu * (c * V[0] + s * V[2]) + q.nv * V[1] > 0;
    const seen = s * V[0] - c * V[2] > 0;
    put(up, { sil: poly(hull(pts(ring, 0).concat(pts(ring, T)))), crease: open(pts(run(inner, side), seen ? 0 : T)) });
    field.setAttribute("d", seen ? poly(pts(wax, 0)) : "");
    seam.setAttribute("d", seen ? open(pts(run(wax, (q) => !side(q)), DIP)) : "");
    lines.setAttribute("d", seen ? NEXT.map(([y, f]) => seg(on(x0, y, DIP), on(x0 + (x1 - x0) * f, y, DIP))).join("") : "");

    // Each loop shows the arc that crosses the open valley, from one leaf's frame to the other's.
    const n = Math.max(1, Math.round(th / 15));
    let d = seg(P(0, R, T), P(0, L - R, T));
    for (const y of LOOPS) {
      const arc = [];
      for (let i = 0; i <= n; i++) { const [x, z] = swing(RHO, 0, (th * i) / n); arc.push(P(x, y, z)); }
      d += open(arc);
    }
    hinge.setAttribute("d", d);

    // Back to front: past upright the leaf stands behind the lower one; before its wax shows, it covers the spine.
    const k = th >= 90 ? 2 : seen ? 1 : 0;
    if (k === order) return;
    order = k;
    if (k === 2) { up.g.after(low.g); low.g.after(hinge); }
    else if (k === 1) { low.g.after(up.g); up.g.after(hinge); }
    else { low.g.after(hinge); hinge.after(up.g); }
  }

  const sp = spring(REST);
  const loop = register(stage, (dt) => {
    const moving = stepS(sp, dt);
    draw(sp.x);
    return moving;
  });
  bag.add(loop.unregister);

  /** The opening the pointer asks for: the leaf's free edge follows it across the tablet, on the plane of the spine. */
  function retarget() {
    if (at) {
      const x = unproj(C, at[0], at[1], T)[0];
      sp.t = clamp((Math.acos(clamp(x / W, -1, 1)) * 180) / Math.PI, MIN, reach);
      read.textContent = `open ${Math.round(sp.t)}`;
    } else { sp.t = REST; read.textContent = "rest"; }
    up.sil.classList.toggle("hi", !!at);
    hinge.classList.toggle("hi", !at);
    loop.wake();
  }
  draw(REST);
  retarget();

  bag.add(pointer(stage, {
    move: (p) => { at = p; retarget(); },
    leave: () => { at = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { reach = v; if (at) retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "tabula",
  means: "A wax tablet of two hinged leaves: the pointer swings the upper one from nearly shut to lying flat.",
  rules: [1, 3, 5, 8],
  range: [120, 170, 180],
  tour: [[253, 229], [132, 150], [290, 211], [206, 178], [272, 220], null],
  mount,
});
