import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT_DIR = path.resolve(import.meta.dirname, "..");

function readWorkspaceFile(relativePath) {
  return fs.readFileSync(path.join(ROOT_DIR, relativePath), "utf8");
}

function createFakeElement(tagName, id = null) {
  const attrs = new Map();
  const classSet = new Set();
  const listeners = new Map();
  const children = [];

  const element = {
    tagName: String(tagName || "div").toUpperCase(),
    id: id || "",
    value: "",
    textContent: "",
    hidden: false,
    disabled: false,
    inert: false,
    muted: false,
    paused: true,
    volume: 1,
    parentNode: null,
    style: {},
    _listeners: listeners,
    classList: {
      add(...names) {
        for (const n of names) classSet.add(n);
      },
      remove(...names) {
        for (const n of names) classSet.delete(n);
      },
      toggle(name, force) {
        if (force === undefined) {
          if (classSet.has(name)) {
            classSet.delete(name);
            return false;
          }
          classSet.add(name);
          return true;
        }
        if (force) {
          classSet.add(name);
          return true;
        }
        classSet.delete(name);
        return false;
      },
      contains(name) {
        return classSet.has(name);
      }
    },
    get className() {
      return Array.from(classSet).join(" ");
    },
    set className(val) {
      classSet.clear();
      for (const token of String(val || "").split(/\s+/).filter(Boolean)) {
        classSet.add(token);
      }
    },
    get children() {
      return children;
    },
    get firstChild() {
      return children[0] || null;
    },
    appendChild(child) {
      child.parentNode = element;
      children.push(child);
      return child;
    },
    removeChild(child) {
      const idx = children.indexOf(child);
      if (idx !== -1) {
        children.splice(idx, 1);
        child.parentNode = null;
      }
      return child;
    },
    setAttribute(name, value) {
      const strVal = String(value);
      attrs.set(name, strVal);
      if (name === "id") element.id = strVal;
      if (name === "hidden") element.hidden = true;
      if (name === "disabled") element.disabled = true;
      if (name === "inert") element.inert = true;
      if (name === "class") element.className = strVal;
    },
    getAttribute(name) {
      if (name === "id" && element.id) return element.id;
      return attrs.has(name) ? attrs.get(name) : null;
    },
    removeAttribute(name) {
      attrs.delete(name);
      if (name === "hidden") element.hidden = false;
      if (name === "disabled") element.disabled = false;
      if (name === "inert") element.inert = false;
    },
    hasAttribute(name) {
      if (name === "hidden") return Boolean(element.hidden);
      if (name === "disabled") return Boolean(element.disabled);
      if (name === "inert") return Boolean(element.inert);
      return attrs.has(name);
    },
    addEventListener(type, handler) {
      if (!listeners.has(type)) {
        listeners.set(type, []);
      }
      listeners.get(type).push(handler);
    },
    dispatchEvent(event) {
      let stopped = false;
      const evt = Object.assign(
        {
          type: "",
          bubbles: true,
          target: element,
          currentTarget: element,
          defaultPrevented: false,
          preventDefault() {
            this.defaultPrevented = true;
          },
          stopPropagation() {
            stopped = true;
          }
        },
        event
      );

      let current = element;
      while (current && !stopped) {
        evt.currentTarget = current;
        const handlers = current._listeners.get(evt.type) || [];
        for (const h of handlers) {
          h.call(current, evt);
        }
        if (!evt.bubbles) {
          break;
        }
        current = current.parentNode;
      }
      return !evt.defaultPrevented;
    },
    click() {
      element.dispatchEvent({ type: "click", target: element });
    },
    focus() {
      if (element._ownerDocument) {
        element._ownerDocument.activeElement = element;
      }
    },
    scrollIntoView() {},
    select() {},
    reset() {
      for (const el of collectAll(element)) {
        if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
          el.value = "";
        }
      }
    },
    play() {
      element.paused = false;
      return Promise.resolve();
    },
    pause() {
      element.paused = true;
    },
    load() {},
    getContext() {
      return null;
    },
    querySelector(selector) {
      return element.querySelectorAll(selector)[0] || null;
    },
    querySelectorAll(selector) {
      const all = collectAll(element).slice(1);
      return all.filter((node) => matchesSelector(node, selector));
    }
  };

  return element;
}

function collectAll(root) {
  const result = [root];
  for (const child of root.children) {
    result.push(...collectAll(child));
  }
  return result;
}

function matchesSelector(node, selector) {
  if (selector.startsWith("#")) {
    return node.id === selector.slice(1);
  }
  if (selector.startsWith("[") && selector.endsWith("]")) {
    const inner = selector.slice(1, -1);
    const eqIdx = inner.indexOf("=");
    if (eqIdx === -1) {
      return node.getAttribute(inner) !== null;
    }
    const attrName = inner.slice(0, eqIdx).trim();
    const attrVal = inner.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    return node.getAttribute(attrName) === attrVal;
  }
  if (selector.includes(".")) {
    const [tag, cls] = selector.split(".");
    const tagMatch = !tag || node.tagName === tag.toUpperCase();
    return tagMatch && node.classList.contains(cls);
  }
  return node.tagName === selector.toUpperCase();
}

