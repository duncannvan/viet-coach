import { DurableObject } from "cloudflare:workers";
import { generate } from "./generator.js";

// One shared counter for this personal deployment. Reserve before calling OpenAI.
export class DailyLimit extends DurableObject {
  async fetch() {
    const today = new Date().toISOString().slice(0, 10);
    const last = await this.ctx.storage.get("daily");
    const count = last?.day === today ? last.count : 0;
    if (count >= 5) return new Response(null, { status: 429 });
    await this.ctx.storage.put("daily", { day: today, count: count + 1 });
    return new Response(null);
  }
}

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname === "/api/lessons")
      return generate(request, env);
    return new Response("Not found", { status: 404 });
  },
};
