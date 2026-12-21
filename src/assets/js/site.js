/*
 * naqalabs.com interactions: the options sheet, the sliding navigation pill, light and tilt on glass,
 * the wordmark cut, copying addresses, the language tip, the NaqaCut split demo, the Pro card's falling foil
 * and the water loop behind the name on the About page.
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
    if (wm.closest(".phone, .pane-stage, #pro-card")) return;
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

  /* ---------- The Naqa Labs signature on the logo ---------- */

  /*
   * Full play once per visit (the first page you open), then every 20 seconds a lighter pass: only the
   * white beam runs along the cut, so the name never moves while people read. Hovering the logo
   * replays the beam. Paused when the tab is hidden; still when motion is off.
   */
  const logos = $$(".topbar .logo, .mobile-top .logo");
  const letters = (logo) => {
    if (!logo.dataset.sig) {
      logo.dataset.sig = "1";
      const wrap = (node) => {
        const frag = document.createDocumentFragment();
        for (const ch of node.textContent) {
          const span = document.createElement("span");
          span.className = "sig";
          span.setAttribute("aria-hidden", "true");
          span.textContent = ch;
          frag.append(span);
        }
        node.replaceWith(frag);
      };
      // Every letter becomes a direct child of the logo, so the logo's one gradient paints through all of them.
      const b = $("b", logo);
      if (b) b.replaceWith(...b.childNodes);
      [...logo.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).forEach(wrap);
    }
    const cut = $(".cut", logo);
    const all = $$(".sig", logo);
    if (!logo.dataset.measured && all.length) {
      logo.dataset.measured = "1";
      const x0 = all[0].offsetLeft;
      const width = all[all.length - 1].offsetLeft + all[all.length - 1].offsetWidth - x0;
      logo.style.setProperty("--lw", width * 3 + "px");
      all.forEach((el) => el.style.setProperty("--x", el.offsetLeft - x0 + "px"));
    }
    const at = all.indexOf(all.find((el) => cut.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
    return { cut, before: all.slice(0, at), after: all.slice(at) };
  };
  const beam = (logo) => {
    const cut = $(".cut", logo);
    if (!cut) return;
    cut.classList.remove("beam");
    void cut.offsetWidth;
    cut.classList.add("beam");
  };
  const signature = (logo) => {
    const { cut, before, after } = letters(logo);
    if (!cut.animate) return beam(logo);
    const fly = (el, from, delay) =>
      el.animate(
        [
          { transform: `translateX(${from}px)`, opacity: 0, filter: "blur(3px)" },
          { transform: "translateX(0)", opacity: 1, filter: "blur(0)", offset: 0.82 },
          { transform: `translateX(${from > 0 ? -2 : 2}px)`, offset: 0.9 },
          { transform: "translateX(0)" },
        ],
        { duration: 520, delay, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)", fill: "backwards" },
      );
    // Latin, so always left to right: "Naqa" from the left, "Labs" from the right, the nearest letters first.
    [...before].reverse().forEach((el, i) => fly(el, -46 - i * 6, i * 70));
    after.forEach((el, i) => fly(el, 46 + i * 6, i * 70));
    cut.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: 560, fill: "backwards" });
    setTimeout(() => beam(logo), 470);
  };
  const measureAll = () =>
    logos.forEach((logo) => {
      delete logo.dataset.measured;
      letters(logo);
    });
  measureAll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureAll);
  addEventListener("resize", measureAll);
  if (logos.length && !still()) {
    // Full signature when the site opens and every 60 seconds; in between, the beam alone every 20
    // seconds. The full play replaces the beam at the minute, so nothing flashes twice in a row.
    let lastFull = 0;
    const full = () => {
      lastFull = Date.now();
      logos.forEach((logo) => signature(logo));
    };
    setTimeout(() => !still() && full(), 350);
    logos.forEach((logo) => logo.addEventListener("mouseenter", () => !still() && beam(logo)));
    let ticks = 0;
    setInterval(() => {
      if (document.hidden || still()) return;
      ticks++;
      if (ticks % 3 === 0) full();
      else logos.forEach(beam);
    }, 20000);
    // Back on the tab after more than a minute away: play it now rather than wait.
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !still() && Date.now() - lastFull > 60000) {
        ticks = 0;
        full();
      }
    });
  }


  /* ---------- The NaqaCut panorama: cut into five stories, then rejoined (6.4 s loop) ---------- */

  $$("[data-split-motion]").forEach((canvas) => {
    if (!window.NaqaCut) return;
    const motion = NaqaCut.scene(canvas, { gold: canvas.dataset.gold === "true" });
    const STILL = 4.82;
    let frame = 0;
    let seen = false;
    let clock = 0;
    let last = 0;
    const size = () => {
      const w = Math.min(1920, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 3)));
      if (w && canvas.width !== w) {
        canvas.width = w;
        canvas.height = Math.round((w * 3) / 8);
      }
    };
    const paint = (t) => {
      size();
      motion.draw(t);
    };
    const tick = (now) => {
      if (last) clock += Math.min(0.1, (now - last) / 1000);
      last = now;
      paint(clock);
      frame = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      if (still()) return paint(STILL);
      if (seen && !document.hidden) frame = requestAnimationFrame(tick);
    };
    paint(still() ? STILL : 0);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        seen = entries.some((en) => en.isIntersecting);
        run();
      }).observe(canvas);
    } else {
      seen = true;
      run();
    }
    document.addEventListener("visibilitychange", run);
    new MutationObserver(run).observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    addEventListener("resize", () => frame || paint(still() ? STILL : clock));
  });

  /* ---------- The «نقاء» card: a short loop of pure water behind the name ----------
   * The card shows the loop's first frame by itself (site.css). The video is added only when the
   * card comes near the screen, and never with motion off or the browser's data saver on. It plays
   * only while the card is in view and the tab is open. The browser picks AV1, or HEVC on Apple
   * devices without AV1, so only one file is downloaded. */

  const naqaCard = $("[data-naqa-video]");
  const naqaVideo = naqaCard && $(".name-media video", naqaCard);
  if (naqaVideo) {
    const box = naqaVideo.parentElement;
    const upright = media("(max-width: 760px)");
    const net = navigator.connection || {};
    const thrifty = () => net.saveData === true || /2g$/.test(net.effectiveType || "");
    const TYPES = { av1: 'video/mp4; codecs="av01.0.08M.10"', hevc: 'video/mp4; codecs="hvc1.1.6.L120.90"' };
    let near = false;
    let loaded = "";
    const load = () => {
      const shape = upright.matches ? "mob" : "desk";
      if (loaded === shape) return;
      loaded = shape;
      box.classList.remove("playing");
      naqaVideo.replaceChildren(
        ...Object.keys(TYPES).map((codec) => {
          const source = document.createElement("source");
          source.src = naqaCard.getAttribute(`data-${shape}-${codec}`);
          source.type = TYPES[codec];
          return source;
        }),
      );
      naqaVideo.load();
    };
    const run = () => {
      if (still() || thrifty()) {
        naqaVideo.pause();
        box.classList.remove("playing");
        return;
      }
      if (!near || document.hidden) return naqaVideo.pause();
      load();
      const playing = naqaVideo.play();
      if (playing && playing.catch) playing.catch(() => {});
    };
    naqaVideo.muted = true;
    naqaVideo.addEventListener("playing", () => box.classList.add("playing"));
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          near = entries.some((en) => en.isIntersecting);
          run();
        },
        { rootMargin: "160px 0px" },
      ).observe(naqaCard);
    } else {
      near = true;
      run();
    }
    document.addEventListener("visibilitychange", run);
    new MutationObserver(run).observe(d, { attributes: true, attributeFilter: ["data-motion"] });
    upright.addEventListener("change", () => loaded && run());
    if (net.addEventListener) net.addEventListener("change", run);
  }

  /* ---------- Naqa Glass demo: the switch flips glass and solid by itself ---------- */

  const glassDemo = $("[data-glass-demo]");
  if (glassDemo) {
    const sw = $(".demo-switch", glassDemo);
    const state = $(".demo-state", glassDemo);
    const word = $(".glass-word", glassDemo);
    let seen = false;
    let timer = 0;
    let resume = 0;
    const set = (on) => {
      glassDemo.classList.toggle("solid", !on);
      sw.classList.toggle("on", on);
      sw.setAttribute("aria-checked", String(on));
      state.textContent = on ? sw.dataset.on : sw.dataset.off;
    };
    const isOn = () => sw.getAttribute("aria-checked") === "true";
    const stop = () => {
      clearInterval(timer);
      timer = 0;
    };
    const run = () => {
      stop();
      if (resume || still() || !seen || document.hidden) return;
      timer = setInterval(() => set(!isOn()), 3000);
    };
    // A click flips it at once; the automatic flip waits a moment, then carries on.
    sw.addEventListener("click", () => {
      stop();
      clearTimeout(resume);
      set(!isOn());
      buzz(8);
      resume = setTimeout(() => {
        resume = 0;
        run();
      }, 4500);
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        seen = entries.some((en) => en.isIntersecting);
        if (!seen && !resume) set(true);
        run();
      }, { threshold: 0.3 }).observe(glassDemo);
    }
    document.addEventListener("visibilitychange", run);

    // The glint on "Glass" follows the mouse, measured on the word itself.
    let glintFrame = 0;
    glassDemo.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || still()) return;
      cancelAnimationFrame(glintFrame);
      glintFrame = requestAnimationFrame(() => {
        const r = word.getBoundingClientRect();
        word.style.setProperty("--gx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
        word.style.setProperty("--gy", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
        word.style.setProperty("--glint", "1");
      });
    });
    glassDemo.addEventListener("pointerleave", () => {
      cancelAnimationFrame(glintFrame);
      word.style.setProperty("--glint", "0");
    });
  }

  /* ---------- One infinity behind "P R O" (the Pro card, the home page's Pro bubble) ----------
     From the app's Pro celebration: the same tilted figure-eight and colour ramp, with a single
     light running along it. Pointer on it (a tap on touch screens): the whole word beats like a heart,
     the line brightens and breathes, and the light speeds up; it calms down after.
     Runs only while on screen and the tab is visible; with motion off it draws one still frame. */

  const infinityMark = (mark) => {
    const loop = $(".pro-loop", mark);
    const lctx = loop && loop.getContext("2d");
    if (!lctx) return;
    const LOOP_PERIOD = 4.6;
    const FAST = 3.4;
    const HEART = 1200; // ms, the same beat as the word's CSS animation
    const word = $(".wm", mark);
    const mini = mark.classList.contains("pro-mini"); // the home bubble: no hover play
    const K = mini ? 0.173 : 0.326; // curve half-width, as a share of the canvas width
    let beatStart = 0;
    const heart = (now) => {
      const u = ((now - beatStart) % HEART) / HEART;
      return 0.8 * Math.exp(-(((u - 0.16) / 0.08) ** 2)) + 0.45 * Math.exp(-(((u - 0.46) / 0.09) ** 2));
    };
    let LW = 1;
    let LH = 1;
    let ratio = 1;
    let loopT = 0;
    let phase = 0; // where the light is, in turns
    let speed = 1; // eases up to FAST while lit
    let energy = 0; // 0 calm, 1 lit: a brighter line, a bigger glow, a longer tail
    let hot = false;
    let hotUntil = 0; // a tap on a touch screen keeps it lit for a moment
    let raf = 0;
    let last = 0;
    let onScreen = false;
    const orbit = (u) => {
      const a = 6.2832 * u;
      const x = 301 * Math.sin(a);
      return [x, 88 * Math.sin(2 * a + 0.11 * Math.sin(2.2 * loopT)) - 0.089 * x];
    };
    const mixHex = (a, b, k) => {
      const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
      return "rgb(" + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)).join(" ") + ")";
    };
    const drawLoop = () => {
      lctx.clearRect(0, 0, LW, LH);
      const beat = energy * heart(performance.now()); // the glow beats with the word
      const s = (LW * K) / 301; // the canvas is wider than the word, so the glow never clips
      const m = Math.max(s, 0.42 * ratio) / s; // lines and glow keep a visible size when small
      lctx.save();
      lctx.translate(LW / 2, LH / 2);
      lctx.scale(s, s);
      lctx.lineCap = lctx.lineJoin = "round";
      lctx.globalCompositeOperation = "lighter";
      const ramp = lctx.createLinearGradient(-303, 0, 303, 0);
      ["#3edfff", "#74f3fc", "#fff6cb", "#ffb2e9", "#ba76ff"].forEach((c, i) => ramp.addColorStop(i / 4, c));
      lctx.beginPath();
      for (let j = 0; j <= 240; j++) {
        const [x, y] = orbit(j / 240);
        j ? lctx.lineTo(x, y) : lctx.moveTo(x, y);
      }
      lctx.closePath();
      lctx.strokeStyle = ramp;
      for (const [a, w] of [[0.05, 16], [0.12, 6.5], [0.6, 2.2]]) {
        lctx.globalAlpha = Math.min(1, a * (1 + 1.6 * energy + 0.8 * beat));
        lctx.lineWidth = w * m * (1 + 0.5 * energy);
        lctx.stroke();
      }
      // The light, with its tail behind it.
      const head = phase % 1;
      const [hx, hy] = orbit(head);
      const col = mixHex("#64ecff", "#ee8aff", (hx + 301) / 602);
      const tail = 0.09 * (1 + 1.5 * energy);
      for (let j = 28; j >= 1; j--) {
        const [x0, y0] = orbit(head - (j * tail) / 28);
        const [x1, y1] = orbit(head - ((j - 1) * tail) / 28);
        const v = (29 - j) / 28;
        lctx.globalAlpha = v * 0.4;
        lctx.strokeStyle = col;
        lctx.lineWidth = 7 * v * m;
        lctx.beginPath();
        lctx.moveTo(x0, y0);
        lctx.lineTo(x1, y1);
        lctx.stroke();
        lctx.globalAlpha = v * 0.8;
        lctx.strokeStyle = "#fffdf5";
        lctx.lineWidth = (0.8 + 2.4 * v) * m;
        lctx.stroke();
      }
      const R = 46 * m * (1 + 0.55 * energy + 0.3 * beat);
      const g = lctx.createRadialGradient(hx, hy, 0, hx, hy, R);
      g.addColorStop(0, col);
      g.addColorStop(0.3, col.replace(")", " / 0.45)"));
      g.addColorStop(1, col.replace(")", " / 0)"));
      lctx.globalAlpha = 0.9;
      lctx.fillStyle = g;
      lctx.fillRect(hx - R, hy - R, R * 2, R * 2);
      lctx.globalAlpha = 1;
      lctx.fillStyle = "#fff";
      lctx.beginPath();
      lctx.arc(hx, hy, 5.5 * m * (1 + 0.35 * energy), 0, 6.2832);
      lctx.fill();
      lctx.restore();
    };
    const fit = () => {
      const box = loop.getBoundingClientRect();
      ratio = Math.min(2, window.devicePixelRatio || 1);
      LW = Math.max(1, Math.round(box.width * ratio));
      LH = Math.max(1, Math.round(box.height * ratio));
      loop.width = LW;
      loop.height = LH;
      if (still()) phase = 0.12;
      drawLoop();
    };
    const heat = (on) => {
      hot = on;
      mark.classList.toggle("hot", on);
      if (on && !mark.classList.contains("beat")) {
        beatStart = performance.now(); // the glow keeps time with the word's CSS beat
        mark.classList.add("beat");
      }
      else if (word && !still()) word.addEventListener("animationiteration", () => hot || mark.classList.remove("beat"), { once: true });
      else mark.classList.remove("beat");
      if (still()) {
        energy = on ? 1 : 0;
        drawLoop();
      }
    };
    if (!mini) mark.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && heat(true));
    if (!mini) mark.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && heat(false));
    if (!mini) mark.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      heat(true);
      hotUntil = performance.now() + 2200;
      buzz(10);
    });
    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (hotUntil && now > hotUntil) {
        hotUntil = 0;
        heat(false);
      }
      speed += ((hot ? FAST : 1) - speed) * Math.min(1, dt * (hot ? 6 : 3));
      energy += ((hot ? 1 : 0) - energy) * Math.min(1, dt * (hot ? 12 : 3));
      phase += (dt * speed) / LOOP_PERIOD;
      loopT += dt;
      drawLoop();
      run();
    };
    const run = () => {
      const go = onScreen && !document.hidden && !still();
      if (go && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!go && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      if (still()) {
        phase = 0.12;
        drawLoop();
      }
    };
    fit();
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(loop);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        onScreen = entries.some((en) => en.isIntersecting);
        run();
      }).observe(mark);
    } else {
      onScreen = true;
      run();
    }
    document.addEventListener("visibilitychange", run);
    new MutationObserver(run).observe(d, { attributes: true, attributeFilter: ["data-motion"] });
  };
  $$(".pro-mark").forEach(infinityMark);

  /* ---------- Pro card: a slow fall of gold foil, inside the card ---------- */

  /*
   * Ambient and continuous: a few dozen flakes of foil fall under gravity with a little air drag,
   * sway, spin and flip. The canvas is clipped to the card and sits behind its text, so nothing leaves
   * the card and the words stay readable. It runs only while the card is on screen and the tab is
   * visible, and with motion off it draws one still frame.
   */
  const pro = $("#pro-card");
  const fallBox = pro && $(".fall", pro);
  if (fallBox) {
    const canvas = $("canvas", fallBox);
    const ctx = canvas.getContext("2d");
    const colors = ["#ffd66e", "#ffb45c", "#ff8a7a", "#ff7eb3", "#e3a2ff", "#fff3d6"];
    const depths = [0.55, 0.8, 1];
    // A soft round glow per colour, drawn once and reused around the nearest flakes.
    const glows = colors.map((c) => {
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = 48;
      const g = sprite.getContext("2d");
      const ring = g.createRadialGradient(24, 24, 0, 24, 24, 24);
      ring.addColorStop(0, c + "aa");
      ring.addColorStop(1, c + "00");
      g.fillStyle = ring;
      g.fillRect(0, 0, 48, 48);
      return sprite;
    });
    const rnd = (a, b) => a + Math.random() * (b - a);
    let W = 1;
    let H = 1;
    let flakes = [];
    let raf = 0;
    let last = 0;
    let onScreen = false;

    // fresh: start above the top edge.
    const flake = (fresh) => {
      const z = depths[(Math.random() * depths.length) | 0];
      const w = rnd(5, 9) * z + 2;
      return {
        z,
        w,
        h: w * rnd(1.5, 2.3),
        x0: rnd(0, W),
        y: fresh ? rnd(-H * 0.12, -6) : rnd(0, H),
        vy: rnd(4, 20) * z,
        top: rnd(36, 74) * z,
        sway: rnd(6, 20) * z,
        swayRate: rnd(0.5, 1.2),
        phase: rnd(0, 6.283),
        rot: rnd(0, 6.283),
        spin: rnd(-1.5, 1.5),
        flip: rnd(0, 6.283),
        flipRate: rnd(1.4, 3.2),
        ci: (Math.random() * colors.length) | 0,
      };
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (const f of flakes) {
        // Fade in just under the top edge and out above the bottom edge, so flakes never pop.
        const edge = Math.min(1, Math.max(0, f.y) / (H * 0.1)) * Math.min(1, Math.max(0, H - f.y) / (H * 0.18));
        if (edge <= 0) continue;
        const face = Math.abs(Math.cos(f.flip)); // 1: flat to the viewer, 0: on its edge
        const alpha = edge * (0.4 + 0.6 * f.z) * (0.45 + 0.55 * face);
        ctx.save();
        ctx.translate(f.x0 + Math.sin(f.phase) * f.sway, f.y);
        if (f.z === 1) {
          // The glow of real foil catching light, round and unaffected by the flake's tumble.
          const r = f.h * 1.2;
          ctx.globalAlpha = alpha * 0.5;
          ctx.drawImage(glows[f.ci], -r, -r, r * 2, r * 2);
        }
        ctx.rotate(f.rot);
        ctx.scale(1, Math.max(0.12, face));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = colors[f.ci];
        ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
        ctx.globalAlpha = alpha * 0.5 * face;
        ctx.fillStyle = "#fff"; // a glint along one edge
        ctx.fillRect(-f.w / 2, -f.h / 2, f.w, Math.max(1, f.h * 0.22));
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const fit = () => {
      const box = fallBox.getBoundingClientRect();
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(1, Math.round(box.width));
      H = Math.max(1, Math.round(box.height));
      canvas.width = W * ratio;
      canvas.height = H * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.max(18, Math.min(40, Math.round((W * H) / 9000)));
      flakes = Array.from({ length: count }, () => flake(false));
      draw();
    };

    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      for (const f of flakes) {
        f.vy += (f.top - f.vy) * Math.min(1, dt * 1.4); // gravity against drag: a gentle terminal speed
        f.y += f.vy * dt;
        f.phase += f.swayRate * dt;
        f.rot += f.spin * dt;
        f.flip += f.flipRate * dt;
      }
      for (const f of flakes) if (f.y > H + 12) Object.assign(f, flake(true));
      draw();
      run();
    };

    const run = () => {
      const go = onScreen && !document.hidden && !still();
      if (go && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!go && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    fit();
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(fallBox);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          onScreen = entries.some((en) => en.isIntersecting);
          run();
        },
        { threshold: 0.05 },
      ).observe(pro);
    }
    document.addEventListener("visibilitychange", run);
    new MutationObserver(run).observe(d, { attributes: true, attributeFilter: ["data-motion"] });

  }

  /* ---------- The NaqaCut split demo ---------- */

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
      // One light tick per cut. With many clips the ticks are spread evenly and capped at twelve,
      // so the buzz stays pleasant on every platform and mode instead of dropping out or drumming.
      const cuts = n - 1;
      const wanted = Math.min(cuts, 12);
      const ticks = new Set(Array.from({ length: wanted }, (_, k) => Math.round(((k + 1) * cuts) / wanted) - 1));
      let at = 0;
      clips.slice(0, -1).forEach((len, i) => {
        at += len;
        timers.push(
          setTimeout(() => {
            nodes[i].classList.add("cut");
            if (ticks.has(i)) buzz(6);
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
