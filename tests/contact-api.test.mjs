import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const CONTACT_FN_PATH = path.resolve(import.meta.dirname, "..", "functions", "api", "contact.js");

async function loadHandler() {
  const mod = await import(pathToFileURL(CONTACT_FN_PATH).href + "?t=" + Date.now());
  return mod;
}

function makeRequest({
  method = "POST",
  headers = { "content-type": "application/json" },
  body = undefined
} = {}) {
  return new Request("https://kowallabs.test/api/contact", {
    method,
    headers,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body)
  });
}

test("Happy Path: valid contact payload sends Resend email with sanitized subject and reply_to", async () => {
  const { onRequestPost } = await loadHandler();
  const capturedCalls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    capturedCalls.push({ url: String(url), init });
    return new Response(JSON.stringify({ id: "email_123" }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  };

  try {
    const req = makeRequest({
      body: {
        name: "Marek Nowak\r\nBcc: evil@attacker.test",
        email: "marek@oze-firma.pl",
        phone: "+48 600 123 456",
        scope: "Wdrożenie systemu B2B / InstallerCRM",
        message: "Chcemy przetestować projektant dachu CAD 2D i oferty PDF dla 8 handlowców.",
        audience: "oze",
        hp_website: ""
      }
    });

    const res = await onRequestPost({
      request: req,
      env: {
        RESEND_API_KEY: "re_test_secret_key",
        CONTACT_TO_EMAIL: "kowalenko2201@gmail.com",
        CONTACT_FROM_EMAIL: "Kowal Labs <onboarding@resend.dev>"
      }
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);

    assert.equal(capturedCalls.length, 1);
    assert.equal(capturedCalls[0].url, "https://api.resend.com/emails");
    assert.equal(capturedCalls[0].init.headers.Authorization, "Bearer re_test_secret_key");

    const sentBody = JSON.parse(capturedCalls[0].init.body);
    assert.deepEqual(sentBody.to, ["kowalenko2201@gmail.com"]);
    assert.equal(sentBody.reply_to, "marek@oze-firma.pl");
    assert.doesNotMatch(sentBody.subject, /[\r\n]/);
    assert.match(sentBody.subject, /\[Kowal Labs\]/);
    assert.match(sentBody.text, /Marek Nowak/);
    assert.match(sentBody.text, /Telefon: \+48 600 123 456/);
    assert.match(sentBody.text, /Tryb strony: oze/);

    // Short callback request with valid phone OR 9-digit phone inside message must pass
    const callbackRes = await onRequestPost({
      request: makeRequest({
        body: {
          name: "Solar-Pol",
          email: "biuro@solar-pol.pl",
          phone: "600123456",
          scope: "Pilotaż InstallerCRM (3 miejsca)",
          message: "Proszę",
          audience: "oze"
        }
      }),
      env: { RESEND_API_KEY: "re_test_secret_key" }
    });
    assert.equal(callbackRes.status, 200);

    const nineDigitRes = await onRequestPost({
      request: makeRequest({
        body: {
          name: "Solar-Pol",
          email: "biuro@solar-pol.pl",
          scope: "Pilotaż InstallerCRM (3 miejsca)",
          message: "600123456",
          audience: "oze"
        }
      }),
      env: { RESEND_API_KEY: "re_test_secret_key" }
    });
    assert.equal(nineDigitRes.status, 200);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Edge Cases: honeypot triggers silent 200 without calling Resend; oversized body returns 413; wrong content-type returns 415", async () => {
  const { onRequestPost, onRequestGet } = await loadHandler();
  let fetchCalls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    fetchCalls += 1;
    return new Response("{}", { status: 200 });
  };

  try {
    // 1. Honeypot
    const hpRes = await onRequestPost({
      request: makeRequest({
        body: {
          name: "Spam Bot",
          email: "bot@spam.invalid",
          scope: "Pilotaż InstallerCRM (3 miejsca)",
          message: "Buy cheap clicks now right here!",
          hp_website: "https://spam.invalid"
        }
      }),
      env: { RESEND_API_KEY: "re_test_secret" }
    });
    assert.equal(hpRes.status, 200);
    assert.equal((await hpRes.json()).ok, true);
    assert.equal(fetchCalls, 0);

    // 2. Oversized body (> 16 KB)
    const hugeMsg = "A".repeat(17000);
    const bigRes = await onRequestPost({
      request: makeRequest({
        body: {
          name: "Jan Kowalski",
          email: "jan@firma.pl",
          scope: "Wdrożenie systemu B2B / InstallerCRM",
          message: hugeMsg
        }
      }),
      env: { RESEND_API_KEY: "re_test_secret" }
    });
    assert.equal(bigRes.status, 413);
    assert.equal(fetchCalls, 0);

    // 3. Unsupported Content-Type
    const ctRes = await onRequestPost({
      request: makeRequest({
        headers: { "content-type": "text/plain" },
        body: "name=test"
      }),
      env: { RESEND_API_KEY: "re_test_secret" }
    });
    assert.equal(ctRes.status, 415);
    assert.equal(fetchCalls, 0);

    // 4. GET method rejected if exported
    if (typeof onRequestGet === "function") {
      const getRes = await onRequestGet();
      assert.equal(getRes.status, 405);
      assert.equal(getRes.headers.get("Allow"), "POST");
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Error & Security Paths: invalid fields return 400; missing RESEND_API_KEY fails closed with 503; upstream error never leaks secret", async () => {
  const { onRequestPost } = await loadHandler();
  const originalFetch = globalThis.fetch;

  try {
    // 1. Invalid email & short message
    const badRes = await onRequestPost({
      request: makeRequest({
        body: {
          name: "A",
          email: "bad-email",
          scope: "Custom",
          message: "krótko"
        }
      }),
      env: { RESEND_API_KEY: "re_test_secret" }
    });
    assert.equal(badRes.status, 400);
    const badJson = await badRes.json();
    assert.equal(badJson.ok, false);

    // Invalid phone number returns 400 INVALID_PHONE
    const badPhoneRes = await onRequestPost({
      request: makeRequest({
        body: {
          name: "Jan Kowalski",
          email: "jan@firma.pl",
          phone: "123",
          scope: "Wdrożenie systemu B2B / InstallerCRM",
          message: "Proszę o kontakt w sprawie pokazu."
        }
      }),
      env: { RESEND_API_KEY: "re_test_secret" }
    });
    assert.equal(badPhoneRes.status, 400);
    assert.equal((await badPhoneRes.json()).error, "INVALID_PHONE");

    // 2. Malformed JSON
    const parseErrRes = await onRequestPost({
      request: makeRequest({ body: "{invalid-json" }),
      env: { RESEND_API_KEY: "re_test_secret" }
    });
    assert.equal(parseErrRes.status, 400);

    // 3. Missing API key -> 503 Fail-Closed with mailto fallback indicator
    const noKeyRes = await onRequestPost({
      request: makeRequest({
        body: {
          name: "Jan Kowalski",
          email: "jan@firma.pl",
          scope: "Wdrożenie systemu B2B / InstallerCRM",
          message: "Proszę o kontakt w sprawie prezentacji InstallerCRM."
        }
      }),
      env: {}
    });
    assert.equal(noKeyRes.status, 503);
    const noKeyJson = await noKeyRes.json();
    assert.equal(noKeyJson.ok, false);
    assert.equal(noKeyJson.fallback, "mailto");

    // 4. Upstream Resend failure -> sanitized 502 without leaking key
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "Unauthorized Bearer re_super_secret" }), { status: 403 });

    const upstreamRes = await onRequestPost({
      request: makeRequest({
        body: {
          name: "Jan Kowalski",
          email: "jan@firma.pl",
          scope: "Wdrożenie systemu B2B / InstallerCRM",
          message: "Proszę o kontakt w sprawie prezentacji InstallerCRM."
        }
      }),
      env: { RESEND_API_KEY: "re_super_secret" }
    });
    assert.equal(upstreamRes.status, 502);
    const upstreamText = await upstreamRes.text();
    assert.doesNotMatch(upstreamText, /re_super_secret/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
