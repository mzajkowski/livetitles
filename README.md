<p align="center">
  <img src="docs/images/logo.svg" alt="" width="88" height="88">
</p>

<h1 align="center">Livetitles</h1>

<p align="center">
  <b>Translated subtitles for in-person talks and trainings —<br>on the projector, over your slides, and on every phone in the room.</b><br>
  No interpreter booths. No headsets. No app for the audience.
</p>

<p align="center">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-2563eb"></a>
  <img alt="Runs on Cloudflare Workers" src="https://img.shields.io/badge/runs%20on-Cloudflare%20Workers-f38020">
  <img alt="Azure AI Speech" src="https://img.shields.io/badge/speech-Azure%20AI%20Speech-0078d4">
  <img alt="Overlay app for Windows and macOS" src="https://img.shields.io/badge/overlay-Windows%20%7C%20macOS-555">
  <a href="https://buymeacoffee.com/zajkowskidc"><img alt="Buy me a coffee" src="https://img.shields.io/badge/buy%20me%20a%20coffee-%E2%98%95-ffdd00?labelColor=555"></a>
</p>

---

The speaker talks in one language; the room reads subtitles in another — as a transparent bar on top of the slides, and on their own phones after scanning a QR code. It runs on a free Cloudflare account and an Azure Speech key, and you deploy it in about ten minutes.

It was built to replace PowerPoint's retired *Present Live* subtitles for a real 5-hour product training, and it is used for exactly that: keep presenting from PowerPoint (or Keynote, or anything), get the translation on screen and in everyone's pocket.

<p align="center">
  <img src="docs/images/phone.png" alt="Captions on a phone" height="400">
  &nbsp;&nbsp;
  <img src="docs/images/qr.png" alt="QR page for the projector" height="400">
</p>
<p align="center">
  <img src="docs/images/black-bar.png" alt="Caption bar on the projector" width="720">
</p>

## Features

- **Projector overlay** — transparent, click-through captions on top of the slideshow (Windows / macOS app). Pick the screen once, it remembers it. No-install fallback: an always-on-top *black bar* window from the browser.
- **Phones via QR** — attendees scan, read along, scroll back, change text size. Works after the phone was locked. Nothing to install.
- **Fixed, printable QR** — one address per deployment, with an optional short link to type.
- **Vocabulary that sticks** — a phrase list for product and brand names, plus *subtitle corrections* (`wrong => right`) for words the translation keeps getting wrong.
- **Two engines** — Azure AI Speech for events; Chrome's built-in speech + on-device translation as a free, account-less option for rehearsals.
- **Shared settings** — event name, vocabulary, links are stored on the server, so any laptop with the PIN is ready to go.
- **Audience interface in the subtitle language** — English, Polish, Lithuanian included; adding one is a single block in [`public/i18n.js`](public/i18n.js).
- **Cheap to run** — Cloudflare's free plan covers a full-day event; Azure bills per hour of speech.

## Why Livetitles

| | PowerPoint live subtitles | PowerPoint Live in Teams | Interpreters + booths | Hosted event-translation services | **Livetitles** |
|---|:-:|:-:|:-:|:-:|:-:|
| Translated subtitles on the projector | ✅ | — | — | varies | ✅ |
| On attendees' own phones | — | via Teams | headsets | ✅ | ✅ (browser, QR) |
| Works with any slide software | — | — | ✅ | ✅ | ✅ |
| Your own vocabulary & corrections | — | — | ✅ | usually | ✅ |
| Self-hosted, open source | — | — | — | — | ✅ |
| Cost | included | Microsoft 365 | per interpreter-day | subscription / per event | Azure per audio hour; hosting on a free Cloudflare plan |

Livetitles fits the gap between "the slides have subtitles" and "we hired interpreters": trainings, workshops, meetups and internal events where part of the room doesn't speak the speaker's language.

## How it works

```mermaid
flowchart LR
  mic[🎤 Microphone] --> P[Presenter page<br/>Chrome on the laptop]
  P -- audio --> AZ[Azure AI Speech<br/>speech translation]
  AZ -- text --> P
  P -- captions --> W[Cloudflare Worker<br/>+ Durable Object]
  W --> PH[📱 Phones]
  W --> OV[🖥️ Overlay app / black bar]
  W -. 10-min token .-> P
```

Speech is recognized and translated **in the presenter's browser** (Azure Speech SDK). The Worker hands out short-lived Azure tokens after a PIN check — the key never reaches a browser — and relays captions over WebSockets through a single Durable Object, which also keeps the session history and settings.

<p align="center"><img src="docs/images/presenter.png" alt="Presenter page" width="520"></p>

## Quick start

