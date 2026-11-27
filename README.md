# ReplyCue for BetterDiscord

A teammate asks “Duos tonight?” while you’re still typing. ReplyCue offers “What time are you thinking?” above the message box. Click **Add to draft** and the suggestion lands after your own words. You still decide when to hit Send.

[![Watch the 16-second ReplyCue trailer](./media/replycue-poster.jpg)](https://replycue-download.heatedbrine1.chatgpt.site/replycue-trailer.mp4)

**[Download ReplyCue](https://replycue-download.heatedbrine1.chatgpt.site)** · [Watch the trailer with sound](https://replycue-download.heatedbrine1.chatgpt.site/replycue-trailer.mp4) · [Get the MP4](./media/replycue-trailer.mp4)

## Install on desktop

1. Download `ReplyCue.plugin.js`. You can also open the [plugin file](./ReplyCue.plugin.js) on GitHub and select **Download raw file**.
2. In Discord, open **User Settings → BetterDiscord → Plugins → Open Plugins Folder** and move the file there.
3. Enable **ReplyCue**. To try it right away, right-click a message in the open chat and choose **Suggest a reply**.

## While you’re typing

| When you want to… | Choose |
| --- | --- |
| Keep the suggestion and finish your message | **Add to draft** |
| See a different response to the same message | **Try another** |
| Put the suggestion on your clipboard | **Copy** |
| Keep typing your own reply | **Dismiss** |

Prefer suggestions only when you ask? Turn off **Suggest replies to new messages** in the plugin settings. The right-click action still works. You can also choose a casual, friendly, concise, or playful reply style.

## Where replies come from

The standalone download uses built-in English reply rules on your computer. These suggestions need no network request, API key, or model download.

Communities can also host model-generated replies with the optional Cloudflare Workers AI kit. The publisher deploys the Worker once and shares its plugin download. When a member enables **hosted AI replies**, incoming message text, any media labels, and their chosen reply style go to that service. This includes DMs when that chat is open. Model usage draws on the publisher’s Cloudflare quota.

[Publisher setup](./publisher/README.txt) · [Download the kit](./ReplyCue-publisher.zip) · [Worker source](./publisher/worker.mjs)
