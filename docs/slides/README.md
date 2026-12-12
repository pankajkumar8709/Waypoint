# Waypoint pitch deck

Files: `Waypoint-pitch.pptx` (13 slides, 16:9, speaker notes on every slide), `Waypoint-pitch.pdf` (no notes, used as the backup), `build_deck.py`, `img/` (real screenshots of the app at 1440 px width, synthetic data).

The word-for-word script, the demo click path and the judge Q&A are in [../03-pitch-script.md](../03-pitch-script.md). This page covers the deck only.

## Before you present

1. Replace `[Team name]` on slides 1 and 13. Edit `build_deck.py` (search `[Team name]`) and rebuild, or edit the .pptx directly. Also fill in the `[Name 2]` to `[Name 5]` hand-off placeholders in the script.
2. Start the app (`npm run dev`, http://localhost:5173). Open **Demo**, press **Reset demo data**, then **Yes, reset**.
3. Open the deck in presenter view so the notes show timing, speaker, clicks and the likely judge question.
4. Open `Waypoint-pitch.pdf` in a second browser tab at slide 7, as the backup.
5. Browser zoom 100%, window 1440 × 900 or full screen, notifications muted.
6. Rehearse the demo twice against the script, then reset again.

## Who presents what (5 speakers, 9:30 plus a 30-second buffer)

| Speaker | Time | Slides | What they do |
|---|---|---|---|
| 1 | 0:00 to 2:00 | 1, 2, 3, 4 | Hook and problem: title, Maya told her story four times, the brief's numbers (40%, 12 departments, 3 weeks, labelled "from the brief"), why it matters with vetted sources only |
| 2 | 2:00 to 3:00 | 5, 6 | One shared case, four principles, the journey from check-in to closed. Advances to slide 7 |
| 3 | 3:00 to 5:00 | 7, then the live app | Demo part 1: Maya's Your care team, Claire's shared case, Priya's locked fields, Consent live (3 to 0) |
| 4 | 5:00 to 7:00 | the live app, then 10 | Demo part 2: referral blocked kindly, warm handover, Daniel accepts, overlap flag, Insights. Returns to the deck at slide 10 |
| 5 | 7:00 to 9:30 | 10, 11, 12, 13 | ServiceNow mapping, honest scope, impact and ethics, the close. Leads questions |
| Buffer | 9:30 to 10:00 | 13 | Questions or overrun |

Slide timings inside each block are in the script, section 3.

## Switching to the live demo and back

- **To the app.** Speaker 2 advances from slide 6 to **slide 7 (Live demo)**. Speaker 3 says one sentence ("This part is live, and every name and number you will see is synthetic"), then switches to the browser with Alt+Tab. The app should be on **Student**, **My care**, right after the reset.
- **Between speakers.** Speaker 3 hands over inside the app (Consent live, Academic Advising switched off). Speaker 4 carries on from that screen. The deck stays on slide 7 the whole time.
- **Back to the deck.** At about 7:00 Speaker 4 presses Alt+Tab to the deck and goes straight to **slide 10**. Slides 8 and 9 are skipped when the demo worked.
- **Slide 7 on screen** lists the five moments. They are a memory aid for the audience, not the click path; the click path is in the script, section 5.

## Backup slides (slides 8 and 9)

Use them only if the app will not load or crashes. Say so plainly, then press **Next** from slide 7.

| Slide | Shows | Narrated by |
|---|---|---|
| 8 | Left: Priya's view with Check-ins locked. Right: Claire's referral to Financial Aid with the warm handover note | Speaker 3 (left), Speaker 4 (right) |
| 9 | Consent live: before (Priya sees 3 of 4 fields) and after (0 of 4) | Speaker 3 |

The 90-second version, with exact words, is in the script, section 7. After slide 9, go to slide 10.

If the app dies partway, go to slide 8 or 9 for the step you were on, narrate it, then carry on with the next speaker's slot. The overlap flag and Insights are not on the backup slides, so say them in one sentence each.

## Rebuild

```
python -m pip install python-pptx pillow
cd docs/slides
python build_deck.py
```

This rewrites `Waypoint-pitch.pptx`. The PDF was exported from PowerPoint, so re-export it (File > Export > PDF) after changes. To refresh screenshots, recapture into `img/` with the same file names. Slide notes name the speaker and the click path. When you change the speaker plan, change the notes in `build_deck.py` and the script together.

## Claims used on the slides

Source details and exact quotes are in [../06-fact-check-log.md](../06-fact-check-log.md).

- 40%, 12 departments, 3 weeks: from the brief (labelled on the slide). Not our research.
- Department for Education response to the national review of student suicides: "over 160 cases in 2023/24", and universities are expected to strengthen information sharing between academic and non-academic teams (Education Hub, May 2025).
- Imperial (finance alone used 20 of 42 support inboxes, 16 departments) and Georgian College (the executive director says up to 12 screens become one dashboard): ServiceNow customer stories, labelled as service management, not mental-health outcomes.
- Not used on a slide: the 169 case count (the source says "over 160"), the Cambridge 10-working-day aim, the Student Minds "1 in 4" figure and the Canyon GBS survey. They are verified, optional and kept for Q&A.
- Insights numbers are synthetic demo data. "Handovers that passed a note" counts accepted handovers; it is not a measured reduction in retelling.
- Naming (slide 10 notes only): say "ServiceNow Otto, which is replacing the Now Assist name". Do not say "just a rename". Say "would be" for anything not verified, such as consent mapped to ACLs.
