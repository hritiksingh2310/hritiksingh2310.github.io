/* Hritik Singh · Portfolio interactions */
(() => {
  "use strict";
  const doc = document.documentElement;
  doc.classList.add("js");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const isSmall = () => window.innerWidth < 760;

  /* ---------------- Year ---------------- */
  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------------- Scroll reveal ---------------- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach((el) => io.observe(el));
    // Failsafe: some embedded viewers never fire the observer; never leave content hidden
    setTimeout(() => {
      if (!document.querySelector(".reveal.in")) revealEls.forEach((el) => el.classList.add("in"));
    }, 2500);
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---------------- Counters ---------------- */
  const counters = document.querySelectorAll("[data-count]");
  const runCounter = (el) => {
    const target = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || "0", 10);
    const pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = pre + target.toFixed(dec) + suf; return; }
    const dur = 1800, t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + (target * eased).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { runCounter(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach((c) => cio.observe(c));
  } else counters.forEach(runCounter);

  /* ---------------- Nav: scrolled state, progress, active link ---------------- */
  const nav = document.querySelector(".nav");
  const bar = document.querySelector(".progress span");
  const links = [...document.querySelectorAll(".nav-links a")];
  const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  let ticking = false;
  const onScroll = () => {
    const sy = window.scrollY;
    nav.classList.toggle("scrolled", sy > 30);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? sy / max : 0})`;
    let current = null;
    for (const s of sections) if (s.getBoundingClientRect().top < window.innerHeight * 0.4) current = s;
    links.forEach((a) => a.classList.toggle("active", current && a.getAttribute("href") === "#" + current.id));
    ticking = false;
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Mobile menu */
  const toggle = document.querySelector(".menu-toggle");
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  links.forEach((a) => a.addEventListener("click", () => { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }));

  /* ---------------- Pointer effects (desktop only) ---------------- */
  if (finePointer && !reduceMotion) {
    const glow = document.querySelector(".cursor-glow");
    let gx = -999, gy = -999, cx = gx, cy = gy, raf = 0;
    const loop = () => {
      cx += (gx - cx) * 0.12; cy += (gy - cy) * 0.12;
      glow.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = Math.abs(gx - cx) + Math.abs(gy - cy) > 0.5 ? requestAnimationFrame(loop) : 0;
    };
    window.addEventListener("pointermove", (e) => { gx = e.clientX; gy = e.clientY; if (!raf) raf = requestAnimationFrame(loop); }, { passive: true });

    /* Card spotlight */
    document.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--x", `${e.clientX - r.left}px`);
        card.style.setProperty("--y", `${e.clientY - r.top}px`);
      });
    });

    /* 3D tilt */
    document.querySelectorAll(".tilt").forEach((el) => {
      const max = el.classList.contains("portrait-frame") ? 8 : 4;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg) translateY(-4px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });

    /* Magnetic buttons */
    document.querySelectorAll(".magnetic").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${(e.clientX - r.left - r.width / 2) * 0.18}px`);
        el.style.setProperty("--my", `${(e.clientY - r.top - r.height / 2) * 0.28}px`);
      });
      el.addEventListener("pointerleave", () => { el.style.setProperty("--mx", "0px"); el.style.setProperty("--my", "0px"); });
    });
  }

  /* ---------------- Lightbox ---------------- */
  const lb = document.getElementById("lightbox");
  const lbImg = lb.querySelector("img");
  const lbCap = lb.querySelector("figcaption");
  let lastFocus = null;
  const openLb = (src, caption) => {
    lastFocus = document.activeElement;
    lbImg.src = src; lbImg.alt = caption || "Certificate"; lbCap.textContent = caption || "";
    lb.hidden = false; requestAnimationFrame(() => lb.classList.add("open"));
    document.body.style.overflow = "hidden";
    lb.querySelector(".lightbox-close").focus();
  };
  const closeLb = () => {
    lb.classList.remove("open"); document.body.style.overflow = "";
    setTimeout(() => { lb.hidden = true; lbImg.removeAttribute("src"); }, 300);
    if (lastFocus) lastFocus.focus();
  };
  document.querySelectorAll("[data-lightbox]").forEach((el) => {
    el.addEventListener("click", () => openLb(el.dataset.lightbox, el.dataset.caption));
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLb(el.dataset.lightbox, el.dataset.caption); } });
  });
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target.closest(".lightbox-close")) closeLb(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !lb.hidden) closeLb(); });

  /* Logo fallback: show a clean wordmark if a logo cannot load */
  document.querySelectorAll(".logo-plate img").forEach((img) => {
    img.addEventListener("error", () => {
      const t = document.createElement("span");
      t.textContent = (img.alt || "").replace(/ logo$/i, "").split(" ").map((w) => w[0]).join("").slice(0, 4);
      t.style.cssText = "font:700 20px/1 Georgia,serif;color:#111;letter-spacing:.5px";
      img.replaceWith(t);
    }, { once: true });
  });

  /* ---------------- Hero: 3D gold particle field ---------------- */
  const canvas = document.getElementById("hero-canvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  let W = 0, H = 0, DPR = 1, particles = [], running = true, rafId = 0;
  let tiltX = 0, tiltY = 0, targetTX = 0, targetTY = 0, scrollFade = 1;

  const build = () => {
    DPR = Math.min(window.devicePixelRatio || 1, isSmall() ? 1.5 : 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const count = reduceMotion ? 260 : isSmall() ? 420 : Math.min(1400, Math.round((W * H) / 1100));
    particles = [];
    for (let i = 0; i < count; i++) {
      // Spiral-galaxy distribution: arms + halo dust
      const arm = i % 3;
      const r = Math.pow(Math.random(), 0.6) * 1.0;
      const theta = arm * (Math.PI * 2 / 3) + r * 5.2 + (Math.random() - 0.5) * 0.55;
      const halo = Math.random() < 0.22;
      const x = halo ? (Math.random() - 0.5) * 2.4 : Math.cos(theta) * r;
      const z = halo ? (Math.random() - 0.5) * 2.4 : Math.sin(theta) * r;
      const yv = halo ? (Math.random() - 0.5) * 1.4 : (Math.random() - 0.5) * 0.12 * (1.2 - r);
      particles.push({
        x, y: yv, z,
        s: Math.random() * 1.4 + 0.35,
        hue: Math.random(),
        tw: Math.random() * Math.PI * 2,
      });
    }
  };

  const colors = ["255,241,200", "240,214,150", "227,194,122", "198,150,72"];
  const draw = (t) => {
    ctx.clearRect(0, 0, W, H);
    tiltX += (targetTX - tiltX) * 0.04;
    tiltY += (targetTY - tiltY) * 0.04;

    const rot = t * 0.00006;
    const cosR = Math.cos(rot), sinR = Math.sin(rot);
    const tx = 0.95 + tiltY * 0.25; // tilt of galaxy plane
    const cosT = Math.cos(tx), sinT = Math.sin(tx);
    const cosY = Math.cos(tiltX * 0.4), sinY = Math.sin(tiltX * 0.4);

    const small = isSmall();
    const cxp = small ? W * 0.5 : W * 0.68;
    const cyp = small ? H * 0.32 : H * 0.48;
    const scale = Math.min(W, H) * (small ? 0.7 : 0.72);
    const fov = 2.6;

    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      // rotate around Y (spin)
      let x = p.x * cosR - p.z * sinR;
      let z = p.x * sinR + p.z * cosR;
      let y = p.y;
      // tilt around X
      const y2 = y * cosT - z * sinT;
      const z2 = y * sinT + z * cosT;
      // pointer yaw
      const x3 = x * cosY - z2 * sinY;
      const z3 = x * sinY + z2 * cosY;
      const depth = fov / (fov + z3 + 1.2);
      const sx = cxp + x3 * scale * depth;
      const sy = cyp + y2 * scale * depth;
      if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;
      const twinkle = 0.65 + 0.35 * Math.sin(t * 0.002 + p.tw);
      const a = Math.min(1, depth * depth * 1.25) * twinkle * scrollFade;
      const size = p.s * depth * 1.8;
      ctx.fillStyle = `rgba(${colors[(p.hue * 4) | 0]},${a.toFixed(3)})`;
      ctx.fillRect(sx - size / 2, sy - size / 2, size, size);
    }
    // soft core glow
    const g = ctx.createRadialGradient(cxp, cyp, 0, cxp, cyp, scale * 0.45);
    g.addColorStop(0, `rgba(227,194,122,${0.22 * scrollFade})`);
    g.addColorStop(1, "rgba(227,194,122,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cxp - scale, cyp - scale, scale * 2, scale * 2);
    ctx.globalCompositeOperation = "source-over";
  };

  const frame = (t) => {
    if (!running) { rafId = 0; return; }
    draw(t);
    rafId = requestAnimationFrame(frame);
  };

  build();
  if (reduceMotion) { draw(0); }
  else rafId = requestAnimationFrame(frame);

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { build(); if (reduceMotion) draw(0); }, 150);
  });

  if (finePointer) {
    window.addEventListener("pointermove", (e) => {
      targetTX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetTY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }
  window.addEventListener("scroll", () => {
    scrollFade = Math.max(0, 1 - window.scrollY / (window.innerHeight * 0.9));
  }, { passive: true });

  // Pause when hero is off-screen or tab hidden (battery-friendly on mobile)
  if ("IntersectionObserver" in window && !reduceMotion) {
    new IntersectionObserver(([e]) => {
      running = e.isIntersecting && !document.hidden;
      if (running && !rafId) rafId = requestAnimationFrame(frame);
    }).observe(canvas);
  }
  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running && !rafId && !reduceMotion) rafId = requestAnimationFrame(frame);
  });
})();
