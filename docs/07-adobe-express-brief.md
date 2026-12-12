# Waypoint: content brief for building the deck in Adobe Express

Use this file as the single source of truth when rebuilding the pitch deck in Adobe Express. Everything below comes from the project as built (code, docs 01 to 06 and the existing PowerPoint deck). Nothing here is invented. Where a fact needs a source, the source is listed.

An existing, finished deck is in `docs/slides/Waypoint-pitch.pptx` (PDF copy alongside). You can also try uploading that PPTX to Adobe Express and editing it. If the layout shifts on import, rebuild from this brief.

---

## 1. The project in one paragraph

**Waypoint** is a working front-end prototype for **Track 3: Joined-Up Case Management** ("Connect support teams around a shared view") at ServiceNow Virtual Co-Innovation Day. A university has 12 fragmented support departments, a 40% rise in mental-health referrals and a typical 3-week wait for a first appointment (all three numbers are from the brief). Waypoint gives each student **one shared case** with a lead team and contributing teams, **one timeline** across teams, and **student-controlled consent per team and per field** that really decides what each staff role can see. A referral sends a **warm handover note** so the student never retells their story. The hero student is **Maya Lin**, a synthetic first-year.

**Tagline:** "One shared case. Tell it once."
**Closing line:** "No student should have to tell their story twice."

**One track, one user.** Primary user: the **case coordinator** (staff). Secondary: **Maya**, the student.

---

## 2. Event facts

- Event: ServiceNow Virtual Co-Innovation Day, kick-off 9 Dec 2026, pitches 14 and 15 Dec on Zoom.
- Pitch: **10 minutes**, four beats: **Problem, Solution, Prototype, Impact**.
- Judging, each /5 (25 total): Problem understanding, Innovation, User experience, Technical execution, Presentation. Organisers said **UX and innovation matter most**.
- Brief guidance: "not a coding competition"; "a simple prototype explained well beats a complex, unfinished build"; "impact matters more than complexity".
- Team: **five presenters**. Team name is a placeholder: `[Team name]`. Speaker names are placeholders.

---

## 3. Design system (match the app)

**Format:** 16:9, 13.333 x 7.5 in (1920 x 1080 px works in Adobe Express).

| Role | Name | Hex |
|---|---|---|
| Slide background | Cream | `#F8F3E9` |
| Primary text, dark slides | Forest | `#234B3C` |
| Lines, borders | Eucalyptus | `#789B83` |
| Accent, key numbers, highlights | Terracotta | `#9C4931` |
| Cards | White | `#FFFFFF` |
| Soft tint panels | Pale eucalyptus | `#E6EEE4` |
| Muted text and footers | Muted green | `#4A6B5C` |

App-only accents you may use sparingly: lavender `#534378` (ink on `#F1ECF6`), butter `#524314` (ink on `#FAF3DA`), rose `#7D383B` (ink on `#F7E8E7`).

**Fonts:**
- Headings: **Georgia** (serif). The app itself uses Fraunces. If Adobe Express offers Fraunces, use it for headings.
- Body: **Calibri**. The app uses Plus Jakarta Sans. Either is fine.

**Rules (keep these, they matter for the UI/UX score):**
- Large type: headings 40 pt or more, body 24 pt or more. Only source footers go down to 12 pt.
- Max about 25 words of body text per slide besides diagrams.
- High contrast only: dark text on cream or white, cream text on forest. Never light grey on cream.
- Rounded cards with a thin eucalyptus border. Calm, editorial look. No emoji, no clip-art, no random gradients.
- Alt text on every image.
- A small **speaker tag** at top-right on every slide ("Speaker 1" and so on), 12 pt bold, muted green.

---

## 4. Screenshots to use (already captured)

All in `docs/slides/img/`, taken at 1440 x 900 from the real app. Crop to the meaningful area. Do not stretch.

| File | What it shows | Use on slide |
|---|---|---|
| `a-care-team.png` | Student "Your care team" screen: one summary, main contact Claire, the four teams helping, lead marked | 6, 8 (optional) |
| `b-passport.png` | Student Passport: consent switches per team and a live matrix of what each team can see | spare |
| `c-claire-case.png` | Staff view as Claire: shared case, consent banner "3 of 4 fields", care team | 6 |
| `c2-timeline.png` | The single shared timeline across teams | spare |
| `d-priya-case.png` | Same case as Priya (Academic): check-ins hatched and locked with a reason | 8 |
| `e-referral-dialog.png` | Referral dialog: warm handover note preview and reason | 8 |
| `f1-consent-live-before.png` | Consent live split screen before: Priya sees 3 of 4 fields | 9 |
| `f2-consent-live-after.png` | Consent live after Maya switches Academic off: 0 of 4, view locked | 9 |
| `g-insights.png` | Leader Insights panel (seven KPIs, synthetic data) | 12 |
| `h-referral-inbox.png` | Referral inbox as Daniel: pending warm handover | spare |

