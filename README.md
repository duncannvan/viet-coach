# Vietnamese Coach

An iPhone-first static PWA with one original lesson, **Changing Weekend Plans**. Lan and Minh move a coffee date from Saturday afternoon to Sunday morning. Work through the five tabs in order or return to a particular exercise. The English switch adds translations to Vietnamese passages.

## Run locally

From the repository root, run `python3 -m http.server 3000 --bind 127.0.0.1 --directory public` and open http://127.0.0.1:3000. No build or runtime dependencies. Use an HTTPS deployment for iPhone testing. A LAN IP over plain HTTP will usually disable recording and service workers.

## Cloudflare Workers Static Assets

The checked-in `wrangler.jsonc` configures an assets-only Worker named `vietnamese-coach` with compatibility date `2025-05-01` and assets directory `./public`. Serve at the origin root. No Worker script, KV, database, secrets or bindings are required.

After merging to GitHub, open **Cloudflare dashboard → Workers & Pages → Create application → Import a repository** (also labeled **Connect to Git** in some dashboards). Select GitHub and authorize **duncannvan/viet-coach**. Choose Workers and configure the build as follows.

| Setting | Value |
| --- | --- |
| Worker / project name | `vietnamese-coach` |
| Production branch | `main` |
| Root directory | `/` (repository root) |
| Build command | Leave empty |
| Deploy command | `npx wrangler deploy` |
| Builds for non-production branches | Off |
| Environment variables and secrets | None |
| Build system | Default Workers Builds settings |

Select **Save and Deploy**. Under **Settings → Domains & Routes**, keep the workers.dev route enabled. Open the HTTPS URL shown after deployment, typically `https://vietnamese-coach.<your-subdomain>.workers.dev/`. For a manual deployment from the repo root, use `npx wrangler login` followed by `npx wrangler deploy`. Deployment requires the owner's Cloudflare account. Learners need no account.

Increment the cache version in `public/sw.js` whenever shipping changed assets. After an update, close all open app tabs and Home Screen instances and reopen online so the new worker can activate.

## Device behavior and limitations

- There is no bundled recording. Listening uses local synthetic Vietnamese speech exposed by the browser. Voice quality and availability vary. Try **Settings → Accessibility → Spoken Content → Voices** (called **Read & Speak** on some iOS versions), download a Vietnamese voice if offered, then reopen the app. Use the transcript after the question if speech is unavailable.
- Recording uses the browser's default MediaRecorder format. The current take stays in memory for replay. A successful retry replaces it and reloading discards it. If permission is denied, practise aloud and use the same self-check. There is no automatic speech evaluation.
- Writing feedback looks for Sunday, nine, morning and Mây. It accepts several word orders and time formats. It cannot assess negation, grammar or the full meaning. Compare with the model and revise.
- The draft, latest checked text and feedback, lesson progress, settings and saved phrases live in localStorage. Reviews start on the next local calendar day. After revealing the model, choose one or three days until the next review. There are no background notifications.
- No app data is uploaded. The host receives ordinary static file requests. Clearing website data, storage eviction or private browsing can erase progress. Safari and the installed app may have separate storage. Use one consistently.

## Automated checks

Use Node 22+ and run `npm test` for writing and calendar checks. For the browser suite, start the local server above, install the test runner with `npm install --no-save --package-lock=false playwright`, then run `npm run test:browser` with Chromium at `/usr/bin/chromium` or set `CHROME` to its executable path. Playwright uses fake microphone input, simulated speech and dates, and offline mode. Test dependencies are outside the served directory.

## iPhone checklist

1. Open the HTTPS site in Safari. Tap **Share → Add to Home Screen**, enable **Open as Web App** if shown, and tap **Add**. Launch from the icon online.
2. Play, stop and change speed. Check Vietnamese speech or the visible fallback. Answer before opening the transcript. Toggle English and complete Reading.
3. Allow microphone access. Record, replay and retry. Deny access in site settings and confirm the spoken self-check remains usable.
4. Write a message missing the café, check, revise and recheck. Save a phrase, finish and relaunch. Verify the draft and feedback persist.
5. After loading online, relaunch in airplane mode. On the next local day, open **Saved**, attempt the prompt before revealing, reschedule and relaunch to verify the new date.
