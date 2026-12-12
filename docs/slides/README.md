# Waypoint pitch deck

Files: `Waypoint-pitch.pptx` (13 slides, 16:9, speaker notes on every slide), `Waypoint-pitch.pdf` (no notes), `build_deck.py`, `img/` (real screenshots of the app at 1440 px width, synthetic data).

## Before you present

1. Replace `[Team name]` on slide 1 and slide 13. Edit `build_deck.py` (search `[Team name]`) and rebuild, or edit the .pptx directly.
2. Start the app (`npm run dev`, http://localhost:5173). Open Demo > **Reset demo data**.
3. Rehearse the demo twice with the in-app **Pitch guide** (bottom right), then reset again.
4. Open the deck in presenter view so the notes show timing, speaker (A-F from `docs/03-pitch-script.md`), clicks and the likely judge question.

## Running order (10 minutes)

| Slide | Title | Time |
|---|---|---|
| 1 | Waypoint: tell it once | 0:00-0:20 |
| 2 | Maya told her story four times | to 0:45 |
| 3 | One university, three numbers | to 2:00 |
| 4 | Why it matters | to ~2:30 |
| 5 | One shared case | to 3:15 |
| 6 | From check-in to closed, in one case | to 3:45 |
| 7 | Live demo | 3:45-7:15 |
| 8-9 | Backup screenshots (only if the demo fails) | within 3:45-7:15 |
| 10 | How this runs on ServiceNow | 7:15-8:00 |
| 11 | Honest scope | 8:00-8:30 |
| 12 | What gets better | 8:30-9:30 |
| 13 | Close | 9:30-10:00 |

## Switching to the live demo and back

- At **slide 7 (Live demo)**, switch to the browser with the app (Alt+Tab or a second window). Slide 7's notes list the clicks for the five moments.
- When the demo ends (about 7:15), switch back to the deck and go to **slide 10**. Skip slides 8 and 9.
- If the app fails: say so plainly, press Next from slide 7 to **slide 8 and 9** (backup screenshots), narrate from the captions, then jump to slide 10.

## Rebuild

```
python -m pip install python-pptx pillow
cd docs/slides
python build_deck.py
```

This rewrites `Waypoint-pitch.pptx`. The PDF was exported from PowerPoint; re-export it (File > Export > PDF) after changes. To refresh screenshots, recapture into `img/` with the same file names.

## Claims used on the slides

- 40%, 12 departments, 3 weeks: from the brief (labelled).
- UK government response: Education Hub, May 2025 ("over 160 cases in 2023/24", information sharing between academic and non-academic teams).
- Imperial (16 departments, 42 inboxes) and Georgian College (up to 12 screens into one dashboard): ServiceNow customer stories, labelled as service management, not mental-health outcomes.
- Not used because unverified: Cambridge 10 working days, Student Minds "1 in 4", the 169 figure.
- Insights numbers on slide 12 are synthetic demo data. "Stories told once" counts accepted handovers; it is not a measured reduction in retelling.
- Naming note (speaker notes of slide 10 only): confirm "ServiceNow Otto (formerly Now Assist)" on servicenow.com before presenting.
