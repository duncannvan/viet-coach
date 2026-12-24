import assert from "node:assert/strict";
import { test } from "node:test";
import { generate } from "../generator.js";
import { family } from "../public/family.js";
import { validLesson } from "../public/content.js";

const origin = "https://coach.example";
const input = {
  topic: "Call Grandma",
  goal: "Family",
  region: "Regional notes",
  focus: "Replies",
  level: "Basic",
  draft: "never send",
};
const password = "example-for-tests-only";
function request(method, headers = {}, data = input) {
  const body = method === "POST" ? JSON.stringify(data) : undefined;
  return new Request(origin + "/api/lessons", {
    method,
    body,
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      "Content-Length": String(body?.length || 0),
      ...headers,
    },
  });
}
function setup() {
  let remaining = 5;
  return {
    COACH_PASSWORD: password,
    OPENAI_API_KEY: "mock",
    LIMIT: {
      idFromName: (n) => n,
      get: () => ({ fetch: async () => ({ ok: remaining-- > 0 }) }),
    },
  };
}
async function unlock(env) {
  const r = await generate(
    request("PUT", { Authorization: "Bearer " + password }),
    env,
  );
  const cookie = r.headers.get("set-cookie");
  assert.match(cookie, /Secure; HttpOnly; SameSite=Strict/);
  assert(!cookie.includes(password));
  return { Cookie: cookie.split(";")[0] };
}
test("generator requires configuration, a personal session and same origin", async () => {
  const env = setup();
  assert.equal((await generate(request("POST"), {})).status, 503);
  assert.equal((await generate(request("POST"), env)).status, 401);
  assert.equal(
    (await generate(request("PUT", { Authorization: "Bearer wrong" }), env))
      .status,
    401,
  );
  const headers = await unlock(env);
  assert.equal(
    (
      await generate(
        request("POST", { ...headers, Origin: "https://other.example" }),
        env,
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await generate(
        request("POST", headers, { ...input, topic: "x".repeat(321) }),
        env,
      )
    ).status,
    400,
  );
  assert.equal(
    (await generate(request("GET", headers), env)).headers.get("cache-control"),
    "no-store",
  );
  assert.match(
    (await generate(request("DELETE", headers), env)).headers.get("set-cookie"),
    /Max-Age=0/,
  );
});
test("strict schema, private field filtering, response validation and quota", async () => {
  const env = setup(),
    headers = await unlock(env);
  let sent;
  const call = (lesson) =>
    generate(request("POST", headers), env, async (url, options) => {
      sent = JSON.parse(options.body);
      return Response.json({
        status: "completed",
        output: [
          { content: [{ type: "output_text", text: JSON.stringify(lesson) }] },
        ],
      });
    });
  assert.deepEqual((await (await call(family)).json()).lesson, family);
  assert.equal(sent.store, false);
  assert.equal(sent.text.format.strict, true);
  assert.equal(JSON.parse(sent.input).draft, undefined);
  assert.equal((await call({ ...family, title: "<script>" })).status, 502);
  assert.equal(
    (await call({ ...family, writeModel: { vi: "không", en: "no" } })).status,
    502,
  );
  assert.equal((await call({})).status, 502);
  assert.equal((await call(family)).status, 200);
  assert.equal((await call(family)).status, 429);
  assert(
    !validLesson({ ...family, listening: { ...family.listening, correct: 3 } }),
  );
});

test("Cloudflare aliases support readiness, unlock, session verification and API requests", async () => {
  const env = {
    VIET_COACH_PASSWORD: password,
    OPEN_AI: "alias-key",
    LIMIT: setup().LIMIT,
  };
  const status = async (config) =>
    (await generate(request("GET"), config)).json();
  assert.deepEqual(await status(env), { ready: true, unlocked: false });
  assert.equal(
    (await status({ ...env, VIET_COACH_PASSWORD: "a".repeat(16) })).ready,
    true,
  );
  assert.equal(
    (await status({ ...env, VIET_COACH_PASSWORD: "a".repeat(15) })).ready,
    false,
  );
  assert.equal((await status({ ...env, LIMIT: undefined })).ready, false);
  const headers = await unlock(env);
  assert.equal(
    (await (await generate(request("GET", headers), env)).json()).unlocked,
    true,
  );
  let auth;
  const send = async (_, options) => {
    auth = options.headers.Authorization;
    return Response.json({
      status: "completed",
      output: [
        { content: [{ type: "output_text", text: JSON.stringify(family) }] },
      ],
    });
  };
  assert.equal(
    (await generate(request("POST", headers), env, send)).status,
    200,
  );
  assert.equal(auth, "Bearer alias-key");
  assert.equal(
    (
      await generate(
        request("POST", headers),
        { ...env, OPENAI_API_KEY: "preferred" },
        send,
      )
    ).status,
    200,
  );
  assert.equal(auth, "Bearer preferred");
  assert.equal(
    (
      await generate(
        request("POST", headers),
        { ...env, COACH_PASSWORD: "different-password" },
        send,
      )
    ).status,
    401,
  );
});

test("speech requires an unlocked session and sends only the selected line", async () => {
  const env = setup();
  const headers = await unlock(env);
  const line = { text: "Chào bà ạ!", voice: "marin", draft: "private" };
  const post = (h, data) =>
    new Request(origin + "/api/speech", request("POST", h, data));
  assert.equal((await generate(post({}, line), env)).status, 401);
  assert.equal(
    (await generate(post(headers, { ...line, voice: "other" }), env)).status,
    400,
  );
  let payload;
  class Socket extends EventTarget {
    close() {}
    accept() {
      this.event({ type: "session.created" });
    }
    event(data) {
      this.dispatchEvent(
        new MessageEvent("message", { data: JSON.stringify(data) }),
      );
    }
    send(data) {
      payload = JSON.parse(data);
      this.event({ type: "response.output_audio.delta", delta: "AAA=" });
      this.event({ type: "response.done", response: { status: "completed" } });
    }
  }
  const result = await generate(
    post(headers, line),
    env,
    async (url, options) => {
      assert.equal(options.headers.Authorization, "Bearer mock");
      assert(url.startsWith("https://api.openai.com/v1/realtime?"));
      return { webSocket: new Socket() };
    },
  );
  assert.deepEqual(await result.json(), { chunks: ["AAA="] });
  assert.equal(payload.response.audio.output.voice, "marin");
  assert(payload.response.instructions.includes(line.text));
  assert(!payload.response.instructions.includes(line.draft));
  assert.equal(
    (
      await generate(
        post(headers, line),
        env,
        async () => new Response(null, { status: 403 }),
      )
    ).status,
    502,
  );
});
