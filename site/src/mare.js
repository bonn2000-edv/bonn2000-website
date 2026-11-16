// Der Grund des Hero: unten das Meer, ein Gitter liegender Plättchen, im Shader zu Wellen gehoben; es beginnt am
// unteren Bildrand. Von oben fällt ein leiser Schein in den Farben der Seite, der langsam kommt und geht und mit der
// Musik heller wird. Eigener Code auf rohem WebGL, ohne Bibliothek. Die Zeichenfläche füllt die ganze Bühne.
// app.js ruft pro Bild draw() mit den Pegeln der Musik und wirft bei jedem Schlag eine Welle.
// quiet: Elemente, hinter denen das Meer dunkel bleibt, damit Schrift darauf lesbar ist.
// Gibt null zurück, wenn der Browser kein WebGL hat: dann bleibt der Grund schlicht dunkel.
const mare = (canvas, quiet) => {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;

  const RIPPLES = 8;
  const QUIET = 2;
  // Das Meer liegt in den unteren 62 % der Zeichenfläche (SEA); die Kamera rechnet in diesem Ausschnitt.
  // Kamera: Abstand zur vordersten Reihe (so nah, dass sie unter dem Bildrand liegt), Höhe über dem Wasser, Brennweite,
  // Lage des Horizonts im Ausschnitt (1 = dessen Oberkante), Tiefe der Fläche
  const SEA = 0.62;
  const NEAR = 1.25, H = 1.25, F = 1.9, HORIZON = 0.78, DEPTH = 15;
  const VERT = `
attribute vec2 a;                 // x: -1..1 quer, y: 0 (vorn) .. 1 (Horizont)
uniform vec2 res;                 // Zeichenfläche in Pixeln
uniform vec2 span;                // halbe Breite und Tiefe der Fläche in Weltmaß
uniform vec2 cell;                // Abstand der Plättchen in Weltmaß (quer, tief)
uniform float t, amp;
uniform float veil;               // 0..1: wie stark das Meer zum unteren Rand hin im Grund vergeht (beim Scrollen)
uniform vec3 lid;                 // Unterkante der Leiste (Höhe in der Zeichenfläche), Breite des Saums darunter, Stärke 0..1
uniform vec4 rip[${RIPPLES}];     // x, z, Alter in s, Stärke
uniform vec4 quiet[${QUIET}];     // links, unten, rechts, oben (Koordinaten der Zeichenfläche): dort bleibt es dunkel
varying float light, fog, squash;
const float NEAR = ${NEAR}, H = ${H}, F = ${F}, HORIZON = ${HORIZON}, SEA = ${SEA};
float swell(vec2 p) {
  return 0.55 * sin(p.x * 0.8 + t * 0.5 + sin(p.y * 0.6 + t * 0.2))
       + 0.35 * sin(p.y * 1.2 - t * 0.7 + p.x * 0.35)
       + 0.12 * sin(p.x * 2.1 - p.y * 1.7 + t * 1.1);
}
float within(vec4 r, vec2 p) {
  vec2 s = smoothstep(r.xy - 0.16, r.xy, p) * (1.0 - smoothstep(r.zw, r.zw + 0.16, p));
  return s.x * s.y;
}
void main() {
  vec2 p = a * span;
  float y = swell(p) * amp;
  for (int i = 0; i < ${RIPPLES}; i++) {
    float d = distance(p, rip[i].xy);
    y += rip[i].w * sin(d * 2.6 - rip[i].z * 7.0) * exp(-d * 0.55 - rip[i].z * 1.4) * smoothstep(0.0, 0.15, rip[i].z);
  }
  float depth = p.y + NEAR;
  float aspect = max(res.x / (res.y * SEA), 1.0);
  float up = HORIZON - (H - y * 0.42) / depth * F;          // Höhe im Ausschnitt des Meeres, -1..1
  gl_Position = vec4(p.x / depth * F / aspect, (up + 1.0) * SEA - 1.0, 0.0, 1.0);
  float px = cell.x / depth * F / aspect * res.x * 0.5;   // Breite einer Zelle auf dem Schirm
  float py = H * cell.y / (depth * depth) * F * res.y * SEA * 0.5;  // ihre Tiefe, perspektivisch gestaucht
  // Dunst: zum Horizont hin werden die Plättchen größer und durchscheinend, bis sie ineinanderfließen
  float haze = smoothstep(0.45, 1.0, a.y);
  gl_PointSize = max(px * (0.84 + 2.6 * haze), 1.0);
  squash = clamp(py / px, 0.06, 1.0);
  // Kämme hell, Täler dunkel; der Hang zum Betrachter hin fängt zusätzlich Licht
  float slope = swell(p + vec2(0.0, 0.2)) - swell(p - vec2(0.0, 0.2));
  light = smoothstep(-0.85, 0.85, y / max(amp, 0.2) * 0.9 - slope * 0.8);
  // vorn, am unteren Bildrand, etwas heller: dort beginnt das Meer
  light = min(1.0, light + 0.2 * (1.0 - smoothstep(0.0, 0.45, a.y)));
  float hush = max(within(quiet[0], gl_Position.xy), within(quiet[1], gl_Position.xy));
  fog = smoothstep(1.0, 0.4, a.y) * smoothstep(0.0, 0.05, a.y) * (1.0 - 0.6 * haze) * (1.0 - 0.95 * hush);
  // der Schleier: unten ganz dunkel, im unteren Drittel der Zeichenfläche auslaufend (darüber bleibt das Meer hell)
  fog *= 1.0 - veil * (1.0 - smoothstep(-0.8, -0.3, gl_Position.y));
  // unter der Leiste läuft das Meer weich aus, statt an ihrer Kante abgeschnitten zu werden
  fog *= 1.0 - lid.z * smoothstep(lid.x - lid.y, lid.x, gl_Position.y);
}`;
  const FRAG = `
precision mediump float;
uniform vec3 low, high;
uniform float glow;
varying float light, fog, squash;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  q.y /= squash;
  vec2 d = abs(q) - 0.72;                       // Plättchen mit runden Ecken
  float edge = length(max(d, 0.0)) - 0.16;
  if (edge > 0.0) discard;
  float l = pow(light, 1.6);
  gl_FragColor = vec4(mix(low, high, l) * (0.5 + l * glow), fog * (0.42 + 0.58 * l));
}`;

  // Der Schein von oben: ein Rechteck über die ganze Fläche, nach unten auslaufend. Sein Saum wandert langsam
  // (drift), seine Stärke kommt und geht (breath) und steigt mit der Musik (lift).
  const SKY_VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
  const SKY_FRAG = `
precision mediump float;
uniform vec2 res;
uniform float clock, lift;
uniform vec3 low, high;
void main() {
  vec2 uv = gl_FragCoord.xy / res;
  float down = 1.0 - uv.y;                                   // 0 an der Oberkante
  float drift = 0.5 + 0.5 * sin(uv.x * 3.1 + clock * 0.21) * sin(uv.x * 1.3 - clock * 0.13 + 1.7);
  float a = 1.0 - smoothstep(0.0, 0.24 + 0.2 * drift, down);
  float breath = 0.5 + 0.5 * sin(clock * 0.5);
  float strength = 0.07 + 0.09 * breath + 0.2 * lift;
  a = a * a * strength;
  // feines Rauschen: ohne es zeigte der flache Verlauf Streifen
  a += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(mix(low, high, 0.3 + 0.7 * a / max(strength, 0.01)), clamp(a, 0.0, 1.0));
}`;

  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const link = (vert, frag) => {
    const made = gl.createProgram();
    gl.attachShader(made, shader(gl.VERTEX_SHADER, vert));
    gl.attachShader(made, shader(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made));
    return made;
  };
  let program;
  let sky;
  try {
    program = link(VERT, FRAG);
    sky = link(SKY_VERT, SKY_FRAG);
  } catch (error) {
    console.error(error);
    return null;
  }
  const uniforms = (of, names) => Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(of, name)]));
  const u = uniforms(program, ["res", "span", "cell", "t", "amp", "rip", "quiet", "low", "high", "glow", "veil", "lid"]);
  const v = uniforms(sky, ["res", "clock", "lift", "low", "high"]);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  // zwei Puffer: das Gitter des Meeres (resize füllt es) und die vier Ecken des Scheins
  const grid = gl.createBuffer();
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const attribute = gl.getAttribLocation(program, "a");
  const corner = gl.getAttribLocation(sky, "p");
  gl.enableVertexAttribArray(attribute);
  gl.enableVertexAttribArray(corner);

  // Farben kommen aus den Tokens der Seite ("#rrggbb")
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const token = (name) => rgb(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
  for (const [of, at] of [[program, u], [sky, v]]) {
    gl.useProgram(of);
    gl.uniform3fv(at.low, token("--bronze"));
    gl.uniform3fv(at.high, token("--acid-hot"));
  }

  let count = 0;
  const ripples = new Float32Array(RIPPLES * 4);
  for (let i = 0; i < RIPPLES; i++) ripples[i * 4 + 2] = 99; // Alter 99 s: längst verebbt
  let nextRipple = 0;
  let spanX = 1; // halbe Breite der Fläche in Weltmaß, von resize() gesetzt
  /** Wirft eine Welle an einer Stelle der Fläche (Weltmaß) */
  const drop = (x, z, strength) => {
    ripples.set([x, z, 0, strength], nextRipple * 4);
    nextRipple = (nextRipple + 1) % RIPPLES;
  };

  /** Gitter und Zeichenfläche an Größe und Pixeldichte anpassen; kleine Schirme bekommen weniger Plättchen */
  function resize() {
    const small = canvas.clientWidth < 640;
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    // So breit, dass die Fläche auch am Horizont den Schirm füllt; Zellen annähernd quadratisch
    const half = ((DEPTH + NEAR) * Math.max(canvas.width / (canvas.height * SEA), 1)) / F * 1.05;
    const rows = small ? 120 : 210;
    const cols = Math.min(420, Math.round((2 * half) / (DEPTH / rows)));
    const points = new Float32Array(cols * rows * 2);
    let k = 0;
    // von hinten nach vorn: nähere Plättchen überdecken fernere
    for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) {
      points[k++] = (c / (cols - 1)) * 2 - 1;
      points[k++] = r / (rows - 1);
    }
    count = cols * rows;
    gl.bindBuffer(gl.ARRAY_BUFFER, grid);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    gl.useProgram(program);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform2f(u.span, half, DEPTH);
    gl.uniform2f(u.cell, (2 * half) / (cols - 1), DEPTH / (rows - 1));
    spanX = half;
    zones();
  }

  /** Ruhige Zonen: die Lage der Schrift, umgerechnet in die Koordinaten der Zeichenfläche (-1..1, y nach oben) */
  function zones() {
    const box = canvas.getBoundingClientRect();
    const rects = new Float32Array(QUIET * 4).fill(-9); // -9: liegt außerhalb, wirkt nicht
    quiet.slice(0, QUIET).forEach((el, i) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !box.width) return;
      // etwas größer als die Schrift selbst, damit auch ihre Ränder auf ruhigem Grund stehen
      rects.set([((r.left - box.left) / box.width) * 2 - 1.06, 0.94 - ((r.bottom - box.top) / box.height) * 2, ((r.right - box.left) / box.width) * 2 - 0.94, 1.06 - ((r.top - box.top) / box.height) * 2], i * 4);
    });
    gl.useProgram(program);
    gl.uniform4fv(u.quiet, rects);
  }

  let time = 0; // die Zeit des Meeres: läuft mit der Musik schneller
  let clock = 0; // die Zeit des Scheins: gleichmäßig
  return {
    resize,
    /** Nur die ruhigen Zonen neu messen (billig): wenn sich die Schrift auf dem Meer bewegt */
    zones,
    /** dt in Sekunden. bass, mid, high: Pegel 0..1. hold: 0..1, hält das Meer vor einem Drop flach. surge: 0..1, die Woge danach.
     *  veil: 0..1, das Meer vergeht zum unteren Rand hin; lid: [Höhe, Saum, Stärke] für die Leiste (app.js gibt beides aus dem Bildlauf) */
    draw(dt, { bass, mid, high, hold, surge }, veil = 0, lid = [2, 1, 0]) {
      const energy = 0.5 * bass + 0.3 * mid + 0.2 * high;
      time += dt * (0.3 + 0.9 * energy + 1.2 * surge);
      clock += dt;
      for (let i = 0; i < RIPPLES; i++) ripples[i * 4 + 2] += dt;
      gl.clear(gl.COLOR_BUFFER_BIT);
      // erst der Schein von oben …
      gl.useProgram(sky);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(v.res, canvas.width, canvas.height);
      gl.uniform1f(v.clock, clock);
      gl.uniform1f(v.lift, Math.min(1, 0.6 * high + surge));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // … dann das Meer
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, grid);
      gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(u.t, time);
      gl.uniform1f(u.amp, (0.6 + 1.2 * bass) * (1 - 0.7 * hold) + 1.5 * surge);
      gl.uniform1f(u.glow, 0.9 + 0.9 * high + 0.8 * surge);
      gl.uniform4fv(u.rip, ripples);
      gl.uniform1f(u.veil, veil);
      gl.uniform3f(u.lid, lid[0], lid[1], lid[2]);
      gl.drawArrays(gl.POINTS, 0, count);
    },
    /** Eine Welle an der Stelle x (-1..1 quer) und z (0 vorn .. 1 hinten) */
    ripple: (x, z, strength) => drop(x * spanX, z * DEPTH, strength),
    /** Eine Welle unter dem Zeiger: Stelle in den Koordinaten der Zeichenfläche (x, y je -1..1, y nach oben) */
    rippleAt(x, y, strength) {
      const up = (y + 1) / SEA - 1; // in den Ausschnitt des Meeres umgerechnet
      if (up > HORIZON - 0.06) return; // über dem Horizont liegt kein Wasser
      const depth = (H * F) / (HORIZON - up);
      drop((x * depth * Math.max(canvas.width / (canvas.height * SEA), 1)) / F, depth - NEAR, strength);
    },
  };
};
