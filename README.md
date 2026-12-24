# Vietnamese Coach

An iPhone-first PWA for family conversations. Start with **Calling Grandma** or **Changing Weekend Plans**. The dashboard recommends a 10-minute lesson and counts due phrases across your device library. Use Preferences to change your level, goal, regional wording and main difficulty.

## What happens each day

Once AI is configured and unlocked, the first online dashboard visit of each local day requests one lesson automatically. The default topics rotate through family calls and focus on finding natural replies. Turn this off in Preferences before unlocking to practise manually. You can edit the proposed situation and generate a lesson at any time. The speaking exercise includes an optional opening phrase. The original weekend lesson retains its original prompts and storage key.

- Each browser storage area records its last attempt before making a request. An interrupted or failed request can be retried manually. Safari and Home Screen storage can be separate.
- Five lesson generation attempts per UTC day are available across the deployment, including manual attempts and upstream failures. A SQLite Durable Object stores only the day and count. This bounds requests, not dollars. Set OpenAI billing alerts and review your credit grants before enabling the feature.
- Requests use the OpenAI Responses API with structured outputs and store disabled. The topic and four practice preferences go through the Worker to OpenAI. Avoid private details in topics. No recordings, written answers or history are submitted. AI wording and answer keys may contain mistakes.
- Lessons, progress, settings and drafts are saved locally. After the app shell is cached, downloaded lessons work offline. Generation requires internet access. A static-only preview includes the dashboard and both built-in lessons, with generation disabled.

## Run on a Mac

With Node 22+ installed, open Terminal in this repository. Run `npx wrangler@4 dev --local` and open the localhost URL Wrangler prints. The Worker runs locally. A Cloudflare account is unnecessary for local development. For AI, create a gitignored file called `.dev.vars` in the project root using the two secret names below, one NAME="value" per line. Restart Wrangler after editing the file.

For iPhone self-hosting, the Mac must stay awake and reachable when loading updates or generating lessons. Use a trusted HTTPS reverse proxy on your private network that preserves the public host and origin. Forward to the loopback server. A plain LAN HTTP URL lacks support for secure cookies, microphone access and service workers. Avoid exposing the development server directly to the internet.

For a static-only test, run `python3 -m http.server 3000 --bind 127.0.0.1 --directory public` and open http://127.0.0.1:3000.

## Cloudflare Workers hosting

The checked-in `wrangler.jsonc` serves `public/` at the origin root and routes `/api/*` through `worker.js`. The first deployment creates the DailyLimit SQLite Durable Object. Both Workers and SQLite Durable Objects are available on the Free plan, subject to usage limits. OpenAI billing is separate.

For a manual deployment run `npx wrangler@4 login` and `npx wrangler@4 deploy` from the project root. For automatic deployment after merging the feature branch, use these settings.

After merging to GitHub, open **Cloudflare dashboard → Workers & Pages → Create application → GitHub**. Authorize **duncannvan/viet-coach**. Choose Workers and configure the build as follows.

| Setting | Value |
| --- | --- |
| Worker / project name | `vietnamese-coach` |
| Production branch | `main` |
| Root directory | `/` (repository root) |
| Build command | Leave empty |
| Deploy command | `npx wrangler deploy` |
| Builds for non-production branches | Off |
| Build variables and secrets | None. Add runtime secrets after deployment. |
| Build system | Default Workers Builds settings |

Deploy the Worker. Under **Settings → Domains & Routes**, keep the workers.dev route enabled. Open the HTTPS URL shown after deployment, typically `https://vietnamese-coach.<your-subdomain>.workers.dev/`.

### Enable AI privately

In **Workers & Pages → vietnamese-coach → Settings → Variables and Secrets**, select **Add**, choose type **Secret**, and enter each name and value. Use **Add variable** for the second secret, then **Deploy**. Alternatively run `npx wrangler@4 secret put OPENAI_API_KEY` and `npx wrangler@4 secret put COACH_PASSWORD`, entering each at its prompt.

| Secret | Value |
| --- | --- |
| OPENAI_API_KEY | A project key from https://platform.openai.com/api-keys for your API organization |
| COACH_PASSWORD | A separate random ASCII password of at least 16 characters from a password manager |

Existing deployments can use `OPEN_AI` for `OPENAI_API_KEY` and `VIET_COACH_PASSWORD` for `COACH_PASSWORD`. If both names are set, the original name in the table takes precedence for that secret.