function mountAppHarness({
  reducedMotion = false,
  supportsIntersectionObserver = true,
  supportsViewTransition = false,
  initialHash = "",
  initialSearch = "",
  fetchImpl = null
} = {}) {
  const appCode = readWorkspaceFile("app.js");

  const docListeners = new Map();
  const winListeners = new Map();
  const clipboardWrites = [];
  const fetchCalls = [];
  const vtCalls = [];
  const locationObj = {
    href: "https://kowallabs.test/" + initialSearch + initialHash,
    hash: initialHash,
    search: initialSearch
  };
  const observers = [];

  const body = createFakeElement("body");
  const header = createFakeElement("header");
  header.className = "topbar";

  const audienceBtns = ["oze", "appsec"].map((mode) => {
    const b = createFakeElement("button");
    b.setAttribute("data-audience-btn", mode);
    b.setAttribute("aria-pressed", mode === "oze" ? "true" : "false");
    header.appendChild(b);
    return b;
  });

  const navOzeLink = createFakeElement("a");
  navOzeLink.setAttribute("href", "#installercrm");
  navOzeLink.setAttribute("data-nav-audience", "oze");
  const navAppsecLink = createFakeElement("a");
  navAppsecLink.setAttribute("href", "#agos-battle");
  navAppsecLink.setAttribute("data-nav-audience", "appsec");
  const navAuditLink = createFakeElement("a");
  navAuditLink.setAttribute("href", "#audyt");
  navAuditLink.setAttribute("data-nav-audience", "appsec");
  header.appendChild(navOzeLink);
  header.appendChild(navAppsecLink);
  header.appendChild(navAuditLink);

  const bgModeGroup = createFakeElement("div", "bg-mode-group");
  const bgModes = ["hero", "static"].map((mode) => {
    const b = createFakeElement("button");
    b.setAttribute("data-bg-mode", mode);
    b.setAttribute("aria-pressed", mode === "hero" ? "true" : "false");
    bgModeGroup.appendChild(b);
    return b;
  });
  header.appendChild(bgModeGroup);

  const agosStatusPill = createFakeElement("a", "agos-status-pill");
  agosStatusPill.setAttribute("href", "#agos-battle");
  agosStatusPill.setAttribute("data-nav-audience", "appsec");
  header.appendChild(agosStatusPill);

  const main = createFakeElement("main", "top");

  const heroEyebrow = createFakeElement("div", "hero-eyebrow");
  const heroHeading = createFakeElement("h1", "hero-heading");
  const heroLead = createFakeElement("p", "hero-lead");
  const heroPrimaryCta = createFakeElement("a", "hero-primary-cta");
  const heroSecondaryCta = createFakeElement("a", "hero-secondary-cta");
  const heroTelemetry = createFakeElement("aside", "hero-telemetry");
  for (let m = 0; m < 4; m += 1) {
    const lbl = createFakeElement("span", "hero-metric-" + m + "-label");
    const val = createFakeElement("span", "hero-metric-" + m + "-val");
    heroTelemetry.appendChild(lbl);
    heroTelemetry.appendChild(val);
  }
  main.appendChild(heroEyebrow);
  main.appendChild(heroHeading);
  main.appendChild(heroLead);
  main.appendChild(heroPrimaryCta);
  main.appendChild(heroSecondaryCta);
  main.appendChild(heroTelemetry);

  const crmSection = createFakeElement("section", "installercrm");
  const crmTabs = createFakeElement("div", "crm-tabs");
  const crmModuleDetail = createFakeElement("div", "crm-module-card");
  crmModuleDetail.id = "crm-module-detail";
  const crmDemoVideo = createFakeElement("video", "crm-demo-video");
  crmDemoVideo.setAttribute("src", "crm-01-cad-bom.mp4");
  crmDemoVideo.muted = true;
  const crmDeviceBadge = createFakeElement("span", "crm-device-badge");
  const crmClipFilename = createFakeElement("span", "crm-clip-filename");
  const crmPlayToggle = createFakeElement("button", "crm-play-toggle");
  const crmAudioToggle = createFakeElement("button", "crm-audio-toggle");
  const crmOpenSpecBtn = createFakeElement("button", "crm-open-spec-btn");
  const crmBookDemoBtn = createFakeElement("a", "crm-book-demo-btn");
  const switchToAppsecBtn = createFakeElement("button");
  switchToAppsecBtn.setAttribute("data-switch-audience", "appsec");

  crmSection.appendChild(crmTabs);
  crmSection.appendChild(crmModuleDetail);
  crmSection.appendChild(crmDemoVideo);
  crmSection.appendChild(crmDeviceBadge);
  crmSection.appendChild(crmClipFilename);
  crmSection.appendChild(crmPlayToggle);
  crmSection.appendChild(crmAudioToggle);
  crmSection.appendChild(crmOpenSpecBtn);
  crmSection.appendChild(crmBookDemoBtn);
  crmSection.appendChild(switchToAppsecBtn);

  const pilotSection = createFakeElement("section", "wspolpraca");
  const pilotApplyBtn = createFakeElement("a", "pilot-apply-btn");
  pilotSection.appendChild(pilotApplyBtn);

  const agosSection = createFakeElement("section", "agos-battle");
  const agosOpenSpecBtn = createFakeElement("button", "agos-open-spec-btn");
  const battleTabs = createFakeElement("div", "battle-tabs");
  const battleTabpanel = createFakeElement("div", "battle-tabpanel");
  const battleTitle = createFakeElement("h3", "battle-title");
  const battleSummary = createFakeElement("p", "battle-summary");
  const battleVerdictBadge = createFakeElement("span", "battle-verdict-badge");
  const battleAttackSource = createFakeElement("span", "battle-attack-source");
  const battleAttackCode = createFakeElement("pre", "battle-attack-code");
  const battleDefenseTool = createFakeElement("span", "battle-defense-tool");
  const battleDefenseOutput = createFakeElement("pre", "battle-defense-output");
  const battleHashLabel = createFakeElement("span", "battle-hash-label");
  const battleHashValue = createFakeElement("span", "battle-hash-value");
  const copyHashBtn = createFakeElement("button", "copy-hash-btn");
  const battleWhyCredible = createFakeElement("p", "battle-why-credible");
  battleTabpanel.appendChild(battleTitle);
  battleTabpanel.appendChild(battleSummary);
  battleTabpanel.appendChild(battleVerdictBadge);
  battleTabpanel.appendChild(battleAttackSource);
  battleTabpanel.appendChild(battleAttackCode);
  battleTabpanel.appendChild(battleDefenseTool);
  battleTabpanel.appendChild(battleDefenseOutput);
  battleTabpanel.appendChild(battleHashLabel);
  battleTabpanel.appendChild(battleHashValue);
  battleTabpanel.appendChild(copyHashBtn);
  battleTabpanel.appendChild(battleWhyCredible);
  agosSection.appendChild(agosOpenSpecBtn);
  agosSection.appendChild(battleTabs);
  agosSection.appendChild(battleTabpanel);

  const audytSection = createFakeElement("section", "audyt");
  const switchToOzeBtn = createFakeElement("button");
  switchToOzeBtn.setAttribute("data-switch-audience", "oze");
  audytSection.appendChild(switchToOzeBtn);

  const contactSection = createFakeElement("section", "kontakt");
  const contactEmailText = createFakeElement("span", "contact-email-text");
  const copyEmailBtn = createFakeElement("button", "copy-email-btn");
  const contactForm = createFakeElement("form", "contact-form");
  const hpWebsite = createFakeElement("input", "hp-website");
  const senderName = createFakeElement("input", "sender-name");
  const senderEmail = createFakeElement("input", "sender-email");
  const senderScope = createFakeElement("select", "sender-scope");
  senderScope.value = "Wdrożenie systemu B2B / InstallerCRM";
  const senderMessage = createFakeElement("textarea", "sender-message");
  const errName = createFakeElement("span", "err-name");
  const errEmail = createFakeElement("span", "err-email");
  const errMessage = createFakeElement("span", "err-message");
  const contactSubmitBtn = createFakeElement("button", "contact-submit-btn");
  const copyContactMsgBtn = createFakeElement("button", "copy-contact-msg-btn");
  const mailtoFallbackBtn = createFakeElement("button", "mailto-fallback-btn");
  mailtoFallbackBtn.hidden = true;
  const formStatus = createFakeElement("span", "form-status");
  contactForm.appendChild(hpWebsite);
  contactForm.appendChild(senderName);
  contactForm.appendChild(senderEmail);
  contactForm.appendChild(senderScope);
  contactForm.appendChild(senderMessage);
  contactForm.appendChild(errName);
  contactForm.appendChild(errEmail);
  contactForm.appendChild(errMessage);
  contactForm.appendChild(contactSubmitBtn);
  contactForm.appendChild(copyContactMsgBtn);
  contactForm.appendChild(mailtoFallbackBtn);
  contactForm.appendChild(formStatus);
  contactSection.appendChild(contactEmailText);
  contactSection.appendChild(copyEmailBtn);
  contactSection.appendChild(contactForm);

  main.appendChild(crmSection);
  main.appendChild(pilotSection);
  main.appendChild(agosSection);
  main.appendChild(audytSection);
  main.appendChild(contactSection);

  const footer = createFakeElement("footer");
  footer.className = "site-footer";

  const forgeBgVideo = createFakeElement("video", "forge-bg-video");
  const ambientCanvas = createFakeElement("canvas", "ambient-canvas");
  const drawerBackdrop = createFakeElement("div", "drawer-backdrop");
  drawerBackdrop.hidden = true;
  const drawerPanel = createFakeElement("div", "drawer-panel");
  const drawerMeta = createFakeElement("div", "drawer-meta");
  const drawerContent = createFakeElement("div", "drawer-content");
  const drawerCloseBtn = createFakeElement("button", "drawer-close-btn");
  drawerPanel.appendChild(drawerMeta);
  drawerPanel.appendChild(drawerContent);
  drawerPanel.appendChild(drawerCloseBtn);
  drawerBackdrop.appendChild(drawerPanel);

  const toast = createFakeElement("div", "toast");
  const toastMessage = createFakeElement("span", "toast-message");
  toast.appendChild(toastMessage);

  body.appendChild(forgeBgVideo);
  body.appendChild(ambientCanvas);
  body.appendChild(header);
  body.appendChild(main);
  body.appendChild(footer);
  body.appendChild(drawerBackdrop);
  body.appendChild(toast);

  const documentObj = {
    body,
    hidden: false,
    activeElement: body,
    createElement(tag) {
      const node = createFakeElement(tag);
      node._ownerDocument = documentObj;
      return node;
    },
    getElementById(id) {
      return collectAll(body).find((n) => n.id === id) || null;
    },
    querySelector(selector) {
      return collectAll(body).find((n) => matchesSelector(n, selector)) || null;
    },
    querySelectorAll(selector) {
      return collectAll(body).filter((n) => matchesSelector(n, selector));
    },
    addEventListener(type, handler) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(handler);
    },
    dispatchEvent(event) {
      const evt = Object.assign({ type: "", preventDefault() {} }, event);
      for (const h of docListeners.get(evt.type) || []) {
        h.call(documentObj, evt);
      }
    }
  };

  if (supportsViewTransition) {
    documentObj.startViewTransition = function (cb) {
      vtCalls.push(1);
      cb();
      return { finished: Promise.resolve() };
    };
  }

  for (const node of collectAll(body)) {
    node._ownerDocument = documentObj;
  }

  const defaultFetch = async (url, init) => {
    fetchCalls.push({ url: String(url), init });
    return {
      ok: true,
      status: 200,
      async json() {
        return { ok: true, id: "msg_mock" };
      }
    };
  };

  const windowObj = {
    document: documentObj,
    location: locationObj,
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    fetch: async (url, init) => {
      if (fetchImpl) {
        fetchCalls.push({ url: String(url), init });
        return fetchImpl(url, init);
      }
      return defaultFetch(url, init);
    },
    matchMedia(query) {
      return {
        matches: query.includes("prefers-reduced-motion") ? reducedMotion : false
      };
    },
    requestAnimationFrame(cb) {
      cb();
      return 1;
    },
    cancelAnimationFrame() {},
    setTimeout(cb) {
      cb();
      return 1;
    },
    clearTimeout() {},
    addEventListener(type, handler) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(handler);
    }
  };

  if (supportsIntersectionObserver) {
    windowObj.IntersectionObserver = class FakeIntersectionObserver {
      constructor(callback) {
        this.callback = callback;
        this.observed = [];
        observers.push(this);
      }
      observe(target) {
        this.observed.push(target);
      }
      trigger(isIntersecting) {
        this.callback(this.observed.map((target) => ({ target, isIntersecting })), this);
      }
    };
  }

  const sandbox = {
    window: windowObj,
    document: documentObj,
    fetch: windowObj.fetch,
    URLSearchParams,
    navigator: {
      clipboard: {
        writeText(text) {
          clipboardWrites.push(text);
          return Promise.resolve();
        }
      }
    },
    IntersectionObserver: windowObj.IntersectionObserver,
    encodeURIComponent,
    JSON,
    Object,
    Array,
    String,
    Math,
    Promise
  };

  vm.runInNewContext(appCode, sandbox, { filename: "app.js" });

  return {
    document: documentObj,
    window: windowObj,
    location: locationObj,
    clipboardWrites,
    fetchCalls,
    vtCalls,
    observers,
    elements: {
      body,
      header,
      main,
      footer,
      audienceBtns,
      navOzeLink,
      navAppsecLink,
      navAuditLink,
      agosStatusPill,
      bgModeGroup,
      bgModes,
      forgeBgVideo,
      heroEyebrow,
      heroHeading,
      heroLead,
      heroPrimaryCta,
      heroSecondaryCta,
      heroTelemetry,
      crmSection,
      pilotSection,
      pilotApplyBtn,
      agosSection,
      audytSection,
      contactSection,
      crmTabs,
      crmModuleDetail,
      crmDemoVideo,
      crmPlayToggle,
      crmAudioToggle,
      crmOpenSpecBtn,
      crmBookDemoBtn,
      switchToAppsecBtn,
      switchToOzeBtn,
      agosOpenSpecBtn,
      battleTabs,
      battleTabpanel,
      battleTitle,
      copyHashBtn,
      drawerBackdrop,
      drawerCloseBtn,
      drawerContent,
      contactForm,
      hpWebsite,
      senderName,
      senderEmail,
      senderScope,
      senderMessage,
      errName,
      errEmail,
      errMessage,
      contactSubmitBtn,
      copyContactMsgBtn,
      mailtoFallbackBtn,
      formStatus,
      toastMessage
    }
  };
}

