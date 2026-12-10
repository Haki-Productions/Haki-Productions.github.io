/* ============================================================
   HAKI PRODUCTIONS  /  site behaviour
   Lenis smooth scroll + GSAP reactive bits
   No hard dependencies: everything degrades gracefully.
   ============================================================ */

(() => {
  "use strict";

  const root = document.documentElement;
  root.classList.add("js");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- current year ---------- */

  document.querySelectorAll("#year").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- contact form sent notice ---------- */
  const sentNotice = document.getElementById("sentNotice");
  if (sentNotice && new URLSearchParams(window.location.search).get("sent") === "1") {
    sentNotice.hidden = false;
  }

  /* ---------- header + scroll progress ---------- */

  const header = document.querySelector(".site-header");
  const progressBar = document.getElementById("progressBar");

  const updateScrollState = () => {
    const y = window.scrollY;
    if (header) {
      header.classList.toggle("scrolled", y > 10);
    }

    /* Top chrome (register strip + header) slides away while reading down the
       page and returns the moment you scroll up. Both bars are fixed, so
       without this they permanently cover the top of the content. */
    const chrome = document.querySelector(".register");
    if (chrome && !document.body.classList.contains("nav-open")) {
      if (y > 180 && y > lastY + 4) {
        document.body.classList.add("chrome-hidden");
      } else if (y < lastY - 4 || y <= 180) {
        document.body.classList.remove("chrome-hidden");
      }
    }
    lastY = y;

    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      progressBar.style.transform = `scaleX(${progress})`;
    }
  };

  let lastY = window.scrollY;

  updateScrollState();
  window.addEventListener("scroll", updateScrollState, { passive: true });
  window.addEventListener("resize", updateScrollState);
  window.addEventListener("pageshow", updateScrollState);

  /* ---------- Lenis smooth scroll (if not reduced motion) ---------- */

  let lenis;

  if (!reduceMotion) {
    try {
      lenis = new Lenis({
        smoothWheel: window.innerWidth > 768,
        duration: 0.8,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
      // sync Lenis with GSAP so ScrollTrigger works with it
      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    } catch (e) {
      // Lenis not available — fall back to native scroll
    }
  }

  /* ---------- mobile navigation ---------- */

  const navToggle = document.getElementById("navToggle");
  const mainNav = document.getElementById("mainNav");

  if (navToggle && mainNav) {
    const setNavOpen = (open) => {
      document.body.classList.toggle("nav-open", open);
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };

    navToggle.addEventListener("click", () => {
      setNavOpen(!document.body.classList.contains("nav-open"));
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setNavOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setNavOpen(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 720) setNavOpen(false);
    });
  }

  /* ---------- current section in the nav ---------- */

  document.querySelectorAll(".main-nav > a").forEach((link) => {
    const target = new URL(link.href, window.location.href);
    if (target.pathname === window.location.pathname) {
      link.setAttribute("aria-current", "page");
    }
  });

  const brand = document.querySelector(".brand");
  if (brand) {
    const target = new URL(brand.href, window.location.href);
    if (target.pathname === window.location.pathname) {
      brand.setAttribute("aria-current", "page");
    }
  }

  /* ---------- origin-aware buttons ---------- */

  document.querySelectorAll(".btn").forEach((button) => {
    button.addEventListener("pointerenter", (event) => {
      const rect = button.getBoundingClientRect();
      button.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      button.style.setProperty("--my", `${event.clientY - rect.top}px`);
    });
  });

  /* ---------- filterable grids (work + toolbox) ---------- */

  const filterGroups = Array.from(document.querySelectorAll("[data-filter-group]"));

  filterGroups.forEach((group) => {
    const targetSelector = group.getAttribute("data-filter-target");
    if (!targetSelector) return;

    const target = document.querySelector(targetSelector);
    if (!target) return;

    const items = Array.from(target.querySelectorAll("[data-category]"));
    const buttons = Array.from(group.querySelectorAll("[data-filter]"));
    const searchSelector = group.getAttribute("data-search");
    const search = searchSelector ? document.querySelector(searchSelector) : null;
    const countId = group.getAttribute("data-count");
    const count = countId ? document.getElementById(countId) : null;
    const emptySelector = group.getAttribute("data-empty");
    const empty = emptySelector ? document.querySelector(emptySelector) : null;
    const countLabel = group.getAttribute("data-count-label") || "resource";

    let activeFilter = "all";

    const applyFilters = () => {
      const query = (search ? search.value : "").trim().toLowerCase();
      let visible = 0;

      items.forEach((item) => {
        const categories = (item.getAttribute("data-category") || "")
          .toLowerCase()
          .split(/\s+/)
          .filter(Boolean);
        const text = (item.getAttribute("data-text") || item.textContent || "").toLowerCase();
        const matchesCategory = activeFilter === "all" || categories.includes(activeFilter);
        const matchesQuery = !query || text.includes(query);
        const show = matchesCategory && matchesQuery;

        item.hidden = !show;
        if (show) visible += 1;
      });

      if (count) {
        count.textContent = `${visible} ${countLabel}${visible === 1 ? "" : "s"}`;
      }

      if (empty) {
        empty.hidden = visible > 0;
      }
    };

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        activeFilter = button.getAttribute("data-filter") || "all";

        buttons.forEach((other) => {
          const isActive = other === button;
          other.classList.toggle("active", isActive);
          other.setAttribute("aria-pressed", String(isActive));
        });

        applyFilters();
      });
    });

    if (search) {
      let debounce;

      search.addEventListener("input", () => {
        window.clearTimeout(debounce);
        debounce = window.setTimeout(applyFilters, 120);
      });
    }

    applyFilters();
  });

  /* ---------- mailto forms ---------- */

  const forms = Array.from(document.querySelectorAll("form[data-mailto]"));

  forms.forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();

      if (typeof form.reportValidity === "function" && !form.reportValidity()) {
        return;
      }

      const data = new FormData(form);
      const to = form.getAttribute("data-mailto") || "producedbyhaki@gmail.com";
      const subject = form.getAttribute("data-subject") || "Website inquiry / Haki Productions";
      const intro = form.getAttribute("data-intro") || "New inquiry from the Haki Productions website.";
      const lines = [];

      data.forEach((value, key) => {
        const text = String(value).trim();
        if (!text) return;

        const label = key
          .replace(/[-_]/g, " ")
          .replace(/\b\w/g, (character) => character.toUpperCase());

        lines.push(`${label}: ${text}`);
      });

      const body = `${intro}\n\n${lines.join("\n")}\n\nSent from: ${window.location.href}`;
      const href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      window.location.href = href;
    });
  });

  /* ---------- query-string prefill ---------- */

  const params = new URLSearchParams(window.location.search);

  ["service", "budget"].forEach((fieldName) => {
    const value = params.get(fieldName);
    if (!value) return;

    const field = document.querySelector(`select[name="${fieldName}"]`);
    if (!field) return;

    const match = Array.from(field.options).find(
      (option) => option.value.toLowerCase() === value.toLowerCase()
    );

    if (match) field.value = match.value;
  });

  /* ---------- share button (links page) ---------- */

  const shareButton = document.querySelector("[data-share]");

  if (shareButton) {
    const originalLabel = shareButton.textContent;

    shareButton.addEventListener("click", async () => {
      const shareData = {
        title: "Haki Productions",
        text: "Creative media agency, Rotterdam. Where conquerors are made.",
        url: window.location.href,
      };

      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch (error) {
          if (error.name === "AbortError") return;
        }
      }

      try {
        await navigator.clipboard.writeText(window.location.href);
        shareButton.textContent = "Link copied";
      } catch {
        shareButton.textContent = "Copy failed. Use the address bar.";
      }

      window.setTimeout(() => {
        shareButton.textContent = originalLabel;
      }, 2200);
    });
  }

  /* ---------- theme toggle (auto / light / dark) ---------- */

  const themeToggle = document.querySelector("[data-theme-toggle]");
  if (themeToggle) {
    const STORE_KEY = "haki-theme";
    const glyph = themeToggle.querySelector(".theme-glyph");
    const name = themeToggle.querySelector(".theme-name");
    const states = [
      { key: "auto", glyph: "A", label: "AUTO", next: "light" },
      { key: "light", glyph: "☀", label: "LIGHT", next: "dark" },
      { key: "dark", glyph: "◐", label: "DARK", next: "auto" },
    ];
    /* Always-rendering SVG glyphs: text symbols (☀, ◐) fall back to
       emoji or tofu on some platforms, which is what made the toggle look broken.
       The GLYPHS map below uses inline SVG for every state so the render is
       identical across all platforms. */
    const GLYPHS = {
      auto: '<svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true"><circle cx="8" cy="8" r="5.4" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 2.6a5.4 5.4 0 0 1 0 10.8Z" fill="currentColor"/></svg>',
      light: '<svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3 3l1.2 1.2M11.8 11.8 13 13M13 3l-1.2 1.2M4.2 11.8 3 13"/></svg>',
      dark: '<svg viewBox="0 0 16 16" width="10" height="10" fill="currentColor" aria-hidden="true"><path d="M13.4 9.7A5.8 5.8 0 0 1 6.3 2.6a5.8 5.8 0 1 0 7.1 7.1Z"/></svg>',
    };
    const stored = (() => {
      try { return window.localStorage.getItem(STORE_KEY); } catch (e) { return null; }
    })();
    let current = states.some((s) => s.key === stored) ? stored : "auto";

    const render = () => {
      const s = states.find((x) => x.key === current);
      if (glyph) {
        glyph.innerHTML = GLYPHS[s.key];
      }
      if (name) name.textContent = s.label;
      themeToggle.setAttribute("aria-label", `Colour theme: ${s.label.toLowerCase()}. Click to change.`);
      if (current === "auto") root.removeAttribute("data-theme");
      else root.setAttribute("data-theme", current);
      // Keep the browser chrome in sync with the resolved theme
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        let resolved = current;
        if (current === "auto") {
          resolved = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
        }
        themeMeta.setAttribute("content", resolved === "dark" ? "#0d0d0c" : "#f2eee5");
      }
      // Theme-aware mark: green on light grounds, red on dark grounds.
      syncMark();
    };

    /* A theme swap must land in one frame.
       Cards animate their background over 0.4s while their text colour
       changes instantly, so for those 400ms the text sits on a half-blended
       ground and is unreadable. Suppress transitions for the swap only:
       the class goes on before the value changes and comes off after the
       browser has painted the new theme. */
    const swap = (mutate) => {
      root.classList.add("theme-swapping");
      void root.offsetWidth;          // flush the class before the value flips
      mutate();
      void root.offsetWidth;          // flush the new value with transitions off
      requestAnimationFrame(() => requestAnimationFrame(() => {
        root.classList.remove("theme-swapping");
      }));
    };

    /* Theme-aware mark: green on light grounds, red on dark grounds.
       The magazine cover is black in both themes, so on that page the mark
       follows the surface the header actually sits on (the cover), not the
       page theme. */
    let markFile = null;
    const syncMark = () => {
      let resolved = current;
      if (current === "auto") {
        resolved = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      }
      const onCover = document.body.classList.contains("dark-hero") && !(header && header.classList.contains("scrolled"));
      const file = (resolved === "dark" || onCover) ? "haki-mark-red.png" : "haki-mark-green.png";
      if (file === markFile) return;
      markFile = file;
      document.querySelectorAll('img[src*="haki-mark"]').forEach((img) => {
        img.src = img.src.replace(/haki-mark-(red|green)\.png/, file);
      });
      const favicon = document.querySelector('link[rel="icon"][href*="haki-mark"]');
      if (favicon) favicon.href = favicon.href.replace(/haki-mark-(red|green)\.png/, file);
    };

    render();

    /* The header changes surface when it scrolls (page ground -> cover), so
       the mark has to be re-checked on every scroll. */
    window.addEventListener("scroll", () => { syncMark(); }, { passive: true });

    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      if (mq.addEventListener) mq.addEventListener("change", () => { if (current === "auto") swap(() => render()); });
    }

    themeToggle.addEventListener("click", () => {
      const s = states.find((x) => x.key === current);
      current = s.next;
      try { window.localStorage.setItem(STORE_KEY, current); } catch (e) {}
      swap(() => render());
    });
  }

  /* ---------- reduced motion flag (CSS handles the rest) ---------- */
  if (reduceMotion) root.classList.add("reduced-motion");

  /* ---------- pause decorative marquee when offscreen or tab hidden ---------- */
  const ticker = document.querySelector('.ticker-track');
  if (ticker && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      ticker.style.animationPlayState = entries[0].isIntersecting && !document.hidden ? "running" : "paused";
    });
    io.observe(ticker);
    document.addEventListener("visibilitychange", () => {
      ticker.style.animationPlayState = document.hidden ? "paused" : "running";
    });
  }


  /* ---------- form submit loading state ---------- */
  const form = document.querySelector(".form-grid");
  if (form) {
    form.addEventListener("submit", () => {
      const btn = form.querySelector('button[type="submit"]');
      if (btn) {
        btn.classList.add("is-loading");
        btn.setAttribute("aria-busy", "true");
      }
    });
  }

  /* ---------- image accordions (transitions-dev 21-accordion pattern) ---------- */
  document.querySelectorAll(".t-acc").forEach((acc) => {
    const trigger = acc.querySelector(".t-acc-trigger");
    if (!trigger) return;

    const setOpen = (open) => {
      if (open) {
        acc.setAttribute("data-acc", "open");
      } else {
        acc.removeAttribute("data-acc");
      }
      trigger.setAttribute("aria-expanded", String(open));
    };

    trigger.addEventListener("click", () => {
      setOpen(acc.getAttribute("data-acc") !== "open");
    });
  });

  /* ---------- scroll behaviour ----------
     No scroll-triggered reveals. The brand allows one authored entrance per
     page and nothing else; ScrollTrigger was fading every section in as it
     crossed the viewport and fading it back out on the way up, so content
     below the fold was invisible until you scrolled to it. The page
     entrance is authored in CSS (hero-frame / hero-scale / hero-rise and
     the one-shot thunder), so no animation library is needed at all. */

  /* ---------- custom cursor (punk/streetwear crosshair) ---------- */
  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    const dot = document.createElement("div");
    dot.className = "cursor-dot";
    dot.style.cssText = "position:fixed;top:0;left:0;width:4px;height:4px;border-radius:50%;background:var(--action);opacity:0.9;pointer-events:none;z-index:9999;transform:translate(-50%,-50%);transition:transform 0.08s linear,opacity 0.2s ease-out,width 0.2s ease-out,height 0.2s ease-out;";
    document.body.appendChild(dot);

    const ring = document.createElement("div");
    ring.className = "cursor-ring";
    ring.style.cssText = "position:fixed;top:0;left:0;width:28px;height:28px;border-radius:50%;border:1px solid var(--action);opacity:0.45;pointer-events:none;z-index:9999;transform:translate(-50%,-50%);transition:transform 0.08s linear,opacity 0.2s ease-out,width 0.2s ease-out,height 0.2s ease-out;";
    document.body.appendChild(ring);

    let mouseX = 0, mouseY = 0, dotX = 0, dotY = 0, ringX = 0, ringY = 0;
    let rafId = null;

    const animate = () => {
      dotX += (mouseX - dotX) * 0.35;
      dotY += (mouseY - dotY) * 0.35;
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      dot.style.transform = `translate(${dotX - 2}px, ${dotY - 2}px)`;
      ring.style.transform = `translate(${ringX - 14}px, ${ringY - 14}px)`;
      rafId = requestAnimationFrame(animate);
    };

    document.addEventListener("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!rafId) animate();
    });

    const interactive = "a, button, .btn, .nav-cta, .theme-toggle, .link-row, .work-card, .mag-contents a, .filter-btn, .tool-card, .t-acc-trigger";
    const hoverTargets = document.querySelectorAll(interactive);
    hoverTargets.forEach((el) => {
      el.addEventListener("mouseenter", () => {
        ring.style.width = "44px";
        ring.style.height = "44px";
        ring.style.opacity = "0.7";
        ring.style.borderColor = "var(--accent-ink)";
        dot.style.transform = `translate(${dotX - 2.8}px, ${dotY - 2.8}px) scale(1.4)`;
        dot.style.background = "var(--accent-ink)";
      });
      el.addEventListener("mouseleave", () => {
        ring.style.width = "28px";
        ring.style.height = "28px";
        ring.style.opacity = "0.45";
        ring.style.borderColor = "var(--action)";
        dot.style.transform = `translate(${dotX - 2}px, ${dotY - 2}px) scale(1)`;
        dot.style.background = "var(--action)";
      });
    });

    document.addEventListener("mouseleave", () => {
      dot.style.opacity = "0";
      ring.style.opacity = "0";
    });
    document.addEventListener("mouseenter", () => {
      dot.style.opacity = "0.9";
      ring.style.opacity = "0.45";
    });
  }

  /* ---------- hero "impossible" word animation using GSAP ---------- */
  const heroEm = document.querySelector('.hero-title em');
  if (heroEm && window.gsap) {
    gsap.fromTo(
      heroEm,
      { scaleY: 1, transformOrigin: "center bottom", visibility: "visible" },
      { 
        scaleY: 1.18,
        ease: "power2.out",
        duration: 0.6,
        delay: 0.3,
        visibility: "visible",
      }
    );
  }

  /* ---------- hero title data-text for glitch effect ---------- */
  document.querySelectorAll(".hero-title .line").forEach((line) => {
    const text = line.textContent.trim();
    if (text) {
      line.setAttribute("data-text", text);
    }
  });

})();