/* Long Island Pickleball Center site behaviour (no dependencies).
 * Content (phones, hours, email) comes from the <body> data attributes,
 * which are rendered from src/_data/site.yml. Edit that file, not this one. */
(function () {
  "use strict";

  var body = document.body;
  var TZ = "America/New_York";
  var PHONE = body.getAttribute("data-phone") || "";
  var EMAIL = body.getAttribute("data-email") || "";
  var PREVIEW = body.getAttribute("data-preview") === "true";

  function hhmmToHours(s, fallback) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(s || "");
    return m ? parseInt(m[1], 10) + parseInt(m[2], 10) / 60 : fallback;
  }
  var OPEN = hhmmToHours(body.getAttribute("data-open"), 7);
  var CLOSE = hhmmToHours(body.getAttribute("data-close"), 24);

  function telHref(p) {
    var d = String(p).replace(/\D/g, "");
    return "tel:+" + (d.length === 10 ? "1" + d : d);
  }
  function fmtHour(h) {
    if (h === 0 || h === 24) return "midnight";
    if (h === 12) return "noon";
    var hr = Math.floor(h), min = Math.round((h - hr) * 60);
    return (hr % 12 || 12) + (min ? ":" + String(min).padStart(2, "0") : "") + (hr < 12 ? " AM" : " PM");
  }

  /* Mobile nav ------------------------------------------------------- */
  var menuBtn = document.querySelector(".menu-btn");
  var nav = document.getElementById("site-nav");
  if (menuBtn && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.textContent = open ? "Close" : "Menu";
    };
    menuBtn.addEventListener("click", function () { setOpen(!nav.classList.contains("open")); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setOpen(false); menuBtn.focus(); }
    });
  }

  /* Time helpers (New York time) ------------------------------------ */
  function nyParts(date) {
    var out = {};
    new Intl.DateTimeFormat("en-US", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "numeric", minute: "numeric", hourCycle: "h23"
    }).formatToParts(date).forEach(function (p) { out[p.type] = p.value; });
    return out;
  }
  function nyHour(date) {
    var p = nyParts(date);
    return (parseInt(p.hour, 10) % 24) + parseInt(p.minute, 10) / 60;
  }
  function nyDate(date) { // "YYYY-MM-DD"
    var p = nyParts(date);
    return p.year + "-" + p.month + "-" + p.day;
  }

  /* Open / closed badge --------------------------------------------- */
  function isOpenAt(date) {
    var h = nyHour(date);
    return h >= OPEN && h < CLOSE;
  }
  function renderStatus(date) {
    var open = isOpenAt(date);
    document.querySelectorAll("[data-open-status]").forEach(function (el) {
      el.setAttribute("data-open", String(open));
      el.textContent = open ? "Open now · until " + fmtHour(CLOSE) : "Closed now · opens at " + fmtHour(OPEN);
    });
  }

  /* Announcements: show only between start and end (inclusive) ------- */
  function renderAnnouncements(date) {
    var today = nyDate(date);
    document.querySelectorAll(".announce").forEach(function (el) {
      var s = el.getAttribute("data-start"), e = el.getAttribute("data-end");
      el.hidden = (s && today < s) || (e && today > e);
    });
  }

  function tick() { var now = new Date(); renderStatus(now); renderAnnouncements(now); }
  tick();
  setInterval(tick, 60 * 1000);

  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* Scroll reveal ---------------------------------------------------- *
   * Content stays visible unless this runs successfully. */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduce) {
    var targets = document.querySelectorAll(
      "main .section-head, main .ways li, main .card, main .person, main .roster li, " +
      "main .steps li, main .faq details, main .form, main .list-check, main .contact-list, main .notice, main aside"
    );
    var counts = new Map();
    targets.forEach(function (el) {
      var n = counts.get(el.parentNode) || 0;
      counts.set(el.parentNode, n + 1);
      el.setAttribute("data-reveal", "");
      el.style.setProperty("--d", Math.min(n, 5) * 70 + "ms");
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    document.documentElement.classList.add("anim");
    targets.forEach(function (el) { io.observe(el); });
    var revealAll = function () { targets.forEach(function (el) { el.classList.add("in"); }); };
    // Fast scrolls can skip past an element between observer checks. Anything
    // that is at or above the bottom of the screen must be visible, always.
    var pending = false;
    var revealPassed = function () {
      pending = false;
      var limit = window.innerHeight;
      targets.forEach(function (el) {
        if (!el.classList.contains("in") && el.getBoundingClientRect().top < limit) {
          el.classList.add("in"); io.unobserve(el);
        }
      });
    };
    window.addEventListener("scroll", function () {
      if (!pending) { pending = true; requestAnimationFrame(revealPassed); }
    }, { passive: true });
    revealPassed();
    window.addEventListener("beforeprint", revealAll);
    // Safety net: if nothing has revealed after 3s, the observer isn't working. Show everything.
    setTimeout(function () { if (!document.querySelector("[data-reveal].in")) revealAll(); }, 3000);
    // Jumping to an anchor (e.g. #request) should never land on hidden content.
    window.addEventListener("hashchange", revealAll);
    if (location.hash) revealAll();
  }

  /* Forms (Netlify Forms) -------------------------------------------- */
  function validate(form) {
    var firstBad = null;
    form.querySelectorAll("input, select, textarea").forEach(function (el) {
      if (el.type === "checkbox" || el.type === "radio" || el.type === "hidden" || el.name === "bot-field") return;
      var bad = !el.checkValidity();
      el.setAttribute("aria-invalid", String(bad));
      if (bad && !firstBad) firstBad = el;
    });
    form.querySelectorAll("fieldset[data-require-one]").forEach(function (fs) {
      var any = fs.querySelector("input:checked");
      var msg = fs.querySelector(".field-error");
      if (msg) msg.hidden = !!any;
      if (!any && !firstBad) firstBad = fs.querySelector("input");
    });
    if (firstBad) {
      firstBad.focus();
      if (firstBad.reportValidity) firstBad.reportValidity();
      return false;
    }
    return true;
  }

  function showStatus(form, kind, html) {
    var box = form.querySelector(".form-status");
    box.className = "form-status form-status--" + kind;
    box.innerHTML = html;
    box.hidden = false;
    box.focus();
  }

  var fallbackHtml = "call <a href=\"" + telHref(PHONE) + "\">" + PHONE + "</a> or email " +
    "<a href=\"mailto:" + EMAIL + "\">" + EMAIL + "</a>";

  function encode(form) {
    // Merge repeated checkbox values into one readable line.
    var merged = {}, order = [];
    new FormData(form).forEach(function (v, k) {
      if (!(k in merged)) { merged[k] = String(v); order.push(k); }
      else merged[k] += ", " + v;
    });
    return order.map(function (k) {
      return encodeURIComponent(k) + "=" + encodeURIComponent(merged[k]);
    }).join("&");
  }

  document.querySelectorAll("form[data-lipc-form]").forEach(function (form) {
    form.setAttribute("novalidate", "");
    form.querySelectorAll("fieldset[data-require-one] input").forEach(function (i) {
      i.addEventListener("change", function () {
        var msg = i.closest("fieldset").querySelector(".field-error");
        if (msg && i.closest("fieldset").querySelector("input:checked")) msg.hidden = true;
      });
    });
    form.querySelectorAll("input, select, textarea").forEach(function (el) {
      el.addEventListener("input", function () {
        if (el.getAttribute("aria-invalid") === "true" && el.checkValidity()) el.setAttribute("aria-invalid", "false");
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(form)) return;
      var hp = form.querySelector('[name="bot-field"]');
      if (hp && hp.value) return; // bot

      if (PREVIEW) {
        showStatus(form, "ok", "Preview only: on the live site this request is sent to " + EMAIL + ". Nothing was sent.");
        return;
      }

      var btn = form.querySelector('button[type="submit"]');
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Sending…";

      fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: encode(form)
      })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          form.reset();
          showStatus(form, "ok", "Thanks, we've got it. Someone from LIPC will get back to you within 1–3 business days. " +
            "If it's urgent, " + fallbackHtml + ".");
        })
        .catch(function () {
          showStatus(form, "err", "That didn't go through. Please try again, or " + fallbackHtml + ".");
        })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  });

  // Exposed for tests.
  window.LIPC = { isOpenAt: isOpenAt, renderStatus: renderStatus, renderAnnouncements: renderAnnouncements, nyDate: nyDate };
})();
