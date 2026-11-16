/**
 * Columnae: Roman columns in one row on a stepped base (seven, or as many as
 * the stage asks for with data-columns), read as a level
 * meter. Seen almost from the front (a temple front, not the 2:1 view): on the
 * page the row stands under the cover, exactly as wide. The drawing fills the
 * top of the 400 x 320 box from edge to edge; a column at full height ends 14
 * units under the box's upper edge, which leaves room for the spring to overshoot. The pointer sets a position along the row; each column takes its
 * height from its distance to that position, on its own spring, down to a
 * floor, so a hand moving along the row draws a travelling peak. At rest all
 * seven stand at full height: together they carry what lies on them, and one
 * of them is bright, the one the page marks (mark(i)). Under the pointer the
 * bright goes to the column it is over. The slider is the radius of the
 * falloff, in columns.
 *
 * The pattern: a continuous field along one row. Springs, a falloff by
 * distance, and a hit test on the row's resting screen x, which never moves.
 * A column is a square plinth, a round shaft that tapers, a flaring cushion
 * and a square slab; only the shaft's length changes.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const LEN = 156, HMAX = 70, HMIN = 34;
/** A column's parts: plinth half-width and height, slab half-width and height, cushion height and radius, shaft radii. */
const PW = 7, PH = 3, AW = 6.4, AH = 3, EH = 3.4, ER = 5.7, R0 = 5, R1 = 4.2;
/** The base: the upper step's footprint, and each step's tread and rise. */
const X0 = -14, X1 = LEN + 14, Y0 = -14, Y1 = 14, TREAD = 4, RISE = 4.5;

/** The share of the lift at u radii from the pointer: 1 → .34 at 42% → 0 at the radius and beyond. */
const falloff = (u) => (u <= 0.42 ? 1 - (u / 0.42) * 0.66 : u < 1 ? 0.34 * (1 - (u - 0.42) / 0.58) : 0);
/** A circle of radius r round the column standing at x. */
const round = (x, r) => rrect(x - r, -r, x + r, r, r, 5);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  // The row always has the same length; more columns stand closer and, past ten, get slimmer.
  const N = Math.max(1, Math.round(Number(stage.dataset.columns)) || 7);
  const D = N > 1 ? LEN / (N - 1) : 0;
  const slim = N > 1 ? Math.min(1, D / 17) : 1;
  const at = (i) => (N > 1 ? i * D : LEN / 2);
  const C = Cam(0, 0.22, 2.02);
  const BX0 = X0 - TREAD, BX1 = X1 + TREAD, BY0 = Y0 - TREAD, BY1 = Y1 + TREAD, BZ = -2 * RISE;
  // Fitted to the base with the far column at full height: the pose that reaches highest.
  fit(C, [[BX0, BY0, BZ], [BX1, BY1, BZ], [BX1, BY0, BZ], [BX0, BY1, BZ], [BX0, BY0, -RISE], [-AW, -AW, HMAX], [AW, -AW, HMAX]], 200, 98);
  const P = proj(C), front = facing(C);
  let R = value, over = null, lit = 0;

  const g = mk("g", {}, svg);
  const [lr, li] = rings(BX0, BY0, BX1, BY1, 4.5, 1.5);
  put(solid(g), prism(P, front, lr, li, BZ, -RISE));
  const [ur, ui] = rings(X0, Y0, X1, Y1, 3.2, 1.5);
  put(solid(g), prism(P, front, ur, ui, -RISE, 0));

  // The row runs along x, so appending in index order is painting back to front.
  const cols = [];
  for (let i = 0; i < N; i++) {
    const x = at(i), cg = mk("g", {}, g);
    const [pr, pi] = rings(x - PW * slim, -PW, x + PW * slim, PW, 1.8, 1);
    const plinth = solid(cg);
    put(plinth, prism(P, front, pr, pi, 0, PH));
    const shaft = mk("path", { class: "sil" }, cg), neck = mk("path", { class: "nf lo" }, cg);
    const cushion = mk("path", { class: "sil" }, cg), slab = solid(cg);
    const [ring, inner] = rings(x - AW * slim, -AW, x + AW * slim, AW, 1.8, 1);
    cols.push({
      foot: round(x, R0 * slim), top: round(x, R1 * slim), wide: round(x, ER * slim), ring, inner,
      shaft, neck, cushion, slab, bright: [plinth.sil, shaft, cushion, slab.sil],
      sp: spring(HMAX, { eps: 0.04 }), drawn: NaN,
    });
  }

  // A column whose spring hasn't moved keeps its paths.
  function drawCol(c) {
    const h = Math.max(HMIN - 6, c.sp.x);
    if (h === c.drawn) return;
    c.drawn = h;
    const z1 = h - AH, z0 = z1 - EH;
    c.shaft.setAttribute("d", poly(hull(ringAt(P, c.foot, PH).concat(ringAt(P, c.top, z0)))));
    c.neck.setAttribute("d", open(ringAt(P, run(c.top, front), z0 - 2.4)));
    c.cushion.setAttribute("d", poly(hull(ringAt(P, c.top, z0).concat(ringAt(P, c.wide, z1)))));
    put(c.slab, prism(P, front, c.ring, c.inner, z1, h));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const c of cols) { if (stepS(c.sp, dt)) m = true; drawCol(c); }
    return m;
  });
  bag.add(B.unregister);

  // The hit test: the pointer's screen x against the row's resting centres, which never move.
  const sx0 = P(at(0), 0, 0)[0], sdx = N > 1 ? P(at(1), 0, 0)[0] - sx0 : 1;

  function retarget() {
    const a = over === null ? lit : Math.round(over);
    cols.forEach((c, i) => {
      c.sp.t = over === null ? HMAX : HMIN + (HMAX - HMIN) * falloff(Math.abs(i - over) / R);
      for (const el of c.bright) el.classList.toggle("hi", i === a);
    });
    read.textContent = over === null ? "rest" : `col ${a + 1}`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = clamp((p[0] - sx0) / sdx, 0, N - 1); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();

  return {
    set: (v) => { R = v; if (over !== null) retarget(); },
    /** Which column is bright at rest. */
    mark: (i) => { lit = clamp(Math.round(i), 0, N - 1); if (over === null) retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "columnae",
  means: "Seven columns as a level meter: the ones near the pointer rise, falling off along the row to a floor.",
  rules: [1, 3, 5, 9],
  range: [1.4, 3, 5],
  tour: [[148, 130], [304, 130], [200, 130], [356, 130], [44, 130], null],
  mount,
});
