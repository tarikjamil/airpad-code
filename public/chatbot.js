(function () {
  if (window.__AIRPAD_CHATBOT_LOADED__) return;
  window.__AIRPAD_CHATBOT_LOADED__ = true;

  var HOST = "https://airpad-code.pages.dev";
  var API_URL = HOST + "/api/chat";
  var ASSET_BASE = HOST;

  try {
    var current = document.currentScript && document.currentScript.src;
    if (current) {
      ASSET_BASE = current.replace(/\/[^/]*$/, "");
      if (/localhost|127\.0\.0\.1|pages\.dev|workers\.dev|netlify\.app/.test(ASSET_BASE)) {
        API_URL = ASSET_BASE.replace(/\/$/, "") + "/api/chat";
      }
    }
  } catch (e) {}

  var COPY = {
    fr: {
      title: "AIRPAD",
      subtitle: "Assistant padel Genève",
      welcome:
        "Bonjour — je peux vous aider sur les terrains, tarifs, réservations, cours, tournois et événements. Que souhaitez-vous savoir ?",
      placeholder: "Votre question…",
      send: "Envoyer",
      close: "Fermer",
      open: "Ouvrir le chat AIRPAD",
      typing: "AIRPAD écrit…",
      error:
        "Je n’ai pas pu répondre pour le moment. Écrivez à info@airpad.ch ou appelez le 022 300 51 71.",
      footer: "Réponses indicatives — l’équipe AIRPAD reste la référence.",
    },
    en: {
      title: "AIRPAD",
      subtitle: "Geneva padel assistant",
      welcome:
        "Hi — I can help with courts, pricing, bookings, lessons, tournaments and events. What do you need?",
      placeholder: "Your question…",
      send: "Send",
      close: "Close",
      open: "Open AIRPAD chat",
      typing: "AIRPAD is typing…",
      error:
        "I couldn’t reply right now. Email info@airpad.ch or call +41 22 300 51 71.",
      footer: "Guidance only — AIRPAD staff remain the source of truth.",
    },
    de: {
      title: "AIRPAD",
      subtitle: "Padel-Assistent Genf",
      welcome:
        "Hallo — ich helfe bei Plätzen, Preisen, Reservationen, Kursen, Turnieren und Events. Womit kann ich helfen?",
      placeholder: "Ihre Frage…",
      send: "Senden",
      close: "Schliessen",
      open: "AIRPAD-Chat öffnen",
      typing: "AIRPAD schreibt…",
      error:
        "Antwort gerade nicht möglich. Schreiben Sie an info@airpad.ch oder rufen Sie +41 22 300 51 71 an.",
      footer: "Orientierungshilfe — das AIRPAD-Team bleibt massgebend.",
    },
  };

  function detectLocale() {
    var path = (window.location.pathname || "/").split("/").filter(Boolean)[0];
    if (path === "en" || path === "de") return path;
    var lang = (document.documentElement.lang || "").toLowerCase();
    if (lang.indexOf("en") === 0) return "en";
    if (lang.indexOf("de") === 0) return "de";
    return "fr";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cleanUrl(url) {
    return String(url || "").replace(/[)\].,;:!?]+$/g, "");
  }

  function linkHtml(url, label) {
    var href = cleanUrl(url);
    var text = label != null ? label : href;
    if (!/^https?:\/\//i.test(href)) return escapeHtml(text);
    return (
      '<a href="' +
      escapeHtml(href) +
      '" target="_blank" rel="noopener noreferrer">' +
      escapeHtml(text) +
      "</a>"
    );
  }

  function formatMessage(text) {
    var raw = String(text || "");
    var stored = [];
    // Convert markdown links first: [label](https://...)
    raw = raw.replace(
      /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
      function (_, label, url) {
        var token = "@@AIRPADLINK" + stored.length + "@@";
        stored.push(linkHtml(cleanUrl(url), label));
        return token;
      }
    );
    var safe = escapeHtml(raw);
    // Bare URLs — strip trailing punctuation so "https://…/reserve)." stays clean
    safe = safe.replace(/(https?:\/\/[^\s<]+)/g, function (match) {
      var trailing = "";
      var url = match;
      while (/[)\].,;:!?]$/.test(url)) {
        trailing = url.slice(-1) + trailing;
        url = url.slice(0, -1);
      }
      return linkHtml(url) + escapeHtml(trailing);
    });
    safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/(^|\n)- (.+)/g, "$1• $2");
    safe = safe.replace(/\n/g, "<br>");
    for (var i = 0; i < stored.length; i++) {
      safe = safe.split("@@AIRPADLINK" + i + "@@").join(stored[i]);
    }
    return safe;
  }

  function ensureCss() {
    if (document.getElementById("airpad-chatbot-css")) return;
    var link = document.createElement("link");
    link.id = "airpad-chatbot-css";
    link.rel = "stylesheet";
    link.href = ASSET_BASE + "/chatbot.css";
    document.head.appendChild(link);
  }

  function createWidget() {
    var locale = detectLocale();
    var t = COPY[locale] || COPY.fr;
    var messages = [];
    var busy = false;

    var root = document.createElement("div");
    root.className = "airpad-chat-root";
    root.innerHTML =
      '<button type="button" class="airpad-chat-launcher" aria-label="' +
      escapeHtml(t.open) +
      '" aria-expanded="false">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7A2.5 2.5 0 0 1 17.5 16H9l-4 3.5V6.5z"/></svg>' +
      "</button>" +
      '<div class="airpad-chat-panel" role="dialog" aria-modal="true" aria-label="' +
      escapeHtml(t.title) +
      '" hidden>' +
      '<div class="airpad-chat-header">' +
      '<div class="airpad-chat-brand"><strong>' +
      escapeHtml(t.title) +
      "</strong><span>" +
      escapeHtml(t.subtitle) +
      "</span></div>" +
      '<button type="button" class="airpad-chat-close" aria-label="' +
      escapeHtml(t.close) +
      '">×</button>' +
      "</div>" +
      '<div class="airpad-chat-messages" role="log" aria-live="polite"></div>' +
      '<form class="airpad-chat-form">' +
      '<textarea rows="1" maxlength="2000" placeholder="' +
      escapeHtml(t.placeholder) +
      '"></textarea>' +
      '<button type="submit" class="airpad-chat-send">' +
      escapeHtml(t.send) +
      "</button>" +
      "</form>" +
      '<div class="airpad-chat-footer">' +
      escapeHtml(t.footer) +
      "</div>" +
      "</div>";

    document.body.appendChild(root);

    var launcher = root.querySelector(".airpad-chat-launcher");
    var panel = root.querySelector(".airpad-chat-panel");
    var closeBtn = root.querySelector(".airpad-chat-close");
    var list = root.querySelector(".airpad-chat-messages");
    var form = root.querySelector(".airpad-chat-form");
    var input = form.querySelector("textarea");
    var sendBtn = form.querySelector(".airpad-chat-send");

    function addBubble(role, content, asHtml) {
      var bubble = document.createElement("div");
      bubble.className =
        "airpad-chat-bubble " + (role === "user" ? "is-user" : "is-bot");
      if (asHtml) bubble.innerHTML = content;
      else bubble.textContent = content;
      list.appendChild(bubble);
      list.scrollTop = list.scrollHeight;
      return bubble;
    }

    function setOpen(open) {
      root.classList.toggle("is-open", open);
      panel.hidden = !open;
      launcher.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        if (!list.childElementCount) {
          addBubble("assistant", formatMessage(t.welcome), true);
        }
        setTimeout(function () {
          input.focus();
        }, 50);
      }
    }

    launcher.addEventListener("click", function () {
      setOpen(!root.classList.contains("is-open"));
    });
    closeBtn.addEventListener("click", function () {
      setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.classList.contains("is-open")) setOpen(false);
    });

    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        form.requestSubmit();
      }
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      var text = (input.value || "").trim();
      if (!text) return;

      input.value = "";
      addBubble("user", text, false);
      messages.push({ role: "user", content: text });
      busy = true;
      sendBtn.disabled = true;

      var typing = document.createElement("div");
      typing.className = "airpad-chat-typing";
      typing.textContent = t.typing;
      list.appendChild(typing);
      list.scrollTop = list.scrollHeight;

      fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale: locale,
          messages: messages.slice(-12),
        }),
      })
        .then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          typing.remove();
          var reply =
            (result.data && (result.data.reply || result.data.error)) || t.error;
          addBubble("assistant", formatMessage(reply), true);
          if (result.ok && result.data && result.data.reply) {
            messages.push({ role: "assistant", content: result.data.reply });
          }
        })
        .catch(function () {
          typing.remove();
          addBubble("assistant", formatMessage(t.error), true);
        })
        .finally(function () {
          busy = false;
          sendBtn.disabled = false;
          input.focus();
        });
    });
  }

  function boot() {
    ensureCss();
    createWidget();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
