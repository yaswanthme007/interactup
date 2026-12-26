# InteractUp: say it out loud

A redesign of interactup.in. The home page is a scroll story told with glass speech bubbles; the other pages are for students, colleges, companies and event participants.

## Run it

Needs Node 20 or newer.

    npm install
    npm run dev        # http://localhost:3100
    npm run typecheck
    npm run build && npm start

## Edit the content

Programmes, events, people, figures and links live in `content/`. Page headings and short intros are in the page files under `app/`, and the home story's lines are in `story/Story.tsx`.

| To change | Edit |
| --- | --- |
| Links, phone number, headline figures, programmes, projects, questions, announcements | `content/site.ts` |
| Competitions and closing dates (countdowns follow the date) | `content/events.json` |
| Speaking topics in the 30-second booth | `content/topics.json` |
| Committee, gallery, impact figures, Delhi immersion, streak ladder | the matching `.json` file in `content/` |
| Posters and photos | `public/img/<id>.webp` |
| Clips | `public/reels/<id>.mp4` |

## Forms

Set `SHEET_WEBHOOK_URL` (see `.env.example`) to a Google Apps Script web app and each enquiry is added to that Sheet. Without it, the visitor gets a ready-written WhatsApp message to InteractUp instead.

## How it is built

- Next.js, React, TypeScript, three.js, and Lenis for smooth wheel scrolling (touch and keyboard stay native). No animation library.
- `story/glass.ts` is the glass, light and background. `story/engine.ts` runs the home story, `story/still.ts` the page headers.
- Colours are set in `app/globals.css` and `story/glass.ts`.
- Motion follows the visitor's reduced-motion setting and can be paused in the footer.
- The 30-second booth measures volume and timing on the device. Word counting is optional and uses the browser's own speech service.

`scripts/compare.py` compares the text and links here with the files of the original site.
