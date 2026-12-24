import { DurableObject } from "cloudflare:workers";
import { generate } from "./generator.js";

// One shared counter for this personal deployment. Reserve before calling OpenAI.
export class DailyLimit extends DurableObject {
  async fetch(request) {
    const max = new URL(request.url).pathname === "/speech" ? 24 : 5;
    const today = new Date().toISOString().slice(0, 10);
    const last = await this.ctx.storage.get("daily");
    const count = last?.day === today ? last.count : 0;
    if (count >= max) return new Response(null, { status: 429 });
    await this.ctx.storage.put("daily", { day: today, count: count + 1 });
    return new Response(null);
  }
}

export default {
  fetch(request, env) {
    if (["/api/lessons", "/api/speech"].includes(new URL(request.url).pathname))
      return generate(request, env);
    return new Response("Not found", { status: 404 });
  },
};