If you retake any screenshot: run the app, **Demo, Reset demo data, Yes reset**, then capture.

---

## 5. Slide by slide (13 slides)

Times assume the five-speaker plan. Speaker lines are summaries. The full word-for-word script is in `docs/03-pitch-script.md`.

### Slide 1. Title (Speaker 1, 0:00 to 0:20)
- **Title:** Waypoint: tell it once
- **Subtitle (terracotta):** Joined-Up Case Management for student wellbeing
- **Lines:** `[Team name]` / Team of five / ServiceNow Virtual Co-Innovation Day | Track 3
- **Design:** cream background, a narrow forest-green vertical bar on the left edge.
- **Say:** "Imagine telling the worst week of your term to four different teams. This is Waypoint: tell it once."

### Slide 2. Hook (Speaker 1, 0:20 to 0:45)
- **Title:** Maya told her story four times.
- **Visual:** a forest card "Maya Lin / first-year" on the left. Four arrows to four white cards: **Counselling, Academic, Accessibility, Finance**. Next to each, terracotta text "tells it again".
- **Bottom line (terracotta, bold):** Same story. Four teams. Nobody owns the case.
- **Say:** Introduce Maya (a synthetic first-year, overwhelmed by a studio deadline, sleeping badly). She needs four teams. Four times she retells the story.

### Slide 3. Problem (Speaker 1, 0:45 to 1:25)
- **Title:** One university, three numbers
- **Three big stat cards (white, terracotta numbers 54 pt):**
  - **40%** rise in mental-health referrals
  - **12** departments, support is fragmented
  - **3 weeks** typical wait for a first appointment
  - Each card carries the small label **"from the brief"**.
- **Two lines:** "Maya retells her story. Coordinators chase inboxes." / "Nobody owns the case, and two teams contact her in one week."
- **Bottom pill (forest, cream text):** **User: the case coordinator**

### Slide 4. Why it matters (Speaker 1, 1:25 to 1:57)
- **Title:** Why it matters
- **Left forest card:** label "DEPARTMENT FOR EDUCATION RESPONSE". Text: "The national review of student suicide deaths looked at over 160 cases in 2023/24. Universities are expected to share information better between academic and non-academic teams."
- **Right card 1:** **Finance alone used 20 of 42 support inboxes** / Imperial College London, 16 departments, per its ServiceNow story
- **Right card 2:** **Up to 12 screens become one dashboard** / Georgian College executive's figure, ServiceNow story
- **Caution line (terracotta, bold):** Imperial and Georgian: ServiceNow customer parallels. Service management, not mental-health outcomes.
- **Source footers (12 pt):**
  - educationhub.blog.gov.uk/2025/05/supporting-students-in-crisis-how-were-supporting-students-with-their-mental-health-and-suicide-prevention/
  - servicenow.com/uk/customers/imperial-college-london.html | servicenow.com/customers/georgian-college.html
- **Careful:** do not use this as a shock opener. Say "over 160 cases", not 169 (the page says "over 160").

### Slide 5. The solution (Speaker 2, 2:00 to 2:38)
- **Title:** One shared case
- **Left diagram:** a forest centre node "Maya's case / one timeline" with four lines out to four white nodes: **Counselling (lead), Academic, Accessibility, Finance**. Caption: "Each line is a consent gate Maya controls."
- **Right, four principles (serif bold title + one line each):**
  1. **One case, one timeline**: Every team, same story.
  2. **Maya owns consent**: Per team, per field.
  3. **Warm handover**: The reason travels. Nobody retells.
  4. **One lead**: Nobody drops the ball.

### Slide 6. The journey (Speaker 2, 2:38 to 2:57)
- **Title:** From check-in to closed, in one case
- **Arrow strip, six steps (alternate forest and pale fill):** Check-in opens case, Teams join, Consent gates views, Warm handover, Overlap resolved, Closed with follow-up
- **Two screenshots side by side:** `a-care-team.png` captioned "Maya sees her care team" and `c-claire-case.png` captioned "Claire sees one case, through consent"
- **Right callout (terracotta, serif):** Same case. Two views.
- **Handoff:** Speaker 2 tells Speaker 3 to switch to the live app.