test("Static security, CSP connect-src, real identity, Render removal & clean asset inventory", () => {
  const html = readWorkspaceFile("index.html");
  const headers = readWorkspaceFile("_headers");
  const favicon = readWorkspaceFile("favicon.svg");
  const css = readWorkspaceFile("styles.css");
  const js = readWorkspaceFile("app.js");

  assert.ok(css.length > 1000, "styles.css must contain extracted styles");
  assert.ok(js.length > 1000, "app.js must contain extracted scripts");
  assert.ok(favicon.includes("<svg"), "favicon.svg must be a valid SVG");

  // Strict CSP with connect-src 'self' for Pages Function and zero 'unsafe-inline' / 'unsafe-eval'
  assert.match(
    html,
    /<meta\s+http-equiv="Content-Security-Policy"\s+content="[^"]*default-src 'none'[^"]*script-src 'self'[^"]*style-src 'self'[^"]*connect-src 'self'[^"]*"/i
  );
  assert.match(headers, /Content-Security-Policy:.*connect-src 'self'/i);
  assert.doesNotMatch(html, /unsafe-inline/i);
  assert.doesNotMatch(html, /unsafe-eval/i);

  // Zero inline styles/scripts/handlers
  assert.doesNotMatch(html, /<style[\s>]/i);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i);
  assert.doesNotMatch(html, /\sstyle\s*=/i);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  // Background video must not eagerly declare src or preload="auto"
  const bgVideoTag = html.match(/<video[^>]*id="forge-bg-video"[^>]*>/i)?.[0] || "";
  assert.ok(bgVideoTag.length > 0, "Missing #forge-bg-video tag");
  assert.doesNotMatch(bgVideoTag, /\bsrc=/i);
  assert.match(bgVideoTag, /preload="none"/i);

  // Unused forge videos must be deleted and absent from code
  for (const deadFile of ["forge-1-hammer.mp4", "forge-2-cnc.mp4", "forge-3-crucible.mp4"]) {
    assert.equal(fs.existsSync(path.join(ROOT_DIR, deadFile)), false, `${deadFile} should be removed`);
  }
  assert.doesNotMatch(html + js, /forge-1-hammer\.mp4|forge-2-cnc\.mp4|forge-3-crucible\.mp4/);
  assert.match(js, /forge-hero-press\.mp4/);

  // Render dead-end and internal excuse must be removed
  assert.doesNotMatch(html + js, /installer-crm\.onrender\.com/i);
  assert.doesNotMatch(html + js, /IS_PUBLIC_DEMO=False/);
  assert.doesNotMatch(html + js, /30–50 s/);

  // Real identity & LinkedIn & GitHub links with noopener noreferrer
  assert.match(html, /Andrzej Kowalczyk/);
  assert.match(
    html,
    /href="https:\/\/www\.linkedin\.com\/in\/andrzej-kowalczyk-7733a13274"[^>]*rel="noopener noreferrer"/
  );
  assert.match(
    html,
    /href="https:\/\/github\.com\/kowalenko486-tech"[^>]*rel="noopener noreferrer"/
  );
  assert.match(html, /kowalenko2201@gmail\.com/);

  // Hero metrics should no longer brag about portfolio 0 KB CDN
  assert.doesNotMatch(html, /0 KB \(ZERO-CDN\)/);
});

