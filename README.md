# InteractUp: say it out loud

A redesign of interactup.in. The home page is a scroll story told with glass speech bubbles; the other pages are for students, colleges, companies and event participants.

## Run it

Needs Node 20 or newer.

    npm install
    npm run dev        # http://localhost:3100
    npm run typecheck
    npm run build && npm start

## The hall

After the home story, the visitor goes from the last row to the stage and starts practising. Everything here runs in the browser. There are no accounts, no database and no paid service.

| Page | What it does |
| --- | --- |
| `/hall` | Six kinds of practice on a 3D stage: open floor, debate, interview, tongue twisters, own script, breathing. The seats fill as days are practised |
| `/together` | Pass a topic along by link, a voice room for two, a campus battle scoreboard, a partner request |
| `/progress` | Streak as a marigold garland, badges, the last thirty days, backup file |
| `/record` | A practice record opened from a link. Self-reported, and the page says so |
| `/editor` | Edit the events list and download the new `events.json` |

- Progress is kept in `localStorage`. Shared links carry their contents after `#`, which browsers do not send to the server.
- The voice room connects two browsers directly (WebRTC) and uses Google's public STUN server to find a route. Some strict networks will block it.
- "Listen back" keeps the recording in the page's memory only.
- "Film its journey" encodes an MP4 on the device with WebCodecs. The button is hidden where the browser can't do that.
- The production build registers `public/sw.js`, so visited pages keep opening offline.

## Edit the content

Programmes, events, people, figures and links live in `content/`. Page headings and short intros are in the page files under `app/`, and the home story's lines are in `story/Story.tsx`.

| To change | Edit |
| --- | --- |
| Links, phone number, headline figures, programmes, projects, questions, announcements | `content/site.ts` |
| Competitions and closing dates (countdowns follow the date) | `content/events.json` |
| Speaking topics in the 30-second booth | `content/topics.json` |
| Interview questions, twisters, debate replies and hall topics | `content/practice.json` |
| Hindi and Tamil lines for the home story and menu | `content/lang.json` |
| Committee, gallery, impact figures, Delhi immersion, streak ladder | the matching `.json` file in `content/` |
| Posters and photos | `public/img/<id>.webp` |
| Clips | `public/reels/<id>.mp4` |

## Forms

Set `SHEET_WEBHOOK_URL` (see `.env.example`) to a Google Apps Script web app and each enquiry is added to that Sheet. Without it, the visitor gets a ready-written WhatsApp message to InteractUp instead.

## How it is built

- Next.js, React, TypeScript, three.js, and Lenis for smooth wheel scrolling (touch and keyboard stay native). No animation library.
- `story/glass.ts` is the glass, light and background. `story/engine.ts` runs the home story, `story/still.ts` the page headers, `story/hall.ts` the hall, `story/atlas.ts` the relief map and `story/garland.ts` the garland.
- `qrcode-generator` draws the poster QR code and `mp4-muxer` packs the film. Both are MIT.
- Colours are set in `app/globals.css` and `story/glass.ts`.
- Motion follows the visitor's reduced-motion setting and can be paused in the footer.
- The 30-second booth measures volume and timing on the device. Word counting is optional and uses the browser's own speech service.

`scripts/compare.py` compares the text and links here with the files of the original site.
