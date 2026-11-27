/**
 * @name ReplyCue
 * @author Codex
 * @version 2.0.0
 * @description Suggest replies in the open chat with no model installation or API key. Review a suggestion, then add it to your draft.
 */

const NAME = "ReplyCue";
// Populated by the publisher’s Worker when it serves this file.
const SERVICE_URL = "";
const EDITOR = '[data-slate-editor="true"][contenteditable="true"]';
const COMPOSER = '[class*="channelTextArea"]';
const STYLE = `
.rc-panel, .rc-settings { color: var(--text-normal, #dbdee1); font: inherit; }
.rc-panel { box-sizing: border-box; margin: 0 0 6px; padding: 9px 12px; border-radius: 8px; background: var(--background-secondary, #2b2d31); border-inline-start: 3px solid var(--brand-500, #5865f2); }
.rc-panel small { color: var(--text-muted, #a6a9b0); display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.rc-line { margin: 5px 0; line-height: 1.35; overflow-wrap: anywhere; max-height: 5.5em; overflow: auto; user-select: text; }
.rc-controls { display: flex; flex-wrap: wrap; gap: 6px; }
.rc-panel button { color: inherit; font: inherit; font-size: 13px; border: 0; border-radius: 4px; background: var(--background-modifier-hover, #404249); padding: 4px 9px; cursor: pointer; }
.rc-panel .rc-primary { background: var(--brand-500, #5865f2); color: white; }
.rc-panel button:focus-visible { outline: 2px solid var(--text-link, #49aaff); }
.rc-settings { display: grid; gap: 14px; padding: 12px 4px; }
.rc-settings label { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.rc-settings select { padding: 5px; font: inherit; color: inherit; background: var(--background-secondary, #2b2d31); }
`;

function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
}

// Use supplied text and media labels only. Never fetch linked content or attachments.
function messageText(message) {
    const parts = [message.content];
    for (const file of message.attachments ?? []) parts.push(`[Attachment: ${file.filename || "file"}]`);
    for (const sticker of message.sticker_items ?? message.stickerItems ?? []) parts.push(`[Sticker: ${sticker.name}]`);
    for (const embed of message.embeds ?? []) parts.push(embed.title, embed.description);
    if (message.poll?.question?.text) parts.push(`[Poll: ${message.poll.question.text}]`);
    return parts.filter(part => typeof part === "string" && part.trim()).join("\n").trim().slice(0, 4000);
}