### Slide 7. Live demo (Speaker 3 then Speaker 4, 3:00 to 7:00)
- **Design:** full forest-green background, cream text.
- **Title:** Live demo
- **Five numbered terracotta circles:**
  1. Claire opens Maya's one shared case
  2. Priya sees the same case, fields locked
  3. Warm handover: Accessibility accepts
  4. Overlap flag: Academic takes the lead
  5. Maya switches off sharing; the view locks
- **Footer line (pale):** Backup screenshots follow if the live demo fails.
- **Speaker tag:** "Speaker 3 then Speaker 4"
- The click path for the live app is in section 8 below.

### Slide 8. Backup 1 (only if the live demo fails)
- **Title:** Backup: same case, consent, handover
- **Two screenshots:** `d-priya-case.png` (caption "Priya, Academic: check-ins locked") and `e-referral-dialog.png` (caption "Claire refers to Financial Aid: warm handover note")
- **Speaker tag:** "Backup: Speaker 3 then Speaker 4"

### Slide 9. Backup 2 (only if the live demo fails)
- **Title:** Backup: consent switched off, view locks
- **Two screenshots:** `f1-consent-live-before.png` (caption "Before: Priya sees 3 of 4 fields") and `f2-consent-live-after.png` (caption "After: Maya switches it off, 0 of 4", terracotta)
- **Line:** Her choice gates the staff view. It stops further access; it cannot un-see what was read.
- **Speaker tag:** "Backup: Speaker 3"

### Slide 10. How this runs on ServiceNow (Speaker 5, 7:00 to 7:50)
- **Title:** How this runs on ServiceNow
- **Four white columns: Sense, Decide, Act, Secure.**
  - **Sense:** Live data: Workflow Data Fabric
  - **Decide:** Shared case: CSM case in Workspace / Summary card: Case Insights / Next best action: Guided Decisions
  - **Act:** Stage tracker: Playbook / Referral tasks: Flows (Workflow Studio)
  - **Secure:** Field-level consent: ACLs and role restrictions / AI governance: AI Control Tower
- **Bottom line (terracotta, bold):** Waypoint designs the experience and the rules. ServiceNow would deliver it.
- **Wording rules:** use "would be" for the mappings. If AI naming comes up, say "ServiceNow Otto, which is replacing the Now Assist name". Do not say "just a rename". AI Control Tower is now branded "Super Intelligence Control Tower" on ServiceNow's site.
- **Verification status (do not overclaim):** Case Insights, Playbooks, Guided Decisions and Workflow Data Fabric are verified on ServiceNow community articles. Field-level ACLs for consent, and a Virtual Agent check-in opening a case, are **not verified**: always say "would be".

### Slide 11. Honest scope (Speaker 5, 7:50 to 8:15)
- **Title:** Honest scope
- **Three columns:**
  - **Working in the prototype (forest header):** Consent gates what each team sees / Shared case and one timeline / Referral with handover note / Overlap detection / Leader panel (synthetic data)
  - **Mocked (pale header):** No backend, no real sign-in / No notifications or integrations / Revoking cannot un-see what was read / Data lives in browser storage
  - **Would be ServiceNow (terracotta header):** Server-side ACLs / CSM case and Playbooks / Flows (Workflow Studio), notifications / Workflow Data Fabric / Case Insights, AI governance

### Slide 12. Impact (Speaker 5, 8:15 to 9:15)
- **Title:** What gets better
- **Three cards:** **Students:** Tell it once. See who is involved. / **Coordinators:** One view. No chasing. / **Leaders:** Seven measures across teams.
- **Screenshot:** `g-insights.png`, caption (terracotta, bold): **Synthetic demo data; to be measured in a pilot**
- **Bottom forest banner:** "Consent, not just necessity. A human decides. No risk scoring." and "A DPIA comes before any real data."
- **The seven measures on the leader panel:** multi-team cases, handovers that passed a note, referral accept rate, average hours to first contact, overdue tasks, duplicate outreach flags, cases with a named lead.
- **Do not claim** a measured reduction. "Handovers that passed a note" is a count, not proof that retelling dropped.

### Slide 13. Close (Speaker 5, 9:15 to 9:30; buffer 9:30 to 10:00)
- **Design:** full forest background.
- **Headline (cream, serif, 54 pt):** No student should have to tell their story twice.
- **Three bullets with terracotta dots:** Phase 1: Counselling and two neighbouring teams / Co-design with staff and students / DPIA before any real data
- **Footer:** Thank you. `[Team name]` / Team of five

