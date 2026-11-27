ReplyCue · publisher setup

The standalone plugin works immediately with built-in English suggestions.
This package lets you publish a single-file download with optional model-generated
replies. Only the publisher needs a Cloudflare account, Node.js 22+ and Workers AI.

1. Unzip this folder. Open a terminal in the directory containing wrangler.jsonc.
2. Run npx wrangler@4 login and sign in to your Cloudflare account.
3. Run npx wrangler@4 deploy. If prompted, set up a workers.dev subdomain.
4. Share the HTTPS address printed by Wrangler. Opening that address downloads
   ReplyCue.plugin.js with your inference endpoint set automatically.
5. Users add that file in BetterDiscord. Choosing “Enable AI replies” authorizes
   your endpoint once. The plugin sends only the incoming text, including media
   labels, plus the selected tone. Built-in replies are available immediately
   and when the service is offline. Switch AI off in the plugin settings.

The publisher's Workers AI quota and pricing apply. Each generation uses one
model call. The public endpoint limits each IP to ten requests per minute per
Cloudflare location. This is an approximate rate limit, not a billing cap.
Worker code does not log messages or store conversations.

ReplyCue.txt is the single-file plugin template used by the Worker. Keep the
SERVICE_URL declaration in it when updating the plugin. Wrangler bundles the
template on deployment. The default model is set at the top of worker.mjs.