You need a [Cloudflare account](https://dash.cloudflare.com/sign-up) (free), an [Azure Speech resource](https://portal.azure.com/#create/Microsoft.CognitiveServicesSpeechServices) and Node.js 20+.

```bash
git clone https://github.com/<you>/livetitles.git && cd livetitles
npm install
npx wrangler login
npx wrangler secret put AZURE_SPEECH_KEY       # Azure → your Speech resource → Keys and Endpoint → Key 1
npx wrangler secret put AZURE_SPEECH_REGION    # its region, e.g. westeurope
npx wrangler secret put PRESENTER_PIN          # at least 8 characters
npx wrangler deploy
```

Open `https://livetitles.<your-subdomain>.workers.dev/presenter`, enter the PIN, choose the languages and press **Start captions**. Show `/qr` on the projector.

> **Azure tip:** create the standalone **Speech** resource (it has a free tier, F0 = 5 audio hours/month). Switch it to **S0** before a real event so captions don't stop at the cap.

## The overlay app

Transparent captions over the slideshow need a small desktop app (browsers can't draw over other apps).

```bash
cd app && npm install
npm pkg set captionsUrl="https://livetitles.<your-subdomain>.workers.dev"   # optional: pre-fills the address
npm run dist:win    # → dist/Livetitles-win.exe  (portable)
npm run dist:mac    # → dist/Livetitles-mac.zip  (universal, build on a Mac)
```

…or push a tag like `overlay-v1.0.0` and let [the release workflow](.github/workflows/overlay-app.yml) build both (repository variable `CAPTIONS_URL` pre-fills the address). Put the download links into **Settings** on the presenter page and they appear as buttons there.

The builds are **unsigned**: Windows asks *More info → Run anyway* once; macOS needs *System Settings → Privacy & Security → Open Anyway* once (or `xattr -cr "/Applications/Livetitles.app"` if it calls the app damaged). Locked-down company laptops may refuse unsigned apps — use the black bar there.

<p align="center"><img src="docs/images/overlay-setup.png" alt="Overlay app setup" width="560"></p>

## Running an event

Print the one-page **[operator guide](docs/operator-guide.md)** ([Polish](docs/operator-guide.pl.md)) for whoever runs the laptop. The essentials:

1. Laptop on power, mic charged and connected, Do Not Disturb on.
2. Presenter page in Chrome → languages + mic → **Start captions**.
3. Overlay app → projector screen → **Lock**. Turn PowerPoint's own subtitles off.
4. Show `/qr` before you start. **Stop** during breaks.

A clip-on microphone close to the speaker matters more for quality than any setting.

## Configuration

| Where | What |
|---|---|
| **Secrets** — `npx wrangler secret put` | `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, `PRESENTER_PIN` |
| **`wrangler.jsonc` vars** — first-run defaults | `SOURCE_LANG`, `TARGET_LANG`, `ENGINE` (`azure` \| `chrome`), optional `SESSION_TITLE` |
| **Presenter page → Settings** — stored server-side | Event name · short address · words to recognize · subtitle corrections · overlay app download links |

Languages and engine are picked on the presenter page and remembered. The Worker name in `wrangler.jsonc` sets the URL; attach a custom domain under *Worker → Domains* for a nicer one.

## Local development

```bash
cp .dev.vars.example .dev.vars        # fill in
npm run dev                           # http://localhost:8787/presenter
cd app && npm install && npm start    # overlay app — enter http://localhost:8787 in its setup panel
```

Phones can't reach `localhost`: use `cloudflared tunnel --url http://localhost:8787` and open `/qr` through the tunnel address.

## Costs & limits

- **Cloudflare free plan** — a 5-hour session uses roughly 5% of the daily requests and ~20% of the daily Durable Object time. If a free limit is exceeded, requests fail until 00:00 UTC; Workers Paid ($5/month) turns that into billing instead.
- **Azure** — billed per audio hour of speech translation on S0. Press **Stop** during breaks.
- **One room per deployment** — one event at a time; deploy a second Worker (different `name`) for parallel events.
- Phones that join late get the last 500 sentences.

## Security

- The Azure key stays in the Worker; browsers only get 10-minute tokens after the PIN check.
- PIN checks are rate-limited per IP (10 wrong attempts → 10-minute block). Use a long PIN.
- Captions and the phone page are **public by design** — anyone with the URL can read along. For confidential sessions put [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/) in front of the Worker.
- Captions are kept until *Clear screens*, or cleared automatically when a new session starts 6+ hours later.

## Troubleshooting

| Symptom | Fix |
|---|---|
| "Azure refused…" | Key or region secret wrong — the region must be the Speech resource's region. |
| Nothing in the preview | Wrong microphone selected, or Chrome's mic permission denied. |
| Phones stuck | Reload the page on the phone; check its connection. |
| Overlay not visible over the slideshow | `Ctrl/Cmd+Shift+H`; re-run setup with `Ctrl/Cmd+Shift+O`; or run the slideshow windowed. |
| Overlay has a black background (some Windows GPUs) | Use the black bar. |
| A word is always recognized wrong | Add it (as a phrase, e.g. "starter kit") to *Words to recognize*. |
| A word is always translated wrong | Add `wrong => right` to *Subtitle corrections*. |

## Roadmap ideas

- Several rooms / events per deployment
- Translated audio (text-to-speech) alongside captions
- Azure Custom Translator glossaries for brand terminology
- Signed overlay builds
- More audience interface languages

## Contributing

Issues and pull requests are welcome. The web side is deliberately plain HTML + JavaScript with vendored libraries in `public/` (refresh them with `npm run update-libs`), so it deploys without a build step.

## Support

Livetitles is free and MIT-licensed. If it saved your event, you can support its development:

<a href="https://buymeacoffee.com/zajkowskidc"><img src="https://img.shields.io/badge/Buy%20me%20a%20coffee-%E2%98%95-ffdd00?style=for-the-badge&labelColor=555" alt="Buy me a coffee"></a>

Feedback from real events (what worked, what didn't, which languages you used) is just as welcome — open an issue.

## License

[MIT](LICENSE) © 2026 Marcin Zajkowski · third-party components: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
