// =============================================================================
//  visit.js — one Telegram notification per page view, through the worker.
//  Sends only on the live domain (or with ?visit-test). Stores nothing in the
//  browser (no cookies / localStorage). The worker adds the visitor IP itself.
// =============================================================================
(function () {
  "use strict";
  var ENDPOINT = "https://egolab-pay.gogoqwerty2812.workers.dev/visit";
  var LIVE = ["egolab.shop", "www.egolab.shop"];
  var LOCAL = /^(localhost|127\.0\.0\.1)$/;

  try {
    var loc = window.location;
    var params = new URLSearchParams(loc.search);
    var test = params.has("visit-test");
    var endpoint = ENDPOINT;

    if (test) {
      var custom = params.get("visit-test");
      if (custom) {
        // Local worker override: only when the page itself is on localhost.
        try {
          var u = new URL(custom);
          if (LOCAL.test(loc.hostname) && LOCAL.test(u.hostname) && u.protocol === "http:") {
            endpoint = u.origin + "/visit";
          }
        } catch (e) {}
      }
    } else if (LIVE.indexOf(loc.hostname) === -1) {
      return;
    }

    var ua = navigator.userAgent || "";
    if (navigator.webdriver) return;
    if (/bot|crawl|spider|slurp|headless|lighthouse|google|yandex|bing|curl|python|wget|preview/i.test(ua)) return;

    params.delete("visit-test");
    var qs = params.toString();
    var pageUrl = loc.origin + loc.pathname + (qs ? "?" + qs : "") + loc.hash;

    var SOURCES = [
      [/(^|\.)google\./, "Google"], [/(^|\.)yandex\.|(^|\.)ya\.ru$/, "Яндекс"], [/(^|\.)bing\.com$/, "Bing"],
      [/duckduckgo\.com$/, "DuckDuckGo"], [/(^|\.)t\.me$|telegram\.(org|me)$/, "Telegram"],
      [/(^|\.)vk\.(com|ru)$/, "ВКонтакте"], [/chatgpt\.com$|openai\.com$/, "ChatGPT"],
      [/perplexity\.ai$/, "Perplexity"], [/(^|\.)claude\.ai$/, "Claude"], [/gemini\.google\.com$/, "Gemini"],
      [/youtube\.com$|youtu\.be$/, "YouTube"], [/tiktok\.com$/, "TikTok"], [/instagram\.com$/, "Instagram"],
      [/facebook\.com$|fb\.com$/, "Facebook"], [/(^|\.)x\.com$|twitter\.com$|t\.co$/, "X (Twitter)"],
      [/reddit\.com$/, "Reddit"], [/pinterest\./, "Pinterest"], [/whatsapp\./, "WhatsApp"],
    ];
    function source() {
      var ref = document.referrer;
      if (!ref) return "напрямую";
      try {
        var r = new URL(ref);
        if (r.hostname === loc.hostname || LIVE.indexOf(r.hostname) !== -1) {
          return "перешёл со страницы " + (r.pathname + r.search || "/");
        }
        // gemini.google.com must win over the generic Google rule
        if (/gemini\.google\.com$/.test(r.hostname)) return "Gemini";
        for (var i = 0; i < SOURCES.length; i++) if (SOURCES[i][0].test(r.hostname)) return SOURCES[i][1];
        return r.hostname;
      } catch (e) { return "напрямую"; }
    }

    function os() {
      if (/iPhone|iPod/.test(ua)) return "iOS";
      if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iPadOS";
      if (/Android/.test(ua)) return "Android";
      if (/Windows/.test(ua)) return "Windows";
      if (/Mac OS X|Macintosh/.test(ua)) return "macOS";
      if (/CrOS/.test(ua)) return "ChromeOS";
      if (/Linux/.test(ua)) return "Linux";
      return "";
    }
    var mobile = /Mobi|Android|iPhone|iPod/.test(ua) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 768);

    var tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}

    setTimeout(function () {
      try {
        var body = JSON.stringify({
          title: document.title,
          url: pageUrl,
          from: source(),
          mobile: mobile,
          os: os(),
          screen: screen.width + "×" + screen.height,
          lang: navigator.language || "",
          tz: tz,
          test: test,
        });
        fetch(endpoint, {
          method: "POST",
          keepalive: true,
          credentials: "omit",
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          body: body,
        }).catch(function () {});
      } catch (e) {}
    }, 1500);
  } catch (e) {}
})();
