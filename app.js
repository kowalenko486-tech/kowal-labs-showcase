(function () {
  "use strict";

  const CONTACT_EMAIL = "kowalenko2201@gmail.com";
  const CONTACT_PHONE = "793 584 371";

  const CRM_MODULES = [
    {
      key: "cad",
      tabCode: "WIDEO 01",
      tabName: "Projekt dachu i materiały",
      tabMeta: "Nagranie 38 s",
      videoSrc: "crm-01-cad-bom.mp4",
      poster: "poster-crm-01.jpg",
      fileLabel: "Nagranie z działającego systemu · 38 s",
      badge: "WIDEO 01/02 · CAD & BOM",
      kicker: "KROK PROJEKTOWY // MAPA SATELITARNA + LISTA MATERIAŁÓW",
      title: "Projekt dachu na mapie i automatyczna lista materiałów",
      desc: "Handlowiec zaznacza dach na zdjęciu satelitarnym, układa panele, omija kominy i lukarny, a system od razu przelicza moc i tworzy kompletną listę materiałów dla ekipy i hurtowni.",
      specs: [
        "Skalowanie na podkładzie satelitarnym i precyzyjny obrót",
        "Omijanie kominów i zacienień z przeliczeniem mocy w locie",
        "Lista materiałów: moduły, klemy, szyny, haki",
        "Podpowiedź doboru falownika i podziału na stringi"
      ]
    },
    {
      key: "oferta",
      tabCode: "WIDEO 02",
      tabName: "Oferta PDF z wyliczeniem zwrotu",
      tabMeta: "Nagranie 35 s",
      videoSrc: "crm-03-oferta.mp4",
      poster: "poster-crm-03.jpg",
      fileLabel: "Nagranie z działającego systemu · 35 s",
      badge: "WIDEO 02/02 · OFERTA PDF",
      kicker: "SILNIK EKONOMICZNY // NET-BILLING + MÓJ PRĄD 6.0",
      title: "10-stronicowa Oferta Handlowa PDF z Wykresami ROI na 20 Lat",
      desc: "Na podstawie dobranego zestawu (lista materiałów + falownik + magazyn energii) system wylicza miesięczny bilans energetyczny, dotację Mój Prąd 6.0, opłacalność w Net-billingu i renderuje gotową ofertę PDF.",
      specs: [
        "Symulacja bilansu energetycznego: autokonsumpcja vs depozyt RCEm",
        "Prognoza zwrotu inwestycji (Cash Flow 20 lat) generowana serwerowo",
        "Ceny liczone na serwerze — handlowiec nie zmieni marży w przeglądarce",
        "Eksport wielostronicowego dokumentu handlowego A4 gotowego do wysłania"
      ]
    }
  ];

  const INSTALLERCRM_SPEC = {
    id: "INSTALLERCRM",
    title: "InstallerCRM",
    subtitle: "Platforma B2B dla firm instalujących fotowoltaikę i pompy ciepła",
    categoryLabel: "CRM, Wycena Dachu & Oferta PDF",
    status: "PILOTAŻ · 3 MIEJSCA",
    summary:
      "Kompletny system obsługujący pełny cykl życia zlecenia w firmie PV i HVAC: od automatycznego przechwycenia zapytania ze strony WWW lub e-maila, przez projekt dachu na mapie z listą montażową materiałów, po 10-stronicowy PDF oferty z 20-letnim ROI oraz umowy (8% / 23% VAT z szyfrowaniem PESEL).",
    problemSolved:
      "Zastępuje rozproszone excele, płatne zewnętrzne konfiguratory oraz ręczne przepisywanie danych z formularzy. Chroni marżę firmy przez przeliczanie cen po stronie serwera i eliminuje kosztowne pomyłki materiałowe na budowie.",
    metrics: {
      "Projektant Dachu": "Mapa 2D + Auto-BOM",
      "Oferta PDF": "10 str. A4 + ROI 20 lat",
      "Zapytania WWW": "WordPress & e-mail -> CRM",
      "Bezpieczeństwo": "Serwery UE + eksport CSV/XLSX"
    },
    architecture: [
      "Projekt dachu na mapie satelitarnej – kalibracja skali, wykluczenia kominów i zacienień, układ modułów z rekomendacją falownika.",
      "Silnik wycen i ROI – bilans Net-billing + Mój Prąd 6.0, wykresy cash flow na 20 lat oraz wyliczanie cen i marż wyłącznie na serwerze.",
      "Automatyczne zbieranie zapytań – podłączenie formularzy ze strony WWW (np. WordPress) i poczty e-mail z weryfikacją podpisu zgłoszeń.",
      "Umowy, VAT i RODO – automatyczne rozróżnianie B2C (8% VAT) vs B2B (23% VAT), szyfrowanie danych PESEL oraz import/eksport CSV i XLSX."
    ],
    techStack: ["Aplikacja webowa i mobilna", "Serwery w UE", "Import/Eksport CSV & XLSX", "Szyfrowanie PESEL", "WordPress Webhook"]
  };

  const state = {
    activeCrmKey: "cad",
    crmAudioEnabled: false,
    isCrmVisible: true,
    userPausedCrmVideo: false,
    programmaticVideoPause: false,
    activeDrawerOpen: false,
    lastFocusedElement: null
  };

  const dom = {
    topbarDemoCta: document.getElementById("topbar-demo-cta"),
    heroPrimaryCta: document.getElementById("hero-primary-cta"),
    crmSection: document.getElementById("installercrm"),
    pilotApplyBtn: document.getElementById("pilot-apply-btn"),
    crmTabs: document.getElementById("crm-tabs"),
    crmModuleDetail: document.getElementById("crm-module-detail"),
    crmDemoVideo: document.getElementById("crm-demo-video"),
    crmDeviceBadge: document.getElementById("crm-device-badge"),
    crmClipFilename: document.getElementById("crm-clip-filename"),
    crmPlayToggle: document.getElementById("crm-play-toggle"),
    crmAudioToggle: document.getElementById("crm-audio-toggle"),
    crmOpenSpecBtn: document.getElementById("crm-open-spec-btn"),
    crmBookDemoBtn: document.getElementById("crm-book-demo-btn"),
    copyPhoneBtn: document.getElementById("copy-phone-btn"),
    contactPhoneText: document.getElementById("contact-phone-text"),
    copyEmailBtn: document.getElementById("copy-email-btn"),
    contactEmailText: document.getElementById("contact-email-text"),
    contactForm: document.getElementById("contact-form"),
    senderScope: document.getElementById("sender-scope"),
    contactSubmitBtn: document.getElementById("contact-submit-btn"),
    copyContactMsgBtn: document.getElementById("copy-contact-msg-btn"),
    mailtoFallbackBtn: document.getElementById("mailto-fallback-btn"),
    formStatus: document.getElementById("form-status"),
    drawerBackdrop: document.getElementById("drawer-backdrop"),
    drawerPanel: document.getElementById("drawer-panel"),
    drawerMeta: document.getElementById("drawer-meta"),
    drawerContent: document.getElementById("drawer-content"),
    drawerCloseBtn: document.getElementById("drawer-close-btn"),
    toast: document.getElementById("toast"),
    toastMessage: document.getElementById("toast-message")
  };

  let toastTimer = null;

  /** Safe DOM node builder using textContent to prevent HTML injection. */
  function el(tag, options, children) {
    const node = document.createElement(tag);
    if (options) {
      if (options.className) {
        node.className = options.className;
      }
      if (options.text !== undefined && options.text !== null) {
        node.textContent = String(options.text);
      }
      if (options.attrs) {
        const keys = Object.keys(options.attrs);
        for (let i = 0; i < keys.length; i += 1) {
          node.setAttribute(keys[i], String(options.attrs[keys[i]]));
        }
      }
      if (options.onClick) {
        node.addEventListener("click", options.onClick);
      }
    }
    if (Array.isArray(children)) {
      for (let j = 0; j < children.length; j += 1) {
        if (children[j]) {
          node.appendChild(children[j]);
        }
      }
    }
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function showToast(message) {
    dom.toastMessage.textContent = message;
    dom.toast.classList.add("is-visible");
    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(function () {
      dom.toast.classList.remove("is-visible");
    }, 2800);
  }

  function copyToClipboard(text, successMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(
        function () {
          showToast(successMsg);
        },
        function () {
          fallbackCopy(text, successMsg);
        }
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.className = "clipboard-helper";
    document.body.appendChild(helper);
    helper.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch (_err) {
      showToast("Zaznacz tekst ręcznie, aby skopiować.");
    }
    document.body.removeChild(helper);
  }

  /**
   * Mounts a WAI-ARIA tablist once and updates existing nodes in place on selection
   * so keyboard focus is never destroyed by DOM reconstruction.
   */
  function createTabGroup(config) {
    const tablistEl = config.tablistEl;
    const panelEl = config.panelEl;
    const items = config.items;
    const tabButtons = [];

    clearNode(tablistEl);

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const tabId = config.tabIdPrefix + "-" + item.key;
      const attrs = {
        id: tabId,
        type: "button",
        role: "tab",
        "aria-selected": "false",
        tabindex: "-1"
      };
      if (panelEl && panelEl.id) {
        attrs["aria-controls"] = panelEl.id;
      }

      const btn = el(
        "button",
        {
          className: config.buttonClass,
          attrs: attrs,
          onClick: function () {
            if (config.getActiveKey() !== item.key) {
              config.onSelect(item.key);
            }
          }
        },
        config.buildChildren(item)
      );
      tabButtons.push(btn);
      tablistEl.appendChild(btn);
    }

    tablistEl.addEventListener("keydown", function (event) {
      const currentIdx = tabButtons.indexOf(event.target);
      if (currentIdx === -1) {
        return;
      }
      let nextIdx = -1;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        nextIdx = (currentIdx + 1) % tabButtons.length;
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        nextIdx = (currentIdx - 1 + tabButtons.length) % tabButtons.length;
      } else if (event.key === "Home") {
        nextIdx = 0;
      } else if (event.key === "End") {
        nextIdx = tabButtons.length - 1;
      }
      if (nextIdx !== -1) {
        event.preventDefault();
        tabButtons[nextIdx].focus();
        if (config.getActiveKey() !== items[nextIdx].key) {
          config.onSelect(items[nextIdx].key);
        }
      }
    });

    function sync(activeKey) {
      let activeItem = items[0];
      let activeTabId = tabButtons[0] ? tabButtons[0].id : "";

      for (let j = 0; j < items.length; j += 1) {
        const isSelected = items[j].key === activeKey;
        if (isSelected) {
          activeItem = items[j];
          activeTabId = tabButtons[j].id;
        }
        tabButtons[j].setAttribute("aria-selected", isSelected ? "true" : "false");
        tabButtons[j].setAttribute("tabindex", isSelected ? "0" : "-1");
      }

      if (panelEl && activeTabId) {
        panelEl.setAttribute("aria-labelledby", activeTabId);
      }

      return activeItem;
    }

    return { sync: sync };
  }

  /* === RENDERER MODUŁÓW INSTALLERCRM === */
  let crmTabGroup = null;

  function syncPlayToggle() {
    if (!dom.crmPlayToggle || !dom.crmDemoVideo) {
      return;
    }
    const isPaused = dom.crmDemoVideo.paused;
    dom.crmPlayToggle.textContent = isPaused ? "Odtwórz" : "Pauza";
    dom.crmPlayToggle.setAttribute("aria-label", isPaused ? "Odtwórz nagranie" : "Wstrzymaj nagranie");
  }

  function toggleCrmVideoPlay() {
    if (!dom.crmDemoVideo) {
      return;
    }
    if (dom.crmDemoVideo.paused) {
      state.userPausedCrmVideo = false;
      const playPromise = dom.crmDemoVideo.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(function () {
          syncPlayToggle();
        });
      }
    } else {
      state.userPausedCrmVideo = true;
      dom.crmDemoVideo.pause();
    }
    syncPlayToggle();
  }

  function playCrmVideoSafely() {
    if (!dom.crmDemoVideo || !state.isCrmVisible || state.userPausedCrmVideo) {
      syncPlayToggle();
      return;
    }
    const p = dom.crmDemoVideo.play();
    if (p && typeof p.catch === "function") {
      p.catch(function () {
        if (state.crmAudioEnabled) {
          state.crmAudioEnabled = false;
          syncCrmAudioBtn();
          const retry = dom.crmDemoVideo.play();
          if (retry && typeof retry.catch === "function") {
            retry.catch(function () {
              syncPlayToggle();
            });
          } else {
            syncPlayToggle();
          }
        } else {
          syncPlayToggle();
        }
      });
    }
    syncPlayToggle();
  }

  function renderCrmShowcase() {
    const activeMod = crmTabGroup.sync(state.activeCrmKey);

    clearNode(dom.crmModuleDetail);
    const specGrid = el("ul", { className: "crm-spec-list" });
    for (let s = 0; s < activeMod.specs.length; s += 1) {
      specGrid.appendChild(
        el("li", { className: "crm-spec-item" }, [
          el("span", { className: "crm-spec-bullet", text: "✓" }),
          el("span", { text: activeMod.specs[s] })
        ])
      );
    }

    dom.crmModuleDetail.appendChild(el("div", { className: "crm-module-kicker", text: activeMod.kicker }));
    dom.crmModuleDetail.appendChild(el("h3", { className: "crm-module-title", text: activeMod.title }));
    dom.crmModuleDetail.appendChild(el("p", { className: "crm-module-desc", text: activeMod.desc }));
    dom.crmModuleDetail.appendChild(specGrid);

    dom.crmDeviceBadge.textContent = activeMod.badge;
    dom.crmClipFilename.textContent = activeMod.fileLabel;

    if (dom.crmDemoVideo.getAttribute("src") !== activeMod.videoSrc) {
      state.userPausedCrmVideo = false;
      dom.crmDemoVideo.classList.add("is-loading");
      dom.crmDemoVideo.setAttribute("poster", activeMod.poster);
      dom.crmDemoVideo.setAttribute("src", activeMod.videoSrc);
      dom.crmDemoVideo.load();
      dom.crmDemoVideo.muted = !state.crmAudioEnabled;
      playCrmVideoSafely();
    } else if (dom.crmDemoVideo.getAttribute("poster") !== activeMod.poster) {
      dom.crmDemoVideo.setAttribute("poster", activeMod.poster);
    }
  }

  function updateAudioButtonUi(isEnabled) {
    dom.crmAudioToggle.setAttribute("aria-pressed", isEnabled ? "true" : "false");
    dom.crmAudioToggle.textContent = isEnabled ? "Dźwięk: WŁĄCZONY" : "Dźwięk: WYCISZONY";
  }

  function syncCrmAudioBtn() {
    dom.crmDemoVideo.muted = !state.crmAudioEnabled;
    updateAudioButtonUi(state.crmAudioEnabled);
  }

  function initCrmVideoLifecycle() {
    if (!dom.crmDemoVideo) {
      return;
    }

    dom.crmDemoVideo.addEventListener("volumechange", function () {
      const isNowUnmuted = !dom.crmDemoVideo.muted && dom.crmDemoVideo.volume > 0;
      if (state.crmAudioEnabled !== isNowUnmuted) {
        state.crmAudioEnabled = isNowUnmuted;
        updateAudioButtonUi(isNowUnmuted);
      }
    });

    dom.crmDemoVideo.addEventListener("pause", function () {
      if (!state.programmaticVideoPause) {
        state.userPausedCrmVideo = true;
      }
      state.programmaticVideoPause = false;
      syncPlayToggle();
    });

    dom.crmDemoVideo.addEventListener("play", function () {
      state.userPausedCrmVideo = false;
      syncPlayToggle();
    });

    dom.crmDemoVideo.addEventListener("loadeddata", function () {
      dom.crmDemoVideo.classList.remove("is-loading");
    });

    dom.crmDemoVideo.addEventListener("error", function () {
      dom.crmDemoVideo.classList.remove("is-loading");
    });

    dom.crmDemoVideo.addEventListener("click", toggleCrmVideoPlay);

    const target = dom.crmSection || dom.crmDemoVideo;
    if (typeof window.IntersectionObserver === "function") {
      const observer = new window.IntersectionObserver(
        function (entries) {
          for (let i = 0; i < entries.length; i += 1) {
            state.isCrmVisible = entries[i].isIntersecting;
            if (state.isCrmVisible) {
              playCrmVideoSafely();
            } else if (!dom.crmDemoVideo.paused) {
              state.programmaticVideoPause = true;
              dom.crmDemoVideo.pause();
              syncPlayToggle();
            }
          }
        },
        { threshold: 0.15 }
      );
      observer.observe(target);
    } else {
      playCrmVideoSafely();
    }
  }

  /* === SLIDE-OVER DRAWER (SZCZEGÓŁY SYSTEMU) === */
  function setBackgroundInert(isInert) {
    const regions = [
      document.querySelector("header.topbar"),
      document.getElementById("top"),
      document.querySelector("footer.site-footer")
    ];
    for (let i = 0; i < regions.length; i += 1) {
      const node = regions[i];
      if (!node) {
        continue;
      }
      node.inert = isInert;
      if (isInert) {
        node.setAttribute("inert", "");
      } else {
        node.removeAttribute("inert");
      }
    }
  }

  function openSpecDrawer(triggerElement) {
    const spec = INSTALLERCRM_SPEC;
    state.activeDrawerOpen = true;
    state.lastFocusedElement = triggerElement || document.activeElement;

    clearNode(dom.drawerMeta);
    dom.drawerMeta.appendChild(el("span", { className: "card-index", text: "[" + spec.id + "]" }));
    dom.drawerMeta.appendChild(el("span", { className: "card-cat", text: spec.categoryLabel }));
    dom.drawerMeta.appendChild(el("span", { className: "card-status card-status--verified", text: spec.status }));

    clearNode(dom.drawerContent);

    const metricsRow = el("div", { className: "drawer-metrics-row" });
    const metricKeys = Object.keys(spec.metrics);
    for (let m = 0; m < metricKeys.length; m += 1) {
      const mk = metricKeys[m];
      metricsRow.appendChild(
        el("div", { className: "metric-box" }, [
          el("span", { className: "metric-key", text: mk }),
          el("span", { className: "metric-val", text: spec.metrics[mk] })
        ])
      );
    }

    const modList = el("ul", { className: "module-list" });
    for (let a = 0; a < spec.architecture.length; a += 1) {
      modList.appendChild(
        el("li", { className: "module-item" }, [
          el("span", { className: "module-num", text: "0" + (a + 1) }),
          el("span", { text: spec.architecture[a] })
        ])
      );
    }

    const tagWrap = el("div", { className: "tag-list" });
    for (let t = 0; t < spec.techStack.length; t += 1) {
      tagWrap.appendChild(el("span", { className: "tech-tag", text: spec.techStack[t] }));
    }

    dom.drawerContent.appendChild(
      el("div", null, [
        el("h2", { className: "drawer-title", attrs: { id: "drawer-title" }, text: spec.title }),
        el("p", { className: "drawer-subtitle", text: spec.subtitle })
      ])
    );
    dom.drawerContent.appendChild(
      el("div", { className: "drawer-section" }, [
        el("div", { className: "drawer-label", text: "01 // Zakres systemu" }),
        el("p", { className: "drawer-text", text: spec.summary })
      ])
    );
    dom.drawerContent.appendChild(
      el("div", { className: "drawer-section" }, [
        el("div", { className: "drawer-label", text: "02 // Rozwiązany problem" }),
        el("div", { className: "drawer-problem", text: spec.problemSolved })
      ])
    );
    dom.drawerContent.appendChild(
      el("div", { className: "drawer-section" }, [
        el("div", { className: "drawer-label", text: "03 // Parametry wdrożenia" }),
        metricsRow
      ])
    );
    dom.drawerContent.appendChild(
      el("div", { className: "drawer-section" }, [
        el("div", { className: "drawer-label", text: "04 // Funkcje systemu" }),
        modList
      ])
    );
    dom.drawerContent.appendChild(
      el("div", { className: "drawer-section" }, [
        el("div", { className: "drawer-label", text: "05 // Warunki techniczne" }),
        tagWrap
      ])
    );

    dom.drawerBackdrop.removeAttribute("aria-label");
    dom.drawerBackdrop.setAttribute("aria-labelledby", "drawer-title");
    dom.drawerBackdrop.hidden = false;
    document.body.classList.add("drawer-open");
    setBackgroundInert(true);

    window.requestAnimationFrame(function () {
      dom.drawerBackdrop.classList.add("is-open");
      dom.drawerCloseBtn.focus();
    });
  }

  function closeDrawer() {
    if (dom.drawerBackdrop.hidden) {
      return;
    }
    dom.drawerBackdrop.classList.remove("is-open");
    dom.drawerBackdrop.removeAttribute("aria-labelledby");
    dom.drawerBackdrop.setAttribute("aria-label", "Szczegóły techniczne systemu InstallerCRM");
    document.body.classList.remove("drawer-open");
    setBackgroundInert(false);
    state.activeDrawerOpen = false;
    window.setTimeout(function () {
      if (!state.activeDrawerOpen) {
        dom.drawerBackdrop.hidden = true;
      }
    }, 180);
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  function trapDrawerFocus(event) {
    if (event.key !== "Tab" || !state.activeDrawerOpen || !dom.drawerPanel) {
      return;
    }
    const focusables = dom.drawerPanel.querySelectorAll(
      "button, [href], input, select, textarea, [tabindex]"
    );
    if (focusables.length === 0) {
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* === FORMULARZ KONTAKTOWY === */
  function setFieldValidationState(inputEl, errorElId, msg) {
    const target = document.getElementById(errorElId);
    if (target) {
      target.textContent = msg || "";
    }
    if (inputEl) {
      inputEl.setAttribute("aria-invalid", msg ? "true" : "false");
    }
  }

  function validateAndBuildContactPayload() {
    dom.formStatus.classList.remove("form-status--error");
    dom.formStatus.textContent = "";

    const hpEl = document.getElementById("hp-website");
    const nameEl = document.getElementById("sender-name");
    const emailEl = document.getElementById("sender-email");
    const scopeEl = document.getElementById("sender-scope");
    const messageEl = document.getElementById("sender-message");

    if (hpEl && hpEl.value.trim().length > 0) {
      dom.formStatus.textContent = "Zgłoszenie zostało zweryfikowane przez filtr systemowy.";
      if (dom.mailtoFallbackBtn) {
        dom.mailtoFallbackBtn.hidden = true;
      }
      dom.contactForm.reset();
      setFieldValidationState(nameEl, "err-name", "");
      setFieldValidationState(emailEl, "err-email", "");
      setFieldValidationState(messageEl, "err-message", "");
      return { blockedByHoneypot: true, payload: null };
    }

    const name = nameEl.value.trim();
    const email = emailEl.value.trim();
    const scope = scopeEl.value;
    const message = messageEl.value.trim();

    let firstInvalidField = null;

    if (name.length < 2) {
      setFieldValidationState(nameEl, "err-name", "Podaj imię lub nazwę firmy (min. 2 znaki).");
      firstInvalidField = firstInvalidField || nameEl;
    } else {
      setFieldValidationState(nameEl, "err-name", "");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setFieldValidationState(emailEl, "err-email", "Podaj poprawny adres e-mail.");
      firstInvalidField = firstInvalidField || emailEl;
    } else {
      setFieldValidationState(emailEl, "err-email", "");
    }

    if (message.length < 10) {
      setFieldValidationState(messageEl, "err-message", "Napisz krótko kiedy pasuje pokaz lub o co pytasz (min. 10 znaków).");
      firstInvalidField = firstInvalidField || messageEl;
    } else {
      setFieldValidationState(messageEl, "err-message", "");
    }

    if (firstInvalidField) {
      dom.formStatus.classList.add("form-status--error");
      dom.formStatus.textContent = "Popraw wskazane pola formularza.";
      firstInvalidField.focus();
      return { blockedByHoneypot: false, payload: null };
    }

    return {
      blockedByHoneypot: false,
      payload: {
        name: name,
        email: email,
        scope: scope,
        message: message,
        hp_website: "",
        subject: "[InstallerCRM] " + scope + " — " + name,
        body: "Od: " + name + " (" + email + ")\nTemat: " + scope + "\n\n" + message
      }
    };
  }

  async function handleContactSubmit(event) {
    event.preventDefault();
    if (dom.mailtoFallbackBtn) {
      dom.mailtoFallbackBtn.hidden = true;
    }

    const result = validateAndBuildContactPayload();
    if (result.blockedByHoneypot || !result.payload) {
      return;
    }

    if (typeof window.fetch !== "function") {
      if (dom.mailtoFallbackBtn) {
        dom.mailtoFallbackBtn.hidden = false;
      }
      dom.formStatus.classList.add("form-status--error");
      dom.formStatus.textContent =
        "Przeglądarka działa w trybie statycznym bez Fetch API — kliknij „Otwórz w poczcie (mailto)” lub skopiuj wiadomość.";
      return;
    }

    const submitBtn = dom.contactSubmitBtn;
    const originalLabel = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.setAttribute("aria-busy", "true");
      submitBtn.textContent = "Wysyłanie...";
    }
    dom.formStatus.classList.remove("form-status--error");
    dom.formStatus.textContent = "Wysyłanie wiadomości...";

    try {
      const response = await window.fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          name: result.payload.name,
          email: result.payload.email,
          scope: result.payload.scope,
          message: result.payload.message,
          hp_website: result.payload.hp_website,
          audience: "oze"
        })
      });

      let data = null;
      try {
        if (response && typeof response.json === "function") {
          data = await response.json();
        }
      } catch (_parseErr) {
        data = null;
      }

      if (response && response.ok) {
        dom.formStatus.classList.remove("form-status--error");
        dom.formStatus.textContent = "Wiadomość została wysłana. Odezwę się zazwyczaj tego samego dnia roboczego.";
        if (dom.mailtoFallbackBtn) {
          dom.mailtoFallbackBtn.hidden = true;
        }
        dom.contactForm.reset();
        setFieldValidationState(document.getElementById("sender-name"), "err-name", "");
        setFieldValidationState(document.getElementById("sender-email"), "err-email", "");
        setFieldValidationState(document.getElementById("sender-message"), "err-message", "");
        showToast("Wiadomość wysłana pomyślnie");
        return;
      }

      const status = response ? response.status : 0;
      dom.formStatus.classList.add("form-status--error");
      if (status === 400 && data && typeof data.error === "string" && data.error) {
        dom.formStatus.textContent = data.error;
        return;
      }

      if (dom.mailtoFallbackBtn) {
        dom.mailtoFallbackBtn.hidden = false;
      }
      dom.formStatus.textContent =
        "Serwer poczty chwilowo niedostępny — użyj „Otwórz w poczcie (mailto)” lub zadzwoń: " + CONTACT_PHONE + ".";
      showToast("Bramka niedostępna — dostępny tryb mailto");
    } catch (_networkErr) {
      dom.formStatus.classList.add("form-status--error");
      if (dom.mailtoFallbackBtn) {
        dom.mailtoFallbackBtn.hidden = false;
      }
      dom.formStatus.textContent =
        "Brak połączenia z bramką formularza — użyj „Otwórz w poczcie (mailto)” lub zadzwoń: " + CONTACT_PHONE + ".";
      showToast("Błąd sieci — dostępny tryb mailto");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.removeAttribute("aria-busy");
        submitBtn.textContent = originalLabel || "Umów 15-min pokaz na żywo";
      }
    }
  }

  function handleMailtoFallback() {
    const result = validateAndBuildContactPayload();
    if (result.blockedByHoneypot || !result.payload) {
      return;
    }

    const subject = encodeURIComponent(result.payload.subject);
    const body = encodeURIComponent(result.payload.body);
    dom.formStatus.classList.remove("form-status--error");
    dom.formStatus.textContent = "Otwieranie klienta poczty (mailto) — możesz też użyć przycisku kopiowania.";
    showToast("Przygotowano wiadomość e-mail");
    window.location.href = "mailto:" + CONTACT_EMAIL + "?subject=" + subject + "&body=" + body;
  }

  function handleCopyContactMessage() {
    const result = validateAndBuildContactPayload();
    if (result.blockedByHoneypot || !result.payload) {
      return;
    }

    const formatted =
      "Do: " + CONTACT_EMAIL + "\n" +
      "Temat: " + result.payload.subject + "\n\n" +
      result.payload.body;
    copyToClipboard(formatted, "Skopiowano gotową wiadomość do schowka");
    dom.formStatus.textContent = "Treść skopiowana do schowka — wklej w dowolnym kliencie poczty.";
  }

  function prefillDemoRequest() {
    if (dom.senderScope) {
      dom.senderScope.value = "Wdrożenie systemu B2B / InstallerCRM";
    }
    const nameInput = document.getElementById("sender-name");
    if (nameInput && typeof nameInput.focus === "function") {
      nameInput.focus();
    }
  }

  /* === INICJALIZACJA === */
  function init() {
    if (dom.contactEmailText) {
      dom.contactEmailText.textContent = CONTACT_EMAIL;
    }
    if (dom.contactPhoneText) {
      dom.contactPhoneText.textContent = CONTACT_PHONE;
    }

    crmTabGroup = createTabGroup({
      tablistEl: dom.crmTabs,
      panelEl: dom.crmModuleDetail,
      items: CRM_MODULES,
      tabIdPrefix: "crm-tab",
      buttonClass: "crm-tab-btn",
      getActiveKey: function () {
        return state.activeCrmKey;
      },
      onSelect: function (nextKey) {
        state.activeCrmKey = nextKey;
        renderCrmShowcase();
      },
      buildChildren: function (mod) {
        return [
          el("span", { className: "crm-tab-code", text: mod.tabCode }),
          el("span", { className: "crm-tab-name", text: mod.tabName }),
          el("span", { className: "crm-tab-meta", text: mod.tabMeta })
        ];
      }
    });

    renderCrmShowcase();
    syncCrmAudioBtn();
    syncPlayToggle();
    initCrmVideoLifecycle();

    if (dom.topbarDemoCta) {
      dom.topbarDemoCta.addEventListener("click", prefillDemoRequest);
    }
    if (dom.heroPrimaryCta) {
      dom.heroPrimaryCta.addEventListener("click", prefillDemoRequest);
    }
    if (dom.crmBookDemoBtn) {
      dom.crmBookDemoBtn.addEventListener("click", prefillDemoRequest);
    }
    if (dom.pilotApplyBtn) {
      dom.pilotApplyBtn.addEventListener("click", prefillDemoRequest);
    }

    if (dom.crmPlayToggle) {
      dom.crmPlayToggle.addEventListener("click", toggleCrmVideoPlay);
    }

    dom.crmAudioToggle.addEventListener("click", function () {
      state.crmAudioEnabled = !state.crmAudioEnabled;
      syncCrmAudioBtn();
      showToast(state.crmAudioEnabled ? "Włączono dźwięk nagrania" : "Wyciszono nagranie");
    });

    dom.crmOpenSpecBtn.addEventListener("click", function () {
      openSpecDrawer(dom.crmOpenSpecBtn);
    });

    if (dom.copyPhoneBtn) {
      dom.copyPhoneBtn.addEventListener("click", function () {
        copyToClipboard(CONTACT_PHONE, "Skopiowano numer telefonu do schowka");
      });
    }

    dom.copyEmailBtn.addEventListener("click", function () {
      copyToClipboard(CONTACT_EMAIL, "Skopiowano adres e-mail do schowka");
    });

    dom.contactForm.addEventListener("submit", handleContactSubmit);
    if (dom.copyContactMsgBtn) {
      dom.copyContactMsgBtn.addEventListener("click", handleCopyContactMessage);
    }
    if (dom.mailtoFallbackBtn) {
      dom.mailtoFallbackBtn.addEventListener("click", handleMailtoFallback);
    }

    dom.drawerCloseBtn.addEventListener("click", closeDrawer);
    dom.drawerBackdrop.addEventListener("click", function (event) {
      if (event.target === dom.drawerBackdrop) {
        closeDrawer();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (!dom.drawerBackdrop.hidden) {
        if (event.key === "Escape") {
          closeDrawer();
        } else {
          trapDrawerFocus(event);
        }
      }
    });
  }

  init();
})();