test("Happy Path: Audience switcher separates OZE business view from CTO AI AppSec view and updates Hero & background", () => {
  const { elements } = mountAppHarness();

  // Default mode is OZE business view
  assert.equal(elements.body.getAttribute("data-audience"), "oze");
  assert.equal(elements.audienceBtns[0].getAttribute("aria-pressed"), "true");
  assert.equal(elements.audienceBtns[1].getAttribute("aria-pressed"), "false");
  assert.equal(elements.crmSection.hidden, false);
  assert.equal(elements.agosSection.hidden, true);
  assert.equal(elements.audytSection.hidden, true);
  assert.equal(elements.bgModeGroup.hidden, true);
  assert.equal(elements.forgeBgVideo.getAttribute("src"), null);
  assert.match(elements.heroHeading.textContent, /2 minuty|PDF|BOM|OZE/i);

  // Switch to CTO & AI AppSec view
  elements.audienceBtns[1].click();
  assert.equal(elements.body.getAttribute("data-audience"), "appsec");
  assert.equal(elements.audienceBtns[1].getAttribute("aria-pressed"), "true");
  assert.equal(elements.crmSection.hidden, true);
  assert.equal(elements.agosSection.hidden, false);
  assert.equal(elements.audytSection.hidden, false);
  assert.equal(elements.bgModeGroup.hidden, false);
  assert.equal(elements.forgeBgVideo.getAttribute("src"), "forge-hero-press.mp4");
  assert.equal(elements.crmDemoVideo.paused, true);
  assert.equal(elements.senderScope.value, "Audyt AI AppSec & AGOS 4.1");

  // Book demo CTA / cross-switch back to OZE restores CRM view and pauses background video
  elements.switchToOzeBtn.click();
  assert.equal(elements.body.getAttribute("data-audience"), "oze");
  assert.equal(elements.crmSection.hidden, false);
  assert.equal(elements.agosSection.hidden, true);
  assert.equal(elements.forgeBgVideo.paused, true);
  assert.equal(elements.senderScope.value, "Wdrożenie systemu B2B / InstallerCRM");
});