Keep both out of Git, chat and build variables. Only enter the coach password in the app. Never enter the API key in Vietnamese Coach or client code. Check [credit grants](https://platform.openai.com/settings/organization/billing/credit-grants) in your linked organization. Use a dedicated project key with permission to create Responses (POST /v1/responses) and, for optional voice generation, access to Realtime (/v1/realtime), and set a monthly key limit if available. The optional Worker variable `OPENAI_MODEL` defaults to `gpt-4.1-mini` and must support Responses structured outputs. The session uses a Secure, HttpOnly, SameSite cookie valid for 30 days. Lock this device in Preferences to clear the cookie. Rotate the coach password to invalidate all existing sessions. The lesson shell remains public.

Increment the cache version in `public/sw.js` whenever shipping changed assets. After an update, close all open app tabs and Home Screen instances and reopen online so the new worker can activate.

## Optional OpenAI dialogue voices

Open **Listening → Preview voices** to compare Marin and Cedar at normal speed on “Bà ơi, dạo này bà khỏe không ạ?” without changing the lesson voice. Opening the panel and replaying a cached sample are free. Each Generate button requests one line using API credits. If Safari blocks automatic playback, tap Play after generation. The samples share the lesson audio cache.

Listening defaults to free device speech. Choose Marin or Cedar individually, or alternate the two. Tap Generate to send missing Vietnamese dialogue lines through the authenticated Worker to OpenAI Realtime. If prompted, unlock using your coach password and tap Generate again. If you only want audio, first disable daily lessons in dashboard Preferences. Unlocking is shared with the lesson generator.

The Worker allows 24 speech line attempts per UTC day, separate from the five lesson attempts. Each line is capped at 480 characters. Speech uses [gpt-realtime-2.1-mini](https://developers.openai.com/api/docs/models/gpt-realtime-2.1-mini) at roughly $0.024 per minute for audio output plus other token costs at the rates checked during implementation. Rates can change. Check project permissions, usage and billing before enabling. The app makes no speech API calls on ordinary playback. Completed lines are saved per voice and text in browser Cache Storage, subject to storage availability and eviction. Replay works offline once saved. Clearing site data also deletes progress. AI voices can deviate from the transcript or regional pronunciation.

## Device behavior and limitations

- There is no bundled recording. The default Listening mode uses local synthetic Vietnamese speech exposed by the browser. Voice quality and availability vary. Try **Settings → Accessibility → Spoken Content → Voices** (called **Read & Speak** on some iOS versions), download a Vietnamese voice if offered, then reopen the app. Use the transcript after the question if speech is unavailable.
- Recording uses the browser's default MediaRecorder format. The current take stays in memory for replay. A successful retry replaces it and reloading discards it. If permission is denied, practise aloud and use the same self-check. There is no automatic speech evaluation.
- Writing feedback checks lesson-specific words and variants. The weekend lesson looks for Sunday, nine, morning and Mây. It accepts several word orders and time formats. It cannot assess negation, grammar or the full meaning. Compare with the model and revise.
- The draft, latest checked text and feedback, lesson progress, settings and saved phrases live in localStorage. Reviews start on the next local calendar day. After revealing the model, choose one or three days until the next review. There are no background notifications.
- No app data is uploaded. The host receives ordinary static file requests. Clearing website data, storage eviction or private browsing can erase progress. Safari and the installed app may have separate storage. Use one consistently.

## Automated checks

Use Node 22+ and run `npm test` for writing, calendar, session, quota handling and simulated OpenAI response checks. For the browser suite, start the local server above, install the test runner with `npm install --no-save --package-lock=false playwright`, then run `npm run test:browser` with Chromium at `/usr/bin/chromium` or set `CHROME` to its executable path. Playwright uses fake microphone input, simulated speech, generated lesson responses and dates, and offline mode. Test dependencies are outside the served directory.

## iPhone checklist

1. Open the HTTPS site in Safari. Tap **Share → Add to Home Screen**, enable **Open as Web App** if shown, and tap **Add**. Launch from the icon online.
2. Play, stop and change speed. Check Vietnamese speech or the visible fallback. Answer before opening the transcript. Toggle English and complete Reading.
3. Allow microphone access. Record, replay and retry. Deny access in site settings and confirm the spoken self-check remains usable.
4. Write a message missing the café, check, revise and recheck. Save a phrase, finish and relaunch. Verify the draft and feedback persist.
5. After loading online, relaunch in airplane mode. On the next local day, open **Saved**, attempt the prompt before revealing, reschedule and relaunch to verify the new date.

6. On a configured deployment, unlock with the coach password and confirm one new lesson appears. Reload and check it stays at one. Practise the speaking starter, then try a manual topic, switch off daily lessons and test Lock AI.

7. With Realtime access and credits, choose a voice pair, generate a dialogue, check pronunciation against the transcript and replay in airplane mode.
