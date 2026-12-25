(() => {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  }

  let deferredPrompt = null;
  const installBtn = document.getElementById("installAppButton");
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());

  if (installBtn && !isStandalone) {
    if (isIOS) {
      installBtn.hidden = false;
      installBtn.textContent = "Install on iPhone";
      installBtn.addEventListener("click", () => {
        let tip = document.getElementById("iosInstallTip");
        if (!tip) {
          tip = document.createElement("p");
          tip.id = "iosInstallTip";
          tip.style.cssText =
            "max-width:340px;margin:12px auto 0;padding:10px 14px;border-radius:12px;background:#101c32;border:1px solid #3265a0;color:#dbeafe;font-size:12px;text-align:center;";
          tip.textContent =
            "Tap the Share button in Safari, then choose Add to Home Screen.";
          installBtn.insertAdjacentElement("afterend", tip);
        }
      });
    }

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPrompt = e;
      installBtn.hidden = false;
      installBtn.textContent = "Install App";
    });

    installBtn.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        installBtn.hidden = true;
      }
      deferredPrompt = null;
    });

    window.addEventListener("appinstalled", () => {
      installBtn.hidden = true;
      deferredPrompt = null;
    });
  }

  // Offline connectivity banner
  const banner = document.createElement("div");
  banner.id = "offlineBanner";
  banner.setAttribute("role", "status");
  banner.style.cssText =
    "display:none;position:fixed;bottom:14px;left:14px;right:14px;max-width:380px;z-index:999;padding:10px 14px;border-radius:10px;background:#2b2110;border:1px solid #d97706;color:#fde68a;font-size:12px;font-family:Arial,sans-serif;";
  banner.textContent = "Offline mode — showing saved conversations and pages.";
  document.body.appendChild(banner);

  function syncOnline() {
    banner.style.display = navigator.onLine ? "none" : "block";
  }
  window.addEventListener("online", syncOnline);
  window.addEventListener("offline", syncOnline);
  syncOnline();
})();
