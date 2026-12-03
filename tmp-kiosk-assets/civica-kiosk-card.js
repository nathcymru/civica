/*
 * civica-kiosk-card
 * Full-screen kiosk card: large clock and date top left, glass action buttons stacked on the right.
 * Needs no card-mod. Styles live in the card's own shadow root.
 *
 * Button options:
 *   active: [{entity, state}]      shows as active while every pair matches
 *   modified: {engaged, ok}        input_boolean ids; shows a "changed" marker while engaged is on and ok is off
 *   care: {...}                    turns the button into the care toggle (see _buildCare)
 *
 * Why the care label is a stack of translations in one grid cell: the cell takes the size of the
 * longest text, so the button never changes size while the languages rotate.
 */
class CivicaKioskCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._timer = null;
    this._rot = null;
    this._items = [];
    this._care = null;
    this._paused = false;
    this._pin = null; // index of a pinned language, or null for automatic
    this._cur = 0;
    this._busy = new WeakSet();
  }

  setConfig(config) {
    if (!config || !Array.isArray(config.buttons)) {
      throw new Error("civica-kiosk-card needs a buttons list");
    }
    this._config = config;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._updateActive();
  }

  getCardSize() {
    return 12;
  }

  connectedCallback() {
    this._tick();
    this._timer = window.setInterval(() => this._tick(), 1000);
    const interval = (this._care && this._care.interval) || 5000;
    this._rot = window.setInterval(() => this._advance(), interval);
  }

  disconnectedCallback() {
    if (this._timer) window.clearInterval(this._timer);
    if (this._rot) window.clearInterval(this._rot);
    this._timer = null;
    this._rot = null;
  }

  _tick() {
    const root = this.shadowRoot;
    if (!root) return;
    const now = new Date();
    const time = root.querySelector(".time");
    const date = root.querySelector(".date");
    if (time) {
      time.textContent = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    }
    if (date) {
      date.textContent = now.toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
      });
    }
    this._updateCountdown();
  }

  _state(entity) {
    return this._hass && this._hass.states ? this._hass.states[entity] : undefined;
  }

  _updateActive() {
    if (!this._hass) return;
    for (const item of this._items) {
      const conds = item.button.active;
      const on =
        Array.isArray(conds) &&
        conds.length > 0 &&
        conds.every((c) => {
          const s = this._state(c.entity);
          return s && s.state === c.state;
        });
      item.el.classList.toggle("active", on);
      item.el.setAttribute("aria-pressed", on ? "true" : "false");

      const m = item.button.modified;
      if (m) {
        const engaged = this._state(m.engaged);
        const ok = this._state(m.ok);
        const changed = !!(engaged && engaged.state === "on" && ok && ok.state !== "on");
        item.el.classList.toggle("modified", changed);
        item.mark.setAttribute("aria-label", changed ? "Changed since it was pressed" : "");
      }
    }
    this._updateCare();
    this._updateCountdown();
  }

  // ---- care button -------------------------------------------------------------------------

  _enabledLangs() {
    const care = this._care;
    return care ? care.languages.filter((l) => l.enabled !== false) : [];
  }

  _careActive() {
    const care = this._care;
    const s = care && this._state(care.entity);
    return !!(s && s.state === "on");
  }

  _updateCare() {
    const care = this._care;
    if (!care || !care.parts) return;
    const active = this._careActive();
    for (const p of care.parts) {
      p.span.textContent = active ? p.lang.finish : p.lang.start;
    }
    care.img.src = active ? care.images.active : care.images.inactive;
    const first = this._enabledLangs()[0];
    care.el.setAttribute("aria-label", first ? (active ? first.finish : first.start) : "Care");
  }

  _showLang(idx) {
    const care = this._care;
    if (!care || !care.parts) return;
    const reduce = this._reduceMotion();
    care.label.classList.toggle("static", reduce);
    care.parts.forEach((p, i) => {
      const on = reduce || i === idx;
      p.span.classList.toggle("on", on);
      // Only the visible translation is exposed to assistive technology
      if (on) p.span.removeAttribute("aria-hidden");
      else p.span.setAttribute("aria-hidden", "true");
    });
    // Screen readers use the English name set on the button, so the stack is presentation only
  }

  _reduceMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  _advance() {
    const care = this._care;
    if (!care || !care.parts || this._paused || this._pin !== null || this._reduceMotion()) return;
    if (care.parts.length < 2) return;
    this._cur = (this._cur + 1) % care.parts.length;
    this._showLang(this._cur);
  }

  _updateCountdown() {
    const care = this._care;
    if (!care || !care.cd) return;
    const t = care.timer ? this._state(care.timer) : undefined;
    let secs = null;
    if (t && t.state === "active" && t.attributes && t.attributes.finishes_at) {
      secs = Math.max(0, Math.ceil((new Date(t.attributes.finishes_at).getTime() - Date.now()) / 1000));
    } else if (t && t.state === "paused" && t.attributes && t.attributes.remaining) {
      const parts = String(t.attributes.remaining).split(":").map(Number);
      secs = parts[0] * 3600 + parts[1] * 60 + Math.round(parts[2] || 0);
    }
    if (secs === null || this._careActive()) {
      care.cd.hidden = true;
      return;
    }
    const m = Math.floor(secs / 60);
    const s = String(secs % 60).padStart(2, "0");
    care.cd.textContent = m + ":" + s;
    care.cd.setAttribute("aria-label", "Lights switch off in " + secs + " seconds");
    care.cd.hidden = false;
  }

  _buildCare(b, el, label) {
    const c = b.care;
    const langs = c.languages || [];
    this._care = {
      el,
      entity: c.entity,
      timer: c.timer,
      images: c.images,
      languages: langs,
      interval: c.interval || 5000,
      parts: [],
    };
    const care = this._care;
    label.className = "carelabel";
    label.textContent = "";
    for (const l of langs.filter((x) => x.enabled !== false)) {
      const span = document.createElement("span");
      span.className = "lang";
      span.setAttribute("lang", l.lang);
      span.textContent = l.start;
      label.appendChild(span);
      care.parts.push({ lang: l, span });
    }
    care.label = label;
    return care;
  }

  _buildCareControls(row) {
    const care = this._care;
    const ctl = document.createElement("div");
    ctl.className = "carectl";

    const pause = document.createElement("button");
    pause.type = "button";
    pause.className = "mini";
    pause.setAttribute("aria-label", "Pause the changing languages");
    pause.setAttribute("aria-pressed", "false");
    pause.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 19h4V5h-4M6 19h4V5H6z"/></svg>';
    pause.addEventListener("click", () => {
      this._paused = !this._paused;
      pause.setAttribute("aria-pressed", this._paused ? "true" : "false");
      pause.setAttribute(
        "aria-label",
        this._paused ? "Resume the changing languages" : "Pause the changing languages"
      );
    });

    const choose = document.createElement("button");
    choose.type = "button";
    choose.className = "mini";
    choose.setAttribute("aria-label", "Language: automatic. Press to choose a language");
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.setAttribute("aria-hidden", "true");
    tag.textContent = "Auto";
    choose.appendChild(tag);
    choose.addEventListener("click", () => {
      const n = care.parts.length;
      if (n < 2) return;
      // Auto, then each language in turn, then back to auto
      this._pin = this._pin === null ? 0 : this._pin + 1 >= n ? null : this._pin + 1;
      if (this._pin === null) {
        tag.textContent = "Auto";
        choose.setAttribute("aria-label", "Language: automatic. Press to choose a language");
      } else {
        const l = care.parts[this._pin].lang;
        tag.textContent = l.short || l.lang.slice(0, 2).toUpperCase();
        tag.setAttribute("lang", l.lang);
        choose.setAttribute("aria-label", "Language: " + (l.name || l.lang) + ". Press to change");
        this._cur = this._pin;
        this._showLang(this._pin);
      }
      if (this._pin === null) tag.removeAttribute("lang");
    });

    ctl.appendChild(pause);
    ctl.appendChild(choose);
    row.insertBefore(ctl, row.firstChild);
  }

  // ---- actions -----------------------------------------------------------------------------

  async _call(action) {
    const [domain, service] = String(action.service).split(".");
    const target = action.entity_id ? { entity_id: action.entity_id } : undefined;
    await this._hass.callService(domain, service, action.data || {}, target);
  }

  async _press(button, el) {
    // One press at a time per button, so a double tap cannot toggle twice
    if (this._busy.has(el)) return;
    this._busy.add(el);
    el.classList.add("pressed");
    window.setTimeout(() => el.classList.remove("pressed"), 400);
    try {
      let actions = button.actions || [];
      if (button.care) {
        // Read the live state at the moment of the press
        actions = this._careActive() ? button.care.finish : button.care.start;
      }
      for (const action of actions) {
        await this._call(action);
      }
    } finally {
      this._busy.delete(el);
    }
  }

  _extraCss() {
    return (
      ".exit{position:absolute;left:24px;bottom:24px;width:48px;height:48px;padding:0;display:flex;align-items:center;justify-content:center;" +
      "border-radius:50%;border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.14);color:#fff;cursor:pointer;" +
      "-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 6px 20px rgba(11,12,12,.2);}" +
      ".exit:hover{background:rgba(255,255,255,.26);}" +
      ".exit:focus-visible{outline:4px solid #FFDD00;outline-offset:3px;}" +
      ".exit svg{width:22px;height:22px;}" +
      "dialog{border:0;padding:0;background:#fff;color:#0B0C0C;width:min(92vw,420px);border-radius:0;" +
      "box-shadow:0 8px 40px rgba(11,12,12,.45);font-family:inherit;}" +
      "dialog::backdrop{background:rgba(11,12,12,.6);}" +
      ".dlg{padding:24px;}" +
      ".dlg h2{margin:0 0 12px;font-size:28px;font-weight:700;line-height:1.15;}" +
      ".dlg p{margin:0 0 20px;font-size:19px;line-height:1.3;}" +
      ".dlg label{display:block;margin-bottom:8px;font-size:19px;font-weight:700;}" +
      ".dlg input{width:100%;box-sizing:border-box;height:56px;padding:4px 12px;border:2px solid #0B0C0C;border-radius:0;" +
      "background:#fff;color:#0B0C0C;font:inherit;font-size:28px;letter-spacing:.4em;}" +
      ".dlg input:focus{outline:3px solid #FFDD00;outline-offset:0;box-shadow:inset 0 0 0 2px #0B0C0C;}" +
      ".dlg input.bad{border-color:#CA3535;}" +
      ".dlg .err{margin:0 0 16px;padding-left:12px;border-left:5px solid #CA3535;color:#CA3535;font-weight:700;font-size:19px;}" +
      ".dlg .actions{display:flex;align-items:center;gap:24px;margin-top:24px;}" +
      ".dlg .go{min-height:44px;padding:8px 16px 7px;border:2px solid transparent;border-radius:0;background:#0F7A52;color:#fff;" +
      "box-shadow:0 2px 0 #0B0C0C;font:inherit;font-size:19px;cursor:pointer;}" +
      ".dlg .go:hover{background:#0B5F3F;}" +
      ".dlg .go:focus-visible{background:#FFDD00;color:#0B0C0C;outline:3px solid transparent;}" +
      ".dlg .cancel{padding:0;border:0;background:none;color:#1D70B8;font:inherit;font-size:19px;text-decoration:underline;cursor:pointer;}" +
      ".dlg .cancel:focus-visible{outline:3px solid #FFDD00;outline-offset:2px;}"
    );
  }

  _careCss() {
    return (
      // The row keeps the pause and language controls beside the care button
      ".row{display:flex;align-items:center;gap:10px;pointer-events:none;}" +
      ".carectl{display:flex;flex-direction:column;gap:4px;pointer-events:auto;}" +
      ".mini{width:48px;height:48px;min-width:48px;padding:0;display:flex;align-items:center;justify-content:center;" +
      "border-radius:50%;border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.14);color:#fff;cursor:pointer;" +
      "font:inherit;font-size:13px;font-weight:600;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);" +
      "-webkit-tap-highlight-color:transparent;}" +
      ".mini:hover{background:rgba(255,255,255,.26);}" +
      ".mini[aria-pressed=true]{background:rgba(255,255,255,.4);}" +
      ".mini:focus-visible{outline:4px solid #FFDD00;outline-offset:3px;}" +
      ".mini svg{width:22px;height:22px;}" +
      ".carelabel{display:grid;flex:1 1 auto;min-width:0;text-align:left;}" +
      ".carelabel .lang{grid-area:1/1;align-self:center;font-size:20px;line-height:1.35;letter-spacing:normal;" +
      "opacity:0;transition:opacity .6s ease;overflow-wrap:anywhere;}" +
      ".carelabel .lang.on{opacity:1;}" +
      ".carelabel .lang:lang(bn){font-family:'Noto Sans Bengali','Bangla Sangam MN',sans-serif;font-weight:600;line-height:1.5;}" +
      ".carelabel .lang:lang(hi){font-family:'Noto Sans Devanagari','Devanagari Sangam MN',sans-serif;font-weight:600;line-height:1.5;}" +
      // Reduced motion: every translation shows at once, with no fading or changing
      ".carelabel.static .lang{grid-area:auto;opacity:1;transition:none;font-size:16px;line-height:1.35;}" +
      ".carelabel.static .lang:lang(bn),.carelabel.static .lang:lang(hi){line-height:1.5;}" +
      "@media (prefers-reduced-motion:reduce){.carelabel .lang{transition:none;}.buttons button{transition:none;}}" +
      ".cd{position:absolute;right:12px;bottom:8px;padding:1px 9px;border-radius:12px;background:rgba(11,12,12,.6);" +
      "color:#fff;font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;text-shadow:none;}" +
      ".mark{display:none;position:absolute;top:10px;right:12px;width:24px;height:24px;border-radius:50%;" +
      "background:#fff;color:#0B0C0C;align-items:center;justify-content:center;text-shadow:none;}" +
      ".buttons button.modified .mark{display:flex;}" +
      ".buttons button.modified .tick{display:none;}" +
      ".buttons button.modified{border-style:dashed;}" +
      ".mark svg{width:16px;height:16px;}"
    );
  }

  _buildExit(stage) {
    const cfg = this._config.exit;
    if (!cfg || !cfg.pin) return;
    const root = this.shadowRoot;
    const open = document.createElement("button");
    open.type = "button";
    open.className = "exit";
    open.setAttribute("aria-label", "Exit kiosk");
    open.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg>';
    stage.appendChild(open);

    const dlg = document.createElement("dialog");
    dlg.setAttribute("aria-labelledby", "exit-title");
    dlg.innerHTML =
      '<form class="dlg" method="dialog" novalidate>' +
      '<h2 id="exit-title">Exit kiosk</h2>' +
      '<p>Enter your PIN to go to the Home Assistant overview.</p>' +
      '<div class="err" id="exit-err" role="alert" hidden>That PIN is not correct. Try again.</div>' +
      '<label for="exit-pin">PIN</label>' +
      '<input id="exit-pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" aria-describedby="exit-err">' +
      '<div class="actions"><button class="go" type="submit">Exit kiosk</button>' +
      '<button class="cancel" type="button">Cancel</button></div></form>';
    root.appendChild(dlg);

    const form = dlg.querySelector("form");
    const input = dlg.querySelector("input");
    const err = dlg.querySelector(".err");
    const reset = () => {
      input.value = "";
      input.classList.remove("bad");
      err.hidden = true;
    };
    open.addEventListener("click", () => {
      reset();
      dlg.showModal();
      input.focus();
    });
    dlg.querySelector(".cancel").addEventListener("click", () => dlg.close());
    dlg.addEventListener("close", reset);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (input.value === String(cfg.pin)) {
        dlg.close();
        const target = cfg.path || "/";
        window.history.pushState(null, "", target);
        window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
      } else {
        input.value = "";
        input.classList.add("bad");
        err.hidden = false;
        input.focus();
      }
    });
  }

  _render() {
    const style =
      ":host{display:block;height:100vh;min-height:520px;position:relative;" +
      "font-family:var(--ha-font-family-body,var(--paper-font-body1_-_font-family,inherit));}" +
      ".stage{position:relative;height:100%;box-sizing:border-box;padding:48px 56px;}" +
      ".clock{position:absolute;top:40px;left:56px;color:#fff;" +
      "text-shadow:0 2px 6px rgba(11,12,12,.35),0 8px 48px rgba(11,12,12,.45);}" +
      ".time{font-size:clamp(80px,11vw,160px);font-weight:200;line-height:.95;" +
      "letter-spacing:-.03em;font-variant-numeric:tabular-nums;}" +
      ".rule{width:96px;height:4px;margin:18px 0 20px 6px;background:#fff;opacity:.85;}" +
      ".date{font-size:clamp(20px,2.6vw,36px);font-weight:300;letter-spacing:.18em;" +
      "text-transform:uppercase;margin-left:6px;}" +
      ".buttons{position:absolute;top:0;bottom:0;right:16px;display:flex;flex-direction:column;" +
      "align-items:flex-end;justify-content:center;gap:14px;box-sizing:border-box;padding:24px 40px;" +
      "overflow-y:auto;pointer-events:none;}" +
      ".buttons button.big{position:relative;pointer-events:auto;cursor:pointer;appearance:none;-webkit-appearance:none;" +
      "width:270px;height:100px;flex:0 0 auto;display:flex;flex-direction:row;align-items:center;" +
      "justify-content:flex-start;gap:14px;padding:0 20px 0 14px;color:#fff;font:inherit;font-size:24px;font-weight:500;text-align:left;" +
      "background:linear-gradient(135deg,rgba(255,255,255,.26),rgba(255,255,255,.05));" +
      "-webkit-backdrop-filter:blur(10px) saturate(150%);backdrop-filter:blur(10px) saturate(150%);" +
      "border:1px solid rgba(255,255,255,.45);border-radius:28px;" +
      "box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 0 -1px 0 rgba(255,255,255,.12),0 10px 32px rgba(11,12,12,.18);" +
      "text-shadow:0 1px 8px rgba(11,12,12,.55);transition:transform .15s,background .25s,box-shadow .25s,border-color .25s;" +
      "-webkit-tap-highlight-color:transparent;}" +
      ".buttons button.big:hover{background:linear-gradient(135deg,rgba(255,255,255,.34),rgba(255,255,255,.10));}" +
      ".buttons button.big.active,.buttons button.big.active:hover{" +
      "background:linear-gradient(135deg,color-mix(in srgb,var(--tint) 66%,transparent),color-mix(in srgb,var(--tint) 24%,transparent));" +
      "border-color:rgba(255,255,255,.92);" +
      "box-shadow:inset 0 1px 0 rgba(255,255,255,.85),0 0 0 2px rgba(255,255,255,.6),0 0 36px color-mix(in srgb,var(--tint) 75%,transparent),0 10px 32px rgba(11,12,12,.2);}" +
      ".buttons button.big:focus-visible{outline:4px solid #FFDD00;outline-offset:3px;}" +
      ".buttons button.big.pressed{transform:scale(.96);}" +
      ".badge{display:none;position:absolute;top:10px;right:12px;width:24px;height:24px;border-radius:50%;" +
      "background:#fff;color:#0B0C0C;align-items:center;justify-content:center;text-shadow:none;}" +
      ".buttons button.active .badge{display:flex;}" +
      ".badge svg{width:16px;height:16px;}" +
      ".img{width:72px;height:72px;flex:0 0 auto;object-fit:contain;filter:drop-shadow(0 4px 10px rgba(11,12,12,.3));}" +
      ".chip{width:64px;height:64px;flex:0 0 auto;border-radius:50%;display:flex;align-items:center;" +
      "justify-content:center;background:rgba(255,255,255,.82);box-shadow:0 4px 16px rgba(11,12,12,.2);}" +
      "ha-icon{--mdc-icon-size:40px;display:flex;}" +
      this._careCss() +
      this._extraCss();

    const root = this.shadowRoot;
    root.innerHTML = "";
    this._items = [];
    this._care = null;
    this._cur = 0;
    this._pin = null;
    this._paused = false;
    const st = document.createElement("style");
    st.textContent = style;
    root.appendChild(st);

    const stage = document.createElement("div");
    stage.className = "stage";

    const clock = document.createElement("div");
    clock.className = "clock";
    clock.innerHTML = '<div class="time"></div><div class="rule"></div><div class="date"></div>';
    stage.appendChild(clock);

    const list = document.createElement("div");
    list.className = "buttons";
    for (const b of this._config.buttons) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "big";
      el.setAttribute("aria-pressed", "false");
      el.style.setProperty("--tint", b.color || "#1D70B8");
      let img = null;
      if (b.image || (b.care && b.care.images)) {
        img = document.createElement("img");
        img.className = "img";
        img.src = b.image || b.care.images.inactive;
        img.alt = "";
        el.appendChild(img);
      } else {
        const chip = document.createElement("span");
        chip.className = "chip";
        const icon = document.createElement("ha-icon");
        icon.setAttribute("icon", b.icon);
        icon.style.color = b.color || "#0B0C0C";
        chip.appendChild(icon);
        el.appendChild(chip);
      }
      const label = document.createElement("span");
      label.textContent = b.name;
      el.appendChild(label);

      const badge = document.createElement("span");
      badge.className = "badge";
      badge.setAttribute("aria-hidden", "true");
      badge.innerHTML =
        '<svg class="tick" viewBox="0 0 24 24"><path fill="currentColor" d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>';
      el.appendChild(badge);

      // Marker for a scene that has been changed by hand since it was pressed
      const mark = document.createElement("span");
      mark.className = "mark";
      mark.setAttribute("role", "img");
      mark.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>';
      el.appendChild(mark);

      let host = el;
      if (b.care) {
        const care = this._buildCare(b, el, label);
        care.img = img;
        const cd = document.createElement("span");
        cd.className = "cd";
        cd.hidden = true;
        el.appendChild(cd);
        care.cd = cd;
        host = document.createElement("div");
        host.className = "row";
        host.appendChild(el);
        list.appendChild(host);
        this._buildCareControls(host);
      } else {
        list.appendChild(el);
      }
      el.addEventListener("click", () => this._press(b, el));
      this._items.push({ button: b, el, mark });
    }
    stage.appendChild(list);
    this._buildExit(stage);
    root.appendChild(stage);
    this._showLang(0);
    this._tick();
    this._updateActive();
  }
}

if (!customElements.get("civica-kiosk-card")) {
  customElements.define("civica-kiosk-card", CivicaKioskCard);
}
window.customCards = window.customCards || [];
window.customCards.push({
  type: "civica-kiosk-card",
  name: "Civica kiosk",
  description: "Large clock and glass action buttons for a wall or tablet display.",
});
