/* QUANTUM MUSIC PROJECT — site behavior */
(function () {
  "use strict";
  const STILL = /[?&]still/.test(location.search);
  if (STILL) document.documentElement.classList.add("still");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const store = {
    get(k, f) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
  };
  const money = (n) => (n === 0 ? "Free" : "$" + n.toFixed(2).replace(/\.00$/, ""));
  const lock = (on) => { document.documentElement.style.overflow = on ? "hidden" : ""; };

  /* ---- Mobile menu ---- */
  const menu = $("#mobile-menu");
  $$("[data-menu-open]").forEach((b) => b.addEventListener("click", () => { menu.classList.add("open"); lock(true); }));
  $$("#mobile-menu a").forEach((l) => l.addEventListener("click", () => { menu.classList.remove("open"); lock(false); }));
  $$("[data-menu-close]").forEach((b) => b.addEventListener("click", () => { menu.classList.remove("open"); lock(false); }));

  /* ---- Reveal on scroll ---- */
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px" }) : null;
  $$(".rv").forEach((el) => (io ? io.observe(el) : el.classList.add("in")));

  /* ---- Count-up stats ---- */
  const cio = "IntersectionObserver" in window ? new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      const el = e.target, end = +el.dataset.count, suf = el.dataset.suffix || "", t0 = performance.now();
      const tick = (t) => { const p = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }) : null;
  if (!STILL) $$("[data-count]").forEach((el) => cio && cio.observe(el));

  /* ---- Lite YouTube ---- */
  $$(".video[data-yt]").forEach((v) => {
    const go = () => {
      v.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + v.dataset.yt + '?autoplay=1&rel=0" title="Video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    };
    v.addEventListener("click", go, { once: true });
    v.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }, { once: true });
  });

  /* ---- Generic modal open/close ---- */
  function openModal(m) { m.classList.add("open"); m.setAttribute("aria-hidden", "false"); lock(true); const c = $("[data-close]", m); c && c.focus(); }
  function closeModal(m) { m.classList.remove("open"); m.setAttribute("aria-hidden", "true"); lock(false); }
  $$(".modal").forEach((m) => $$("[data-close]", m).forEach((b) => b.addEventListener("click", () => closeModal(m))));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    $$(".modal.open").forEach(closeModal);
    if (menu && menu.classList.contains("open")) { menu.classList.remove("open"); lock(false); }
    closePop();
  });

  /* ---- Mentor bios ---- */
  const mm = $("#mentor-modal");
  if (mm) {
    $$(".mcard").forEach((c) => c.addEventListener("click", () => {
      const tpl = $("#bio-" + c.dataset.slug);
      $(".mbody", mm).innerHTML = tpl.innerHTML;
      openModal(mm);
    }));
  }

  /* ---- Filter chips (mentors / stories / shop) ---- */
  $$("[data-filter-group]").forEach((group) => {
    const target = $(group.dataset.filterGroup);
    const countEl = group.dataset.count ? $(group.dataset.count) : null;
    group.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip"); if (!chip) return;
      $$(".chip", group).forEach((c) => c.setAttribute("aria-pressed", c === chip ? "true" : "false"));
      const f = chip.dataset.f; let n = 0;
      $$("[data-tags]", target).forEach((it) => {
        const show = f === "all" || it.dataset.tags.split(" ").includes(f);
        it.hidden = !show; if (show) n++;
      });
      if (countEl) countEl.textContent = n + (n === 1 ? " item" : " items");
    });
  });

  /* ---- Shop sort ---- */
  const sort = $("#sort");
  if (sort) sort.addEventListener("change", () => {
    const grid = $("#product-grid"), items = $$(".pcard", grid);
    const key = sort.value;
    items.sort((a, b) => {
      if (key === "low") return a.dataset.price - b.dataset.price;
      if (key === "high") return b.dataset.price - a.dataset.price;
      if (key === "az") return a.dataset.title.localeCompare(b.dataset.title);
      return a.dataset.i - b.dataset.i;
    }).forEach((it) => grid.appendChild(it));
  });

  /* ---- About timeline: the big year rolls forward as you scroll ---- */
  const era = $(".era");
  if (era) {
    const yearEl = $(".era-year", era), bar = $(".era-bar i", era), clock = $(".era-clock", era), hdr = $(".site-header");
    const stops = $$(".era-step[data-year]", era), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let queued = false;
    const draw = () => {
      queued = false;
      document.documentElement.style.setProperty("--hdr", hdr.offsetHeight + "px");
      const line = innerWidth < 960 ? hdr.offsetHeight + clock.offsetHeight + 60 : innerHeight * 0.5;
      const tops = stops.map((e) => e.getBoundingClientRect().top), years = stops.map((e) => +e.dataset.year);
      let y = years[0];
      for (let i = 0; i < stops.length; i++) {
        if (tops[i] <= line) { y = years[i]; continue; }
        if (i && !calm) { // roll through the in-between years just before each stop
          const roll = Math.min(innerHeight * 0.3, (tops[i] - tops[i - 1]) * 0.45), left = tops[i] - line;
          if (left < roll) y = Math.round(years[i - 1] + (years[i] - years[i - 1]) * (1 - left / roll));
        }
        break;
      }
      yearEl.textContent = y;
      const r = era.getBoundingClientRect(), p = Math.max(0, Math.min(1, (line - r.top) / r.height));
      bar.style.setProperty(innerWidth < 960 ? "--px" : "--py", p); bar.style.setProperty(innerWidth < 960 ? "--py" : "--px", 1);
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); draw();
  }

  /* ---- Slide-down pop-up ---- */
  const pop = $("#drop-pop"), tab = $("#pop-tab");
  const popKey = (pop && pop.dataset.key) || "qmp-pop";   // the returning member price pop-up keeps its own "seen" state
  function openPop() { if (!pop) return; pop.classList.add("open"); pop.setAttribute("aria-hidden", "false"); tab && tab.classList.remove("show"); lock(true); const c = $(".pop-close", pop); c && c.focus({ preventScroll: true }); }
  function closePop() {
    if (!pop || !pop.classList.contains("open")) return;
    pop.classList.remove("open"); pop.setAttribute("aria-hidden", "true"); lock(false);
    if (store.sget(popKey) !== "done") { store.sset(popKey, "seen"); setTimeout(() => tab && tab.classList.add("show"), 700); }
  }
  const quiet = /(apply|welcome-back|privacy|terms|refunds|contact)\.html$/.test(location.pathname) || /\/(apply|welcome-back|privacy|terms|refunds|contact)$/.test(location.pathname);
  const over = pop && pop.dataset.until && new Date() >= new Date(pop.dataset.until + "T00:00");
  const from = pop && pop.dataset.from;   // set only on welcome-back: start date, and allowed on a quiet page
  const early = from && new Date() < new Date(from + "T00:00") && !/[?&]rate/.test(location.search);
  if (pop && !STILL && (!quiet || from) && !over && !early) {
    $$("[data-pop-close]", pop).forEach((b) => b.addEventListener("click", closePop));
    tab && tab.addEventListener("click", openPop);
    const state = store.sget(popKey);
    if (!state) {
      let fired = false;
      const fire = () => { if (fired) return; fired = true; window.removeEventListener("scroll", onScroll); openPop(); };
      const onScroll = () => { if (window.scrollY > window.innerHeight * 0.9) fire(); };
      setTimeout(fire, +pop.dataset.delay || 6000);
      window.addEventListener("scroll", onScroll, { passive: true });
    } else if (state === "seen") {
      tab && tab.classList.add("show");
    }
  }
})();