---

## 6. Speaker plan (five people, 10 minutes)

| Speaker | Time | Slides | Job |
|---|---|---|---|
| 1 | 0:00 to 2:00 | 1 to 4 | Hook and problem |
| 2 | 2:00 to 3:00 | 5 to 6 | Solution and journey |
| 3 | 3:00 to 5:00 | 7 (live app) | Demo part 1 |
| 4 | 5:00 to 7:00 | 7 (live app) | Demo part 2, then back to the deck |
| 5 | 7:00 to 9:30 | 10 to 13 | ServiceNow mapping, honest scope, impact, close |
| All | 9:30 to 10:00 | | Buffer. Slots run back-to-back. |

---

## 7. What the product does (for the speaker notes and your own understanding)

**Student side**
- 2-minute check-in with seven plain-language questions and a "not a diagnosis" notice. Outcomes: mild, moderate, severe, or safety path.
- Safety path with clearly fake placeholder numbers (last digits masked as XX, for example 0800 123 4XX). 999 is shown for emergency services.
- Self-help studio: breathing guide, 5-4-3-2-1 grounding, progressive muscle relaxation.
- **Your care team:** one summary, one named main contact, each team's role and next step, a student-friendly timeline.
- **Passport:** consent switch per team and per field (summary, topics, bookings, check-ins), opt-in by default, plus a live matrix of what each team can see right now.
- **Who has seen what:** log of staff views, with emergency access clearly marked.
- Messages, bridge check-ins while waiting, and slot offers.

**Staff side**
- **Role switcher** ("Working as"): the same case looks different per role.
- Queue with care-team chips, next action and due date, overlap warning, and consent-lock indicator.
- **Case workspace:** header, **Consent Lens** (open fields show content; locked fields show hatched blocks with a kind reason), one shared **timeline** (shared and private-to-team entries, filters, composer), care team panel, tasks with overdue state.
- **Referral dialog:** choose a team, give a reason, choose the basis (student agreed, necessary, emergency), see the generated warm handover note, send. If the student has not agreed, it stops kindly.
- **Referral inbox:** receiving team accepts, or declines with a required reason.
- **Overlap detection:** two teams about to contact the same student about one deadline; "Let Academic lead" hands over and the flag clears.
- **Emergency access:** needs a written reason, expires, is capped, and is shown to the student.
- Close case with outcome and follow-up, reopen, transfer lead, advanced overrides with a required reason, audit trail (lead team only), duty alerts with contact recording.

**Leader side**
- Insights panel: seven measures, all computed from the data, with plain captions of what each counts.

**Demo tools**
- **Consent live:** split screen, student side and staff side. A "Live effect" bar says what the selected staff member can see ("Priya can see 3 of 4 fields", chip 3 to 0 when consent changes).
- Demo controls: reset, simulated clock, demo students (loaded as a separate "(demo)" student), smart slot backfill, an illustrative wait-time model (invented parameters, labelled as such).

**Tech and quality**
- React 18, TypeScript, Vite, Tailwind CSS. No backend, no AI, no network calls. State in the browser (localStorage). All data synthetic.
- Rules live in a pure engine (`src/engine/careTeam.ts`) so consent decisions are testable. 125 automated tests across 5 files.
- Accessibility work: keyboard navigation, live-region announcements, reduced-motion support, text 12 px or larger, no colour-only meaning. Checked in real-browser passes; there is no formal accessibility audit.

---

## 8. Live demo click path (for the demo slide notes)

Before the call: `npm run dev`, open http://localhost:5173, **Demo, Reset demo data, Yes, reset**. After reset the selected case is Elena, so click **Maya Lin** in the queue.

**Speaker 3 (3:00 to 5:00)**
1. Student view, **Your care team**: "You only need to tell your story once." One main contact, the teams helping.
2. **Staff**, click **Maya Lin**: "Working as Claire Bennett", consent banner "3 of 4 fields", one timeline, care team.
3. **Working as**, choose **Priya Nair**: check-ins locked with its reason, the counselling note not shown.
4. **Consent live**: switch **Academic Advising** to **Not sharing**. The Live effect bar reads "Priya (Academic Advising) can see none of the 4 fields", chip 3 to 0.