test("Edge Case: Direct hash/query (#agos-battle or ?mode=appsec) opens in AppSec mode; Vector 4 copy toast is accurate", () => {
  const { elements, clipboardWrites } = mountAppHarness({ initialHash: "#agos-battle" });
  assert.equal(elements.body.getAttribute("data-audience"), "appsec");
  assert.equal(elements.agosSection.hidden, false);

  // Switch to Vector 4 (InjecAgent pytest string, not a SHA-256 hash)
  const battleButtons = elements.battleTabs.querySelectorAll('[role="tab"]');
  assert.equal(battleButtons.length, 4);
  battleButtons[3].click();
  elements.copyHashBtn.click();

  assert.equal(clipboardWrites.length, 1);
  assert.match(clipboardWrites[0], /test_injecagent_benchmark/);
  assert.doesNotMatch(elements.toastMessage.textContent, /SHA-256/);
});

test("Happy Path: WAI-ARIA tabs preserve DOM node identity & focus on click and keyboard navigation", () => {
  const { document, elements } = mountAppHarness();
  const crmButtons = elements.crmTabs.querySelectorAll('[role="tab"]');
  assert.equal(crmButtons.length, 3);

  const secondTabRef = crmButtons[1];
  secondTabRef.focus();
  secondTabRef.click();

  const crmButtonsAfterClick = elements.crmTabs.querySelectorAll('[role="tab"]');
  assert.ok(crmButtonsAfterClick[1] === secondTabRef, "Clicked tab DOM node must be preserved");
  assert.ok(document.activeElement === secondTabRef, "Focus must stay on clicked tab");
  assert.equal(secondTabRef.getAttribute("aria-selected"), "true");
  assert.equal(secondTabRef.getAttribute("tabindex"), "0");
  assert.equal(elements.crmDemoVideo.getAttribute("src"), "crm-02-webhook-v2.mp4");

  secondTabRef.dispatchEvent({ type: "keydown", key: "ArrowRight", target: secondTabRef });
  assert.ok(document.activeElement === crmButtons[2]);
  assert.equal(elements.crmDemoVideo.getAttribute("src"), "crm-03-oferta.mp4");
});

