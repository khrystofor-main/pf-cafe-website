/* PF Café — language toggle, word splitting, count-up, and a small
   scroll engine that drives every animation the same way on phone and
   desktop (no dependency on native scroll-driven CSS support). */
(function () {
  "use strict";

  var docEl = document.documentElement;

  /* Motion gate. Testing overrides, comma-separated (?motion=force,js):
     force — animate despite OS reduce-motion; off — force static;
     js — use the JS scrub engine even where the native API exists. */
  var motionFlags = (new URLSearchParams(location.search).get("motion") || "").split(",");
  var mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function motionAllowed() {
    if (motionFlags.indexOf("force") !== -1) return true;
    if (motionFlags.indexOf("off") !== -1) return false;
    return !mqReduce.matches;
  }
  var reducedMotion = !motionAllowed();

  /* ---------------- i18n dictionary ----------------
     Czech is the primary language; copy is demo placeholder text. */
  var I18N = {
    "hero.eyebrow":      { cs: "Kavárna · Brno", en: "Café · Brno" },
    "hero.tag":          { cs: "Káva na Dominikánském náměstí", en: "Coffee on Dominican Square" },
    "hero.hint":         { cs: "Posouvejte", en: "Scroll" },
    "story.title":       { cs: "Zastavte se na chvíli", en: "Stop for a while" },
    "story.p1": {
      cs: "Uprostřed Brna, pár kroků od Zelného trhu, voní čerstvě umletá káva. PF Café je místo, kde se nikam nespěchá — espresso dostane svůj čas a mléčná pěna svůj vzor.",
      en: "In the middle of Brno, a few steps from the Cabbage Market, freshly ground coffee fills the air. PF Café is a place where nobody hurries — the espresso gets its time and the milk foam gets its pattern."
    },
    "story.p2": {
      cs: "Zrna vybíráme od malých pražíren a nabídku měníme podle nálady města. Ať si dáte flat white u okna, nebo filtr mezi rostlinami, chceme, abyste odcházeli o chlup pomalejší a o dost spokojenější.",
      en: "We source beans from small roasteries and change the menu with the mood of the city. Whether you take a flat white by the window or a filter among the plants, we want you to leave a touch slower and a lot happier."
    },
    "fact.addr":         { cs: "Dominikánské nám. 1A, Brno", en: "Dominikánské nám. 1A, Brno" },
    "fact.rating":       { cs: "4,7 na Google", en: "4.7 on Google" },
    "fact.hours":        { cs: "Denně 9:00–22:00", en: "Daily 9:00–22:00" },
    "fact.coffee":       { cs: "Výběrová káva", en: "Specialty coffee" },
    "gallery.title":     { cs: "Galerie", en: "Gallery" },
    "rating.title":      { cs: "Co říkají hosté", en: "What guests say" },
    "rating.count":      { cs: "hodnocení na Google", en: "reviews on Google" },
    "rating.link":       { cs: "Přečíst recenze", en: "Read the reviews" },
    "contact.title":     { cs: "Kde nás najdete", en: "Where to find us" },
    "contact.hoursLabel":{ cs: "Otevřeno denně", en: "Open daily" },
    "contact.directions":{ cs: "Navigovat", en: "Directions" },
    "contact.call":      { cs: "Zavolat", en: "Call us" },
    "footer.note": {
      cs: "Ukázkový web. Fotografie: Nathan Dumlao, Nadia Valko, Toa Heftiba (Unsplash).",
      en: "Demo website. Photos: Nathan Dumlao, Nadia Valko, Toa Heftiba (Unsplash)."
    }
  };

  var lang = localStorage.getItem("pf-lang");
  if (lang !== "cs" && lang !== "en") lang = "cs";

  /* ---------------- word splitting (for word-by-word reveals) ---------------- */
  function splitWords(el) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach(function (w, i) {
      var span = document.createElement("span");
      span.className = "word";
      span.style.setProperty("--w", i);
      span.textContent = w;
      el.appendChild(span);
      if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
  }

  function applyLang(next) {
    lang = next;
    localStorage.setItem("pf-lang", lang);
    docEl.lang = lang;

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var entry = I18N[el.getAttribute("data-i18n")];
      if (!entry) return;
      el.textContent = entry[lang];
      if (el.hasAttribute("data-split")) splitWords(el);
    });

    var btn = document.getElementById("langToggle");
    btn.textContent = lang === "cs" ? "EN" : "CZ";
    btn.setAttribute("aria-label", lang === "cs" ? "Switch to English" : "Přepnout do češtiny");

    renderNumbers(counted ? 1 : 0);
  }

  /* ---------------- count-up rating ---------------- */
  var ratingEl = document.getElementById("ratingNum");
  var countEl = document.getElementById("countNum");
  var counted = false;

  function renderNumbers(progress) {
    var rating = 4.7 * progress;
    var count = Math.round(518 * progress);
    ratingEl.textContent = rating.toFixed(1).replace(".", lang === "cs" ? "," : ".");
    countEl.textContent = String(count);
  }

  function runCountUp() {
    if (counted) return;
    counted = true;
    if (reducedMotion) { renderNumbers(1); return; }
    var start = null;
    var DURATION = 1400;
    function frame(ts) {
      if (start === null) start = ts;
      var t = Math.min((ts - start) / DURATION, 1);
      var eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      renderNumbers(eased);
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------------- scrub engines (hero text + gallery) ----------------
     Native engine (html.sda): CSS scroll-driven animations do everything
     on the compositor — perfectly synced to the finger. Preferred.
     JS engine (html.jsa): only where the native API is missing. A rAF
     loop lerps toward the scroll position, so sparse mobile scroll
     events still produce smooth motion instead of steps. */
  var heroEl, galleryEl, heroTop = 0, heroLen = 1, galTop = 0, galLen = 1;
  var hpT = 0, gpT = 0, hpC = 0, gpC = 0;   // T = target, C = current (lerped)
  var rafId = null, snapTimer = 0, lastW = window.innerWidth;

  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  function measure() {
    var vh = window.innerHeight;
    var sy = window.scrollY || window.pageYOffset;
    heroTop = heroEl.getBoundingClientRect().top + sy;
    // Hero is not pinned: progress 0 → 1 while it scrolls out of view.
    heroLen = Math.max(1, heroEl.offsetHeight);
    galTop = galleryEl.getBoundingClientRect().top + sy;
    galLen = Math.max(1, galleryEl.offsetHeight - vh);
  }

  function readTargets() {
    var y = window.scrollY || window.pageYOffset;
    hpT = clamp01((y - heroTop) / heroLen);
    gpT = clamp01((y - galTop) / galLen);
  }

  function writeVars() {
    heroEl.style.setProperty("--hp", hpC.toFixed(4));
    galleryEl.style.setProperty("--gp", gpC.toFixed(4));
  }

  function tick() {
    var settled = true;
    hpC += (hpT - hpC) * 0.28;
    gpC += (gpT - gpC) * 0.28;
    if (Math.abs(hpT - hpC) < 0.001) { hpC = hpT; } else { settled = false; }
    if (Math.abs(gpT - gpC) < 0.001) { gpC = gpT; } else { settled = false; }
    writeVars();
    rafId = settled ? null : requestAnimationFrame(tick);
  }

  function onScroll() {
    readTargets();
    if (rafId === null) rafId = requestAnimationFrame(tick);
    // rAF can be throttled (hidden tabs, odd WebViews): snap shortly after
    // the last scroll event so the scrub never sticks mid-way.
    clearTimeout(snapTimer);
    snapTimer = setTimeout(function () { hpC = hpT; gpC = gpT; writeVars(); }, 150);
  }

  function startJsEngine() {
    measure();
    readTargets();
    hpC = hpT; gpC = gpT;
    writeVars();

    window.addEventListener("scroll", onScroll, { passive: true });
    // Phone URL bars fire height-only resizes mid-scroll; re-measuring then
    // makes the scrub jump. Only react to real width changes.
    window.addEventListener("resize", function () {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      measure(); onScroll();
    }, { passive: true });
    window.addEventListener("orientationchange", function () {
      setTimeout(function () { lastW = window.innerWidth; measure(); onScroll(); }, 250);
    });
    // images finishing load can shift layout → re-measure
    window.addEventListener("load", function () { measure(); onScroll(); });
  }

  function enableMotion() {
    docEl.classList.add("anim");
    heroEl = document.getElementById("hero");
    galleryEl = document.querySelector(".gallery");

    var native = motionFlags.indexOf("js") === -1 &&
      CSS.supports("animation-timeline: view()");
    docEl.classList.add(native ? "sda" : "jsa");
    if (!native) startJsEngine();

    // Reveal-on-enter for everything that isn't a scrub (both engines).
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

    document.querySelectorAll(
      ".split-head, .story__p, .card, .io-reveal, .parallax, .contact__info"
    ).forEach(function (el) { io.observe(el); });
  }

  /* ---------------- init ---------------- */
  document.addEventListener("DOMContentLoaded", function () {
    applyLang(lang);

    document.getElementById("langToggle").addEventListener("click", function () {
      applyLang(lang === "cs" ? "en" : "cs");
    });

    document.getElementById("year").textContent = String(new Date().getFullYear());

    // top bar appears once the hero has scrolled away (independent of motion)
    var topbar = document.getElementById("topbar");
    new IntersectionObserver(function (entries) {
      topbar.classList.toggle("show", !entries[0].isIntersecting);
    }, { rootMargin: "-1px 0px 0px 0px" }).observe(document.getElementById("hero"));

    // count-up trigger
    new IntersectionObserver(function (entries, obs) {
      if (entries[0].isIntersecting) { runCountUp(); obs.disconnect(); }
    }, { threshold: 0.4 }).observe(document.getElementById("rating"));

    if (motionAllowed()) enableMotion();
  });
})();
