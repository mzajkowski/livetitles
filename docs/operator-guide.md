# Livetitles — operator guide

One page for whoever runs the laptop. Replace `<site>` with your address (e.g. `livetitles.example.workers.dev`).

**Addresses**
- Presenter page: `https://<site>/presenter` (PIN from the organizer)
- Audience: QR code on `https://<site>/qr` (or the short address shown under it)

## Before the event (once per laptop)
1. Install the **Livetitles** overlay app. First launch is blocked (unsigned app): Windows → *More info → Run anyway*; Mac → *System Settings → Privacy & Security → Open Anyway*.
2. In the app: pick the **projector screen** → **Lock**. It remembers the screen.
3. Open the presenter page in **Google Chrome**, enter the PIN (remembered in this browser).
4. **Settings**: event name; product/brand names in *Words to recognize*; known mistranslations in *Subtitle corrections* (`wrong => right`).

## Starting (≈ 3 minutes)
1. Laptop **on mains power**, internet working, sleep/screen saver off, Do Not Disturb on.
2. Microphone on and charged — connect it **before** opening the presenter page.
3. Presenter page: *Speaker speaks*, *Subtitles in*, *Engine: Azure*, *Microphone* → **Start captions** → status **● Live**. Speak: text appears in the preview.
4. Start the overlay app (captions appear on the projector).
5. Show the QR page on the projector before the presentation.
6. PowerPoint: **turn its own subtitles off** (Slide Show → Subtitles).

Keep the presenter tab open the whole time. **Stop** during breaks, **Start** after. *Clear screens* wipes phones and projector.

## If something stops working — in this order
1. **Nothing in the preview:** check the microphone (right one selected, charged). Status "reconnecting" → wait 10 s. Then **Stop → Start**. Still nothing: reload the page (F5) → Start.
2. **"Azure refused…" or reconnecting forever:** switch *Engine* to **Chrome built-in** → Start. Lower quality, but it works. Tell the organizer.
3. **Preview works, phones don't:** reload the page on the phone; check its internet (mobile data is safest).
4. **No captions on the projector:** `Ctrl+Shift+H` (show/hide). Wrong screen: `Ctrl+Shift+O` → pick screen → Lock. Still nothing: app icon near the clock → Quit, start again.
5. **Overlay app doesn't work at all:** presenter page → **Black bar** → drag the black window onto the projector, stretch it along the bottom.
6. **Everything failed:** turn PowerPoint's own subtitles back on (on-screen only, no phones).
