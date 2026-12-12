# Waypoint · Maya tells her story once

A design prototype for **ServiceNow Virtual Co-Innovation Day, Track 3: Joined-Up Case Management**. Team: **[Team name]**.

Waypoint puts every team that supports a student around **one shared case**. The case has a lead team, contributing teams and a single timeline. The student, not the system, decides which team can see which part of her story, and a referral between teams carries a short, consent-minimised handover note so she does not have to retell it. All data is synthetic, there is no backend and there is no AI.

> **Pitch:** *Maya tells her story once. Every team that needs to help can see what she has agreed to share, and no more.*

The scenario figures (40% more mental-health referrals, 12 departments, a typical 3-week wait) come from the Track 3 brief. They are the scenario, not our research. The primary user is the **case coordinator**. The secondary user is **Maya**, a first-year student.

## Screenshots

All images are of the real app, 1440 px wide, synthetic data. They live in [docs/slides/img](docs/slides/img).

| Screenshot | What it shows |
|---|---|
| ![Maya's Your care team view](docs/slides/img/a-care-team.png) | **Your care team** (student view): main contact, who is helping, what happens next |
| ![Maya's Passport](docs/slides/img/b-passport.png) | **Passport**: consent per team and per field |
| ![Claire's view of Maya's case](docs/slides/img/c-claire-case.png) | Staff case as Claire (lead): consent lens, care team, tasks |
| ![The shared timeline](docs/slides/img/c2-timeline.png) | **One timeline, every team**, with shared and private events |
| ![Priya's view of Maya's case](docs/slides/img/d-priya-case.png) | The same case as Priya (Academic Advising): locked fields with reasons |
| ![Referral dialog](docs/slides/img/e-referral-dialog.png) | **Refer Maya to another team**, with the warm handover note |
| ![Consent live before](docs/slides/img/f1-consent-live-before.png) | **Consent live**, before: Priya can see 3 of 4 fields |
| ![Consent live after](docs/slides/img/f2-consent-live-after.png) | **Consent live**, after Maya switches Academic Advising off: 0 of 4 |
| ![Insights](docs/slides/img/g-insights.png) | **Insights**: the leader panel |
| ![Referral inbox](docs/slides/img/h-referral-inbox.png) | **Referrals**: accept or decline with a reason |

## Features

### Student

- **Check-in** (about two minutes) in plain language: topics, mood, sleep, coping, how long it has lasted, what kind of help she would like, and a gentle safety question. A visible **"Not a diagnosis"** notice sits at the start.
- **Four triage outcomes**, from transparent rules: Light Support (mild), Guided Support (moderate), Priority Support (severe) and Immediate Care (safety). Each suggests a team and a channel, with the reason in plain words.
- **Safety path** for the safety outcome: a calm card with helplines that are clearly marked placeholders, a duty alert for staff, and a link to breathing and grounding.
- **Self-help** studio: paced breathing (4 seconds in, 6 out, 2 minutes), 5-4-3-2-1 grounding, and progressive muscle relaxation.
- **My care**: suggested or booked appointment (confirm, see other times, reschedule, cancel), optional check-in reminder, retake check-in, and a "How are you today?" bridge check-in while she waits (Feeling okay, Still struggling, Getting harder, Need urgent help). "Getting harder" raises priority and alerts staff.
- **Your care team**: her main contact, what happens next, the teams helping, who has asked to see her information, and a student-readable timeline. Private professional notes are never shown to other teams.
- **Passport**: a summary in her own words (built from plain templates and editable), consent switched per team and per field (Summary, Topics, Bookings, Check-ins), and a live **"what each team can see"** matrix computed by the same engine staff use.
- **Who has seen what**: every time a team opens her information it is listed, with a "New" marker. Emergency access shows as its own entry with the reason.
- **Messages**: system messages, bridge check-ins, and **backfill offers** ("An earlier time has opened up", accept or decline).

### Staff

- **Role switcher** ("Working as"): eight demo staff across seven teams, grouped by team.
- **Queue**: master-detail list with search, urgency and team filters, sort by urgency or wait, "My team's cases" and "All cases", care-team chips, an **Overlap** warning chip, and a Closed section. A team that is not on a case sees only initials and "Your team is not on this case".
- **Case workspace**: header (care team avatars, lead, handover count), then:
  - **Consent lens**: "What Maya has shared with you", with the fields open to you, locked fields hatched and a plain-language reason for each. Viewing is logged automatically.
  - **One timeline, every team**: shared and private events (private events show "Private to" the authoring team), filters by team and "Referrals & handovers", oldest-first toggle, and a composer to **Add a note** (shared, private to your team, visible to the student or not) or **Log contact**.
  - **Care team** panel: lead and contributing teams with status, next steps with due dates, overlap and duplicate-outreach flags, pending referrals with the handover note, and, for the lead team, **Let [team] lead** buttons (for example **Let Academic lead**) on a duplicate-outreach flag.
  - **Refer to another team**: reason required, a chosen basis (student agreed, necessary, emergency), the warm handover note previewed before sending, and a kind "Let's pause here" block when sharing is off.
  - **Referrals** inbox: referrals received and sent, the basis, the note, **Accept** or **Decline** with a required reason, and withdrawn referrals marked as such.
  - **Tasks** with owners and due dates, overdue highlighting, and **Done**.
  - **Case actions**: **Close case** with an outcome, reason and optional follow-up date, **Reopen case**, **Transfer lead** (lead team only), and **Request emergency access**.
  - **Emergency access**: a written reason (at least 10 characters), 4 hours, at most two grants per person per case per day, logged, and visible to the student. Private notes stay private.
  - **Advanced overrides** (lead team, or someone holding emergency access): change the urgency tier or move an appointment, with a required reason, written to the **Audit trail**.
- **Duty alerts** with **Open case**, **Record contact** (outcome and note required) and **Acknowledge**. Only the lead team and duty teams see the student's name and message.
- **Calendars**: counsellor weekly calendars with reserved emergency slots.
- **How We Decide**: the triage weights, tier thresholds, safety override and stepped-care routing map, read-only.

### Leader

- **Insights** ("Impact: is the joined-up case working?"): multi-team cases, handovers that passed a note, referral accept rate, average hours to first contact, overdue tasks, duplicate outreach flags, and cases with a named lead. Also: where support is fragmenting, load by team, and a referral funnel (sent, accepted, declined, pending, withdrawn). Every figure is calculated from the demo data.

### Demo tools

- **Consent live**: a split screen with Maya's Passport on one side and a staff view on the other. A **Live effect** bar says what the chosen staff member can read ("Priya (Academic Advising) can see 3 of 4 fields") and shows a change chip such as **3 → 0**. Quick buttons switch between Claire, Priya, Daniel and Hannah. On a phone it becomes two tabs.
- **Demo** tab: **Reset demo data** with a **Yes, reset** confirmation, a student selector, **Open Consent live** and **Open as Maya** buttons.
- **Personas** (mild, moderate, severe, safety flag) load into a separate synthetic demo student, so Maya's seeded case is not changed.
- **Simulated clock**: advance one day or one week. Triggers reminders, bridge check-ins and overdue markers.
- **Smart slot backfill**: cancel a slot and it is offered to the highest-priority waiting student with a one-tap accept.
- **Bridge escalation**: simulate a "Getting harder" check-in.
- **What-if wait-time model**, clearly labelled illustrative: invented parameters, not a prediction and not a result.

## Privacy and safety by design

- **Opt-in by default.** For new check-ins every team starts switched off. Maya's seeded case has three teams switched on and Financial Aid declined, to tell the story.
- **Minimum necessary.** A field is open only if the team is on the case, the student has switched that team on, and that field is shared. Teams with nothing open see a neutral line, not a name, a tier or other teams' next steps.
- **Restricted notes.** Private notes are visible only to the authoring team, even under emergency access.
- **Withdrawal, and its honest limits.** Switching a team off locks its fields at once. A pending referral to that team is withdrawn and its note can no longer be read. A team already on the case stays on it with fields locked. It **cannot un-see** what it has already read.
- **Emergency access is a separate path** from consent: reason required, time-limited, logged, told to the student.
- **No risk score decides care.** Triage suggests a tier and a team from inspectable rules. A person can override it with a written reason.
- **Synthetic data only.** No AI and no network calls. State is kept in the browser's `localStorage`. Helplines are placeholders.
- **A real deployment** would need a data protection impact assessment first. See [docs/05](docs/05-impact-and-evidence.md).

## Accessibility

Built with WCAG in mind: a dark-on-light palette with text pairs chosen for contrast, 44 px touch targets, full keyboard use (tab lists and the role switcher use arrow keys, dialogs trap focus and return it), visible focus outlines, `aria-live` regions for changes such as the Live effect bar, switches with `role="switch"` and text as well as position, status shown in words as well as colour, and `prefers-reduced-motion` respected. Automated axe checks are not part of `npm test`, and we do not claim a formal accessibility audit.

## Engineering

**Stack:** React 18, TypeScript, Vite, Tailwind CSS, lucide-react icons, Vitest. No backend.

**Design:** the rules live in a pure `engine/`, the state and actions live in `store/`, and components only render. The consent view a staff member sees and the "what each team can see" matrix both call the same `getStaffCaseView` function, so the screen cannot disagree with the rule.

```
src/
  App.tsx, main.tsx, index.css
  components/
    common/    top navigation, urgency badge, illustrations
    student/   check-in quiz, home, Your care team, Passport, self-help studio, messages, safety card
    staff/     staff shell, queue, case workspace (header, consent lens, timeline, care team,
               referral dialog, referral inbox, tasks, actions), insights, calendars, triage rules
    demo/      Consent live split screen, demo controls, wait-time model
  config/      triage rules and quiz questions
  data/        synthetic seed data (students, staff, referrals, tasks)
  engine/      pure logic: triage, care team (access, overlaps, handover note, leader metrics),
               scheduler (calendar cross-check, backfill, bridge escalation), wait-time simulator
  store/       state, actions (referrals, consent, emergency access, closure, lead transfer), React provider
  types/       shared types
docs/          problem, journey, pitch script, ServiceNow mapping, evidence, fact-check log, slides
```

**Tests:** 125 tests in 5 files (`src/engine/__tests__` and `src/store/__tests__`): consent gating, redaction, handover notes, overlap detection, leader metrics, referral and consent flows, closure, emergency access, triage, calendar cross-check, backfill and the wait-time model.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest
npm run build      # TypeScript check and production build
npm run preview    # serve the production build
```

## Honest scope

| Capability | Working in the prototype | Mocked or simplified | Would be ServiceNow |
|---|---|---|---|
| Shared case, lead and contributing teams | Yes | Teams are fixed seed data | CSM case in a workspace |
| One timeline, shared and private events | Yes | Events are seeded or created in the session | Case activity stream with restricted visibility |
| Consent gates what each team sees | Yes | Enforced in the browser, not on a server. No real sign-in | ACLs and role restrictions, server-side (mapping is our design, to confirm with an architect) |
| Warm handover referral | Yes: reason, consent check, generated note, accept or decline | No delivery to a real inbox. Revoking cannot un-see what was read | Flows (Workflow Studio), case tasks, notifications |
| Emergency access | Yes: reason, 4 hours, student sees it | No alert or escalation | Elevated access with audit (would be designed) |
| Overlap and duplicate-outreach flags | Yes, rule-based. Clear after a lead handover | Seeded contact data | Flow or rules over live outreach data |
| Tasks, owners, overdue | Yes | Time is simulated | Case tasks with SLAs |
| Student "Your care team" | Yes | Not a real portal | Portal and a playbook on the portal |
| Leader panel | Yes, computed from synthetic data | "Handovers that passed a note" is a count of handovers, not a measured drop in retelling | Dashboards and reports |
| Front-door check-in and triage | Yes, rule-based, safety path | Placeholder helplines, not clinically validated | Virtual Agent, Knowledge |
| AI summaries | Not present | n/a | Case Insights through ServiceNow Otto (which is replacing the Now Assist name), with AI governance |
| Live data from other systems | Not present | Seed data only | Workflow Data Fabric |
| Storage | Browser `localStorage` | No backend, no real students | Platform database, retention, DPIA |

Details and the status of each ServiceNow claim: [docs/04](docs/04-servicenow-mapping.md).

## Demo in 2 minutes

Press **Demo**, then **Reset demo data**, then **Yes, reset**. You start on **Student** as Maya, with Claire as the staff member.

1. **Student → Your care team.** One plan, one named contact.
2. **Staff → Queue → Maya Lin.** One timeline. **What Maya has shared with you** shows 3 of 4 fields.
3. **Working as → Priya Nair.** Same case. **Check-ins** is locked, with a reason.
4. **Consent live.** On the **Academic Advising** card switch **Sharing** off. The **Live effect** bar goes 3 → 0 and Priya's view locks.
5. **Claire Counselling** button, then **Refer to another team**, **Financial Aid & Bursaries**: "Let's pause here". Switch Financial Aid on under **Other teams** and send. The handover note appears.
6. **Staff → Working as Daniel Okafor → Referrals → Accept.**
7. **Working as Claire → Queue → Maya Lin → Care team → Let Academic lead.** The overlap flag clears.
8. **Insights.** Duplicate outreach flags falls from 1 to 0.

The word-for-word version with timings, the click path with fallbacks and the judge Q&A is in [docs/03-pitch-script.md](docs/03-pitch-script.md).

## Documents

| Doc | Contents |
|---|---|
| [docs/01-problem-statement.md](docs/01-problem-statement.md) | User, problem, why it matters, how we would know it is fixed |
| [docs/02-user-journey.md](docs/02-user-journey.md) | Maya's and the coordinator's before and after journeys |
| [docs/03-pitch-script.md](docs/03-pitch-script.md) | 10-minute script for five speakers, demo click path, cut points, 90-second fallback, 14 judge questions |
| [docs/04-servicenow-mapping.md](docs/04-servicenow-mapping.md) | Feature-to-ServiceNow mapping, verification status, honesty table |
| [docs/05-impact-and-evidence.md](docs/05-impact-and-evidence.md) | Sourced evidence, metrics, ethics and UK data protection context |
| [docs/06-fact-check-log.md](docs/06-fact-check-log.md) | Every external claim with its source, exact quote and verdict |
| [docs/slides/README.md](docs/slides/README.md) | The 13-slide deck: who presents what, switching to the app, rebuilding |

## Team and track

- **Team:** [Team name]
- **Track:** 3, Joined-Up Case Management
- **Event:** ServiceNow Virtual Co-Innovation Day