test("Happy Path: Drawer sets inert on background elements, updates aria-labelledby, and restores focus on close", () => {
  const { document, elements } = mountAppHarness();

  elements.crmOpenSpecBtn.focus();
  elements.crmOpenSpecBtn.click();

  assert.equal(elements.drawerBackdrop.hidden, false);
  assert.equal(elements.header.inert, true);
  assert.equal(elements.main.inert, true);
  assert.equal(elements.footer.inert, true);
  assert.equal(elements.drawerBackdrop.getAttribute("aria-labelledby"), "drawer-title");
  assert.ok(document.activeElement === elements.drawerCloseBtn);

  document.dispatchEvent({ type: "keydown", key: "Escape" });
  assert.equal(elements.drawerBackdrop.hidden, true);
  assert.equal(elements.header.inert, false);
  assert.ok(document.activeElement === elements.crmOpenSpecBtn);
});

test("Happy Path: Video volumechange syncs button & IntersectionObserver pauses offscreen video", () => {
  const { elements, observers } = mountAppHarness();

  elements.crmDemoVideo.muted = false;
  elements.crmDemoVideo.volume = 0.8;
  elements.crmDemoVideo.dispatchEvent({ type: "volumechange" });
  assert.equal(elements.crmAudioToggle.getAttribute("aria-pressed"), "true");

  elements.crmDemoVideo.muted = true;
  elements.crmDemoVideo.dispatchEvent({ type: "volumechange" });
  assert.equal(elements.crmAudioToggle.getAttribute("aria-pressed"), "false");

  assert.equal(observers.length, 1);
  observers[0].trigger(true);
  assert.equal(elements.crmDemoVideo.paused, false);
  observers[0].trigger(false);
  assert.equal(elements.crmDemoVideo.paused, true);
});