**Speaker 4 (5:00 to 7:00)**
1. Switch Academic Advising back to **Sharing**. As Claire, **Care team**, **Refer to another team**, choose Financial Aid, add a reason, **Send**: "Let's pause here" because Maya has not shared with Financial Aid. **Cancel**.
2. Student side: turn **Financial Aid** on under **Other teams**. Refer again and send. The handover note carries only what she shared.
3. **Staff, Referrals** as **Daniel**: accept the pending **Accessibility** handover.
4. Back as Claire on Maya's case: read the overlap flag, click **Let Academic lead**. The flag clears and Priya becomes the main contact.
5. **Insights**: numbers moved (duplicate flags 1 to 0, handovers that passed a note 2 to 3).
6. Return to the deck (slide 10).

If time is short: Speaker 4 drops the Financial Aid block (cut point is 5:20). Emergency fallback: show backup slides 8 and 9.

---

## 9. Facts safe to say, with sources

| Claim | Source | Notes |
|---|---|---|
| 40% rise in referrals, 12 departments, 3-week wait | the brief | present as "from the brief" |
| National review covered over 160 cases in 2023/24; universities are expected to strengthen information sharing between academic and non-academic teams | https://educationhub.blog.gov.uk/2025/05/supporting-students-in-crisis-how-were-supporting-students-with-their-mental-health-and-suicide-prevention/ | Department for Education blog; not "169" |
| Imperial College London: 16 departments, finance alone used 20 of 42 support inboxes | https://www.servicenow.com/uk/customers/imperial-college-london.html | service-management story, not mental health |
| Georgian College: up to 12 screens merged into one dashboard | https://www.servicenow.com/customers/georgian-college.html | an executive's statement; not mental health |
| Optional extra: about 1 in 4 students would not know where to go for support | Student Minds impact report 2022/23 (Feb 2023 survey, 1,000+ students) | verified in `docs/06`; not on the current deck |
| Optional extra: nearly half of US students repeated their story to several staff | Canyon GBS survey, 1,001 students | vendor-run, US, say so |
| Cambridge aims to offer an initial appointment within 10 working days | Cambridge sociology department page | "aims to"; optional |

The full log with exact quotes and verdicts is `docs/06-fact-check-log.md`. **Never say:** that Waypoint reduces wait times, that it has any measured result, that "ServiceNow already solves mental health", or any invented percentage.

---

## 10. Likely judge questions (short answers)

- **Is the consent real?** Yes in the prototype: the visibility rules live in a tested engine and drive every screen. In ServiceNow it would be server-side ACLs.
- **Is any of this AI?** No. The prototype has no AI. Summaries are templates the student can edit. In ServiceNow, Case Insights and Guided Decisions would help staff, and a human always decides.
- **What if the student withdraws consent after a referral?** Pending handover notes are withdrawn and cannot be accepted. A team that already read something cannot un-see it, and we say so.
- **Why not just use ServiceNow?** We would. Waypoint designs the experience, the consent model, the handover pattern and the metrics worth configuring.
- **How do you measure impact?** Baseline for one pair of teams over a term, then compare, plus a short student survey. The panel's numbers here are synthetic.
- **Is emergency sharing safe?** It needs a written reason, is time-limited and capped, is logged, and the student sees it. Emergency sharing in law is narrow, so a DPIA comes first.
- **No risk scoring?** Correct, by design. A human decides.

The 14-question set with owners is in `docs/03-pitch-script.md`.

---

## 11. Do and don't for the deck

**Do**
- Open on Maya, not on the technology.
- Say "synthetic data" in the first minute of the demo.
- Show the Consent live toggle (3 to 0): it is the moment judges remember.
- Keep one idea per slide, one speaker per slide.
- Label every borrowed number with its source.

**Don't**
- Use any statistic that is not in section 9.
- Call a student "in crisis".
- Claim ServiceNow customer results as Waypoint's results.
- Overload slides with text. The demo carries the story.
- Put names, real photos or real student data on slides.

---

## 12. Build tips for Adobe Express

1. Create a 16:9 presentation. Set the page background to cream `#F8F3E9`. Save the palette in a Brand Kit with the hex values in section 3.
2. Build slide 1 first, then duplicate it as the base for the rest (heading position, speaker tag top-right).
3. Use shapes with a 1.5 to 2 pt eucalyptus border and rounded corners for cards. Use `#FFFFFF` fill on cream.
4. Slides 7 and 13 use a full forest `#234B3C` background.
5. Insert screenshots, crop to content, add a thin eucalyptus border, and set alt text.
6. Put the speaker line from section 5 into the speaker notes of each slide, with the timing.
7. Export a PDF copy as a fallback. Keep the app open in a second window for the live demo.
8. Check every slide at full screen on a laptop: nothing smaller than 24 pt except source footers.

