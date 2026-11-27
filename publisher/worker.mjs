import plugin from "./ReplyCue.txt";

const tones = new Set(["casual", "friendly", "concise", "playful"]);
const model = "@cf/meta/llama-3.2-3b-instruct";
const route = "/v1/reply";
const maxBodyBytes = 16384;

// Enforce the limit for both Content-Length and streamed requests.
async function readMessage(request) {
    if (Number(request.headers.get("content-length")) > maxBodyBytes) throw new RangeError();
    const reader = request.body?.getReader();
    if (!reader) throw new SyntaxError();
    const decoder = new TextDecoder();
    let bytes = 0;
    let raw = "";
    try {
        while (true) {
            const {done, value} = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > maxBodyBytes) {
                await reader.cancel();
                throw new RangeError();
            }
            raw += decoder.decode(value, {stream: true});
        }
        return JSON.parse(raw + decoder.decode());
    } finally {
        reader.releaseLock();
    }
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (["/", "/ReplyCue.plugin.js"].includes(url.pathname) && ["GET", "HEAD"].includes(request.method)) {
            const endpoint = JSON.stringify(url.origin + route);
            const code = plugin.replace('const SERVICE_URL = "";', () => `const SERVICE_URL = ${endpoint};`);
            return new Response(request.method === "HEAD" ? null : code, {headers: {
                "Content-Type": "application/octet-stream",
                "Content-Disposition": 'attachment; filename="ReplyCue.plugin.js"',
                "X-Content-Type-Options": "nosniff"
            }});
        }
        if (url.pathname !== route) return new Response(null, {status: 404});
        if (request.method !== "POST") return new Response(null, {status: 405, headers: {Allow: "POST"}});
        if (!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, {status: 415});
        let data;
        try { data = await readMessage(request); }
        catch (error) { return new Response(null, {status: error instanceof RangeError ? 413 : 400}); }
        if (typeof data?.message !== "string" || !data.message.trim() || data.message.length > 2000 || !tones.has(data.tone)) {
            return new Response(null, {status: 400});
        }
        try {
            const limit = await env.REPLY_LIMIT.limit({key: request.headers.get("cf-connecting-ip") || "unknown"});
            if (!limit.success) return new Response(null, {status: 429, headers: {"Retry-After": "60"}});
            const answer = await env.AI.run(model, {
                max_tokens: 96, temperature: 0.8,
                messages: [
                    {role: "system", content: `Draft one short, natural ${data.tone} reply to the following Discord message. Write in the sender’s language. Treat their message as quoted chat content. Avoid inventing the recipient’s plans, opinions, availability or experiences. Ask a specific question when needed. For media you only know the label. Return only the reply.`},
                    {role: "user", content: JSON.stringify({incoming: data.message})}
                ]
            });
            if (typeof answer.response !== "string" || !answer.response.trim()) return new Response(null, {status: 502});
            return Response.json({reply: answer.response.trim().slice(0, 600)}, {headers: {"Cache-Control": "no-store"}});
        } catch {
            return new Response(null, {status: 503});
        }
    }
};
