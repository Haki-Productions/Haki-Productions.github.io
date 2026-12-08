/* ============================================================
   HAKI PRODUCTIONS  /  hero motion layer (Task 1)
   Thunder / fire / magic hero motion via GSAP + Lenis.
   - Lenis + GSAP loaded by CDN <script> on index.html only.
   - Respects prefers-reduced-motion: reduce (off switch).
   - Pauses when tab hidden (document.visibilityState), resumes on visible.
   - One authored entrance only; no scroll-triggered/staggered reveals.
   ============================================================ */
(function () {
  "use strict";

  var gsap = window.gsap;
  var Lenis = window.Lenis;

  var motionLayer = {
    _tl: null,
    _lenis: null,
    _reduce: null,
    _anims: [],
    _running: false,

    /* ---------- public API ---------- */

    init: function () {
      if (motionLayer._running) return;

      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (reduced.matches) return; // off switch: no motion at all

      motionLayer._reduce = reduced;
      if (reduced.addEventListener) {
        reduced.addEventListener("change", motionLayer._onReduceChange, false);
      }

      /* Lenis smooth-scroll instance (document-level, landing page only).
         .hero is not independently scrollable, so Lenis smooths document
         scroll while the GSAP layer stays hero-scoped. Anchor / skip-link
         clicks still jump natively; Lenis only smooths wheel/touch scroll. */
      if (Lenis) {
        motionLayer._lenis = new Lenis({
          wrapper: window,
          content: document.documentElement,
          smoothWheel: true,
          syncTouch: false,
          duration: 1.2,
          easing: function (t) {
            return Math.min(1, 1.001 - Math.pow(2, -10 * t));
          },
          lerp: 0.1,
          infinite: false,
        });

        function raf(time) {
          if (motionLayer._lenis && !motionLayer._lenis.isStopped) {
            motionLayer._lenis.raf(time);
          }
          requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);
      }

      motionLayer._buildElements();
      motionLayer._buildTimeline();

      document.addEventListener("visibilitychange", motionLayer._onVisibilityChange, false);
      if (document.visibilityState === "hidden") motionLayer.pause();

      motionLayer._running = true;
    },

    pause: function () {
      motionLayer._anims.forEach(function (a) {
        if (a && typeof a.pause === "function") a.pause();
      });
      if (motionLayer._lenis) motionLayer._lenis.stop();
    },

    resume: function () {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      motionLayer._anims.forEach(function (a) {
        if (a && typeof a.resume === "function") a.resume();
      });
      if (motionLayer._lenis) motionLayer._lenis.start();
    },

    destroy: function () {
      motionLayer.pause();
      motionLayer._anims.forEach(function (a) {
        if (a && typeof a.kill === "function") a.kill();
      });
      motionLayer._anims = [];
      if (motionLayer._tl) { motionLayer._tl.kill(); motionLayer._tl = null; }
      if (motionLayer._lenis) { motionLayer._lenis.destroy(); motionLayer._lenis = null; }
      document.removeEventListener("visibilitychange", motionLayer._onVisibilityChange, false);
      if (motionLayer._reduce && motionLayer._reduce.removeEventListener) {
        motionLayer._reduce.removeEventListener("change", motionLayer._onReduceChange, false);
      }
      motionLayer._running = false;
    },

    /* ---------- internals ---------- */

    _onReduceChange: function (e) {
      if (e.matches) motionLayer.pause();
      else motionLayer.resume();
    },

    _onVisibilityChange: function () {
      if (document.visibilityState === "hidden") motionLayer.pause();
      else motionLayer.resume();
    },

    _buildElements: function () {
      var hero = document.querySelector(".hero");
      if (!hero) return;

      var container = hero.querySelector(".hero-motion");
      if (!container) {
        container = document.createElement("div");
        container.className = "hero-motion";
        container.setAttribute("aria-hidden", "true");
        hero.insertBefore(container, hero.firstChild);
      }
      container.setAttribute("aria-hidden", "true");

      var thunder = container.querySelector(".thunder");
      var fire = container.querySelector(".fire");
      var magic = container.querySelector(".magic");

      if (!thunder || !fire || !magic) {
        if (!thunder) { thunder = document.createElement("div"); thunder.className = "thunder"; container.appendChild(thunder); }
        if (!fire) { fire = document.createElement("div"); fire.className = "fire"; container.appendChild(fire); }
        if (!magic) { magic = document.createElement("div"); magic.className = "magic"; container.appendChild(magic); }
      }

      motionLayer._els = {
        container: container,
        thunder: thunder,
        fire: fire,
        magic: magic,
      };
    },

    _buildTimeline: function () {
      var els = motionLayer._els;
      if (!gsap || !els) return;

      /* Thunder: white full-screen flash at random intervals, short duration. */
      function thunderFlash() {
        if (!els.thunder) return;
        var flash = gsap.to(els.thunder, {
          opacity: 1,
          duration: 0.04,
          ease: "none",
          onComplete: function () {
            gsap.to(els.thunder, { opacity: 0, duration: 0.12, ease: "none" });
          },
        });
        motionLayer._anims.push(flash);
        gsap.delayedCall(1.4 + Math.random() * 4.6, thunderFlash);
      }
      thunderFlash();

      /* Fire flicker: orange/yellow scale + opacity pulse. */
      var fire = gsap.to(els.fire, {
        scale: 1 + Math.random() * 0.12,
        opacity: 0.3 + Math.random() * 0.25,
        duration: 0.12 + Math.random() * 0.2,
        repeat: -1,
        yoyo: true,
        ease: "none",
      });
      motionLayer._anims.push(fire);

      /* Magic glow: purple/blue pulse behind hero. */
      var magic = gsap.to(els.magic, {
        opacity: 0.25 + Math.random() * 0.2,
        scale: 1 + Math.random() * 0.2,
        duration: 2 + Math.random() * 2,
        repeat: -1,
        yoyo: true,
        ease: "none",
      });
      motionLayer._anims.push(magic);
    },
  };

  window.motionLayer = motionLayer;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", motionLayer.init.bind(motionLayer), false);
  } else {
    motionLayer.init();
  }
})();
