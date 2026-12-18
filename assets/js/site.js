/* Long Island Pickleball Center — site behaviour (no dependencies) */
(function () {
  "use strict";

  /* ------------------------------------------------------------------
   * CONFIG — the only things the owner should need to edit.
   * ------------------------------------------------------------------ */
  var CONFIG = {
    // Form delivery. Get a free access key at https://web3forms.com
    // (enter 2024lipc@gmail.com, the key is emailed to you) and paste it here.
    // Until a key is set, forms fall back to opening a pre-filled email.
    formEndpoint: "https://api.web3forms.com/submit",
    formAccessKey: "",

    email: "2024lipc@gmail.com",

    // TODO(owner): confirm the front-desk number. The old site listed
    // 914-266-0377 as both "General #" and "Front Desk", and also listed
    // 516-916-3965 as "Front Desk". Change it here and it updates everywhere.
    phones: {
      main: { label: "914-266-0377", tel: "+19142660377" },
      juniors: { label: "516-388-7821", tel: "+15163887821" }
    },

    timeZone: "America/New_York",
    openHour: 7,   // 7:00 AM
    closeHour: 24  // midnight
  };

  /* Phone numbers ---------------------------------------------------- */
  document.querySelectorAll("[data-phone]").forEach(function (el) {
    var p = CONFIG.phones[el.getAttribute("data-phone")];
    if (!p) return;
    if (el.tagName === "A") el.href = "tel:" + p.tel;
    if (!el.hasAttribute("data-phone-keep-text")) el.textContent = p.label;
  });

  /* Mobile nav ------------------------------------------------------- */
  var menuBtn = document.querySelector(".menu-btn");
  var nav = document.getElementById("site-nav");
  if (menuBtn && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.textContent = open ? "Close" : "Menu";
    };
    menuBtn.addEventListener("click", function () {
      setOpen(!nav.classList.contains("open"));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setOpen(false); menuBtn.focus(); }
    });
  }

  /* Open / closed badge --------------------------------------------- */
  function hourInZone(date) {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: CONFIG.timeZone, hour: "numeric", minute: "numeric", hourCycle: "h23"
    }).formatToParts(date);
    var h = 0, m = 0;
    parts.forEach(function (p) {
      if (p.type === "hour") h = parseInt(p.value, 10) % 24;
      if (p.type === "minute") m = parseInt(p.value, 10);
    });
    return h + m / 60;
  }
  function isOpenAt(date) {
    var h = hourInZone(date);
    return h >= CONFIG.openHour && h < CONFIG.closeHour;
  }
  function renderStatus(date) {
    document.querySelectorAll("[data-open-status]").forEach(function (el) {
      var open = isOpenAt(date);
      el.setAttribute("data-open", String(open));
      el.textContent = open ? "Open now · until midnight" : "Closed now · opens at 7 AM";
    });
  }
  renderStatus(new Date());
  setInterval(function () { renderStatus(new Date()); }, 60 * 1000);

  /* Footer year ------------------------------------------------------ */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* Forms ------------------------------------------------------------ */
  function fieldLabel(form, name) {
    var el = form.querySelector('[name="' + name + '"]');
    if (!el) return name;
    var fs = el.closest("fieldset");
    if (fs && fs.querySelector("legend")) return fs.querySelector("legend").textContent.replace("*", "").trim();
    var lab = el.id && form.querySelector('label[for="' + el.id + '"]');
    return lab ? lab.childNodes[0].textContent.replace("*", "").trim() : name;
  }

  function collect(form) {
    var data = new FormData(form);
    var out = [];
    var seen = {};
    data.forEach(function (value, key) {
      if (key === "botcheck" || key === "subject" || key === "from_name" || key === "access_key") return;
      if (!String(value).trim()) return;
      if (seen[key] !== undefined) { out[seen[key]].value += ", " + value; return; }
      seen[key] = out.length;
      out.push({ key: key, label: fieldLabel(form, key), value: String(value) });
    });
    return out;
  }

  function validate(form) {
    var firstBad = null;
    form.querySelectorAll("input, select, textarea").forEach(function (el) {
      if (el.type === "checkbox" || el.type === "radio" || el.classList.contains("hp-input")) return;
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

  function mailtoFallback(form) {
    var subject = (form.querySelector('[name="subject"]') || {}).value || "Website enquiry";
    var lines = collect(form).map(function (f) { return f.label + ": " + f.value; });
    var href = "mailto:" + CONFIG.email +
      "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(lines.join("\n") + "\n\n(Sent from longislandpickleballcenter.com)");
    window.location.href = href;
    showStatus(form, "ok",
      "Your email app should open with this request filled in — just press send. " +
      "If nothing opened, email us at <a href=\"mailto:" + CONFIG.email + "\">" + CONFIG.email + "</a> " +
      "or call <a href=\"tel:" + CONFIG.phones.main.tel + "\">" + CONFIG.phones.main.label + "</a>.");
  }

  document.querySelectorAll("form[data-lipc-form]").forEach(function (form) {
    form.setAttribute("novalidate", "");
    form.querySelectorAll("fieldset[data-require-one] input").forEach(function (i) {
      i.addEventListener("change", function () {
        var msg = i.closest("fieldset").querySelector(".field-error");
        if (msg) msg.hidden = true;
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
      if (form.querySelector('[name="botcheck"]').checked) return; // bot

      if (!CONFIG.formAccessKey) { mailtoFallback(form); return; }

      var btn = form.querySelector('button[type="submit"]');
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Sending…";

      var data = new FormData(form);
      data.append("access_key", CONFIG.formAccessKey);
      data.append("from_name", "LIPC website");
      // Merge multi-select checkboxes into one readable line.
      var merged = {};
      collect(form).forEach(function (f) { merged[f.key] = f.value; });
      Object.keys(merged).forEach(function (k) { data.set(k, merged[k]); });

      fetch(CONFIG.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j.success !== false, j: j }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error((res.j && res.j.message) || "Request failed");
          form.reset();
          showStatus(form, "ok", form.getAttribute("data-success") ||
            "Thanks — we got it. Someone from LIPC will get back to you within 1–3 business days.");
        })
        .catch(function () {
          showStatus(form, "err",
            "That didn't go through. Please try again, call <a href=\"tel:" + CONFIG.phones.main.tel + "\">" +
            CONFIG.phones.main.label + "</a>, or email <a href=\"mailto:" + CONFIG.email + "\">" + CONFIG.email + "</a>.");
        })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  });

  // Exposed for tests
  window.LIPC = { config: CONFIG, isOpenAt: isOpenAt, renderStatus: renderStatus };
})();
