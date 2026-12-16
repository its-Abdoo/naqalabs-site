/*
 * naqalabs.com interactions: the options sheet, the sliding navigation pill, light and tilt on glass,
 * the wordmark cut, copying addresses, the language tip, the CutFlow split demo and the Pro confetti.
 * No trackers and no network requests. Preferences stay in this browser.
 */
{
  const d = document.documentElement;
  const body = document.body;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const keep = (area) => ({
    get(k) {
      try {
        return window[area].getItem(k);
      } catch (e) {
        return null;
      }
    },
    set(k, v) {
      try {
        window[area].setItem(k, v);
      } catch (e) {}
    },
  });
  const local = keep("localStorage");
  const session = keep("sessionStorage");
  const media = (q) => {
    try {
      return matchMedia(q);
    } catch (e) {
      return { matches: false, addEventListener() {} };
    }
  };
  const finePointer = media("(hover: hover) and (pointer: fine)");
  const phone = media("(max-width: 860px)");
  const still = () => d.dataset.motion === "reduce";
  const rtl = d.dir === "rtl";
  const buzz = (pattern) => {
    if (still() || !navigator.vibrate) return;
    try {
      navigator.vibrate(pattern);
    } catch (e) {}
  };

  /* ---------- Toast ---------- */

  const toastEl = $(".toast");
  let toastTimer = 0;
  const toast = (text, action, lang) => {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    const span = document.createElement("span");
    span.textContent = text;
    toastEl.replaceChildren(span);
    if (action) toastEl.append(action);
    toastEl.lang = lang || d.lang;
    toastEl.dir = (lang || d.lang) === "ar" ? "rtl" : "ltr";
    toastEl.classList.add("show");
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), action ? 9000 : 2400);
  };

  /* ---------- Preferences: motion and transparency ---------- */

  const prefs = {
    motion: { key: "naqa.motion", on: "full", off: "reduce" },
    glass: { key: "naqa.glass", on: "solid", off: "glass" },
  };
  const switches = $$("[data-pref]");
  const syncSwitches = () =>
    switches.forEach((sw) => {
      const p = prefs[sw.dataset.pref];
      sw.setAttribute("aria-checked", String(d.dataset[sw.dataset.pref] === p.on));
    });
  switches.forEach((sw) =>
    sw.addEventListener("click", () => {
      const name = sw.dataset.pref;
      const p = prefs[name];
      const value = d.dataset[name] === p.on ? p.off : p.on;
      d.dataset[name] = value;
      local.set(p.key, value);
      syncSwitches();
      buzz(8);
    }),
  );
  syncSwitches();
  $$("[data-lang]").forEach((a) => a.addEventListener("click", () => local.set("naqa.lang", a.dataset.lang)));

  /* ---------- Options: a bottom sheet on phones, a floating panel on wide screens ---------- */

  const wrap = $("#options");
  const sheet = wrap && $(".sheet", wrap);
  const openers = $$("[data-open-options]");
  let opener = null;
  let hideTimer = 0;
  const focusables = () =>
    $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', sheet).filter((el) => el.getClientRects().length);

  const openOptions = (from) => {
    clearTimeout(hideTimer);
    opener = from;
    wrap.hidden = false;
    sheet.style.translate = "";
    void sheet.offsetWidth;
    wrap.classList.add("open");
    // The sheet has its own language switch: a tip about the other language would only sit under it.
    if (toastEl) { clearTimeout(toastTimer); toastEl.classList.remove("show"); }
    openers.forEach((b) => b.setAttribute("aria-expanded", "true"));
    if (phone.matches) body.style.overflow = "hidden";
    sheet.focus({ preventScroll: true });
    buzz(10);
  };
  const closeOptions = () => {
    if (!wrap.classList.contains("open")) return;
    wrap.classList.remove("open");
    sheet.style.translate = "";
    openers.forEach((b) => b.setAttribute("aria-expanded", "false"));
    body.style.overflow = "";
    hideTimer = setTimeout(() => (wrap.hidden = true), still() ? 0 : 440);
    if (opener) opener.focus({ preventScroll: true });
  };

  if (wrap && sheet) {
    openers.forEach((b) => b.addEventListener("click", () => (wrap.classList.contains("open") ? closeOptions() : openOptions(b))));
    $$("[data-close]", wrap).forEach((b) => b.addEventListener("click", closeOptions));
    wrap.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeOptions();
      } else if (e.key === "Tab") {
        const f = focusables();
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    // Drag the sheet down to close it, as on the phone.
    let startY = 0;
    let dy = 0;
    let t0 = 0;
    let dragging = false;
    const down = (e) => {
      if (!phone.matches || e.target.closest("button, a")) return;
      dragging = true;
      startY = e.clientY;
      dy = 0;
      t0 = performance.now();
      sheet.style.transition = "none";
      e.currentTarget.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      if (!dragging) return;
      dy = Math.max(0, e.clientY - startY);
      sheet.style.translate = `0 ${dy}px`;
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      sheet.style.transition = "";
      const speed = dy / Math.max(1, performance.now() - t0);
      if (dy > 110 || speed > 0.6) closeOptions();
      else sheet.style.translate = "";
    };
    [$(".handle", wrap), $(".sheet-head", wrap)].forEach((el) => {
      if (!el) return;
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    });
  }

  /* ---------- The pill that slides under the current page ---------- */

  const shown = {};
  const place = (bar, name, rect, animate) => {
    const pill = $(".pill", bar);
    if (!pill || !rect) return;
    if (!animate || still()) pill.style.transition = "none";
    pill.style.width = rect.w + "px";
    pill.style.height = rect.h + "px";
    pill.style.translate = `${rect.x}px ${rect.y}px`;
    pill.classList.add("on");
    shown[name] = rect;
    if (!animate || still()) {
      void pill.offsetWidth;
      pill.style.transition = "";
    }
  };
  const box = (el) => el && { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
  let carried = null;
  try {
    carried = JSON.parse(session.get("naqa.pill") || "null");
  } catch (e) {}
  session.set("naqa.pill", "null");
  const bars = $$(".links, .tabbar").map((bar) => ({ bar, name: bar.classList.contains("tabbar") ? "tab" : "top" }));
  const settle = (animate) =>
    bars.forEach(({ bar, name }) => {
      const current = $('[aria-current="page"]', bar);
      if (current && bar.offsetParent !== null) place(bar, name, box(current), animate);
    });
  bars.forEach(({ bar, name }) => {
    const current = $('[aria-current="page"]', bar);
    if (current && carried && carried.bar === name && !still()) {
      place(bar, name, carried, false);
      requestAnimationFrame(() => requestAnimationFrame(() => place(bar, name, box(current), true)));
    } else if (current) {
      place(bar, name, box(current), false);
    }
    $$("a", bar).forEach((link) => {
      link.addEventListener("click", () => {
        if (shown[name]) session.set("naqa.pill", JSON.stringify({ bar: name, ...shown[name] }));
        buzz(6);
      });
      if (name === "top") link.addEventListener("pointerenter", () => finePointer.matches && place(bar, name, box(link), true));
    });
    if (name === "top")
      bar.addEventListener("pointerleave", () => {
        const pill = $(".pill", bar);
        if (current) place(bar, name, box(current), true);
        else if (pill) pill.classList.remove("on");
      });
  });
  let resizeFrame = 0;
  addEventListener("resize", () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => settle(false));
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => settle(false));

  /* ---------- Light that follows the pointer, and a gentle tilt ---------- */

  $$(".lit").forEach((el) => {
    const tilt = el.classList.contains("tilt");
    let frame = 0;
    const light = (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        el.style.setProperty("--lit", "1");
        if (tilt && e.pointerType === "mouse" && finePointer.matches && !still()) {
          el.style.setProperty("--rx", ((0.5 - y) * 6).toFixed(2) + "deg");
          el.style.setProperty("--ry", ((x - 0.5) * 8).toFixed(2) + "deg");
        }
      });
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      el.style.setProperty("--lit", "0");
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    };
    el.addEventListener("pointermove", light);
    el.addEventListener("pointerdown", light);
    el.addEventListener("pointerleave", reset);
    el.addEventListener("pointercancel", reset);
    el.addEventListener("pointerup", (e) => e.pointerType !== "mouse" && setTimeout(reset, 500));
  });

  /* ---------- Buttons lean toward the pointer ---------- */

  $$(".magnet").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || still()) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--tx", ((e.clientX - r.left - r.width / 2) * 0.16).toFixed(1) + "px");
      el.style.setProperty("--ty", ((e.clientY - r.top - r.height / 2) * 0.26).toFixed(1) + "px");
    });
    el.addEventListener("pointerleave", () => {
      el.style.removeProperty("--tx");
      el.style.removeProperty("--ty");
    });
  });

  /* ---------- A soft glow follows the mouse across the page ---------- */

  const glow = $(".aurora b");
  if (glow) {
    let gx = 0;
    let gy = 0;
    let glowFrame = 0;
    addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse" || still()) return;
        gx = e.clientX;
        gy = e.clientY;
        if (!glowFrame)
          glowFrame = requestAnimationFrame(() => {
            glowFrame = 0;
            glow.style.translate = `${gx}px ${gy}px`;
            glow.style.opacity = "1";
          });
      },
      { passive: true },
    );
    document.addEventListener("pointerleave", () => (glow.style.opacity = "0"));
  }

  /* ---------- The wordmark: a tap replays the cut ---------- */

  const snip = (wm) => {
    wm.classList.remove("snip");
    void wm.offsetWidth;
    wm.classList.add("snip");
  };
  $$(".wm").forEach((wm) => {
    if (wm.closest(".phone, .pane-stage")) return;
    wm.addEventListener("click", () => {
      snip(wm);
      buzz(12);
    });
    wm.addEventListener("animationend", (e) => {
      if (e.animationName === "flash" || e.animationName === "hop") wm.classList.remove("snip");
    });
  });

  /* ---------- Copy an address ---------- */

  const copyText = (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => true, () => legacyCopy(text));
    } catch (e) {}
    return Promise.resolve(legacyCopy(text));
  };
  const legacyCopy = (text) => {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.className = "sr-only";
      body.append(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  };
  $$("[data-copy]").forEach((b) =>
    b.addEventListener("click", () => {
      copyText(b.dataset.copy).then((ok) => {
        toast(ok ? body.dataset.copied : b.dataset.copy);
        if (!ok) return;
        buzz(10);
        b.classList.add("done");
        setTimeout(() => b.classList.remove("done"), 1600);
      });
    }),
  );

  /* ---------- A one-time tip when the browser prefers the other language ---------- */

  {
    const other = body.dataset.otherLang;
    const wanted = ((navigator.languages && navigator.languages[0]) || navigator.language || "").toLowerCase();
    if (other && wanted.startsWith(other) && !local.get("naqa.langHint") && !local.get("naqa.lang")) {
      setTimeout(() => {
        const go = document.createElement("a");
        go.className = "btn small";
        go.href = body.dataset.otherHref;
        go.textContent = body.dataset.hintGo;
        go.addEventListener("click", () => local.set("naqa.lang", other));
        toast(body.dataset.hint, go, other);
        local.set("naqa.langHint", "1");
      }, 1400);
    }
  }

  /* ---------- Documents: the section in view lights up in the contents row ---------- */

  const toc = $(".toc");
  if (toc && "IntersectionObserver" in window) {
    const links = $$("a", toc);
    const row = $(".toc-row", toc) || toc;
    const byId = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
    const spy = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          const link = en.isIntersecting && byId.get(en.target.id);
          if (!link) return;
          links.forEach((a) => a.removeAttribute("aria-current"));
          link.setAttribute("aria-current", "true");
          const r = link.getBoundingClientRect();
          const c = row.getBoundingClientRect();
          row.scrollBy({ left: r.left + r.width / 2 - (c.left + c.width / 2), behavior: still() ? "auto" : "smooth" });
        }),
      { rootMargin: "-35% 0px -60% 0px" },
    );
    byId.forEach((_, id) => {
      const section = document.getElementById(id);
      if (section) spy.observe(section);
    });
  }

  /* ---------- Confetti: the Pro celebration, as in the app ---------- */

  const confetti = (x, y, gold) => {
    if (still()) return;
    const canvas = document.createElement("canvas");
    canvas.className = "confetti";
    canvas.setAttribute("aria-hidden", "true");
    body.append(canvas);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const W = innerWidth;
    const H = innerHeight;
    canvas.width = W * ratio;
    canvas.height = H * ratio;
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    const colors = gold
      ? ["#ffd66e", "#ffb45c", "#ff8a7a", "#ff7eb3", "#e3a2ff", "#fff3d6"]
      : ["#46d3ff", "#9b7bff", "#b4f1ff", "#ffffff", "#5be3a5"];
    const parts = Array.from({ length: 150 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 420 + Math.random() * 760;
      return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 380,
        w: 6 + Math.random() * 7,
        h: 3 + Math.random() * 5,
        r: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 14,
        c: colors[(Math.random() * colors.length) | 0],
        life: 2.1 + Math.random() * 0.9,
      };
    });
    let last = performance.now();
    let t = 0;
    const step = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      t += dt;
      ctx.clearRect(0, 0, W, H);
      let alive = 0;
      for (const p of parts) {
        if (t > p.life) continue;
        alive++;
        p.vx -= p.vx * 2.4 * dt;
        p.vy -= p.vy * 2.4 * dt;
        p.vy += 1300 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += p.vr * dt;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (p.life - t) / 0.5);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.scale(1, Math.cos(p.r * 1.7));
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive) requestAnimationFrame(step);
      else canvas.remove();
    };
    requestAnimationFrame(step);
  };
  const pro = $("#pro-card");
  if (pro)
    pro.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      confetti(e.clientX, e.clientY, true);
      const wm = $(".wm", pro);
      if (wm && !e.target.closest(".wm")) snip(wm);
      buzz([12, 40, 18]);
    });

  /* ---------- The CutFlow split demo ---------- */

  const demo = $("#split-demo");
  if (demo) {
    const track = $("#track", demo);
    const blade = $(".blade", demo);
    const plats = $$(".plat", demo);
    const modes = $$("[data-mode]", demo);
    const customRow = $("#custom-row", demo);
    const customSec = $("#custom-sec", demo);
    const customOut = $("#custom-out", demo);
    const videoLen = $("#video-len", demo);
    const videoOut = $("#video-out", demo);
    const endTime = $("#end-time", demo);
    const countEl = $("#count", demo);
    const wordEl = $("#count-word", demo);
    const detailEl = $("#detail", demo);
    const hintEl = $("#mode-hint", demo);
    const live = $("#demo-live", demo);
    const unit = demo.dataset.unit;
    const words = JSON.parse(demo.dataset.words);
    const plural = (() => {
      try {
        return new Intl.PluralRules(d.lang);
      } catch (e) {
        return { select: (n) => (n === 1 ? "one" : "other") };
      }
    })();
    const say = (template, values) => template.replace(/\{(\w+)\}/g, (_, k) => values[k]);
    const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
    const num = (n) => (Math.round(n * 10) / 10).toLocaleString("en");
    let platform = plats.find((p) => p.getAttribute("aria-checked") === "true");
    let mode = "precise";
    let timers = [];

    // Precise: every clip exactly the target, the last holds the rest.
    // Fast: each cut lands on the last keyframe at or before the target (about every 2 s here),
    // so clips run a little short and vary, as with -c copy.
    const plan = (total, target) => {
      const cuts = [0];
      if (mode === "precise") {
        for (let at = target; at < total; at += target) cuts.push(at);
      } else {
        const keyframe = (i) => (i === 0 ? 0 : i * 2 + (((i * 9301 + 49297) % 233280) / 233280) * 0.8 - 0.4);
        let cursor = 0;
        while (total - cursor > target) {
          const goal = cursor + target;
          let i = Math.floor(goal / 2) + 1;
          while (keyframe(i) > goal) i--;
          const at = keyframe(i);
          if (at <= cursor) break;
          cuts.push(at);
          cursor = at;
        }
      }
      cuts.push(total);
      return cuts.slice(1).map((end, i) => end - cuts[i]);
    };

    const render = (animate) => {
      timers.forEach(clearTimeout);
      timers = [];
      const target = platform.dataset.sec === "custom" ? +customSec.value : +platform.dataset.sec;
      const total = +videoLen.value;
      const clips = plan(total, target);
      const n = clips.length;

      videoOut.textContent = clock(total);
      endTime.textContent = clock(total);
      customOut.textContent = `${target} ${unit}`;
      countEl.textContent = n.toLocaleString("en");
      wordEl.textContent = words[plural.select(n)] || words.other;
      const last = clips[n - 1];
      const rest = clips.slice(0, -1);
      let detail;
      if (n === 1) detail = demo.dataset.single;
      else if (mode === "precise") detail = last === target ? say(demo.dataset.even, { s: target }) : say(demo.dataset.precise, { s: target, last: num(last) });
      else detail = say(demo.dataset.fast, { min: num(Math.min(...rest)), max: num(Math.max(...rest)), last: num(last) });
      detailEl.textContent = detail;

      const gap = n <= 16 ? 6 : n <= 40 ? 3 : 1;
      track.style.setProperty("--gap", gap + "px");
      const width = track.clientWidth || 600;
      const nodes = clips.map((len, i) => {
        const clip = document.createElement("div");
        clip.className = "clip" + (i === n - 1 && n > 1 ? " last" : "");
        clip.style.flexGrow = String(len);
        const label = document.createElement("span");
        label.dir = rtl ? "rtl" : "ltr";
        label.textContent = (mode === "fast" && i < n - 1 ? `≈${Math.round(len)}` : num(len)) + " " + unit;
        clip.append(label);
        if ((width * len) / total < 56) clip.classList.add("tiny");
        return clip;
      });
      track.replaceChildren(...nodes);

      if (!animate || still()) {
        nodes.slice(0, -1).forEach((c) => c.classList.add("cut"));
        blade.classList.remove("run");
        return;
      }
      const duration = Math.min(1500, 380 + n * 70);
      blade.classList.remove("run");
      blade.style.transition = "none";
      blade.style.left = "0px";
      void blade.offsetWidth;
      blade.style.transition = "";
      blade.style.setProperty("--sweep", duration + "ms");
      blade.classList.add("run");
      blade.style.left = width + "px";
      let at = 0;
      clips.slice(0, -1).forEach((len, i) => {
        at += len;
        timers.push(
          setTimeout(() => {
            nodes[i].classList.add("cut");
            if (n <= 16) buzz(4);
          }, (duration * at) / total),
        );
      });
      timers.push(setTimeout(() => blade.classList.remove("run"), duration + 60));
    };

    const announce = () => {
      if (live) live.textContent = `${countEl.textContent} ${wordEl.textContent}. ${detailEl.textContent}`;
    };

    const choose = (group, chosen) =>
      group.forEach((el) => {
        const on = el === chosen;
        el.setAttribute("aria-checked", String(on));
        el.tabIndex = on ? 0 : -1;
      });
    const arrows = (group, pick) => (e) => {
      const keys = rtl ? { ArrowLeft: 1, ArrowRight: -1 } : { ArrowLeft: -1, ArrowRight: 1 };
      const step = keys[e.key] || (e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0);
      if (!step) return;
      e.preventDefault();
      const i = group.indexOf(e.currentTarget);
      const next = group[(i + step + group.length) % group.length];
      next.focus();
      pick(next);
    };

    const pickPlatform = (p) => {
      platform = p;
      choose(plats, p);
      customRow.hidden = p.dataset.sec !== "custom";
      render(true);
      announce();
      buzz(8);
    };
    const pickMode = (m) => {
      mode = m.dataset.mode;
      choose(modes, m);
      hintEl.textContent = m.dataset.hint;
      render(true);
      announce();
      buzz(8);
    };
    choose(plats, platform);
    choose(
      modes,
      modes.find((m) => m.getAttribute("aria-checked") === "true"),
    );
    plats.forEach((p) => {
      p.addEventListener("click", () => pickPlatform(p));
      p.addEventListener("keydown", arrows(plats, pickPlatform));
    });
    modes.forEach((m) => {
      m.addEventListener("click", () => pickMode(m));
      m.addEventListener("keydown", arrows(modes, pickMode));
    });
    [videoLen, customSec].forEach((input) => {
      input.addEventListener("input", () => render(false));
      input.addEventListener("change", () => {
        render(true);
        announce();
      });
    });
    addEventListener("resize", () => render(false));

    // Cut once when the demo first comes into view.
    render(false);
    let played = false;
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          if (played || !entries.some((en) => en.isIntersecting)) return;
          played = true;
          io.disconnect();
          render(true);
        },
        { threshold: 0.45 },
      );
      io.observe(track);
    }
  }
}