test("Edge Case: prefers-reduced-motion in AppSec mode starts in static mode without fetching background video", () => {
  const { elements } = mountAppHarness({ reducedMotion: true, initialHash: "#agos-battle" });

  assert.equal(elements.forgeBgVideo.getAttribute("src"), null);
  assert.equal(elements.bgModes[1].getAttribute("aria-pressed"), "true");

  elements.bgModes[0].click();
  assert.equal(elements.forgeBgVideo.getAttribute("src"), "forge-hero-press.mp4");
  assert.equal(elements.bgModes[0].getAttribute("aria-pressed"), "true");
});

test("Happy Path: Valid contact form submits JSON POST /api/contact and resets on 200 OK", async () => {
  const { fetchCalls, elements } = mountAppHarness();

  elements.senderName.value = "Jan Kowalski";
  elements.senderEmail.value = "jan@firma-oze.pl";
  elements.senderMessage.value = "Chcemy umówić demo systemu InstallerCRM dla zespołu 6 handlowców.";

  elements.contactForm.dispatchEvent({ type: "submit" });
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0].url, "/api/contact");
  assert.equal(fetchCalls[0].init.method, "POST");
  const sent = JSON.parse(fetchCalls[0].init.body);
  assert.equal(sent.name, "Jan Kowalski");
  assert.equal(sent.email, "jan@firma-oze.pl");
  assert.equal(sent.audience, "oze");
  assert.match(elements.formStatus.textContent, /Wysłano|wysłana/i);
  assert.equal(elements.senderName.value, "");
  assert.equal(elements.mailtoFallbackBtn.hidden, true);
});

test("Error & Security Path: Invalid fields block fetch; honeypot suppresses fetch; 503 backend failure surfaces mailto fallback", async () => {
  // 1. Validation blocks fetch
  const invalidRun = mountAppHarness();
  invalidRun.elements.senderName.value = "A";
  invalidRun.elements.senderEmail.value = "niepoprawny";
  invalidRun.elements.senderMessage.value = "krótko";
  invalidRun.elements.contactForm.dispatchEvent({ type: "submit" });
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(invalidRun.fetchCalls.length, 0);
  assert.equal(invalidRun.elements.senderName.getAttribute("aria-invalid"), "true");
  assert.ok(invalidRun.document.activeElement === invalidRun.elements.senderName);

  // 2. Honeypot resets form without fetch
  invalidRun.elements.hpWebsite.value = "https://spam.invalid";
  invalidRun.elements.senderName.value = "Spammer";
  invalidRun.elements.contactForm.dispatchEvent({ type: "submit" });
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(invalidRun.fetchCalls.length, 0);
  assert.equal(invalidRun.elements.senderName.value, "");

  // 3. Backend 503 preserves user text and exposes mailto fallback
  const fallbackRun = mountAppHarness({
    fetchImpl: async () => ({
      ok: false,
      status: 503,
      async json() {
        return { ok: false, error: "CONTACT_BACKEND_NOT_CONFIGURED", fallback: "mailto" };
      }
    })
  });
  fallbackRun.elements.senderName.value = "Anna Nowak";
  fallbackRun.elements.senderEmail.value = "anna@oze.pl";
  fallbackRun.elements.senderMessage.value = "Proszę o kontakt w sprawie wdrożenia CRM w firmie PV.";
  fallbackRun.elements.contactForm.dispatchEvent({ type: "submit" });
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(fallbackRun.fetchCalls.length, 1);
  assert.equal(fallbackRun.elements.senderName.value, "Anna Nowak");
  assert.equal(fallbackRun.elements.mailtoFallbackBtn.hidden, false);
  fallbackRun.elements.mailtoFallbackBtn.click();
  assert.ok(fallbackRun.location.href.startsWith("mailto:kowalenko2201@gmail.com?subject="));
});

