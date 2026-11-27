import { SYSTEM_PROMPT } from "../_shared/knowledge.js";

const ALLOWED_ORIGINS = [
  "https://www.airpad.ch",
  "https://airpad.ch",
  "https://airpad.webflow.io",
  "https://airpad-code.pages.dev",
  "http://localhost:8788",
  "http://127.0.0.1:8788",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];

const MAX_HISTORY = 12;
const MAX_MESSAGE_LENGTH = 2000;

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  try {
    const host = new URL(origin).hostname;
    return (
      host === "airpad-code.pages.dev" ||
      host.endsWith(".airpad-code.pages.dev")
    );
  } catch {
    return false;
  }
}

function corsHeaders(origin) {
  const allowed = isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(origin),
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

function buildMessages(body) {
  const history = Array.isArray(body.messages) ? body.messages : [];
  const cleaned = history
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim()
    )
    .slice(-MAX_HISTORY)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, MAX_MESSAGE_LENGTH),
    }));

  if (!cleaned.length || cleaned[cleaned.length - 1].role !== "user") {
    throw new Error("INVALID_MESSAGES");
  }

  const localeHint =
    body.locale === "en"
      ? "Page language hint: English."
      : body.locale === "de"
        ? "Page language hint: German."
        : "Page language hint: French.";

  return [
    { role: "system", content: `${SYSTEM_PROMPT}\n${localeHint}` },
    ...cleaned,
  ];
}

export async function onRequest(context) {
  const { request, env } = context;
  const origin = request.headers.get("Origin") || "";

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, 405, origin);
  }

  const apiKey = env.OPENAI_API_KEY;
  if (!apiKey) {
    return json(
      {
        error:
          "Chatbot non configuré : ajoutez le secret OPENAI_API_KEY sur Cloudflare Pages.",
      },
      503,
      origin
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "JSON invalide" }, 400, origin);
  }

  let messages;
  try {
    messages = buildMessages(body);
  } catch {
    return json(
      {
        error:
          "Envoyez un historique messages[{role,content}] se terminant par un message user.",
      },
      400,
      origin
    );
  }

  const model = env.OPENAI_MODEL || "gpt-4o-mini";

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 700,
        messages,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("OpenAI error", data);
      return json(
        {
          error:
            "Le service de réponse est temporairement indisponible. Écrivez à info@airpad.ch ou appelez le 022 300 51 71.",
        },
        502,
        origin
      );
    }

    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return json({ error: "Réponse vide du modèle." }, 502, origin);
    }

    return json({ reply, model, usage: data.usage || null }, 200, origin);
  } catch (err) {
    console.error("chat function failed", err);
    return json(
      {
        error:
          "Erreur serveur. Réessayez ou contactez info@airpad.ch / 022 300 51 71.",
      },
      500,
      origin
    );
  }
}
