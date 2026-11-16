// BONN·2000 – das eine Skript der Seite (wird von build.mjs eingebettet).
// Ohne Skript bleibt alles lesbar; die Stücke sind dann schlichte Links zu SoundCloud.
(() => {
  "use strict";
  const html = document.documentElement;
  // Meldung an das kleine Skript im <head>: wir laufen. Bleibt sie aus, nimmt es die Ausgangszustände der Bewegung zurück.
  window.B2K = true;
  html.classList.add("js");
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  // ---------- Sprache: Deutsch steht im Markup, Englisch in data-en. Teilen geht mit ?lang=en ----------
  const TEXT = {
    de: { loading: "lädt …", starting: "startet …", playing: "läuft", paused: "pausiert", error: "SoundCloud ist gerade nicht erreichbar.", open: "Auf SoundCloud öffnen ↗", play: "Abspielen", pause: "Pausieren", frame: "SoundCloud-Player", marked: "Markiert" },
    en: { loading: "loading …", starting: "starting …", playing: "playing", paused: "paused", error: "SoundCloud cannot be reached right now.", open: "Open on SoundCloud ↗", play: "Play", pause: "Pause", frame: "SoundCloud player", marked: "Selected" },
  };
  const lang = () => (html.lang === "en" ? "en" : "de");
  const t = (key) => TEXT[lang()][key];
  const TRANSLATED_ATTRS = ["aria-label", "alt"];
  const languageListeners = []; // Teile der Seite, die nach einem Sprachwechsel selbst Text setzen

  // ---------- Bewegung: aus, wenn das Gerät es verlangt oder jemand „Bewegung aus“ drückt (WCAG 2.2.2) ----------
  const calmQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const calm = calmQuery.matches;
  let still = calm;
  const stillListeners = [];
  function motion() {
    const button = $("#motus");
    // Die Beschriftung nennt, was ein Druck bewirkt („Bewegung aus“ / „Bewegung an“); sie trägt den Zustand allein
    const label = () => {
      button.textContent = still ? button.getAttribute(lang() === "en" ? "data-en-on" : "data-on") : button.dataset[lang()];
    };
    const set = (on) => {
      still = on;
      html.classList.toggle("still", still);
      label();
      for (const fn of stillListeners) fn();
    };
    languageListeners.push(label);
    button.addEventListener("click", () => set(!still));
    button.hidden = calm; // es bewegt sich ohnehin nichts
    // Stellt jemand das Gerät um, während die Seite offen ist, steht ab dann alles still
    calmQuery.addEventListener("change", () => calmQuery.matches && set(true));
  }

  // ---------- Takt: was die Seite von der Musik weiß ----------
  // Der Browser darf den Ton des SoundCloud-Players nicht abhören (fremde Herkunft). Bekannt sind die Abspielstelle und,
  // je Stück: seine Wellenform (wie laut es wo ist, daraus auch Breaks und Einsätze; tools/waves.mjs), Tempo und Drop,
  // wenn in tracks.json eingetragen, und mit einer Audio-Karte (tools/audio.mjs) der echte Pegel und jeder Kick.
  const music = (() => {
    const BANDS = ["bass", "mid", "high"];
    const level = { bass: 0, mid: 0, high: 0, hold: 0, surge: 0 };
    const listeners = { beat: [], state: [], phase: [], play: [], tension: [] };
    const emit = (kind, value) => {
      for (const fn of listeners[kind]) fn(value);
    };
    let playing = false;
    let bpm = 0;
    let anchorPos = 0; // Abspielstelle in ms bei der letzten Meldung des Players …
    let anchorAt = 0; // … und der Zeitpunkt dieser Meldung; dazwischen wird hochgerechnet
    let wanted = null; // Stück, dessen Karte gerade geholt wird
    let chart = null; // Audio-Karte des Stücks, falls eine vorliegt: { frameMs, bass, mid, high, kicks }
    let shape = null; // Wellenform des Stücks (0–255 über seine Länge), falls eine vorliegt
    let lengthMs = 0;
    let dropMs = 0; // eingetragener Drop, 0 = keiner
    let rises = []; // Einsätze laut Wellenform: [{ from, at }] in ms
    let builds = []; // rises und der eingetragene Drop zusammen: von „from“ an baut sich Spannung auf, bei „at“ entlädt sie sich
    let nextKick = 0;
    let beats = 0;
    let lastEighth = -1;
    let lastSample = 0;
    let phase = ""; // "" | "build"
    let step = -1; // zuletzt gemeldeter Stand der Spannung (0–33)
    let surgeAt = -1e9; // Zeitpunkt der letzten Entladung
    let wasLive = false;
    let wasBeating = false;
    let raf = 0;
    // Höchstens eine Sekunde hochrechnen: bleiben die Meldungen des Players aus (Puffern), läuft die Seite nicht blind weiter
    const position = (now) => anchorPos + (playing ? Math.min(now - anchorAt, 1000) : 0);
    const beatMs = () => (bpm ? 60000 / bpm : 400);
    const live = () => playing && !still;
    const beating = () => live() && (bpm > 0 || !!chart);
    /** Wie laut das Stück an dieser Stelle ist (0..1, gemessen an ihm selbst); ohne Wellenform 1 */
    const loud = (pos) => (shape && lengthMs ? shape[Math.min(shape.length - 1, Math.max(0, Math.floor((pos / lengthMs) * shape.length)))] / 255 : 1);
    /** Der eingetragene Drop zählt auf den Schlag genau (tracks.json nennt Sekunden) und 32 Schläge Anlauf;
        ein Einsatz aus der Wellenform, der dicht daneben liegt, entfällt */
    const plan = () => {
      const drop = dropMs && bpm ? Math.round(dropMs / beatMs()) * beatMs() : dropMs;
      const from = drop - 32 * beatMs();
      // ein Einsatz, dessen Strecke sich mit dem Anlauf des Drops überschneidet, entfällt: der eingetragene Drop gilt
      builds = rises.filter((rise) => !drop || rise.at <= from || rise.from >= drop);
      if (drop) builds.push({ from, at: drop });
    };
    /** Nach einem Sprung im Stück: der nächste Kick ist der erste nach der neuen Stelle */
    const seekKick = () => {
      if (!chart) return;
      const i = chart.kicks.findIndex((ms) => ms >= anchorPos);
      nextKick = i < 0 ? chart.kicks.length : i;
    };
    const setPhase = (next, dropped) => {
      if (next === phase) return;
      phase = next;
      step = -1;
      if (dropped) surgeAt = performance.now();
      emit("phase", dropped ? "drop" : next);
    };
    function tick(now) {
      raf = 0;
      if (!live()) return;
      const pos = position(now);
      // Anlauf und Entladung: im Break und vor dem Drop steigt die Spannung, am Einsatz entlädt sie sich
      const build = builds.find((b) => pos >= b.from && pos < b.at);
      if (build) {
        setPhase("build");
        // Stufen 1–33: die letzte ist kurz vor der Entladung erreicht, dann ist der Ring voll
        const reached = Math.min(33, Math.floor(((pos - build.from) / (build.at - build.from)) * 33) + 1);
        if (reached !== step) emit("tension", (step = reached) / 33);
      } else {
        setPhase("", phase === "build" && builds.some((b) => pos >= b.at && pos - b.at < 1000));
      }
      if (chart) {
        // Mit Karte zählen die echten Kicks; einer, der mehr als 250 ms her ist, kommt zu spät und entfällt
        while (chart.kicks[nextKick] <= pos) {
          if (pos - chart.kicks[nextKick] < 250) emit("beat", (beats += 2));
          nextKick++;
        }
      } else if (bpm) {
        // Achtel zählen nur vorwärts: eine leicht zurückliegende Meldung des Players löst keinen Schlag doppelt aus
        const n = Math.floor((pos * bpm) / 30000);
        if (n > lastEighth || n < lastEighth - 4) emit("beat", (lastEighth = n));
      }
      raf = requestAnimationFrame(tick);
    }
    function update() {
      const on = live();
      if (on !== wasLive) {
        wasLive = on;
        if (!on) setPhase("");
        emit("play", on);
      }
      const beat = beating();
      if (beat !== wasBeating) {
        wasBeating = beat;
        lastEighth = -1;
        emit("state", beat);
      }
      if (on && !raf) raf = requestAnimationFrame(tick);
    }
    stillListeners.push(update);
    return {
      /** Meldung des Players: läuft es, an welcher Stelle (ms), in welchem Tempo (0 = unbekannt) */
      sync(isPlaying, positionMs, tempo) {
        const now = performance.now();
        const jumped = Math.abs(positionMs - position(now)) > 500;
        playing = isPlaying;
        if (tempo !== bpm) {
          bpm = tempo;
          plan();
        }
        anchorPos = positionMs;
        anchorAt = now;
        if (jumped) seekKick();
        update();
      },
      /** Ein Stück wird geladen. about: { map (Name der Audio-Karte oder null), drop (ms, 0 = keiner), rises
          ([{ from, at }] in ms), shape (Wellenform oder null), length (ms) }. Die Karte wird geholt, falls es eine gibt;
          misslingt das, bleibt es bei Wellenform und Tempo. */
      async track(about) {
        chart = null;
        wanted = about.map;
        ({ drop: dropMs, rises, shape, length: lengthMs } = about);
        plan();
        update();
        if (!about.map) return;
        try {
          const raw = await (await fetch(`audio/${about.map}.json`)).json();
          const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          if (wanted !== about.map) return; // inzwischen läuft ein anderes Stück
          chart = { frameMs: raw.frameMs, bass: bytes(raw.bass), mid: bytes(raw.mid), high: bytes(raw.high), kicks: raw.kicks };
          seekKick();
          update();
        } catch {
          // keine Karte erreichbar (z. B. Seite als Datei geöffnet)
        }
      },
      /** fn(n) bei jeder Achtelnote; gerade n sind die Schläge. Nur für Stücke mit Tempo oder Audio-Karte */
      onBeat: (fn) => listeners.beat.push(fn),
      /** fn(an), wenn das Schlagen beginnt oder endet */
      onState: (fn) => listeners.state.push(fn),
      /** fn(an), wenn Musik zu laufen beginnt oder aufhört (auch ohne bekanntes Tempo) */
      onPlay: (fn) => listeners.play.push(fn),
      /** fn("build" | "drop" | ""): Spannung beginnt, sie entlädt sich, oder beides ist vorbei */
      onPhase: (fn) => listeners.phase.push(fn),
      /** fn(0..1): wie weit die Spannung gestiegen ist, in 33 Stufen (so viele Lichter hat der Ring) */
      onTension: (fn) => listeners.tension.push(fn),
      /** Pegel für dieses Bild, geglättet: schneller Anstieg, langsamer Abfall */
      sample(now) {
        const dt = lastSample ? Math.min(1000, now - lastSample) : 16;
        lastSample = now;
        const pos = position(now);
        // ohne Audio-Karte folgt die Stärke der Wellenform: im Break wird alles ruhig
        const dyn = 0.25 + 0.75 * loud(pos);
        let bass = 0;
        let mid = 0;
        let high = 0;
        if (live() && chart) {
          const f = Math.min(chart.bass.length - 1, Math.max(0, Math.floor(pos / chart.frameMs)));
          bass = chart.bass[f] / 255;
          mid = chart.mid[f] / 255;
          high = chart.high[f] / 255;
        } else if (live() && bpm) {
          const beat = (pos * bpm) / 60000;
          const pulse = Math.exp(-(beat - Math.floor(beat)) * 6); // Schlag auf jeder Zählzeit, klingt bis zur nächsten ab
          bass = (0.3 + 0.65 * pulse) * dyn;
          mid = 0.3 * dyn;
          high = (0.24 + 0.3 * pulse) * dyn;
        } else if (live()) {
          const t = now / 1000;
          bass = (0.46 + 0.14 * Math.sin(t * 1.9)) * dyn;
          mid = (0.38 + 0.12 * Math.sin(t * 1.3 + 1)) * dyn;
          high = (0.3 + 0.12 * Math.sin(t * 2.7 + 2)) * dyn;
        }
        const goal = { bass, mid, high };
        for (const band of BANDS) {
          const tau = goal[band] > level[band] ? 35 : playing ? 180 : 400;
          level[band] += (goal[band] - level[band]) * (1 - Math.exp(-dt / tau));
        }
        // Unter Spannung hält das Meer den Atem an, nach der Entladung rollt vier Schläge lang eine Woge
        level.hold += ((phase === "build" ? 1 : 0) - level.hold) * (1 - Math.exp(-dt / 600));
        level.surge = Math.max(0, 1 - (now - surgeAt) / (4 * beatMs())) ** 2;
        return level;
      },
    };
  })();

  // Die Acid-Linien der Seite (linea.js): schwingen zur Musik, lassen sich anzupfen
  const acid = lineae(music, () => still);

  function language() {
    // Die deutschen Fassungen einmal sichern, bevor irgendetwas den Text verändert
    for (const el of $$("[data-en]")) el.dataset.de = el.textContent;
    for (const attr of TRANSLATED_ATTRS) for (const el of $$(`[data-en-${attr}]`)) el.setAttribute(`data-de-${attr}`, el.getAttribute(attr));
    const set = (to) => {
      html.lang = to;
      for (const el of $$("[data-en]")) el.textContent = el.dataset[to];
      for (const attr of TRANSLATED_ATTRS) for (const el of $$(`[data-en-${attr}]`)) el.setAttribute(attr, el.getAttribute(`data-${to}-${attr}`));
      for (const fn of languageListeners) fn();
    };
    $("[data-lang]").addEventListener("click", () => {
      const to = lang() === "en" ? "de" : "en";
      set(to);
      const url = new URL(location.href);
      if (to === "en") url.searchParams.set("lang", "en");
      else url.searchParams.delete("lang");
      history.replaceState(null, "", url);
    });
    if (new URLSearchParams(location.search).get("lang") === "en") set("en");
  }

  // ---------- Einblenden beim ersten Erscheinen ----------
  function reveal() {
    // Wortmarke und „Hören“ in der Leiste erst zeigen, wenn der große Name aus dem Bild ist
    // (entries.at(-1): kommen zwei Wechsel in einer Meldung, gilt der letzte Stand)
    new IntersectionObserver((entries) => html.classList.toggle("past-hero", !entries.at(-1).isIntersecting)).observe($(".hero"));
    if (!html.classList.contains("anim")) return; // das <head>-Skript hat die Bewegung schon zurückgenommen
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    for (const el of $$(".rv, .rise, .sigillum, .nobis-linea")) io.observe(el);
  }

  // ---------- Opera: Verzeichnis, Tafel und Player ----------
  function opera() {
    const rows = $$(".opus");
    /** Was die Seite über den Klang eines Stücks weiß (aus build.mjs): für den Takt und für die Wellenform der Leiste */
    const aboutOf = ({ dataset }) => ({
      map: dataset.map || null,
      drop: Number(dataset.drop) * 1000 || 0,
      length: Number(dataset.len) * 1000,
      shape: dataset.wave ? Uint8Array.from(atob(dataset.wave), (c) => c.charCodeAt(0)) : null,
      rises: (dataset.rises || "").split(",").filter(Boolean).map((span) => {
        const [from, at] = span.split("-").map((sec) => sec * 1000);
        return { from, at };
      }),
    });
    // id: SoundCloud-Kennung des Stücks (aus tracks.json); mit ihr lassen sich Meldungen sicher zuordnen
    const tracks = rows.map((row) => ({ row, button: $(".opus-play", row), url: $(".opus-play", row).href, title: row.dataset.title, id: Number(row.dataset.sc) || null, bpm: Number(row.dataset.bpm) || 0, about: aboutOf(row) }));
    const el = Object.fromEntries(["player", "ask", "live", "grant", "dismiss", "pp", "next", "seek", "unda", "tip", "pos", "now", "state", "time","sequi", "frame", "revoke"].map((id) => [id, $(`#${id}`)]));

    // Tafelwechsel: die bisherige Tafel bleibt liegen, die neue schiebt sich darüber
    // (Die Cover liegen auf der Tafel über den Säulen, in der Reihenfolge der Zeilen.)
    const covers = $$(".opus-cover");
    let active = rows.findIndex((row) => row.classList.contains("is-active"));
    const activate = (i) => {
      if (i === active) return;
      for (const item of [...rows, ...covers]) item.classList.remove("was-active");
      for (const list of [rows, covers]) {
        list[active].classList.replace("is-active", "was-active");
        list[i].classList.add("is-active");
      }
      active = i;
      colonnade.mark(i);
    };
    colonnade.active = () => active;
    // Die Cover vorab entschlüsseln (sie stecken in der Seite, es fehlt nur das Auspacken): so steht bei einem Wechsel
    // sofort das Bild da und nicht erst der helle Grund der Tafel. In einer ruhigen Minute nach dem Laden, eins nach dem anderen.
    const warm = async () => {
      for (const cover of covers) await cover.decode?.().catch(() => {});
    };
    if ("requestIdleCallback" in window) requestIdleCallback(warm, { timeout: 2000 });
    else setTimeout(warm, 800);
    // Ein Tipp auf die Tafel spielt den gezeigten Track
    $("#plate").addEventListener("click", () => request(active, null));

    acid.extent(el.pos, 0); // die Linie neben der Tafel wächst erst mit dem laufenden Stück

    // Einwilligung: der einzige Eintrag, den die Seite im Browser speichert
    const KEY = "bonn2000.soundcloud-consent";
    const stored = () => {
      try {
        return localStorage.getItem(KEY) === "granted";
      } catch {
        return false;
      }
    };
    let granted = stored();

    const WIDGET = { color: "#a5b142", show_artwork: false, show_user: true, sharing: false, buying: false, download: false, visual: false };
    const READY_TIMEOUT = 20000; // so lange darf SoundCloud brauchen, dann zeigt die Leiste den direkten Weg
    let widget = null;
    let status = "off"; // off | loading | ready | error
    let loaded = -1;
    let wanted = null; // Wunsch, der vor der Einwilligung oder während des Ladens kam
    let playing = false;
    let duration = 0;
    let position = 0;
    let seeking = false;
    let watchdog = 0;
    let trigger = null;
    let starting = 0; // Zeitgeber: so lange gilt ein geladenes Stück als „startet“, bevor die Leiste „pausiert“ zeigt
    let heard = 0; // so viele ms Musik liefen schon …
    let heardAt = 0; // … gezählt von Meldung zu Meldung

    const clock = (ms) => {
      const s = Math.max(0, Math.round(ms / 1000));
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    };
    // Die Wellenform der Leiste: je Stück ein Strich alle 4 px, so hoch, wie das Stück dort laut ist. Gespielte Striche
    // sind gelbgrün, die Acid-Linie steht an der laufenden Stelle; auf den Schlag federn die Striche um sie herum.
    const unda = (() => {
      const ctx = el.unda.getContext("2d");
      const token = (name) => getComputedStyle(html).getPropertyValue(name).trim();
      const HOT = token("--acid-hot");
      const REST = token("--bronze");
      const INK = token("--bone");
      const PITCH = 4;
      let w = 0;
      let h = 0;
      let wave = null;
      let heights = [];
      let head = 0; // Stelle im Stück, 0..1
      let active = false; // erst wenn das Stück bereit ist, zeigt die Leiste eine Stelle
      let mark = -1; // Stelle des eingetragenen Drops, -1 = keiner
      let ghost = -1; // Stelle unter dem Zeiger
      let kickAt = -1e9;
      let raf = 0;
      function paint(now = performance.now()) {
        raf = 0;
        if (!w) return;
        ctx.clearRect(0, 0, w, h);
        const x0 = head * w;
        const kick = Math.max(0, 1 - (now - kickAt) / 280);
        heights.forEach((v, i) => {
          const x = i * PITCH;
          const near = Math.max(0, 1 - Math.abs(x - x0) / 64);
          const tall = Math.min(h - 1, (h - 4) * v * (1 + 0.45 * kick * near));
          const played = active && x < x0;
          ctx.globalAlpha = played ? 1 : 0.55; // was noch kommt, steht zurück
          ctx.fillStyle = played ? HOT : REST;
          ctx.fillRect(x, h - 1 - tall, 2, tall);
        });
        ctx.globalAlpha = 1;
        ctx.fillStyle = REST;
        ctx.fillRect(0, h - 1, w, 1); // der Boden, auf dem die Striche stehen
        ctx.fillStyle = INK;
        if (mark >= 0) {
          // der eingetragene Drop: ein Haarstrich über die ganze Höhe mit einer Spitze obenauf
          const x = Math.round(mark * w);
          ctx.fillRect(x, 0, 1, h);
          ctx.beginPath();
          ctx.moveTo(x - 5, 0);
          ctx.lineTo(x + 6, 0);
          ctx.lineTo(x + 0.5, 8);
          ctx.fill();
        }
        if (ghost >= 0) ctx.fillRect(Math.round(ghost * w), 0, 1, h);
        if (active) {
          ctx.fillStyle = HOT;
          ctx.fillRect(Math.round(x0) - 1, 0, 2, h);
        }
        if (kick > 0) raf = requestAnimationFrame(paint);
      }
      const later = () => {
        if (!raf) raf = requestAnimationFrame(paint);
      };
      function layout() {
        w = el.unda.clientWidth;
        h = el.unda.clientHeight;
        if (!w) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        el.unda.width = Math.round(w * dpr);
        el.unda.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const count = Math.floor(w / PITCH);
        const mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1);
        // Pegel je Strich; ohne Wellenform gleich hohe Striche
        const levels = Array.from({ length: count }, (_, i) => {
          if (!wave) return 0.6;
          const from = Math.floor((i * wave.length) / count);
          return mean([...wave.subarray(from, Math.max(from + 1, Math.floor(((i + 1) * wave.length) / count)))]) / 255;
        });
        // Dicht gemasterte Stücke wären zwei Stufen: laut oder Break. Deshalb folgt die Höhe dem Mittel der Umgebung
        // (steil, damit nur Spitzen ganz oben ankommen), und was ein Strich davon abweicht, zählt fünffach:
        // so zeigen sich Kicks und Fills auch in den lauten Strecken.
        heights = levels.map((v, i) => {
          const around = mean(levels.slice(Math.max(0, i - 8), i + 9));
          return 0.1 + 0.9 * Math.min(1, Math.max(0, around ** 2.4 + 5 * (v - around)));
        });
        paint();
      }
      new ResizeObserver(layout).observe(el.unda);
      return {
        track(shape, dropAt) {
          wave = shape;
          mark = dropAt;
          layout();
        },
        show(ratio, on) {
          head = ratio;
          active = on;
          later();
        },
        point(ratio) {
          ghost = ratio;
          later();
        },
        kick() {
          kickAt = performance.now();
          later();
        },
      };
    })();
    /** Zeigt die Position überall, wo sie zu sehen ist: Wellenform der Leiste, Linie zwischen Verzeichnis und Tafel, Uhr */
    const showProgress = (ratio) => {
      unda.show(ratio, status === "ready");
      acid.extent(el.pos, ratio);
      const text = duration ? `${clock(ratio * duration)} / ${clock(duration)}` : "";
      el.time.textContent = text;
      // ohne bekannte Länge keine Angabe: ein Screenreader läse sonst eine leere oder veraltete Zeit vor
      if (text) el.seek.setAttribute("aria-valuetext", text);
      else el.seek.removeAttribute("aria-valuetext");
    };

    function render() {
      const track = tracks[loaded];
      const ready = status === "ready";
      el.player.classList.toggle("is-playing", ready && playing);
      el.player.classList.toggle("is-error", status === "error"); // dann darf die Meldung umbrechen (styles.css)
      // aria-disabled statt disabled: die Bedienelemente behalten den Tastaturfokus, während ein Stück lädt
      for (const control of [el.pp, el.next, el.seek]) control.setAttribute("aria-disabled", String(!ready));
      el.pp.setAttribute("aria-label", t(playing ? "pause" : "play"));
      unda.show(seeking ? el.seek.value / 1000 : position, ready);
      tracks.forEach(({ row, button }, i) => {
        const on = i === loaded && ready && playing;
        row.classList.toggle("is-playing", on);
        button.setAttribute("aria-pressed", String(on));
      });
      if (!track) return;
      music.sync(ready && playing, position * duration, track.bpm);
      const visible = Object.assign(document.createElement("span"), { textContent: $(".opus-title", track.row).textContent });
      visible.setAttribute("aria-hidden", "true");
      el.now.replaceChildren(visible, Object.assign(document.createElement("span"), { className: "sr", textContent: track.title }));
      if (status === "error") {
        const link = Object.assign(document.createElement("a"), { className: "link", href: track.url, target: "_blank", rel: "noopener", textContent: t("open") });
        el.state.replaceChildren(`${t("error")} `, link);
        el.time.textContent = "";
      } else {
        el.state.textContent = t(status === "loading" ? "loading" : playing ? "playing" : starting ? "starting" : "paused");
      }
    }
    languageListeners.push(render);

    /** Nach dem Laden soll das Stück von selbst anlaufen. Tut es das binnen 8 s nicht (manche Telefone verlangen einen
        Tipp im Player), zeigt die Leiste ehrlich „pausiert“. */
    const expectStart = () => {
      clearTimeout(starting);
      starting = setTimeout(() => {
        starting = 0;
        render();
      }, 8000);
    };
    const settled = () => {
      clearTimeout(starting);
      starting = 0;
    };
    const fail = () => {
      settled();
      clearTimeout(watchdog);
      status = "error";
      playing = false;
      render();
    };
    const arm = () => {
      clearTimeout(watchdog);
      watchdog = setTimeout(fail, READY_TIMEOUT);
    };
    const syncDuration = () =>
      widget.getDuration((ms) => {
        duration = ms;
        if (!seeking) showProgress(position);
      });

    /** Das Widget meldet sich bereit: beim ersten Laden über READY, nach load() über dessen callback.
        Spielt es schon, ohne sich gemeldet zu haben, gilt das ebenfalls. Mehrfach aufrufen schadet nicht. */
    function ready() {
      if (status === "ready") return;
      clearTimeout(watchdog);
      status = "ready";
      syncDuration();
      const next = wanted;
      wanted = null;
      if (next !== null && next !== loaded) load(next);
      else render();
    }

    /** Takt und Leiste auf das Stück einstellen */
    const tune = (i) => {
      const { about } = tracks[i];
      music.track(about);
      unda.track(about.shape, about.drop ? about.drop / about.length : -1);
    };

    function load(i) {
      loaded = i;
      wanted = null;
      status = "loading";
      playing = false;
      seeking = false; // ein Wechsel mitten im Ziehen darf die Linie nicht einfrieren
      duration = position = 0;
      el.seek.value = 0;
      showProgress(0);
      activate(i);
      render();
      arm();
      tune(i);
      expectStart();
      widget.load(tracks[i].url, { ...WIDGET, auto_play: true, callback: ready });
    }

    let api = null;
    const loadApi = () => {
      if (!api) {
        api = new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://w.soundcloud.com/player/api.js";
          script.onload = resolve;
          script.onerror = () => {
            api = null;
            script.remove();
            reject(new Error("SoundCloud-Widget-API nicht erreichbar"));
          };
          document.head.append(script);
        });
      }
      return api;
    };

    function mount(i) {
      const params = new URLSearchParams({ url: tracks[i].url, auto_play: "true" });
      for (const [key, value] of Object.entries(WIDGET)) params.set(key, String(value));
      const iframe = Object.assign(document.createElement("iframe"), { src: `https://w.soundcloud.com/player/?${params}`, title: t("frame"), allow: "autoplay", scrolling: "no" });
      iframe.addEventListener("load", () => el.frame.classList.add("is-loaded")); // erst dann wird der Streifen hell
      el.frame.replaceChildren(iframe);
      widget = window.SC.Widget(iframe);
      const E = window.SC.Widget.Events;
      widget.bind(E.READY, ready);
      // Nach load() treffen noch Meldungen des vorigen Stücks ein (Fortschritt, Pause, sogar sein Ende).
      // Jede Meldung trägt die Kennung ihres Stücks; gilt sie nicht dem geladenen, wird sie verworfen.
      // Fehlt die Kennung (in tracks.json oder in der Meldung), gilt jede Meldung.
      const current = (e) => {
        const id = tracks[loaded].id;
        return !id || !e || e.soundId == null || e.soundId === id;
      };
      const started = () => {
        settled();
        playing = true;
        activate(loaded); // hatte das Scrollen inzwischen weitergeblättert: die Tafel zeigt, was läuft
        syncDuration(); // die Länge des neuen Stücks kennt das Widget erst jetzt sicher
        if (status === "ready") render();
        else ready();
      };
      widget.bind(E.PLAY, (e) => current(e) && started());
      widget.bind(E.PAUSE, (e) => {
        if (!current(e)) return;
        settled();
        playing = false;
        render();
      });
      widget.bind(E.PLAY_PROGRESS, (e) => {
        if (!current(e)) return;
        // Fortschritt, bevor sich das Widget bereit gemeldet hat: das Stück läuft offenbar schon.
        // Danach gelten nur PLAY und PAUSE, denn nach einer Pause trifft noch ein letzter Fortschritt ein.
        if (status !== "ready") started();
        position = e.relativePosition;
        // Wer eine halbe Minute gehört hat, bekommt in der Leiste die Einladung zu folgen
        const step = e.currentPosition - heardAt;
        heardAt = e.currentPosition;
        if (playing && step > 0 && step < 2000 && (heard += step) > 30000) el.sequi.classList.add("is-hot");
        music.sync(status === "ready" && playing, e.currentPosition, tracks[loaded].bpm);
        if (seeking) return;
        el.seek.value = position * 1000;
        showProgress(position);
      });
      widget.bind(E.FINISH, (e) => {
        if (!current(e)) return; // sonst würde das gerade gewählte Stück übersprungen
        playing = false;
        if (loaded < tracks.length - 1) load(loaded + 1);
        else render();
      });
      widget.bind(E.ERROR, fail);
    }

    function boot(i) {
      loaded = i;
      wanted = null;
      status = "loading";
      el.ask.hidden = true;
      el.live.hidden = false;
      el.player.hidden = false;
      el.revoke.hidden = false;
      activate(i);
      render();
      arm();
      tune(i);
      expectStart();
      loadApi().then(() => mount(i), fail);
    }

    /** Jede Abspiel-Schaltfläche landet hier */
    function request(i, from) {
      if (!tracks[i]) return;
      if (!granted) {
        wanted = i;
        trigger = from;
        el.player.hidden = false;
        el.grant.focus({ preventScroll: true });
      } else if (!widget) boot(i);
      else if (status === "loading") wanted = i;
      else if (status === "ready" && i === loaded) widget.toggle();
      else load(i);
    }


    tracks.forEach(({ row, button }, i) => {
      // Ohne Skript ein Link zu SoundCloud, mit Skript eine Schaltfläche (auch mit der Leertaste)
      button.setAttribute("role", "button");
      button.addEventListener("click", (e) => {
        e.preventDefault();
        request(i, button);
      });
      button.addEventListener("keydown", (e) => {
        if (e.key !== " ") return;
        e.preventDefault();
        request(i, button);
      });
      // Auch ein Tipp auf Cover oder Zeile spielt ab; die Schaltfläche bleibt das eigentliche Bedienelement
      row.addEventListener("click", (e) => e.target.closest(".opus-play") || request(i, button));
      // Zeigen oder Fokus: die Tafel wechselt, und die Säule des Stücks hebt sich
      const show = () => {
        activate(i);
        colonnade.point(i);
      };
      row.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && show());
      row.addEventListener("focusin", show);
    });
    // Verlässt der Zeiger das Verzeichnis, zeigt die Tafel wieder das Stück, das läuft
    $("#opera-list").addEventListener("pointerleave", () => {
      if (loaded >= 0) activate(loaded);
      colonnade.point(-1);
    });
    // Dasselbe von den Säulen aus: zeigt jemand auf eine, kommt ihr Track auf die Tafel und seine Zeile tritt hervor
    // (-1: der Zeiger ist wieder fort)
    colonnade.show = (i) => {
      if (i >= 0) activate(i);
      else if (loaded >= 0) activate(loaded);
    };
    $("#opera-list").addEventListener("focusout", (e) => e.currentTarget.contains(e.relatedTarget) || colonnade.point(-1));

    // ---------- Halten beim Scrollen ----------
    // Auf breiten Fenstern passt die Sektion auf einen Schirm. Damit sie nicht in einem Zug vorbeiläuft, bleibt sie stehen
    // (styles.css: .opera-hold.is-held), und der Bildlauf blättert durch das Verzeichnis: je Track ein Schritt, wie mit
    // dem Zeiger. Erst nach dem letzten zieht die Seite weiter. Gehalten wird nur, wenn wirklich alles im Bild steht.
    const hold = $(".opera-hold");
    const section = $("#opera");
    const HEAD = 88; // dort steht die Überschrift unter der Leiste (wie beim Sprung über die Navigation)
    let held = false;
    let pace = 0; // Bildlauf je Track
    let top = 0;
    let turned = -1; // was der Bildlauf zuletzt aufgeschlagen hat (-1: nichts, die Sektion ist frei)
    const fitHold = () => {
      top = HEAD - parseFloat(getComputedStyle(section).paddingTop);
      const room = innerHeight - (el.player.offsetHeight ? el.player.offsetHeight + 20 : 0); // wie --player-h
      const fits = matchMedia("(min-width: 900px)").matches && top + section.offsetHeight <= room;
      pace = Math.min(170, Math.max(110, innerHeight * 0.16));
      if (fits) {
        hold.style.setProperty("--hold-top", `${top}px`);
        hold.style.setProperty("--hold-run", `${Math.round(pace * (tracks.length - 0.4))}px`);
      }
      if (fits !== held) hold.classList.toggle("is-held", (held = fits));
      turn();
    };
    const turn = () => {
      let i = -1;
      if (held) {
        const gone = top - hold.getBoundingClientRect().top; // so weit ist die gehaltene Strecke durchlaufen
        if (gone >= 0 && gone <= pace * (tracks.length - 0.4)) i = Math.min(tracks.length - 1, Math.floor(gone / pace));
      }
      if (i === turned) return;
      turned = i;
      if (i >= 0) {
        activate(i);
        colonnade.point(i);
      } else {
        if (loaded >= 0) activate(loaded); // wieder frei: die Tafel zeigt, was läuft
        colonnade.point(-1);
      }
    };
    let turning = 0;
    addEventListener("scroll", () => (turning ||= requestAnimationFrame(() => ((turning = 0), turn()))), { passive: true });
    addEventListener("resize", fitHold);
    new ResizeObserver(fitHold).observe(section);
    new ResizeObserver(fitHold).observe(el.player);
    fitHold();
    colonnade.count = tracks.length;
    colonnade.pick = (i) => request(i, null);
    colonnade.playing = () => (status === "ready" && playing ? loaded : -1);
    // „Hören“: startet das neueste Stück oder setzt das angehaltene fort. Läuft schon Musik, führt der Link zum Verzeichnis.
    for (const link of $$("[data-play]")) {
      link.addEventListener("click", (e) => {
        if (status === "ready" && playing) return;
        e.preventDefault();
        request(Math.max(loaded, 0), link);
      });
    }
    el.grant.addEventListener("click", () => {
      try {
        localStorage.setItem(KEY, "granted");
      } catch {
        // ohne Speicher gilt die Einwilligung nur für diesen Seitenaufruf
      }
      granted = true;
      boot(wanted === null ? 0 : wanted);
      el.pp.focus({ preventScroll: true });
    });
    el.dismiss.addEventListener("click", () => {
      el.player.hidden = true;
      wanted = null;
      if (trigger) trigger.focus({ preventScroll: true });
    });
    el.pp.addEventListener("click", () => status === "ready" && widget.toggle());
    el.next.addEventListener("click", () => status === "ready" && load((loaded + 1) % tracks.length));
    el.seek.addEventListener("input", () => {
      if (status !== "ready") {
        el.seek.value = position * 1000; // noch nichts zu suchen: Regler zurück an die bekannte Stelle
        return;
      }
      seeking = true;
      showProgress(el.seek.value / 1000);
      tip(el.seek.value / 1000);
    });
    /** Das Ziehen ist zu Ende: an die gewählte Stelle springen. Mehrfach aufrufen schadet nicht. */
    const commit = () => {
      if (!seeking) return;
      seeking = false;
      el.tip.hidden = true;
      position = el.seek.value / 1000; // bis zur nächsten Meldung des Players gilt die gewählte Stelle
      if (duration) widget.seekTo(position * duration);
    };
    // change bleibt aus, wenn jemand zieht und an der alten Stelle loslässt: deshalb beenden auch Loslassen und
    // Fokusverlust das Ziehen
    for (const type of ["change", "pointerup", "pointercancel", "blur"]) el.seek.addEventListener(type, commit);
    // Finger: manche Browser (iOS) verschieben einen Regler nur, wenn die Berührung auf seinem Griff beginnt, und der
    // ist hier unsichtbar. Deshalb setzt die Berührung die Stelle selbst.
    const touch = (e) => {
      if (e.pointerType !== "touch" || status !== "ready") return;
      const box = el.seek.getBoundingClientRect();
      el.seek.value = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * 1000;
      el.seek.dispatchEvent(new Event("input"));
    };
    el.seek.addEventListener("pointerdown", touch);
    el.seek.addEventListener("pointermove", (e) => seeking && touch(e));
    // Die Zeit unter dem Zeiger: ein Strich in der Wellenform und die Uhrzeit darüber
    const tip = (ratio) => {
      if (status !== "ready" || !duration) return;
      const width = el.seek.clientWidth;
      el.tip.textContent = clock(ratio * duration);
      el.tip.style.setProperty("--x", `${Math.min(width - 22, Math.max(22, ratio * width))}px`);
      el.tip.hidden = false;
    };
    el.seek.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || status !== "ready") return;
      const box = el.seek.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
      unda.point(ratio);
      tip(ratio);
    });
    el.seek.addEventListener("pointerleave", () => {
      unda.point(-1);
      if (!seeking) el.tip.hidden = true;
    });
    // Mit Takt: ein Licht läuft um das kleine Siegel, ein Punkt je Schlag (eine Runde sind vier Takte, die großen Punkte
    // stehen auf der Eins), und die Striche an der laufenden Stelle federn
    const lamps = $$(".seal-dot", el.pp);
    let lamp = null;
    music.onBeat((n) => {
      if (n % 2) return;
      if (lamp) lamp.classList.remove("on");
      lamp = lamps[(n / 2) % lamps.length];
      lamp.classList.add("on");
      unda.kick();
    });
    music.onState((on) => {
      if (on || !lamp) return;
      lamp.classList.remove("on");
      lamp = null;
    });
    // Unter Spannung weichen auch die Hälften des kleinen Siegels auseinander; am Einsatz schlagen sie zu, das Siegel
    // zuckt, und die Einladung zu folgen wird gelbgrün: nach einem Drop ist der beste Augenblick dafür
    music.onPhase((phase) => {
      el.player.classList.toggle("is-tense", phase === "build");
      if (phase !== "drop") return;
      el.pp.animate([{ scale: 1.16 }, { scale: 1 }], { duration: 480, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
      if (heard > 15000) el.sequi.classList.add("is-hot"); // der erste Einsatz nach dem Intro zählt noch nicht
    });
    // Sequere zeigt neben SoundCloud die Tafel des neuesten Stücks (dieselbe Bilddatei wie im Verzeichnis)
    const thumb = $("#via-cover");
    thumb.src = covers[0].src;
    thumb.hidden = false;
    el.revoke.hidden = !granted;
    el.revoke.addEventListener("click", () => {
      try {
        localStorage.removeItem(KEY);
      } catch {
        // nichts gespeichert, nichts zu löschen
      }
      location.reload(); // entfernt iframe und api.js vollständig
    });

    // Die Seite weiß, wie hoch die Leiste ist, und hält unten entsprechend Platz frei
    // (20 px mehr: so weit ragt das Siegel über die Leiste hinaus)
    new ResizeObserver(() => html.style.setProperty("--player-h", `${el.player.offsetHeight && el.player.offsetHeight + 20}px`)).observe(el.player);
  }

  // ---------- Hero: das Meer und das Siegel ----------
  function hero() {
    const stage = $(".hero-stage");
    const seal = $("#signum");
    const frame = seal.parentElement;
    const small = $$(".gradus-parvi .gradus", seal); // 24 kleine Punkte: das Lauflicht, eines je Achtel (drei Takte je Runde)
    const big = $(".gradus-magni", seal); // die neun großen blitzen auf jedem Schlag
    const all = $$(".gradus", seal);
    small.forEach((light, i) => light.style.setProperty("--i", i));
    frame.classList.add("lit");
    const KICK = { duration: 140, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };

    let lit = null;
    const dark = () => {
      for (const light of all) light.classList.remove("on");
      lit = null;
    };
    music.onState((on) => {
      frame.classList.toggle("beating", on);
      if (!on) dark();
    });
    let tense = false;
    let mute = 0; // bis dahin gehört das Siegel dem Drop, der gewöhnliche Schlag setzt aus
    // Unter Spannung (im Break, vor dem Drop) bleiben die Lichter an, bis der Ring bei der Entladung voll ist
    music.onTension((ratio) => all.forEach((light, i) => light.classList.toggle("on", i < Math.round(ratio * all.length))));
    music.onBeat((n) => {
      if (!tense) {
        if (lit) lit.classList.remove("on");
        lit = small[n % small.length];
        lit.classList.add("on");
      }
      if (n % 2 || performance.now() < mute) return;
      // Der Schlag: das Siegel zuckt, die großen Punkte leuchten – auf der Eins des Takts hell und lang, sonst kurz.
      // (Die Linie bekommt ihren Stoß von linea.js.)
      const one = n % 8 === 0;
      seal.animate([{ scale: 1.06 }, { scale: 1 }], KICK);
      if (!tense) big.animate([{ opacity: one ? 1 : 0.45 }, { opacity: 0 }], { duration: one ? 790 : 260, easing: "ease-out" });
    });

    // Das Siegel neigt sich dem Zeiger zu, wie eine Münze, die man in der Hand dreht
    if (!calm) {
      stage.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse" || still) return;
        seal.style.setProperty("--ry", `${((e.clientX / innerWidth - 0.5) * 12).toFixed(1)}deg`);
        seal.style.setProperty("--rx", `${((0.5 - e.clientY / innerHeight) * 9).toFixed(1)}deg`);
      });
      stage.addEventListener("pointerleave", () => {
        seal.style.removeProperty("--ry");
        seal.style.removeProperty("--rx");
      });
    }

    // Das Meer: ohne WebGL bleibt der Grund schlicht dunkel
    const canvas = $("#mare");
    const sea = mare(canvas, [$(".hero-copy"), $(".nomen-b")]);
    if (!sea) canvas.hidden = true;

    // Spannung und Entladung (Breaks laut Wellenform, eingetragener Drop): die Hälften weichen auseinander, das Meer
    // hält still, der Ring füllt sich; am Einsatz schlagen die Hälften zu, die Linien reißen aus, eine Woge rollt
    music.onPhase((phase) => {
      tense = phase === "build";
      frame.classList.toggle("tensa", tense);
      if (!tense) dark();
      if (phase !== "drop") return;
      mute = performance.now() + 800;
      seal.animate([{ scale: 1.14 }, { scale: 1 }], { duration: 790, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
      $(".sigillum-ring", seal).animate([{ filter: "brightness(2.6)" }, { filter: "brightness(1)" }], { duration: 480, easing: "ease-out" });
      if (sea) sea.ripple(0, 0.16, 1.6);
    });
    if (!sea) return;

    let raf = 0;
    let last = 0;
    let visible = false;
    let follow = 0; // bis dahin wandert die Schrift auf dem Meer: die ruhigen Zonen ziehen mit
    // Ist der Weg aus dem Hero an den Bildlauf gebunden (styles.css: tide, hold), vergeht das Meer dabei zum unteren
    // Rand der Bühne hin im Grund: zwischen 20 und 60 % einer Bildhöhe Bildlauf. So wandert keine harte Kante nach oben.
    const tied = CSS.supports("animation-timeline: view()") && matchMedia("(prefers-reduced-motion: no-preference)").matches;
    const veil = () => (tied ? Math.min(1, Math.max(0, (scrollY / innerHeight - 0.2) / 0.4)) : 0);
    // Die Leiste bekommt beim Scrollen ihren Grund (28 bis 45 %, styles.css: bar-in). Damit ihre Kante das helle Meer
    // nicht hart abschneidet, läuft es darunter in einem Saum von 48 px aus: Lage der Kante in der (gestreckten,
    // verschobenen) Zeichenfläche, -1 unten .. 1 oben.
    const BAR = 48;
    const lid = () => {
      if (!tied) return [2, 1, 0];
      const box = canvas.getBoundingClientRect();
      return [1 - (2 * (BAR - box.top)) / box.height, (2 * 48) / box.height, Math.min(1, Math.max(0, (scrollY / innerHeight - 0.28) / 0.17))];
    };
    const draw = (now) => {
      if (now < follow) sea.zones();
      sea.draw(Math.min(0.05, (now - last) / 1000), music.sample(now), veil(), lid());
      last = now;
      raf = requestAnimationFrame(draw);
    };
    const run = () => {
      const on = visible && !still && !document.hidden;
      if (on && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      } else if (!on && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    /** Größe, Raster und ruhige Zonen neu rechnen; steht die Bewegung, bleibt ein stilles Bild */
    const fit = () => {
      sea.resize(); // leert die Zeichenfläche, deshalb gleich neu zeichnen
      sea.draw(0, music.sample(performance.now()), veil(), lid());
    };
    canvas.addEventListener("animationend", fit); // erst nach dem Auftakt steht das Meer an seinem Platz
    new IntersectionObserver((entries) => {
      visible = entries.at(-1).isIntersecting;
      run();
    }).observe(canvas);
    new ResizeObserver(fit).observe(canvas);
    // Sprache und Player-Leiste verschieben die Schrift auf dem Meer: die ruhigen Zonen ziehen nach
    languageListeners.push(fit);
    // (während die Bühne der Leiste Platz macht, mit jedem Bild; danach einmal ganz)
    let refit = 0;
    new ResizeObserver(() => {
      follow = performance.now() + 1400;
      clearTimeout(refit);
      refit = setTimeout(fit, 1400);
    }).observe($("#player"));
    document.addEventListener("visibilitychange", run);
    stillListeners.push(run);
    // Steht die Bewegung, läuft keine Schleife: dann zieht der Schleier beim Scrollen mit einem stillen Bild nach
    let veiled = 0;
    if (tied) addEventListener("scroll", () => { if (!raf && visible) veiled ||= requestAnimationFrame(() => { veiled = 0; sea.draw(0, music.sample(performance.now()), veil(), lid()); }); }, { passive: true });
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault(); // der Browser hat den Grafikspeicher entzogen: Meer aus, der Grund bleibt dunkel
      visible = false;
      run();
      canvas.hidden = true;
    });
    // Jeder Schlag wirft eine Welle am Fuß der Linie, abwechselnd auf der goldenen und der silbernen Seite; der Zeiger auch
    music.onBeat((n) => n % 2 || sea.ripple(n % 4 ? 0.03 : -0.03, 0.16, 0.55));
    let lastDrop = 0;
    stage.addEventListener("pointermove", (e) => {
      if (still || e.timeStamp - lastDrop < 180) return;
      lastDrop = e.timeStamp;
      const box = canvas.getBoundingClientRect();
      sea.rippleAt(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2, 0.35);
    });
    // Auftakt, vierter Schlag: mit dem Meer steigt eine erste Welle
    if (html.classList.contains("anim") && !calm) setTimeout(() => still || sea.ripple(0, 0.16, 1.2), 1185);
  }

  // ---------- Der Schlag unter dem Hero: die Tafel des laufenden Stücks und sein Titel nicken mit ----------
  function pulse() {
    const KICK = { duration: 140, easing: "ease-out" };
    music.onBeat((n) => {
      if (n % 2) return;
      const plate = $(".opus-cover.is-active");
      if (plate) plate.animate([{ translate: "0 6px" }, { translate: "0 0" }], KICK);
      const row = $(".opus.is-playing .opus-title");
      if (row) row.animate([{ translate: "8px 0" }, { translate: "0 0" }], KICK);
    });
  }

  // ---------- Die Acid-Linien: jede .linea wird eine Saite. Die Striche unter den Links schwingen nur, wenn man
  //            ihre Zeile berührt (Zeiger, Finger, Tastatur); alle anderen auch zur Musik ----------
  function strings() {
    // Die Striche unter Spotify und Instagram schwingen nur auf Berührung; der unter SoundCloud auch zur Musik
    for (const el of $$(".linea")) acid.add(el, { amp: Number(el.dataset.amp) || 5, quiet: el.matches(".via:not(.via-prima) .via-linea") });
    stillListeners.push(() => still && acid.rest());
    for (const row of $$(".via")) {
      const line = $(".via-linea", row);
      const twang = () => acid.pluck(line, 9);
      row.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && twang());
      row.addEventListener("pointerdown", twang);
      row.addEventListener("focusin", twang);
    }
    // Die Saite unter SoundCloud schwingt einmal von selbst, wenn die Zeile ins Bild kommt
    const first = $(".via-prima");
    const once = new IntersectionObserver(
      (entries) => {
        if (!entries.at(-1).isIntersecting) return;
        once.disconnect();
        setTimeout(() => acid.pluck($(".via-linea", first), 9), 900); // nach dem Aufdecken der Zeile
      },
      { threshold: 0.6 },
    );
    once.observe(first);
  }

  // ---------- Strichfiguren: stehen still da, antworten dem Zeiger und tanzen, wenn Musik im Takt läuft ----------
  // Die Säulen stehen für die Stücke: opera() zeigt auf eine (point) und erfährt, wenn jemand eine anklickt (pick)
  // und welche hell ist (mark); active nennt den gerade gezeigten Track
  const colonnade = { point() {}, mark() {}, show() {}, pick() {}, playing: () => -1, active: () => 0, count: 1 };

  function figurae() {
    // Wie jede Figur tanzt. Punkte im 400×320-Raster der Figur; sie folgen deren Geometrie (figures/*.js).
    // every: Schritt in Achteln · stops: wohin der Zeiger bei jedem Schritt springt (null: bleibt) · idle: Runde ohne Takt
    // So viele Säulen wie Tracks (die Figur liest dieselbe Zahl aus data-columns); von vorn gesehen stehen sie in einer Reihe
    const N = colonnade.count;
    const COLUMNS = Array.from({ length: N }, (_, k) => [N > 1 ? 42.4 + (k * 315) / (N - 1) : 200, 130]);
    const DANCE = {
      // die Maschine läuft ihre acht Tasten von links nach rechts, eine je Achtel
      machina: { every: 1, stops: Array.from({ length: 8 }, (_, k) => [88 + k * 25.8, 109 + k * 13]) },
      // die Säulen schlagen auf den Vierteln: auf die Eins und die Drei das laufende Stück, dazwischen wandert der Pegel
      columnae: { every: 2, stop: (k) => COLUMNS[k % 2 ? ((k >> 1) * 3) % N : Math.max(0, colonnade.playing())] },
      // die Tafel klappt auf der Eins zu und springt auf der Zwei wieder auf
      tabula: { every: 2, stops: [[253, 229], [132, 150], null, null], idle: [[132, 150], [206, 178], null] },
    };

    // Ein Ton der Maschine: Sägezahn durch ein schmales Tiefpassfilter, das sich kurz öffnet – der Klang einer Acid-Bassline
    const NOTES = [55, 55, 65.4, 55, 82.4, 55, 49, 110]; // A1 A1 C2 A1 E2 A1 G1 A2
    let audio = null;
    function squelch(step) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context || !(step in NOTES)) return;
      audio ??= new Context();
      if (audio.state === "suspended") audio.resume();
      const t = audio.currentTime;
      const osc = new OscillatorNode(audio, { type: "sawtooth", frequency: NOTES[step] });
      const filter = new BiquadFilterNode(audio, { type: "lowpass", Q: 14 });
      filter.frequency.setValueAtTime(2400, t);
      filter.frequency.exponentialRampToValueAtTime(180, t + 0.22);
      const gain = new GainNode(audio, { gain: 0.0001 });
      gain.gain.exponentialRampToValueAtTime(0.16, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      osc.connect(filter).connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    }

    const items = [];
    for (const stage of $$("[data-figura]")) {
      const figure = FIGURAE[stage.dataset.figura];
      if (!figure) continue;
      stage.setAttribute("data-hairline", figure.name);
      const svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, stage);
      // read: hierhin schreibt die Figur, was unter dem Zeiger liegt („col 3“, „step 05“). Die Seite zeigt es nicht an,
      // liest daraus aber, welche Säule oder Taste gedrückt wurde.
      const read = { textContent: "" };
      const api = figure.mount({ stage, svg, read }, figure.range[1]);
      stage.parentElement.classList.add("is-on");
      const item = { name: figure.name, stage, read, api, dance: DANCE[figure.name] || { every: 2, stops: (figure.tour || HL.LAP).filter(Boolean) }, tour: figure.tour || HL.LAP, lap: null, hand: false, held: false, seen: false, release: 0 };
      // Eine echte Hand hat Vorrang vor dem Takt (die Schläge senden nachgemachte Zeigerbewegungen, isTrusted = false)
      const take = (e) => {
        if (!e.isTrusted) return;
        clearTimeout(item.release);
        item.hand = true;
      };
      stage.addEventListener("pointermove", take);
      stage.addEventListener("pointerdown", take);
      stage.addEventListener("pointerleave", (e) => {
        if (!e.isTrusted) return;
        // Finger: die Figur hält die Antwort noch 1,4 s, erst danach übernimmt wieder der Takt
        item.release = setTimeout(() => (item.hand = false), e.pointerType === "mouse" ? 0 : 1500);
      });
      new IntersectionObserver((entries) => (item.seen = entries.at(-1).isIntersecting)).observe(stage);
      items.push(item);
    }
    /** „step 05“ → 4, „col 3“ → 2, „rest“ → NaN */
    const number = (item) => {
      const digits = /\d+/.exec(item.read.textContent);
      return digits ? digits[0] - 1 : NaN;
    };
    const machine = items.find((item) => item.name === "machina");
    // click statt pointerdown: ein Wisch, der auf der Maschine beginnt, soll scrollen und nicht tönen
    if (machine) machine.stage.addEventListener("click", () => squelch(number(machine)));
    const columns = items.find((item) => item.name === "columnae");
    if (columns) columns.stage.addEventListener("click", () => Number.isNaN(number(columns)) || colonnade.pick(number(columns)));
    if (!items.length) return;

    const point = ({ stage }, type, at) => {
      const box = stage.getBoundingClientRect();
      const where = at ? { clientX: box.left + (at[0] / 400) * box.width, clientY: box.top + (at[1] / 320) * box.height } : {};
      stage.dispatchEvent(new PointerEvent(type, { pointerType: "mouse", ...where }));
    };
    // Zeigt jemand auf ein Stück im Verzeichnis, hebt sich seine Säule (-1: keine mehr)
    // (held: solange hält die Säule diese Stellung, auch gegen den Takt)
    if (columns) {
      colonnade.point = (track) => {
        columns.held = track >= 0;
        if (!columns.hand) point(columns, columns.held ? "pointermove" : "pointerleave", COLUMNS[track]);
      };
      // In Ruhe stehen alle in voller Höhe; hell ist die Säule des gewählten Tracks
      colonnade.mark = (track) => columns.api.mark(track);
      colonnade.mark(colonnade.active());
      // Zeigt jemand mit der Maus auf eine Säule, kommt ihr Track auf die Tafel und seine Zeile tritt hervor
      // (die Säule unter dem Zeiger ergibt sich aus seiner Lage im 400er-Raster der Figur)
      const under = (e) => {
        const box = columns.stage.getBoundingClientRect();
        const x = ((e.clientX - box.left) / box.width) * 400;
        return N > 1 ? Math.min(N - 1, Math.max(0, Math.round(((x - 42.4) / 315) * (N - 1)))) : 0;
      };
      columns.stage.addEventListener("pointermove", (e) => e.isTrusted && e.pointerType === "mouse" && colonnade.show(under(e)));
      columns.stage.addEventListener("pointerleave", (e) => e.isTrusted && e.pointerType === "mouse" && colonnade.show(-1));
    }
    if (calm) return;

    // Ohne Takt geht ein unsichtbarer Zeiger gemächlich seine Runde (macht einer echten Hand Platz und ruht außer Sicht).
    // Die Säulen tun das nur, solange Musik läuft: sonst stehen sie still und tragen die Tafel.
    let beating = false;
    let live = false;
    const laps = () => {
      for (const item of items) {
        const want = !beating && !still && (item !== columns || live);
        if (want && !item.lap) item.lap = HL.tour(item.stage, item.dance.idle || item.tour);
        else if (!want && item.lap) {
          item.lap.stop();
          item.lap = null;
          if (!item.hand && !item.held) point(item, "pointerleave");
        }
      }
    };
    music.onPlay((on) => {
      live = on;
      laps();
    });
    music.onState((on) => {
      beating = on;
      laps();
      if (!on) for (const item of items) item.hand || point(item, "pointerleave");
    });
    stillListeners.push(laps);
    // Mit Takt springt der Zeiger im Schritt der Figur zur nächsten Station
    music.onBeat((n) => {
      for (const item of items) {
        const { every, stops, stop } = item.dance;
        if (n % every || !item.seen || item.hand || item.held) continue;
        const k = n / every;
        const at = stop ? stop(k) : stops[k % stops.length];
        if (at) point(item, "pointermove", at);
      }
    });
    laps();
  }

  // ---------- Kopieren: Adresse und Kurztext ----------
  function copying() {
    const live = $("#copy-live");
    for (const button of $$("[data-copy]")) {
      let reset = 0;
      button.addEventListener("click", async () => {
        const source = document.getElementById(button.dataset.copy);
        let message = button.getAttribute(lang() === "en" ? "data-en-done" : "data-done");
        try {
          await navigator.clipboard.writeText(source.textContent.trim());
        } catch {
          // Zwischenablage gesperrt: Text markieren, damit Kopieren von Hand ein Griff ist
          getSelection().selectAllChildren(source);
          message = t("marked");
        }
        button.textContent = live.textContent = message;
        clearTimeout(reset);
        reset = setTimeout(() => {
          button.textContent = button.dataset[lang()];
          live.textContent = "";
        }, 1600);
      });
    }
  }

  // ---------- Datenschutz-Link in der Player-Leiste öffnet das zugehörige <details> ----------
  function legal() {
    const open = (hash) => {
      const target = document.getElementById(hash.slice(1));
      if (target instanceof HTMLDetailsElement) target.open = true;
    };
    for (const link of $$("[data-open]")) link.addEventListener("click", () => open(link.hash));
    open(location.hash);
  }

  // ---------- Kopfzeile: zeigt, in welcher Sektion man ist und wie weit auf der Seite ----------
  function nav() {
    const links = new Map($$(".bar-nav a").map((a) => [a.hash.slice(1), a]));
    // die Sektion, die gerade die Bildmitte deckt. Der Kontaktblock ist flach: auf hohen Bildschirmen liegt die
    // Messlinie schon im Fuß der Seite, deshalb zählt der Fuß zu „Kontakt“.
    const owner = new Map([...links].map(([id, link]) => [document.getElementById(id), link]));
    const foot = $("footer");
    if (foot && links.has("kontakt")) owner.set(foot, links.get("kontakt"));
    const inside = new Set();
    let current = null;
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) inside[entry.isIntersecting ? "add" : "delete"](entry.target);
        const link = inside.size ? owner.get([...inside].at(-1)) : null;
        if (link === current) return;
        current?.removeAttribute("aria-current");
        current = link;
        if (!link) return;
        link.setAttribute("aria-current", "location");
        // Telefon: die Linkzeile lässt sich seitlich schieben; der Link der Sektion rückt in ihre Mitte
        const row = link.parentElement;
        if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2, behavior: still ? "auto" : "smooth" });
      },
      { rootMargin: "-45% 0px -55% 0px" },
    );
    for (const el of owner.keys()) spy.observe(el);

    // Die Linie in der Unterkante der Leiste reicht so weit, wie man die Seite hinuntergescrollt hat
    const line = $(".bar-linea");
    let queued = 0;
    const follow = () => {
      queued = 0;
      const max = html.scrollHeight - innerHeight;
      acid.extent(line, max > 0 ? scrollY / max : 0);
    };
    addEventListener("scroll", () => (queued ||= requestAnimationFrame(follow)), { passive: true });
    addEventListener("resize", () => (queued ||= requestAnimationFrame(follow)));
    follow();
  }

  // Jeder Teil für sich: ein Fehler in einem lässt die anderen laufen
  for (const part of [reveal, language, motion, strings, opera, hero, pulse, figurae, copying, legal, nav]) {
    try {
      part();
    } catch (error) {
      // Ohne das Einblenden bliebe Inhalt unsichtbar: dann lieber ganz ohne Bewegung
      if (part === reveal) html.classList.remove("anim");
      console.error(error);
    }
  }
})();
