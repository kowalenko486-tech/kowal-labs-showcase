(function () {
  "use strict";

  const CONTACT_EMAIL = "kowalenko2201@gmail.com";
  const CONTACT_PHONE = "793 584 371";
  const SAMPLE_PDF_URL = "przykladowa-oferta-installercrm.pdf?v=20261218";

  const SCOPE_BUTTON_LABELS = {
    "Wdrożenie systemu B2B / InstallerCRM": "Umów 15-min pokaz na żywo",
    "Pilotaż InstallerCRM (3 miejsca)": "Zgłoś firmę do pilotażu",
    "Automatyzacja procesów / Dedykowany system": "Wyślij zapytanie"
  };

  const CRM_MODULES = [
    {
      key: "cad",
      tabCode: "WIDEO 01",
      tabName: "Projekt dachu i materiały",
      tabMeta: "Nagranie 38 s",
      videoSrc: "crm-01-cad-bom.mp4?v=20261218",
      poster: "poster-crm-01.jpg?v=20261218",
      captionsSrc: "captions-crm-01.vtt?v=20261218",
      duration: 38,
      fileLabel: "Nagranie z działającego systemu · 38 s",
      badge: "WIDEO 01/02 · CAD & BOM",
      kicker: "KROK PROJEKTOWY // SMART CAD + MAPA SATELITARNA + BOM",
      title: "Projekt dachu na mapie lub zdjęciu i automatyczna lista materiałów",
      desc: "Handlowiec zaznacza dach na mapie satelitarnej lub zdjęciu (Smart CAD), układa panele, omija kominy i lukarny, a system od razu przelicza moc i tworzy kompletną listę materiałów dla ekipy i hurtowni.",
      specs: [
        "Kalibracja skali na mapie satelitarnej lub zdjęciu dachu (Smart CAD)",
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
      videoSrc: "crm-03-oferta.mp4?v=20261218",
      poster: "poster-crm-03.jpg?v=20261218",
      captionsSrc: "captions-crm-03.vtt?v=20261218",
      duration: 35,
      fileLabel: "Nagranie z działającego systemu · 35 s",
      badge: "WIDEO 02/02 · OFERTA PDF",
      kicker: "SILNIK EKONOMICZNY // NET-BILLING · PME 2 · ULGA PIT",
      title: "10-stronicowa Oferta Handlowa PDF z Wykresami ROI na 20 Lat",
      desc: "System wylicza bilans energetyczny (Net-billing / Net-metering), reguły programu Przydomowe Magazyny Energii (PME 2) oraz ulgę PIT (domyślnie 0 zł / 0%, dopóki handlowiec ich nie włączy). Uwaga: wideo pokazuje wcześniejszy widok UI — na pokazie na żywo działa aktualny silnik PME 2.",
      specs: [
        "Reguły PME 2: min. 10 kWh, >= 2× kWp, limity 30% / 800 zł/kWh, do 19 000 zł",
        "Prognoza zwrotu inwestycji (Cash Flow 20 lat, 4 wykresy) liczona serwerowo",
        "Ceny i marże liczone po stronie serwera — brak możliwości zmiany w przeglądarce",
        "Gotowy 10-stronicowy PDF A4 z umową 8% / 23% VAT i miejscem na podpis"
      ]
    }
  ];

  const INSTALLERCRM_SPEC = {
    id: "INSTALLERCRM",
    title: "InstallerCRM",
    subtitle: "Platforma B2B dla polskich firm fotowoltaicznych (PV) i magazynów energii",
    categoryLabel: "CAD Dachu, Auto-BOM & Oferta PDF",
    status: "PILOTAŻ 30 DNI · 3 MIEJSCA",
    summary:
      "System obsługuje pełny proces sprzedaży w firmie PV i magazynów energii: od automatycznego przechwycenia leada z WWW (POST /webhook/lead < 1 s z zapisem zgody RODO na tablicy Kanban), przez projekt dachu z listą montażową materiałów, po 10-stronicowy PDF z 20-letnim ROI oraz umowy (8% / 23% VAT, szyfrowanie PESEL).",
    problemSolved:
      "Zastępuje rozproszone arkusze Excel, płatne zewnętrzne konfiguratory i ręczne przepisywanie formularzy. Chroni marżę firmy dzięki kalkulacji po stronie serwera i aktualnym regułom programu Przydomowe Magazyny Energii (PME 2) + ulgi PIT (domyślnie wyłączonym do czasu jawnego wyboru handlowca).",
    metrics: {
      "Projektant Dachu": "Smart CAD / Satelita + BOM",
      "Oferta PDF": "10 str. A4 + 4 wykresy ROI",
      "Webhook WWW": "< 1 s + zgoda RODO -> Kanban",
      "Pilotaż i Cena": "30 dni testu, potem stały abonament"
    },
    architecture: [
      "Projekt dachu (Smart CAD / mapa satelitarna) – kalibracja skali, omijanie kominów i zacienień, układ modułów oraz automatyczny BOM (klemy, szyny, haki, stringi MPPT).",
      "Silnik wycen i ROI – Net-billing / Net-metering, walidacja PME 2 (min. 10 kWh, >= 2× kWp, limity 30% / 800 zł/kWh, progi 16 000 / 8 000 zł, premie UE do 19 000 zł) i opcjonalna ulga PIT.",
      "Przejmowanie zapytań WWW – endpoint POST /webhook/lead (< 1 s) z logowaniem zgody RODO oraz import z e-maila prosto na tablicę Kanban.",
      "RODO i własność danych – serwery w UE, szyfrowanie PESEL, umowa powierzenia przetwarzania danych (art. 28 RODO), rozróżnienie 8% / 23% VAT oraz import i eksport CSV/XLSX."
    ],
    techStack: [
      "Aplikacja webowa i mobilna (online)",
      "Serwery w UE · RODO art. 28",
      "Import / Eksport CSV & XLSX",
      "0 zł prowizji od ofert i umów",
      "WordPress / Webhook < 1 s"
    ]
  };

  const state = {
    activeCrmKey: "cad",
    crmAudioEnabled: false,
    crmCaptionsEnabled: true,
    isCrmVisible: true,
    crmMediaPreloaded: false,
    userPausedCrmVideo: false,
    programmaticVideoPause: false,
    activeDrawerOpen: false,
    lastFocusedElement: null,
    dirtyFields: new Set()
  };

  const dom = {
    topbarDemoCta: document.getElementById("topbar-demo-cta"),
    heroPrimaryCta: document.getElementById("hero-primary-cta"),
    crmSection: document.getElementById("installercrm"),
    pilotApplyBtn: document.getElementById("pilot-apply-btn"),
    crmTabs: document.getElementById("crm-tabs"),
    crmModuleDetail: document.getElementById("crm-module-detail"),
    crmDeviceFrame: document.getElementById("crm-device-frame"),
    crmDemoVideo: document.getElementById("crm-demo-video"),
    crmVideoCaptions: document.getElementById("crm-video-captions"),
    crmSeekSlider: document.getElementById("crm-seek-slider"),
    crmTimeDisplay: document.getElementById("crm-time-display"),
    crmDeviceBadge: document.getElementById("crm-device-badge"),
    crmClipFilename: document.getElementById("crm-clip-filename"),
    crmPlayToggle: document.getElementById("crm-play-toggle"),
    crmAudioToggle: document.getElementById("crm-audio-toggle"),
    crmCaptionsToggle: document.getElementById("crm-captions-toggle"),
    crmFullscreenBtn: document.getElementById("crm-fullscreen-btn"),
    crmOpenSpecBtn: document.getElementById("crm-open-spec-btn"),
    crmBookDemoBtn: document.getElementById("crm-book-demo-btn"),
    copyPhoneBtn: document.getElementById("copy-phone-btn"),
    contactPhoneText: document.getElementById("contact-phone-text"),
    copyEmailBtn: document.getElementById("copy-email-btn"),
    contactEmailText: document.getElementById("contact-email-text"),
    contactForm: document.getElementById("contact-form"),
    senderPhone: document.getElementById("sender-phone"),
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
  let isSeeking = false;
  let focusScrollTimer = null;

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

  function prefersReducedMotion() {
    if (typeof window.matchMedia !== "function") {
      return false;
    }
    return Boolean(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function formatDurationSeconds(rawSeconds) {
    const total = Math.max(0, Math.floor(Number.isFinite(rawSeconds) ? rawSeconds : 0));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return mins + ":" + (secs < 10 ? "0" + secs : String(secs));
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

  /* === RENDERER MODUŁÓW I ODTWARZACZ INSTALLERCRM === */
  let crmTabGroup = null;

  function getActiveModule() {
    for (let i = 0; i < CRM_MODULES.length; i += 1) {
      if (CRM_MODULES[i].key === state.activeCrmKey) {
        return CRM_MODULES[i];
      }
    }
    return CRM_MODULES[0];
  }

  function ensureCrmMediaPreloaded() {
    if (!dom.crmDemoVideo || state.crmMediaPreloaded) {
      return;
    }
    state.crmMediaPreloaded = true;
    dom.crmDemoVideo.preload = "metadata";
    dom.crmDemoVideo.setAttribute("preload", "metadata");
  }

  function syncPlayToggle() {
    if (!dom.crmPlayToggle || !dom.crmDemoVideo) {
      return;
    }
    const isPaused = dom.crmDemoVideo.paused;
    dom.crmPlayToggle.textContent = isPaused ? "Odtwórz" : "Pauza";
    dom.crmPlayToggle.setAttribute("aria-label", isPaused ? "Odtwórz nagranie" : "Wstrzymaj nagranie");
  }

  function syncSeekAndTimeUi() {
    const activeMod = getActiveModule();
    const rawDuration =
      dom.crmDemoVideo && Number.isFinite(dom.crmDemoVideo.duration) && dom.crmDemoVideo.duration > 0
        ? dom.crmDemoVideo.duration
        : activeMod.duration;
    const current =
      dom.crmDemoVideo && Number.isFinite(dom.crmDemoVideo.currentTime) && dom.crmDemoVideo.currentTime >= 0
        ? dom.crmDemoVideo.currentTime
        : 0;

    if (dom.crmSeekSlider) {
      dom.crmSeekSlider.max = String(Math.max(1, rawDuration));
      if (!isSeeking) {
        dom.crmSeekSlider.value = String(Math.min(rawDuration, current));
      }
    }
    if (dom.crmTimeDisplay) {
      dom.crmTimeDisplay.textContent =
        formatDurationSeconds(current) + " / " + formatDurationSeconds(rawDuration);
    }
  }

  function syncCrmCaptionsUi() {
    if (dom.crmCaptionsToggle) {
      dom.crmCaptionsToggle.setAttribute("aria-pressed", state.crmCaptionsEnabled ? "true" : "false");
      dom.crmCaptionsToggle.textContent = state.crmCaptionsEnabled ? "Napisy: WŁ." : "Napisy: WYŁ.";
    }
    if (dom.crmDemoVideo && dom.crmDemoVideo.textTracks && dom.crmDemoVideo.textTracks.length > 0) {
      dom.crmDemoVideo.textTracks[0].mode = state.crmCaptionsEnabled ? "showing" : "hidden";
    }
  }

  function toggleCrmVideoPlay() {
    if (!dom.crmDemoVideo) {
      return;
    }
    ensureCrmMediaPreloaded();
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
    if (!dom.crmDemoVideo || !state.isCrmVisible || state.userPausedCrmVideo || prefersReducedMotion()) {
      syncPlayToggle();
      return;
    }
    ensureCrmMediaPreloaded();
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

    if (dom.crmVideoCaptions && dom.crmVideoCaptions.getAttribute("src") !== activeMod.captionsSrc) {
      dom.crmVideoCaptions.setAttribute("src", activeMod.captionsSrc);
    }

    if (dom.crmDemoVideo.getAttribute("src") !== activeMod.videoSrc) {
      state.userPausedCrmVideo = false;
      ensureCrmMediaPreloaded();
      dom.crmDemoVideo.classList.add("is-loading");
      dom.crmDemoVideo.setAttribute("poster", activeMod.poster);
      dom.crmDemoVideo.setAttribute("src", activeMod.videoSrc);
      dom.crmDemoVideo.load();
      dom.crmDemoVideo.muted = !state.crmAudioEnabled;
      syncSeekAndTimeUi();
      syncCrmCaptionsUi();
      playCrmVideoSafely();
    } else {
      if (dom.crmDemoVideo.getAttribute("poster") !== activeMod.poster) {
        dom.crmDemoVideo.setAttribute("poster", activeMod.poster);
      }
      syncSeekAndTimeUi();
      syncCrmCaptionsUi();
    }
  }

  function switchCrmModule(nextKey) {
    if (!nextKey || nextKey === state.activeCrmKey) {
      return;
    }

    if (prefersReducedMotion()) {
      state.activeCrmKey = nextKey;
      if (dom.crmModuleDetail) {
        dom.crmModuleDetail.classList.remove("has-tab-motion");
      }
      renderCrmShowcase();
      return;
    }

    if (dom.crmModuleDetail && typeof dom.crmModuleDetail.startViewTransition === "function") {
      dom.crmModuleDetail.classList.remove("has-tab-motion");
      try {
        const transition = dom.crmModuleDetail.startViewTransition(function () {
          state.activeCrmKey = nextKey;
          renderCrmShowcase();
        });
        if (transition && transition.ready && typeof transition.ready.catch === "function") {
          transition.ready.catch(function () {});
        }
        return;
      } catch (_vtErr) {
        // Fall through to synchronous update + CSS stagger fallback
      }
    }

    state.activeCrmKey = nextKey;
    if (dom.crmModuleDetail) {
      dom.crmModuleDetail.classList.add("has-tab-motion");
    }
    renderCrmShowcase();
  }

  function updateAudioButtonUi(isEnabled) {
    dom.crmAudioToggle.setAttribute("aria-pressed", isEnabled ? "true" : "false");
    dom.crmAudioToggle.textContent = isEnabled ? "Dźwięk: WŁ." : "Dźwięk: WYŁ.";
  }

  function syncCrmAudioBtn() {
    dom.crmDemoVideo.muted = !state.crmAudioEnabled;
    updateAudioButtonUi(state.crmAudioEnabled);
  }

  function toggleFullscreenVideo() {
    const target = dom.crmDemoVideo;
    if (!target) {
      return;
    }
    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
      document.exitFullscreen().catch(function () {});
      return;
    }
    if (typeof target.requestFullscreen === "function") {
      target.requestFullscreen().catch(function () {
        showToast("Przeglądarka zablokowała pełny ekran.");
      });
    } else {
      showToast("Pełny ekran nie jest obsługiwany w tej przeglądarce.");
    }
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
      syncCrmCaptionsUi();
    });

    dom.crmDemoVideo.addEventListener("loadeddata", function () {
      dom.crmDemoVideo.classList.remove("is-loading");
      syncSeekAndTimeUi();
      syncCrmCaptionsUi();
    });

    dom.crmDemoVideo.addEventListener("loadedmetadata", syncSeekAndTimeUi);
    dom.crmDemoVideo.addEventListener("durationchange", syncSeekAndTimeUi);
    dom.crmDemoVideo.addEventListener("timeupdate", syncSeekAndTimeUi);

    dom.crmDemoVideo.addEventListener("error", function () {
      dom.crmDemoVideo.classList.remove("is-loading");
    });

    dom.crmDemoVideo.addEventListener("click", toggleCrmVideoPlay);

    if (dom.crmSeekSlider) {
      dom.crmSeekSlider.addEventListener("input", function () {
        isSeeking = true;
        ensureCrmMediaPreloaded();
        const nextTime = Number(dom.crmSeekSlider.value);
        if (Number.isFinite(nextTime) && dom.crmDemoVideo) {
          try {
            dom.crmDemoVideo.currentTime = nextTime;
          } catch (_seekErr) {}
        }
        syncSeekAndTimeUi();
      });
      dom.crmSeekSlider.addEventListener("change", function () {
        isSeeking = false;
        syncSeekAndTimeUi();
      });
    }

    if (dom.crmCaptionsToggle) {
      dom.crmCaptionsToggle.addEventListener("click", function () {
        state.crmCaptionsEnabled = !state.crmCaptionsEnabled;
        syncCrmCaptionsUi();
        showToast(state.crmCaptionsEnabled ? "Włączono napisy PL" : "Wyłączono napisy");
      });
    }

    if (dom.crmFullscreenBtn) {
      dom.crmFullscreenBtn.addEventListener("click", toggleFullscreenVideo);
    }

    document.addEventListener("fullscreenchange", function () {
      if (dom.crmFullscreenBtn) {
        const isFs = document.fullscreenElement === dom.crmDemoVideo;
        dom.crmFullscreenBtn.textContent = isFs ? "Zamknij ekran" : "Pełny ekran";
      }
    });

    const target = dom.crmSection || dom.crmDemoVideo;
    if (typeof window.IntersectionObserver === "function") {
      const observer = new window.IntersectionObserver(
        function (entries) {
          for (let i = 0; i < entries.length; i += 1) {
            state.isCrmVisible = entries[i].isIntersecting;
            if (state.isCrmVisible) {
              ensureCrmMediaPreloaded();
              playCrmVideoSafely();
            } else if (!dom.crmDemoVideo.paused) {
              state.programmaticVideoPause = true;
              dom.crmDemoVideo.pause();
              syncPlayToggle();
            }
          }
        },
        { threshold: 0.15, rootMargin: "160px 0px" }
      );
      observer.observe(target);
    } else {
      ensureCrmMediaPreloaded();
      playCrmVideoSafely();
    }
  }

  /* === SLIDE-OVER DRAWER (SPECYFIKACJA & PRÓBKA PDF) === */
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

  function showDrawerShell(triggerElement, metaBadge) {
    state.activeDrawerOpen = true;
    state.lastFocusedElement = triggerElement || document.activeElement;

    clearNode(dom.drawerMeta);
    dom.drawerMeta.appendChild(el("span", { className: "card-index", text: "[" + metaBadge.id + "]" }));
    dom.drawerMeta.appendChild(el("span", { className: "card-cat", text: metaBadge.categoryLabel }));
    dom.drawerMeta.appendChild(el("span", { className: "card-status card-status--verified", text: metaBadge.status }));

    clearNode(dom.drawerContent);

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

  function openSpecDrawer(triggerElement) {
    const spec = INSTALLERCRM_SPEC;
    showDrawerShell(triggerElement, spec);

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
        el("div", { className: "drawer-label", text: "05 // Warunki i rozliczenie" }),
        tagWrap
      ])
    );
    dom.drawerContent.appendChild(
      el("div", { className: "drawer-actions" }, [
        el("a", {
          className: "btn-primary",
          attrs: {
            href: SAMPLE_PDF_URL,
            target: "_blank",
            rel: "noopener noreferrer"
          },
          text: "Otwórz przykładową ofertę PDF (10 str.) ↗"
        })
      ])
    );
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
    }, prefersReducedMotion() ? 0 : 220);
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  function trapDrawerFocus(event) {
    if (event.key !== "Tab" || !state.activeDrawerOpen || !dom.drawerPanel) {
      return;
    }
    const focusables = dom.drawerPanel.querySelectorAll(
      "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex=\"-1\"]):not([disabled])"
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
  function syncContactSubmitLabel() {
    if (!dom.contactSubmitBtn || !dom.senderScope) {
      return;
    }
    const selected = dom.senderScope.value;
    dom.contactSubmitBtn.textContent = SCOPE_BUTTON_LABELS[selected] || "Wyślij zgłoszenie";
  }

  function setFieldValidationState(inputEl, errorElId, msg) {
    const target = document.getElementById(errorElId);
    if (target) {
      target.textContent = msg || "";
    }
    if (inputEl) {
      inputEl.setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg) {
        inputEl.setAttribute("aria-describedby", errorElId);
      } else {
        inputEl.removeAttribute("aria-describedby");
      }
    }
  }

  function isValidOptionalPhone(rawPhone) {
    if (!rawPhone) {
      return true;
    }
    if (rawPhone.length > 30 || !/^[0-9+\s()-]{7,30}$/.test(rawPhone)) {
      return false;
    }
    const digitsOnly = rawPhone.replace(/\D/g, "");
    return digitsOnly.length >= 7 && digitsOnly.length <= 15;
  }

  function validateSingleField(fieldEl, showErr) {
    if (!fieldEl || !fieldEl.id) {
      return true;
    }
    const val = String(fieldEl.value || "").trim();
    if (fieldEl.id === "sender-name") {
      const ok = val.length >= 2 && val.length <= 120;
      if (showErr) {
        setFieldValidationState(fieldEl, "err-name", ok ? "" : "Podaj imię lub nazwę firmy (min. 2 znaki).");
      } else if (ok) {
        setFieldValidationState(fieldEl, "err-name", "");
      }
      return ok;
    }
    if (fieldEl.id === "sender-email") {
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val) && val.length <= 254;
      if (showErr) {
        setFieldValidationState(fieldEl, "err-email", ok ? "" : "Podaj poprawny adres e-mail (np. jan@firma.pl).");
      } else if (ok) {
        setFieldValidationState(fieldEl, "err-email", "");
      }
      return ok;
    }
    if (fieldEl.id === "sender-phone") {
      const ok = isValidOptionalPhone(val);
      if (showErr) {
        setFieldValidationState(fieldEl, "err-phone", ok ? "" : "Podaj poprawny numer telefonu (7–15 cyfr) lub zostaw pole puste.");
      } else if (ok) {
        setFieldValidationState(fieldEl, "err-phone", "");
      }
      return ok;
    }
    if (fieldEl.id === "sender-message") {
      const phoneVal = dom.senderPhone ? String(dom.senderPhone.value || "").trim() : "";
      const hasPhone = phoneVal.length > 0 && isValidOptionalPhone(phoneVal);
      const minMsgLen = hasPhone ? 3 : 9;
      const ok = val.length >= minMsgLen && val.length <= 4000;
      if (showErr) {
        setFieldValidationState(
          fieldEl,
          "err-message",
          ok ? "" : "Napisz krótko kiedy pasuje pokaz lub o co pytasz (min. " + minMsgLen + " znaków)."
        );
      } else if (ok) {
        setFieldValidationState(fieldEl, "err-message", "");
      }
      return ok;
    }
    return true;
  }

  function validateAndBuildContactPayload() {
    dom.formStatus.classList.remove("form-status--error");
    dom.formStatus.textContent = "";

    const hpEl = document.getElementById("hp-website");
    const nameEl = document.getElementById("sender-name");
    const emailEl = document.getElementById("sender-email");
    const phoneEl = document.getElementById("sender-phone");
    const scopeEl = document.getElementById("sender-scope");
    const messageEl = document.getElementById("sender-message");

    if (hpEl && hpEl.value.trim().length > 0) {
      dom.formStatus.textContent = "Zgłoszenie zostało zweryfikowane przez filtr systemowy.";
      if (dom.mailtoFallbackBtn) {
        dom.mailtoFallbackBtn.hidden = true;
      }
      dom.contactForm.reset();
      state.dirtyFields.clear();
      setFieldValidationState(nameEl, "err-name", "");
      setFieldValidationState(emailEl, "err-email", "");
      setFieldValidationState(phoneEl, "err-phone", "");
      setFieldValidationState(messageEl, "err-message", "");
      syncContactSubmitLabel();
      return { blockedByHoneypot: true, payload: null };
    }

    const name = nameEl.value.trim();
    const email = emailEl.value.trim();
    const phone = phoneEl ? phoneEl.value.trim() : "";
    const scope = scopeEl.value;
    const message = messageEl.value.trim();

    let firstInvalidField = null;

    if (!validateSingleField(nameEl, true)) {
      firstInvalidField = firstInvalidField || nameEl;
    }
    if (!validateSingleField(emailEl, true)) {
      firstInvalidField = firstInvalidField || emailEl;
    }
    if (phoneEl && !validateSingleField(phoneEl, true)) {
      firstInvalidField = firstInvalidField || phoneEl;
    }
    if (!validateSingleField(messageEl, true)) {
      firstInvalidField = firstInvalidField || messageEl;
    }

    if (firstInvalidField) {
      dom.formStatus.classList.add("form-status--error");
      dom.formStatus.textContent = "Popraw wskazane pola formularza.";
      firstInvalidField.focus();
      return { blockedByHoneypot: false, payload: null };
    }

    const phoneLine = phone ? "\nTelefon: " + phone : "";

    return {
      blockedByHoneypot: false,
      payload: {
        name: name,
        email: email,
        phone: phone,
        scope: scope,
        message: message,
        hp_website: "",
        subject: "[InstallerCRM] " + scope + " — " + name,
        body: "Od: " + name + " (" + email + ")" + phoneLine + "\nTemat: " + scope + "\n\n" + message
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
          phone: result.payload.phone,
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
        state.dirtyFields.clear();
        setFieldValidationState(document.getElementById("sender-name"), "err-name", "");
        setFieldValidationState(document.getElementById("sender-email"), "err-email", "");
        setFieldValidationState(document.getElementById("sender-phone"), "err-phone", "");
        setFieldValidationState(document.getElementById("sender-message"), "err-message", "");
        syncContactSubmitLabel();
        showToast("Wiadomość wysłana pomyślnie");
        return;
      }

      const status = response ? response.status : 0;
      dom.formStatus.classList.add("form-status--error");
      if (status === 400 && data) {
        const readableMsg =
          (typeof data.message === "string" && data.message) ||
          (typeof data.error === "string" && data.error) ||
          "Sprawdź poprawność pól formularza.";
        dom.formStatus.textContent = readableMsg;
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

  function prefillContactScope(scopeValue) {
    if (dom.senderScope && scopeValue) {
      dom.senderScope.value = scopeValue;
      syncContactSubmitLabel();
    }
    const nameInput = document.getElementById("sender-name");
    if (focusScrollTimer) {
      window.clearTimeout(focusScrollTimer);
    }
    if (nameInput && typeof nameInput.focus === "function") {
      focusScrollTimer = window.setTimeout(function () {
        try {
          nameInput.focus({ preventScroll: true });
        } catch (_err) {
          nameInput.focus();
        }
      }, 420);
    }
  }

  function prefillDemoRequest() {
    prefillContactScope("Wdrożenie systemu B2B / InstallerCRM");
  }

  function prefillPilotRequest() {
    prefillContactScope("Pilotaż InstallerCRM (3 miejsca)");
  }

  function initFormFieldValidation() {
    if (!dom.contactForm) {
      return;
    }
    const watchedIds = ["sender-name", "sender-email", "sender-phone", "sender-message"];
    for (let i = 0; i < watchedIds.length; i += 1) {
      const field = document.getElementById(watchedIds[i]);
      if (!field) {
        continue;
      }
      field.addEventListener("input", function () {
        state.dirtyFields.add(field.id);
        validateSingleField(field, false);
        if (field.id === "sender-phone") {
          const msgField = document.getElementById("sender-message");
          if (msgField && msgField.getAttribute("aria-invalid") === "true") {
            validateSingleField(msgField, true);
          }
        }
      });
      field.addEventListener("blur", function () {
        if (state.dirtyFields.has(field.id) || String(field.value || "").trim().length > 0) {
          validateSingleField(field, true);
        }
      });
    }
    if (dom.senderScope) {
      dom.senderScope.addEventListener("change", syncContactSubmitLabel);
    }
    syncContactSubmitLabel();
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
        switchCrmModule(nextKey);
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
    syncCrmCaptionsUi();
    syncPlayToggle();
    initCrmVideoLifecycle();
    initFormFieldValidation();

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
      dom.pilotApplyBtn.addEventListener("click", prefillPilotRequest);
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