test("Static B2B pilot structure, posters, privacy notice & hero sync", () => {
  const html = readWorkspaceFile("index.html");
  const js = readWorkspaceFile("app.js");

  assert.match(html, /id="wspolpraca"/);
  assert.match(html, /id="form-privacy"[^>]*>[\s\S]*Administratorem danych/);
  assert.doesNotMatch(html, /0 POMYŁEK/);
  assert.doesNotMatch(html, /WEBHOOK AI/);
  assert.match(html, /poster="poster-crm-01\.jpg"/);

  for (const posterFile of ["poster-crm-01.jpg", "poster-crm-02.jpg", "poster-crm-03.jpg"]) {
    const fullPath = path.join(ROOT_DIR, posterFile);
    assert.equal(fs.existsSync(fullPath), true, `${posterFile} must exist`);
    assert.ok(fs.statSync(fullPath).size < 150000, `${posterFile} must be < 150 000 B`);
  }

  assert.equal(fs.existsSync(path.join(ROOT_DIR, "crm-02-webhook.mp4")), false, "crm-02-webhook.mp4 must be removed");
  assert.equal(fs.existsSync(path.join(ROOT_DIR, "crm-02-webhook-v2.mp4")), true, "crm-02-webhook-v2.mp4 must exist");
  assert.match(html, /src="author-andrzej-kowalczyk\.jpg"/);
  const authorPhotoPath = path.join(ROOT_DIR, "author-andrzej-kowalczyk.jpg");
  assert.equal(fs.existsSync(authorPhotoPath), true, "author-andrzej-kowalczyk.jpg must exist");
  assert.ok(fs.statSync(authorPhotoPath).size < 90000, "author-andrzej-kowalczyk.jpg must be < 90 000 B");
  assert.match(html, /href="styles\.css\?v=[a-z0-9_-]+"/i, "styles.css must include cache-busting version query");
  assert.match(html, /src="app\.js\?v=[a-z0-9_-]+"/i, "app.js must include cache-busting version query");
  const authorImgTag = html.match(/<img[^>]*class="author-photo"[^>]*>/i)?.[0] || "";
  assert.ok(authorImgTag.length > 0, "Missing .author-photo img tag");
  assert.doesNotMatch(authorImgTag, /\bloading="lazy"/i, ".author-photo should load eagerly for #kontakt anchor jumps");
  assert.doesNotMatch(html + js, /crm-02-webhook\.mp4/);

  const normalizeCopy = (raw) => raw.replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  const h1Match = html.match(/<h1[^>]*id="hero-heading"[^>]*>([\s\S]*?)<\/h1>/i);
  const leadMatch = html.match(/<p[^>]*class="hero-lead"[^>]*id="hero-lead"[^>]*>([\s\S]*?)<\/p>/i);
  assert.ok(h1Match && h1Match[1], "Hero h1#hero-heading must exist in HTML");
  assert.ok(leadMatch && leadMatch[1], "Hero p.hero-lead#hero-lead must exist in HTML");
  assert.ok(js.includes(normalizeCopy(h1Match[1])), "app.js must stay synced with HTML #hero-heading");
  assert.ok(js.includes(normalizeCopy(leadMatch[1])), "app.js must stay synced with HTML #hero-lead");
});

test("Happy Path: Pilot section toggles with audience and pre-fills demo request", () => {
  const { document, elements } = mountAppHarness();

  assert.equal(elements.pilotSection.hidden, false);
  elements.audienceBtns[1].click();
  assert.equal(elements.pilotSection.hidden, true);
  elements.audienceBtns[0].click();
  assert.equal(elements.pilotSection.hidden, false);

  elements.senderScope.value = "Automatyzacja procesów / Dedykowany system";
  elements.pilotApplyBtn.click();
  assert.equal(elements.senderScope.value, "Wdrożenie systemu B2B / InstallerCRM");
  assert.ok(document.activeElement === elements.senderName);
});

test("Happy Path: Video play/pause toggle and dynamic poster update per module tab", () => {
  const { elements, observers } = mountAppHarness();

  assert.equal(observers.length, 1);
  observers[0].trigger(true);
  assert.equal(elements.crmDemoVideo.paused, false);

  elements.crmPlayToggle.click();
  assert.equal(elements.crmDemoVideo.paused, true);
  assert.match(elements.crmPlayToggle.textContent, /Odtwórz/);

  elements.crmPlayToggle.click();
  assert.equal(elements.crmDemoVideo.paused, false);
  assert.match(elements.crmPlayToggle.textContent, /Pauza/);

  const crmButtons = elements.crmTabs.querySelectorAll('[role="tab"]');
  crmButtons[1].click();
  assert.equal(elements.crmDemoVideo.getAttribute("poster"), "poster-crm-02.jpg");
});

test("Happy Path & Edge Case: View Transitions run when supported and skip when reducedMotion is enabled", () => {
  const withVt = mountAppHarness({ supportsViewTransition: true });
  withVt.elements.audienceBtns[1].click();
  assert.equal(withVt.vtCalls.length, 1);
  assert.equal(withVt.elements.body.getAttribute("data-audience"), "appsec");

  const reduced = mountAppHarness({ supportsViewTransition: true, reducedMotion: true });
  reduced.elements.audienceBtns[1].click();
  assert.equal(reduced.vtCalls.length, 0);
  assert.equal(reduced.elements.body.getAttribute("data-audience"), "appsec");
});

test("Repository documentation (README.md & MIT LICENSE) exists and adheres to Zero-DLP", () => {
  const readmePath = path.join(ROOT_DIR, "README.md");
  const licensePath = path.join(ROOT_DIR, "LICENSE");

  assert.equal(fs.existsSync(readmePath), true, "README.md must exist");
  assert.equal(fs.existsSync(licensePath), true, "LICENSE must exist");

  const readme = readWorkspaceFile("README.md");
  const license = readWorkspaceFile("LICENSE");

  assert.match(readme, /kowalenkotech\.pl/);
  assert.match(readme, /functions\/api\/contact\.js/);
  assert.match(readme, /node --test/);
  assert.doesNotMatch(readme, /\bre_[A-Za-z0-9_]{16,}\b/);
  assert.doesNotMatch(readme, /onrender\.com/i);
  assert.match(license, /MIT License/);
  assert.match(license, /Andrzej Kowalczyk/);
});
