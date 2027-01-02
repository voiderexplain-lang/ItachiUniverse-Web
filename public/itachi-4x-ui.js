/* Itachi Universe — Native PLAYBACK SPEED Menu & 4x Speed Controller */
(function () {
  if (window.__itachi4xNativePatched) return;
  window.__itachi4xNativePatched = true;

  const ALL_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4];
  const EXTRA_RATES = [2.5, 3, 4];
  const STORAGE_KEY = "itachi_playback_speed_v1";
  let allowedRates = ALL_RATES.slice();

  function formatLabel(rate) {
    const n = Number(rate);
    return Number.isInteger(n) ? `${n}.0x` : `${n}x`;
  }

  function getSavedRate() {
    try {
      const v = parseFloat(localStorage.getItem(STORAGE_KEY) || "0");
      if (Number.isFinite(v) && v > 0) return v;
    } catch (_) {}
    return null;
  }

  function setSavedRate(rate) {
    try {
      localStorage.setItem(STORAGE_KEY, String(rate));
    } catch (_) {}
  }

  function applySpeed(rate) {
    const target = Number(rate);
    if (!Number.isFinite(target) || target <= 0) return;
    setSavedRate(target);
    document.querySelectorAll("video").forEach((v) => {
      try {
        v.defaultPlaybackRate = target;
        v.playbackRate = target;
        if ("preservesPitch" in v) v.preservesPitch = true;
      } catch (_) {}
    });
    updateTriggerPill(target);
  }

  function updateTriggerPill(rate) {
    const label = formatLabel(rate);
    const rateRegex = /^\s*(0\.5|0\.75|1(?:\.0)?|1\.25|1\.5|1\.75|2(?:\.0)?|2\.5|3(?:\.0)?|4(?:\.0)?)x\s*$/i;
    document.querySelectorAll("button").forEach((btn) => {
      if (btn.closest("[data-itachi-speed-menu]")) return;
      const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (rateRegex.test(node.nodeValue || "")) {
          node.nodeValue = node.nodeValue.replace(rateRegex, label);
          break;
        }
      }
    });
  }

  async function loadConfigSpeeds() {
    try {
      const res = await fetch("/api/app-config", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.playback_speeds) && data.playback_speeds.length) {
        allowedRates = data.playback_speeds.map(Number).filter((n) => Number.isFinite(n) && n > 0);
      }
    } catch (_) {}
  }

  function bindVideoPersistence() {
    document.querySelectorAll("video").forEach((v) => {
      if (v.dataset.itachiSpeedHooked) return;
      v.dataset.itachiSpeedHooked = "1";
      const sync = () => {
        const saved = getSavedRate();
        if (saved && Math.abs((v.playbackRate || 1) - saved) > 0.05) {
          try {
            v.defaultPlaybackRate = saved;
            v.playbackRate = saved;
          } catch (_) {}
        }
      };
      ["loadedmetadata", "loadeddata", "play", "playing"].forEach((ev) => v.addEventListener(ev, sync));
      const initial = getSavedRate();
      if (initial) applySpeed(initial);
    });
  }

  function patchSpeedPopover() {
    const headers = Array.from(document.querySelectorAll("div, span, p, h1, h2, h3, h4")).filter(
      (el) => el.children.length === 0 && (el.textContent || "").trim().toUpperCase() === "PLAYBACK SPEED"
    );

    headers.forEach((hdr) => {
      const menu = hdr.parentElement;
      if (!menu || menu.dataset.itachiSpeedInjected) return;

      const items = Array.from(menu.querySelectorAll("button, [role='menuitem'], div")).filter((el) => {
        if (el === hdr) return false;
        const txt = (el.textContent || "").replace(/✓/g, "").trim();
        return /^(0\.5|0\.75|1(?:\.0)?|1\.25|1\.5|1\.75|2(?:\.0)?)x$/i.test(txt);
      });

      const template = items.find((el) => (el.textContent || "").replace(/✓/g, "").trim().startsWith("2"));
      if (!template || !template.parentElement) return;

      menu.dataset.itachiSpeedInjected = "1";
      menu.setAttribute("data-itachi-speed-menu", "1");

      items.forEach((el) => {
        el.addEventListener("click", () => {
          const raw = (el.textContent || "").replace(/[^\d.]/g, "");
          const r = parseFloat(raw);
          if (Number.isFinite(r) && r > 0) setSavedRate(r);
        });
      });

      const toAdd = EXTRA_RATES.filter((r) => allowedRates.includes(r));
      const activeRate = getSavedRate();

      toAdd.forEach((rate) => {
        const clone = template.cloneNode(true);
        const label = formatLabel(rate);

        const textNodes = [];
        const w = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
        let t;
        while ((t = w.nextNode())) textNodes.push(t);

        let replaced = false;
        textNodes.forEach((tn) => {
          const val = (tn.nodeValue || "").trim();
          if (/^2(?:\.0)?x$/i.test(val) && !replaced) {
            tn.nodeValue = label;
            replaced = true;
          } else if (val === "✓") {
            tn.nodeValue = "";
          }
        });
        if (!replaced) clone.textContent = label;

        clone.style.backgroundColor = activeRate === rate ? "rgba(200, 30, 58, 0.10)" : "transparent";
        if (activeRate === rate) {
          clone.style.color = "#c81e3a";
          clone.style.fontWeight = "700";
        }

        clone.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          applySpeed(rate);
          const trigger = Array.from(document.querySelectorAll("button")).find(
            (b) =>
              !b.closest("[data-itachi-speed-menu]") &&
              /^\s*(0\.5|0\.75|1(?:\.0)?|1\.25|1\.5|1\.75|2(?:\.0)?|2\.5|3(?:\.0)?|4(?:\.0)?)x\s*$/i.test(
                b.textContent || ""
              )
          );
          if (trigger) trigger.click();
        });

        template.parentElement.appendChild(clone);
      });
    });
  }

  loadConfigSpeeds().finally(() => {
    bindVideoPersistence();
    patchSpeedPopover();
    const obs = new MutationObserver(() => {
      bindVideoPersistence();
      patchSpeedPopover();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  });
})();
