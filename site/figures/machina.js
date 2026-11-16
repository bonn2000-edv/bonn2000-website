/**
 * Machina: a step sequencer as a low rounded box. Eight step keys stand in a
 * row along its front edge, each with a lamp on its back end, and five knobs
 * stand on the panel behind them. The key under the pointer sinks and takes
 * the bright stroke and the bright lamp; its neighbours dip less, staggered
 * outwards from it, so a pointer running along the row is a running light.
 * At rest a few keys sit lower, as a programmed pattern, with medium lamps,
 * and one lamp is bright. The slider is the stagger, in ms.
 *
 * The pattern: discrete items. Tweens, a stagger by distance, a reach of three
 * keys, and a hit test on each key's resting top, which never moves.
 */
const {
  Cam, facing, fit, prism, proj, rad, rings, seg, unproj,
  tdone, tset, tval, tween, disposer, flatDot, mk, place, pointer, put, reflect, register, solid,
} = HL;

const N = 8, PITCH = 19, KW = 16, KX = 8, KY0 = 38, KY1 = 54, KYM = (KY0 + KY1) / 2;
const L = 2 * KX + N * PITCH - (PITCH - KW), D = 60, BH = 11;
const HK = 10, PRESS = 1, FALL = [1, 0.68, 0.42, 0.2];
/** The programmed pattern, by key index: how far a key sits below a free one at rest. The lamp of key MARK, the fourth step, is the rest mark. */
const SUNK = { 0: 5, 3: 5, 6: 3 }, MARK = 3;
/** The knobs: centre x, centre y, radius, height, and where the pointer line is turned to, in degrees. */
const KNOBS = [[19, 15, 6, 9, 200], [41, 15, 6, 9, 310], [63, 15, 6, 9, 250], [85, 15, 6, 9, 140], [134, 15, 9, 10, 290]];

const rest = (i) => HK - (SUNK[i] || 0);
/** Key i's height while key a is held: the held key is down, the three either side dip less and less, the others keep the pattern. */
function held(i, a) {
  const d = Math.abs(i - a);
  if (a < 0 || d >= FALL.length) return rest(i);
  return d === 0 ? PRESS : Math.min(rest(i), HK - (HK - PRESS) * FALL[d]);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  // Keys only sink, so the rest pose is the most extreme one: the camera is fitted to it.
  const C = Cam(45, 0.5, 1.92);
  fit(C, [[0, 0, 0], [L, D, -6], [L, 0, 0], [0, D, 0], [0, 0, BH + 10], [L, 0, BH + 10]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [body, bodyIn] = rings(0, 0, L, D, 7, 2.2);
  reflect(svg, g, P, front, body, 0, 12);
  put(solid(g), prism(P, front, body, bodyIn, 0, BH));

  // The knobs stand behind the keys, so they are painted first; each carries its pointer line.
  for (const [cx, cy, R, h, deg] of KNOBS) {
    const [ring, inner] = rings(cx - R, cy - R, cx + R, cy + R, R, 1.3);
    put(solid(g), prism(P, front, ring, inner, BH, BH + h));
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    mk("path", { d: seg(P(cx + c * R * 0.2, cy + s * R * 0.2, BH + h), P(cx + c * (R - 1.3), cy + s * (R - 1.3), BH + h)), class: "nf" }, g);
  }

  // The keys, far end first: appending is painting back to front.
  const keys = [];
  for (let i = 0; i < N; i++) {
    const x0 = KX + i * PITCH;
    const [ring, inner] = rings(x0, KY0, x0 + KW, KY1, 3, 1.2);
    const el = solid(g);
    const lamp = flatDot(el.g, C, 2, i === MARK ? "dot" : SUNK[i] ? "dot m" : "dot off");
    keys.push({ ring, inner, el, lamp, cx: x0 + KW / 2, h: tween(rest(i)), drawn: NaN });
  }

  /** A key whose height did not change keeps its paths. */
  function draw(k, h) {
    if (h === k.drawn) return;
    k.drawn = h;
    put(k.el, prism(P, front, k.ring, k.inner, BH, BH + h));
    place(k.lamp, P(k.cx, KY0 + 4.6, BH + h));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const k of keys) { draw(k, tval(k.h, now)); if (!tdone(k.h, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The key whose resting top holds the point, each tested on the plane of its own rest height, which never moves; -1 off the row. */
  function hit([sx, sy]) {
    let best = -1, near = 1;
    keys.forEach((k, i) => {
      const [wx, wy] = unproj(C, sx, sy, BH + rest(i));
      const dx = Math.abs(wx - k.cx) / (PITCH / 2);
      if (dx <= near && Math.abs(wy - KYM) <= (KY1 - KY0) / 2 + 3) { near = dx; best = i; }
    });
    return best;
  }

  let act = -1;
  /** Holds key a (-1 lets go). The press spreads out from the key held, the release from the key let go. */
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), was = act;
    act = a;
    keys.forEach((k, i) => {
      const da = a < 0 ? N : Math.abs(i - a), dw = was < 0 ? N : Math.abs(i - was);
      tset(k.h, held(i, a), now, Math.min(da, dw) * stag);
      const lit = a < 0 ? i === MARK : i === a;
      k.el.sil.classList.toggle("hi", i === a);
      k.lamp.classList.toggle("m", !lit && !!SUNK[i]);
      k.lamp.classList.toggle("off", !lit && !SUNK[i]);
    });
    read.textContent = a < 0 ? "rest" : "step " + String(a + 1).padStart(2, "0");
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { stag = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "machina",
  means: "A step sequencer: the key under the pointer sinks and lights, and its neighbours dip after it in turn.",
  rules: [1, 2, 4, 5],
  range: [0, 35, 70],
  tour: [[114, 122], [217, 174], [140, 135], [269, 200], [191, 161], null],
  mount,
});
