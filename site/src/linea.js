// Die Acid-Linie: die eine gelbgrüne Linie der Seite (im Siegel, neben der Tafel, an der Maske, zwischen den Bildern,
// unter den Links). In Ruhe ist sie gerade. Läuft Musik, schwingt sie wie die Spur eines Oszilloskops: eine lange Welle
// für den Bass, eine mittlere, ein feines Kräuseln für die Höhen; je lauter, desto mehr wird aus dem Sinus ein Sägezahn,
// die Wellenform einer 303. Jeder Schlag schickt einen Stoß die Linie entlang, und der Mauszeiger kann sie anzupfen.
// music: der Takt aus app.js (sample, onBeat, onPlay, onPhase). off(): steht die Bewegung gerade still?
const lineae = (music, off) => {
  const STEP = 4; // Abstand der Stützpunkte in px
  const CROSS = 340; // ms: so lange braucht der Stoß eines Schlags für die ganze Linie (kürzer als ein Schlag bei 152 BPM)
  const lines = [];
  const clock = [0, 0, 0]; // Phasen der drei Wellen
  let raf = 0;
  let last = 0;
  let playing = false;
  let tense = false;

  /** Sinus, der mit drive (0..1) Obertöne bekommt und zum Sägezahn wird */
  const saw = (a, drive) => Math.sin(a) + drive * (Math.sin(2 * a) / 2 + drive * (Math.sin(3 * a) / 3 + (drive * Math.sin(4 * a)) / 4));

  /** Auslenkung durch Stöße (run: läuft die Linie entlang) und Zupfer (bleibt an seiner Stelle und klingt aus) */
  const struck = (hit, s, now) => {
    const age = now - hit.born;
    if (hit.run) {
      const d = s - age * hit.speed;
      return hit.strength * Math.exp(-((d / 30) ** 2)) * Math.cos(d / 9);
    }
    // ganze Saite: Grundschwingung zwischen beiden Enden, klingt in etwa einer halben Sekunde aus
    if (hit.whole) return hit.strength * Math.sin((Math.PI * s) / hit.whole) * Math.exp(-age / 450) * Math.cos(age * 0.03);
    return hit.strength * Math.exp(-age / 380 - ((s - hit.at) / 110) ** 2) * Math.cos(age * 0.044);
  };
  const spent = (hit, line, now) => (hit.run ? (now - hit.born) * hit.speed > line.len + 90 : now - hit.born > 1600);

  /** Zeichnet eine Linie: gerade, wenn lv fehlt und nichts sie angestoßen hat */
  function trace(line, now, lv) {
    const { len, across, flat } = line;
    const end = len * line.extent;
    const mid = across / 2;
    if (!lv && !line.hits.length) {
      line.path.setAttribute("d", flat ? `M0 ${mid}H${end.toFixed(1)}` : `M${mid} 0V${end.toFixed(1)}`);
      return;
    }
    // kurze Linien (Siegel auf dem Telefon, Schlusssiegel) schwingen entsprechend weniger weit
    const gain = lv ? Math.min(line.amp, len / 60) * Math.max(0, 1 - lv.hold + 1.5 * lv.surge) : 0;
    const drive = lv ? Math.min(1, 0.1 + 1.2 * lv.high) : 0;
    let d = "";
    for (let s = 0; ; s = Math.min(end, s + STEP)) {
      let x = 0;
      if (gain) x = gain * (0.8 * lv.bass * saw(s / 38 - clock[0], drive) + 0.4 * lv.mid * Math.sin(s / 14 + clock[1]) + 0.2 * lv.high * Math.sin(s / 5.5 - clock[2]));
      for (const hit of line.hits) x += struck(hit, s, now);
      // an beiden Enden festgehalten, wie eine Saite
      const pin = Math.min(1, s / 48, (end - s) / 48);
      const at = (mid + x * pin * pin * (3 - 2 * pin)).toFixed(1);
      d += flat ? `${d ? "L" : "M"}${s.toFixed(0)} ${at}` : `${d ? "L" : "M"}${at} ${s.toFixed(0)}`;
      if (s >= end) break;
    }
    line.path.setAttribute("d", d);
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(50, now - last);
    last = now;
    const lv = off() ? null : music.sample(now);
    const loud = lv && lv.bass + lv.mid + lv.high > 0.01 ? lv : null;
    if (loud) {
      clock[0] += dt * 0.004 * (0.5 + lv.bass);
      clock[1] += dt * 0.006;
      clock[2] += dt * 0.011;
    }
    let busy = !!loud || playing;
    for (const line of lines) {
      line.hits = off() ? [] : line.hits.filter((hit) => !spent(hit, line, now));
      if (line.hits.length) busy = true;
      if (line.seen) trace(line, now, line.quiet ? null : loud);
    }
    if (busy && !off()) raf = requestAnimationFrame(frame);
  }
  const wake = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const hit = (line, entry) => {
    if (off() || !line.seen) return;
    line.hits.push({ born: performance.now(), ...entry });
    wake();
  };

  music.onPlay((on) => {
    playing = on;
    wake(); // läuft, bis die Pegel verklungen sind, und zeichnet dann ein letztes Mal gerade
  });
  // Jeder Schlag ein Stoß, die Eins des Takts etwas stärker; der Drop reißt jede Linie an
  music.onBeat((n) => {
    if (n % 2 || tense) return;
    for (const line of lines) line.quiet || hit(line, { run: true, speed: Math.max(0.9, line.len / CROSS), strength: n % 8 ? 5 : 7 });
  });
  music.onPhase((phase) => {
    tense = phase === "build"; // unter Spannung liegt die Saite still, auch die Schläge stoßen sie nicht an
    if (phase !== "drop") return;
    for (const line of lines) line.quiet || hit(line, { at: line.len * line.extent * 0.4, strength: 2.4 * line.amp });
  });

  // Der Mauszeiger zupft die Linie an, wenn er sie kreuzt
  let px = 0;
  let py = 0;
  document.addEventListener("pointermove", (e) => {
    const [x0, y0] = [px, py];
    px = e.clientX;
    py = e.clientY;
    if (e.pointerType !== "mouse" || off()) return;
    for (const line of lines) {
      if (!line.seen || !line.len || line.quiet) continue;
      const box = line.el.getBoundingClientRect();
      // quer zur Linie gekreuzt, längs innerhalb ihrer Länge?
      const [was, is, axis, along, from, size] = line.flat ? [y0, py, box.top + box.height / 2, px, box.left, box.width] : [x0, px, box.left + box.width / 2, py, box.top, box.height];
      if ((was - axis) * (is - axis) >= 0 || along < from || along > from + size) continue;
      hit(line, { at: ((along - from) / size) * line.len, strength: Math.sign(is - was) * Math.min(12, 3 + Math.abs(is - was) * 0.4) });
    }
  });

  const find = (el) => lines.find((line) => line.el === el);
  return {
    /** Macht aus einem Element eine Saite. amp: größte Auslenkung der Schwingung in px. quiet: schwingt nicht zur
        Musik, nur wenn pluck() sie anzupft */
    add(el, { amp = 5, quiet = false } = {}) {
      const svg = el.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "svg"));
      svg.setAttribute("class", "linea-svg");
      svg.setAttribute("aria-hidden", "true");
      const path = svg.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path"));
      const line = { el, path, amp, quiet, len: 0, across: 2, flat: false, extent: 1, seen: false, hits: [] };
      lines.push(line);
      el.classList.add("is-string");
      new ResizeObserver(() => {
        line.flat = el.offsetWidth > el.offsetHeight;
        line.len = line.flat ? el.offsetWidth : el.offsetHeight;
        line.across = line.flat ? el.offsetHeight : el.offsetWidth;
        path.setAttribute("stroke-width", line.across);
        if (!raf) trace(line, 0, null);
      }).observe(el);
      new IntersectionObserver((entries) => {
        line.seen = entries.at(-1).isIntersecting; // kommen zwei Wechsel in einer Meldung, gilt der letzte Stand
        if (!raf) trace(line, 0, null); // war sie beim Verklingen außer Sicht, steht sie jetzt wieder gerade
      }).observe(el);
    },
    /** Wie weit die Linie reicht (0..1 ihrer Länge): die Linie neben der Tafel zeigt so die Stelle im Stück */
    extent(el, ratio) {
      const line = find(el);
      if (!line) return;
      line.extent = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0; // nie über das Ende hinaus
      if (!raf) trace(line, 0, null);
    },
    /** Zupft eine Linie als Ganzes an: sie schwingt zwischen ihren Enden. strength in px */
    pluck(el, strength) {
      const line = find(el);
      if (line && line.len) hit(line, { whole: line.len * line.extent, strength });
    },
    /** Alle Linien gerade ziehen (Bewegung aus) */
    rest() {
      for (const line of lines) {
        line.hits = [];
        trace(line, 0, null);
      }
    },
  };
};