// Most common exchanges can be handled instantly, even when the model service is offline.
function quickReplies(source) {
    const text = source.text.replace(/[‘’]/g, "'").replace(/<[@#:][^>]+>/g, "").trim();
    const slot = text.match(/\b(?:at|around)\s+(\d{1,2}(?::\d{2})?(?:\s?[ap]m)?(?:\s+(?:UTC|GMT|EST|EDT|PST|PDT|CET))?)\b/i)?.[1];
    const game = text.match(/\b(Fortnite|Valorant|Rocket League|Minecraft|Apex(?: Legends)?|League of Legends|Overwatch(?: 2)?|Warzone|Counter-Strike(?: 2)?|CS2|Marvel Rivals|Helldivers(?: 2)?|Elden Ring|Stardew Valley|Roblox|Destiny 2)\b/i)?.[0];
    if (/\b(crash(?:ed|es|ing)?|errors?|won't (?:load|launch)|keeps? (?:freezing|disconnecting)|stuck on loading)\b/i.test(text)) {
        return [game ? `Does ${game} do that on launch or mid-game?` : "What happens right before it fails?", "Do you get an error message?", "When did it start happening?"];
    }
    if (/\b(sorry for your loss|passed away|funeral|grieving)\b/i.test(text)) return ["I’m sorry. How are you holding up?", "That sounds really hard. Do you want to talk?", "I’m thinking of you."];
    if (/\b(stressed|overwhelmed|rough day|bad day|burnt out|burned out)\b/i.test(text)) return ["Want to talk about what happened?", "That sounds rough. How are you holding up?", "Would a distraction help?"];
    if (/\b(duos?|trios?|squads?|ranked|queue|wanna (?:play|join)|down (?:for|to play)|hop on|anyone (?:on|up for)|let's play)\b/i.test(text)) {
        if (slot) return [`Around ${slot} in which time zone?`, "How many spots are open?", "What mode are you thinking?"];
        return [game ? `What time are you thinking for ${game}?` : "What time are you thinking?", "How many spots do you have?", "Are we getting a group together?"];
    }
    if (slot) return [`Did you mean ${slot} your time?`, "What time zone is that in?", "Is that time flexible?"];
    if (/\b(send|drop|share)\b.*\b(link|invite|code)\b/i.test(text)) return ["Which one do you need?", "Do you mean the server invite?", "Where should I send it?"];
    if (/\b(i|we) (?:finally |just )?(?:won|beat|finished|hit|clutched|unlocked)\b/i.test(text)) return ["Nice! What got you over the line?", "How long did that take?", "What was the hardest part?"];
    if (/\b(thanks|thank you|tysm|ty)\b/i.test(text)) return ["Anytime!", "No problem.", "You’re welcome!"];
    if (/\b(sorry|my bad|my fault)\b/i.test(text)) return ["Thanks for saying that.", "I appreciate you letting me know.", "What happened?"];
    if (/^(?:hey|hi|hello|yo|sup|what'?s up|wyd)\b[!.?\s]*$/i.test(text)) return ["Hey! What’s up?", "Yo, how’s it going?", "Hey, what are you up to?"];
    if (/^(?:gg|ggs|good game)[! .]*$/i.test(text)) return ["GG!", "GGs, that was a close one.", "Another round?"];
    if (/\[Attachment:/i.test(text)) return ["What should I look for in the attachment?", "Which part did you want feedback on?", "Can you give me a little context?"];
    if (/\bhttps?:\/\//i.test(text)) return ["Which part should I check out?", "What caught your eye?", "What did you think of it?"];
    const choices = text.match(/(?:^|\b(?:prefer|pick|choose|want|play|try|use)\s+)([\w][\w -]{0,32}?)\s+or\s+([\w][\w -]{0,32})\s*\?$/i);
    if (choices) return [`Which way are you leaning?`, `What do you like about ${choices[2].trim()}?`, `Any reason to go with ${choices[1].trim()}?`];
    if (/\b(?:how do|how can|can (?:you|someone) help|any tips|help me)\b/i.test(text)) return ["What have you tried so far?", "Which part are you stuck on?", "Can you show me where it goes wrong?"];
    if (/\b(?:anyone know|does anyone know|do you know)\b/i.test(text)) return ["What have you found so far?", "Do you have a bit more context?", "What are you trying to work out?"];
    if (/\b(?:thoughts on|think (?:of|about)|tried)\s+([^?!\n]{2,50})\??$/i.test(text)) {
        const topic = text.match(/\b(?:thoughts on|think (?:of|about)|tried)\s+([^?!\n]{2,50})\??$/i)[1].trim();
        return [`What stood out to you about ${topic}?`, "What did you think of it?", "Which part are you curious about?"];
    }
    if (game) return [`What happened in ${game}?`, `How’s ${game} been lately?`, "What was that like?"];
    if (text.endsWith("?")) return ["Can you give me a little more context?", "What are you leaning toward?", "What made you ask?"];
    return ["Tell me more?", "How did that go?", "What happened next?"];
}

function localReply(source, tone) {
    const options = quickReplies(source);
    const order = tone === "concise" ? options.sort((a, b) => a.length - b.length) : options;
    const offset = tone === "playful" ? 2 : tone === "friendly" ? 1 : 0;
    const index = (source.variant + offset) % order.length;
    return order[index];
}

function channelOf(editor) {
    // Threads can put two chat composers on screen at the same time.
    for (let fiber = BdApi.ReactUtils.getInternalInstance(editor); fiber; fiber = fiber.return) {
        const props = fiber.memoizedProps;
        const id = props?.channel?.id ?? props?.channelId;
        if (typeof id === "string") return id;
    }
}

module.exports = class ReplyCue {
    start() {
        this.api = new BdApi(NAME);
        const {Webpack} = this.api;
        this.channels = Webpack.getStore("SelectedChannelStore");
        this.users = Webpack.getStore("UserStore");
        this.flux = Webpack.getByKeys("dispatch", "subscribe", "unsubscribe", {searchExports: true});
        if (!this.channels || !this.users || !this.flux) {
            this.api.UI.showToast("ReplyCue couldn’t load Discord’s chat APIs. Update BetterDiscord and reload.", {type: "error"});
            return;
        }
        const saved = this.api.Data.load("settings") ?? {};
        this.settings = {auto: saved.auto !== false, tone: saved.tone || "casual", onlineFor: saved.onlineFor || ""};
        this.running = true;
        this.api.DOM.addStyle(STYLE);
        this.events = {
            MESSAGE_CREATE: ({message, optimistic}) => {
                if (!message || optimistic) return;
                const ownId = this.users.getCurrentUser()?.id;
                if (!ownId || !message.author?.id) return;
                if (message.author.id === ownId) {
                    if (this.current?.channel === message.channel_id) this.clear();
                    return;
                }
                if (!this.settings.auto || (message.type != null && ![0, 19].includes(message.type))) return;
                if (this.current?.manual && this.findEditor(this.current.channel)) return;
                this.offer(message, false);
            },
            MESSAGE_DELETE: ({id, channelId}) => {
                if (this.current && this.current.id === id && this.current.channel === channelId) this.clear();
            },
            MESSAGE_UPDATE: ({message}) => {
                if (this.current && message?.id === this.current.id && typeof message.content === "string") this.clear();
            }
        };
        for (const [event, handler] of Object.entries(this.events)) this.flux.subscribe(event, handler);
        this.unpatch = this.api.ContextMenu.patch("message", (menu, {message}) => {
            if (!message || !messageText(message) || !this.findEditor(message.channel_id)) return;
            const item = this.api.ContextMenu.buildItem({type: "text", id: "replycue-suggest", label: "Suggest a reply", action: () => this.offer(message, true)});
            const children = menu?.props?.children;
            if (Array.isArray(children)) children.push(item);
        });
    }

    stop() {
        this.running = false;
        for (const [event, handler] of Object.entries(this.events ?? {})) this.flux.unsubscribe(event, handler);
        this.events = null;
        this.unpatch?.();
        this.unpatch = null;
        this.clear();
        this.api?.DOM.removeStyle();
    }

    onSwitch() { this.clear(); }

    findEditor(channel) {
        if (!channel) return;
        const editors = Array.from(document.querySelectorAll(EDITOR)).filter(node =>
            node.getClientRects().length && !node.closest('[role="dialog"], [id^="chat-messages-"]') && node.closest(COMPOSER)
        );
        for (const editor of editors) {
            const id = channelOf(editor);
            if (id === channel || (!id && editors.length === 1 && channel === this.channels.getChannelId())) return editor;
        }
    }

    offer(message, manual) {
        if (!this.running || (document.hidden && !manual)) return;
        const channel = message.channel_id;
        const editor = this.findEditor(channel);
        if (!editor) return;
        const focused = document.activeElement?.closest(EDITOR);
        if (!manual && focused && focused !== editor) return;
        const text = messageText(message);
        if (!text) return;
        this.clear();
        const source = {
            id: message.id, channel, manual, text,
            author: message.author?.globalName || message.author?.global_name || message.author?.username || "message",
            variant: -1
        };
        this.current = source;
        this.timer = setTimeout(() => this.generate(source), manual ? 0 : 450);
    }

    clear() {
        clearTimeout(this.timer);
        this.current = null;
        this.request?.abort();
        this.request = null;
        this.panel?.remove();
        this.panel = null;
    }

    async generate(source) {
        if (source !== this.current) return;
        this.request?.abort();
        source.variant++;
        const fallback = localReply(source, this.settings.tone);
        if (!SERVICE_URL || this.settings.onlineFor !== SERVICE_URL) {
            this.render(source, fallback, "ready");
            return;
        }
        const request = new AbortController();
        this.request = request;
        if (!this.render(source, "Thinking…")) return;
        const timer = setTimeout(() => request.abort(), 12000);
        try {
            const response = await this.api.Net.fetch(SERVICE_URL, {
                method: "POST", headers: {"Content-Type": "application/json"},
                redirect: "error", signal: request.signal, timeout: 12000,
                body: JSON.stringify({message: source.text.slice(0, 2000), tone: this.settings.tone})
            });
            if (!response.ok) throw new Error();
            const result = await response.json();
            if (typeof result.reply !== "string" || !result.reply.trim()) throw new Error();
            if (this.current === source && this.request === request) this.render(source, result.reply.trim().slice(0, 600), "ready");
        } catch {
            if (this.current === source && this.request === request) this.render(source, fallback, "offline");
        } finally {
            clearTimeout(timer);
            if (this.request === request) this.request = null;
        }
    }

    enableAI(onEnable) {
        const host = new URL(SERVICE_URL).host;
        this.api.UI.showConfirmationModal("Use hosted AI replies?", `For each suggestion, ReplyCue will send the incoming message text (including any media labels) and your reply style to ${host}, powered by Cloudflare Workers AI. This includes direct messages when that chat is open. You can switch this off in settings.`, {
            confirmText: "Enable AI replies",
            onConfirm: () => {
                if (!this.running) return;
                this.settings.onlineFor = SERVICE_URL;
                this.api.Data.save("settings", this.settings);
                onEnable();
            }
        });
    }

    render(source, text, state = "loading") {
        const editor = this.findEditor(source.channel);
        if (!editor || source !== this.current) {
            if (source === this.current) this.clear();
            return false;
        }
        this.panel?.remove();
        const panel = element("section", undefined, "rc-panel");
        panel.setAttribute("aria-label", "Reply suggestion");
        const excerpt = source.text.replace(/\s+/g, " ").slice(0, 100);
        panel.append(element("small", `Reply to ${source.author} · ${excerpt}`));
        const line = element("div", text, "rc-line");
        line.setAttribute("role", "status");
        const controls = element("div", undefined, "rc-controls");
        const addButton = (label, run, primary = false) => {
            const button = element("button", label, primary ? "rc-primary" : "");
            button.type = "button";
            button.onmousedown = event => event.preventDefault();
            button.onclick = () => { if (this.current === source) run(); };
            controls.append(button);
        };
        if (state === "ready" || state === "offline") {
            addButton("Add to draft", () => this.insert(source, text), true);
            addButton("Copy", async () => {
                try { await navigator.clipboard.writeText(text); this.api.UI.showToast("Reply copied."); }
                catch { this.api.UI.showToast("Select the reply text and copy it."); }
            });
            addButton("Try another", () => this.generate(source));
        }
        if (SERVICE_URL && this.settings.onlineFor !== SERVICE_URL) {
            addButton("Enable AI replies", () => this.enableAI(() => this.generate(source)));
        }
        if (state === "offline") panel.append(element("small", "AI unavailable · showing a built-in reply"));
        addButton("Dismiss", () => this.clear());
        panel.append(line, controls);
        editor.closest(COMPOSER).before(panel);
        this.panel = panel;
        return true;
    }

    insert(source, text) {
        const editor = this.findEditor(source.channel);
        if (!editor) return this.clear();
        // Write through Slate so Discord sees a normal draft edit and can undo it.
        let slate;
        for (let fiber = BdApi.ReactUtils.getInternalInstance(editor); fiber && !slate; fiber = fiber.return) {
            const props = fiber.memoizedProps;
            slate = [props?.editor, props?.node, props?.value?.editor].find(value =>
                Array.isArray(value?.children) && typeof value.insertText === "function" && typeof value.apply === "function"
            );
        }
        if (!slate) {
            this.api.UI.showToast("Use Copy to paste this reply into your draft.");
            return;
        }
        const path = [];
        let last = slate;
        while (last.children?.length) {
            path.push(last.children.length - 1);
            last = last.children[last.children.length - 1];
        }
        if (typeof last.text !== "string") {
            this.api.UI.showToast("Use Copy to paste this reply into your draft.");
            return;
        }
        const end = {path, offset: last.text.length};
        const prior = editor.innerText.replace(/[\uFEFF\u200B]/g, "");
        const addition = (prior && !/\s$/.test(prior) ? " " : "") + text;
        try {
            editor.focus();
            if (typeof slate.select === "function") slate.select(end);
            else slate.apply({type: "set_selection", properties: slate.selection, newProperties: {anchor: end, focus: end}});
            slate.insertText(addition);
            this.clear();
        } catch {
            this.api.UI.showToast("Check your draft. You can also copy the suggestion.");
        }
    }

    getSettingsPanel() {
        const root = element("div", undefined, "rc-settings");
        if (!this.settings) { root.textContent = "Enable ReplyCue to load settings."; return root; }
        const save = (key, value) => {
            this.settings[key] = value;
            this.api.Data.save("settings", this.settings);
            this.clear();
        };
        const row = (title, control) => {
            const label = element("label", title);
            label.append(control);
            root.append(label);
        };
        const auto = element("input");
        auto.type = "checkbox";
        auto.checked = this.settings.auto;
        auto.onchange = () => save("auto", auto.checked);
        row("Suggest replies to new messages", auto);
        if (SERVICE_URL) {
            const online = element("input");
            online.type = "checkbox";
            online.checked = this.settings.onlineFor === SERVICE_URL;
            online.onchange = () => {
                if (!online.checked) return save("onlineFor", "");
                online.checked = false;
                this.enableAI(() => { online.checked = true; });
            };
            row("Use hosted AI replies", online);
        }
        const tone = element("select");
        for (const style of ["casual", "friendly", "concise", "playful"]) tone.add(new Option(style, style));
        tone.value = this.settings.tone;
        tone.onchange = () => save("tone", tone.value);
        row("Reply style", tone);
        root.append(element("p", "Right-click a chat message and choose “Suggest a reply” to request one at any time."));
        return root;
    }
};
