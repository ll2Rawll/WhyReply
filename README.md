# ReplyCue for BetterDiscord

ReplyCue suggests a response above your draft when someone posts in the open chat. **Add to draft** appends the suggestion to what you’ve typed. You choose when to send it.

## Install

1. Download `ReplyCue.plugin.js` from the [download page](https://replycue-download.heatedbrine1.chatgpt.site) or open [the plugin file](./ReplyCue.plugin.js) and choose **Download raw file** on GitHub.
2. In Discord, open **User Settings → BetterDiscord → Plugins → Open Plugins Folder**. Move the file into that folder and enable **ReplyCue**.
3. To try it immediately, right-click a message and choose **Suggest a reply**. Choose **Try another** to see another suggestion.

The standalone plugin uses built-in English reply rules. It works without an API key, a model download, or a background service.

## Host AI replies for a community

The optional publisher kit uses Cloudflare Workers AI. After the publisher deploys it, their Worker URL serves a ready-to-install plugin. Each user can opt in to sending incoming message text and reply style to that service. Usage draws on the publisher’s Cloudflare account.

[Download the publisher kit](./ReplyCue-publisher.zip) · [Read the deployment instructions](./publisher/README.txt) · [Browse the Worker source](./publisher/worker.mjs)
