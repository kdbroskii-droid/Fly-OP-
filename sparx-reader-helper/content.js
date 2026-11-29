(() => {
  if (window.__kdSparxHelperInstalled) return;
  window.__kdSparxHelperInstalled = true;
  let scrollTimer = null;

  function markerElement() {
    const candidates = [...document.querySelectorAll("button,a,[role=button],div,span")];
    return candidates.find(el => {
      const text = (el.innerText || el.textContent || "").trim().split(String.fromCharCode(10)).map(s => s.trim()).filter(Boolean).join(" ");
      const rect = el.getBoundingClientRect();
      return text === "Stop reading here" && rect.width > 0 && rect.height > 0;
    }) || null;
  }

  function stopScroll() {
    if (scrollTimer !== null) clearInterval(scrollTimer);
    scrollTimer = null;
  }

  function startScroll(speed) {
    stopScroll();
    const pxPerTick = Math.max(1, Number(speed) * 2.2);
    scrollTimer = setInterval(() => {
      const marker = markerElement();
      if (marker) {
        const rect = marker.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
          stopScroll();
          chrome.runtime.sendMessage({ type: "kd-scroll-paused", reason: "Reached the Stop reading here marker." });
          return;
        }
      }
      window.scrollBy({ top: pxPerTick, left: 0, behavior: "instant" });
    }, 30);
  }

  function capturePassage() {
    const main = document.querySelector("main,[role=main]") || document.body;
    return (main.innerText || "").trim().slice(0, 50000);
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    try {
      if (message.type === "kd-start-scroll") {
        startScroll(message.speed);
        sendResponse({ ok: true });
      } else if (message.type === "kd-pause-scroll") {
        stopScroll();
        sendResponse({ ok: true });
      } else if (message.type === "kd-capture-passage") {
        sendResponse({ ok: true, text: capturePassage() });
      }
    } catch (error) {
      sendResponse({ ok: false, error: error.message });
    }
    return true;
  });
})();