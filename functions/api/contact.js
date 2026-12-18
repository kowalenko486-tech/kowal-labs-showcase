/**
 * Cloudflare Pages Function: POST /api/contact
 * Validates contact submissions (honeypot, bounded payload, schema) and dispatches via Resend API.
 */

const MAX_BODY_BYTES = 16384;
const DEFAULT_TO_EMAIL = "kowalenko2201@gmail.com";
const DEFAULT_FROM_EMAIL = "Kowal Labs <onboarding@resend.dev>";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALLOWED_SCOPES = new Set([
  "Wdrożenie systemu B2B / InstallerCRM",
  "Pilotaż InstallerCRM (3 miejsca)",
  "Automatyzacja procesów / Dedykowany system"
]);
const ALLOWED_AUDIENCES = new Set(["oze"]);

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff"
};

function jsonResponse(payload, status, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: Object.assign({}, JSON_HEADERS, extraHeaders)
  });
}

function stripHeaderBreaks(value) {
  return String(value || "")
    .replace(/[\r\n\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeMessage(value) {
  return String(value || "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim();
}

async function readBoundedText(request, maxBytes) {
  const declaredLength = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return { tooLarge: true, text: "" };
  }

  if (!request.body) {
    return { tooLarge: false, text: "" };
  }

  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      return { tooLarge: true, text: "" };
    }
    chunks.push(value);
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { tooLarge: false, text: new TextDecoder().decode(merged) };
}

export async function onRequestPost(context) {
  const { request, env = {} } = context || {};
  if (!request) {
    return jsonResponse({ ok: false, error: "BAD_REQUEST" }, 400);
  }

  const contentType = String(request.headers.get("content-type") || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    return jsonResponse(
      { ok: false, error: "UNSUPPORTED_MEDIA_TYPE" },
      415
    );
  }

  const bodyResult = await readBoundedText(request, MAX_BODY_BYTES);
  if (bodyResult.tooLarge) {
    return jsonResponse(
      { ok: false, error: "PAYLOAD_TOO_LARGE" },
      413
    );
  }

  let data;
  try {
    data = JSON.parse(bodyResult.text);
  } catch (_err) {
    return jsonResponse({ ok: false, error: "INVALID_JSON" }, 400);
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return jsonResponse({ ok: false, error: "INVALID_PAYLOAD" }, 400);
  }

  if (typeof data.hp_website === "string" && data.hp_website.trim().length > 0) {
    return jsonResponse({ ok: true, status: "accepted" }, 200);
  }

  const name = stripHeaderBreaks(data.name);
  const email = stripHeaderBreaks(data.email);
  const phone = stripHeaderBreaks(data.phone);
  const rawScope = stripHeaderBreaks(data.scope);
  const scope = ALLOWED_SCOPES.has(rawScope)
    ? rawScope
    : "Automatyzacja procesów / Dedykowany system";
  const audience = ALLOWED_AUDIENCES.has(data.audience) ? data.audience : "unspecified";
  const message = sanitizeMessage(data.message);

  if (name.length < 2 || name.length > 120) {
    return jsonResponse(
      { ok: false, error: "INVALID_NAME", message: "Podaj imię lub nazwę firmy (2–120 znaków)." },
      400
    );
  }

  if (email.length < 5 || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return jsonResponse(
      { ok: false, error: "INVALID_EMAIL", message: "Podaj poprawny adres e-mail." },
      400
    );
  }

  const phoneDigits = phone.replace(/\D/g, "").length;
  if (
    phone.length > 0 &&
    (phone.length > 30 || !/^[0-9+\s()-]{7,30}$/.test(phone) || phoneDigits < 7 || phoneDigits > 15)
  ) {
    return jsonResponse(
      { ok: false, error: "INVALID_PHONE", message: "Podaj poprawny numer telefonu (7–15 cyfr) lub zostaw pole puste." },
      400
    );
  }

  const minMessageLength = phone.length > 0 ? 3 : 9;
  if (message.length < minMessageLength || message.length > 4000) {
    return jsonResponse(
      {
        ok: false,
        error: "INVALID_MESSAGE",
        message: "Wiadomość musi mieć od " + minMessageLength + " do 4000 znaków."
      },
      400
    );
  }

  const apiKey = typeof env.RESEND_API_KEY === "string" ? env.RESEND_API_KEY.trim() : "";
  if (!apiKey) {
    return jsonResponse(
      {
        ok: false,
        error: "CONTACT_BACKEND_NOT_CONFIGURED",
        fallback: "mailto"
      },
      503
    );
  }

  const toEmail =
    typeof env.CONTACT_TO_EMAIL === "string" && EMAIL_PATTERN.test(env.CONTACT_TO_EMAIL.trim())
      ? env.CONTACT_TO_EMAIL.trim()
      : DEFAULT_TO_EMAIL;
  const fromEmail =
    typeof env.CONTACT_FROM_EMAIL === "string" && env.CONTACT_FROM_EMAIL.trim().length > 0
      ? stripHeaderBreaks(env.CONTACT_FROM_EMAIL)
      : DEFAULT_FROM_EMAIL;

  const subject = stripHeaderBreaks(`[Kowal Labs] ${scope} — ${name}`).slice(0, 200);
  const textBody = [
    `Nadawca: ${name}`,
    `E-mail: ${email}`,
    `Telefon: ${phone || "nie podano"}`,
    `Obszar: ${scope}`,
    `Tryb strony: ${audience}`,
    "",
    "Treść zgłoszenia:",
    message
  ].join("\n");

  try {
    const upstreamRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject,
        text: textBody
      }),
      signal: typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
        ? AbortSignal.timeout(8000)
        : undefined
    });

    if (!upstreamRes.ok) {
      return jsonResponse(
        {
          ok: false,
          error: "EMAIL_PROVIDER_ERROR",
          fallback: "mailto"
        },
        502
      );
    }

    let providerData = null;
    try {
      providerData = await upstreamRes.json();
    } catch (_err) {
      providerData = null;
    }

    return jsonResponse(
      {
        ok: true,
        id: providerData && typeof providerData.id === "string" ? providerData.id : "sent"
      },
      200
    );
  } catch (_err) {
    return jsonResponse(
      {
        ok: false,
        error: "EMAIL_PROVIDER_UNREACHABLE",
        fallback: "mailto"
      },
      502
    );
  }
}

export async function onRequestGet() {
  return jsonResponse(
    { ok: false, error: "METHOD_NOT_ALLOWED" },
    405,
    { Allow: "POST" }
  );
}

export async function onRequest() {
  return jsonResponse(
    { ok: false, error: "METHOD_NOT_ALLOWED" },
    405,
    { Allow: "POST" }
  );
}
