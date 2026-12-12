# Changes on branch `pchange`

Everything done after the initial development commit, for team review.

- **Baseline:** commit `6fedf07` "first-commit-initial-dev" (the original prototype: triage front door, self-help, staff queue, slot backfill, wait-time model, 11 unit tests). The commit before it, `aec8ea1`, only added a README.
- **Branch work:**
  - `ede8451` Track 3: joined-up case management (shared case, consent-gated views, warm handover)
  - `36cef28` Prepare for presentation: remove in-app pitch guide, 5-speaker 10-minute pitch, full README
  - Uncommitted at the time of writing: `docs/07-adobe-express-brief.md`, this file, and a one-line README edit (the "Team: [Team name]" text was removed from the first paragraph).
- **Size against the baseline:** 64 files changed, about 13,000 lines added and 2,400 removed. 44 files are new, 20 are modified, none are deleted (the in-app pitch guide was added in `ede8451` and removed in `36cef28`, so it nets to zero).
- **Result:** `tsc -b`, `vite build` and 125 tests pass (up from 11).

---

## 1. What changed in one paragraph

The prototype was a front door plus a scheduling optimiser. It is now a **joined-up case management** product for Track 3: one shared case per student with a lead team and contributing teams, one timeline, and student-controlled consent per team and per field that is enforced by an engine, not just shown. Staff get a role switcher, a case workspace, referrals with warm handover notes, overlap detection, tasks, closure and emergency access. Students get a "Your care team" view and a live view of what each team can see. Leaders get an Insights panel. Demo-breaking bugs in the original store were fixed.

---

## 2. Data model: `src/types/waypoint.ts` (modified, +154 lines)

Additions only. Existing types are unchanged.

- `StudentCase` gains `involvements`, `timeline`, `emergencyAccess` and optional `closure`.
- New types: `CaseInvolvement` (team, role lead or contributing, status, staff name, next action and due), `TimelineEvent` (kind, shared or restricted, student-visible, optional passport `field`), `Referral` (reason, handover note, consent basis, status including `withdrawn`), `CaseTask`, `EmergencyAccessGrant`, `CaseClosure`, `StaffUser`, `OverlapFlag`, `StaffCaseView`, `LeaderMetrics`.
- Optional `declinedBy` on an involvement distinguishes "the team declined" from "the student declined".

## 3. Engine: `src/engine/careTeam.ts` (new)

Pure functions, no React, no `Date.now()`:
- `getStaffCaseView`: which fields a staff member may see. Access needs the team to be involved **and** the student to have enabled consent for that team **and** the field to be in the shared list. Emergency grants open fields (but not other teams' private notes). Field-tagged timeline events are hidden from teams without that field.
- `getStudentTimeline`: the student's version of the timeline. Private notes appear only as one generic line per team.
- `buildHandoverNote`: built only from fields the receiving team may see; first name only; closing line depends on the consent basis.
- `canReadHandoverNote`, `detectOverlaps` (duplicate outreach, no lead, overdue next step, cleared by a lead handover), `computeLeaderMetrics` (closed cases excluded), `leadConsentWithdrawn`, `isTaskOverdue`.

## 4. Seed data: `src/data/seedData.ts` (modified, +781 lines)

- **Maya Lin** is now the hero case: 12-event timeline, Counselling leads, Academic active, Accessibility invited (pending referral), Residence active with no consent, Financial declined. Confirmed summary, she/her.
- **Elena** (clean warm handover), **Tessa**, **Omar**, **Noah** (overdue next step) enriched. New closed case **Sam Okoye** with follow-up.
- New exports: 8 staff users, seeded referrals and tasks, `SEED_VERSION`.
- All content is synthetic.

## 5. Store: rewritten and split (`src/store/`)

`useWaypointStore.tsx` shrank from about 1,500 lines to the provider and context only. Logic moved to new modules:
- `actions.ts` (new, about 2,000 lines): pure actions.
- `state.ts` (new): state shape, fresh state, validated loading from localStorage.
- `helpers.ts` (new): collision-safe IDs, date helpers, slot helpers.

**New actions:** `createReferral`, `respondToReferral`, `addTimelineNote`, `logOutreach`, `addTask`, `completeTask`, `setInvolvementNextAction`, `requestEmergencyAccess` (reason of 10+ characters, 4 simulated hours, capped at 2 per staff member per case per day, logged in the student's access log), `closeCase`, `reopenCase`, `transferLead`, `staffRecordSafetyContact`, `setActiveStaffId`, `canViewAudit`.

**Bugs fixed in the original store:**
1. Re-running a check-in left the old booked slot orphaned in the calendar.
2. Loading a demo persona overwrote Maya's record. Personas now load into a separate "(demo)" student.
3. Accepting a slot offer could double-book. It now checks availability, expires after 24 simulated hours and cascades once to the next student.
4. State updates had side effects inside React updaters (unreliable under StrictMode). Results are now computed outside updaters.
5. IDs built from `Date.now()` could collide.
6. "+1 week" label was wrong for any number of days, and every booked student was messaged on every jump.
7. A staff override to "safety" raised no alert, and an override could make a team the lead without any referral.
8. The safety alert could be acknowledged without recording whether the student was reached.
9. A check-in retake silently rewrote Maya's shared summary, urgency and teams. Retakes now keep a shared summary, never lower urgency, never reactivate a declined team, and a safety answer always escalates.
10. Consent was pre-ticked and wiped by a re-submission. It now starts off and is preserved.
11. Saved state from an older build could break the app. The storage key now includes the seed version, and loading validates shape and falls back silently to fresh data.

**Authorization added:** overrides and the audit trail are limited to the lead team (or a live emergency grant). Acknowledging alerts is limited to the lead or duty teams. Closing a case withdraws pending referrals and closes open tasks. Revoking consent withdraws pending referrals that relied on it.

## 6. Staff UI: `src/components/staff/`

**Rewritten:** `StaffShell` (workspace layout, accessible tabs, queue master-detail, referrals tab, insights tab, duty alerts with contact recording), `SharedCaseDetail` (the case workspace).

**New:** `RoleSwitcher`, `CaseRow`, `CaseHeader`, `ConsentLens` (open fields show content, locked fields show hatched blocks with a kind reason, a banner "N of 4 fields"), `CaseTimeline` (one feed, filters, composer, shared or private entries), `CareTeamPanel` (involvements, overlap callouts, "Let X lead"), `ReferralDialog` (consent basis, live handover note), `ReferralInbox` (accept, decline with reason), `TaskPanel`, `CaseActions` (close, reopen, transfer lead, emergency access, advanced overrides, audit trail), `ImpactPanel` (seven measures from state), `caseShared` (shared styles, modal).

**Modified:** `StaffCalendarView` (student names hidden without access), `TriageRuleViewer` (the "clinician sign-off" toggle replaced by a read-only "Not clinically reviewed (prototype)").

**Minimum-necessary views:** queue rows, duty alerts, calendar, Insights, header, care-team panel, tasks, timeline and referral events all hide detail from a team that has no consented field.

## 7. Student UI: `src/components/student/`

**New:** `CareTeamView` ("Your care team": main contact, what happens next, each team's status, a student-friendly timeline, who has asked to see information), `ConsentPreview` (live matrix of what each team can see, computed with the same engine), `studentFormat.ts` (UK date helpers, safe second-person rewriting).

**Modified:** `TellItOncePassport` (accessible switches with visible state, grouped teams, humanised access log, emergency entries marked), `CheckInQuiz` (share box no longer pre-ticked, progress-bar label), `StudentHome` and `StudentShell` (care-team entry point), `MessagesPanel`, `SelfHelpStudio` (text size), `SafetyPathCard` (the US numbers are replaced by fake masked placeholders such as 0800 123 4XX; 999 is kept for emergency services).

## 8. Demo and common UI

- **New `SplitStage` ("Consent live"):** student and staff side by side. A "Live effect" bar states what the selected staff member can see ("can see 3 of 4 fields", chip 3 to 0) and announces changes. Two-tab layout on mobile.
- **Modified:** `App.tsx` (new role view), `TopNav` (tagline "One shared case. Tell it once.", Consent live entry), `DemoControlsView` (story controls first, reset now asks to confirm, feedback messages), `WaitTimeSimulator` (labelled "illustrative model with invented parameters"), `index.css` (focus, hatch pattern, print rule).
- **Pitch guide:** added in `ede8451`, removed in `36cef28`. The presenters now use the script in `docs/03`.

## 9. Accessibility and honesty fixes

- Text 12 px or larger throughout; no colour-only meaning; focus never removed; live regions kept short; reduced-motion respected.
- Role switcher, tabs, dialogs: keyboard support, focus trap and return.
- Removed or corrected: invented clinical sign-off, US helplines, pre-ticked consent, "stories told once" overclaims (now "handovers that passed a note"), invented simulator headline.

## 10. Tests (11 up to 125, 5 files)

- `src/engine/__tests__/careTeam.test.ts` (new, 63): consent gating, restricted notes, emergency expiry, handover minimisation, overlaps, metrics, seed integrity.
- `src/store/__tests__/store.test.ts`, `fixes.test.ts`, `retake.test.ts` (new, 16, 30 and 6): the actions and every bug fix above.
- `src/engine/__tests__/waypoint.test.ts`: the original 10 engine tests, unchanged.

## 11. Documentation and deck (new)

- `docs/01-problem-statement.md`, `02-user-journey.md`, `03-pitch-script.md` (five speakers, 10 minutes, word-for-word, click paths, cut points, 14 judge questions), `04-servicenow-mapping.md`, `05-impact-and-evidence.md`, `06-fact-check-log.md` (28 claims with sources and verdicts), `07-adobe-express-brief.md` (uncommitted).
- `docs/slides/`: `Waypoint-pitch.pptx` and PDF (13 slides, speaker notes and tags), `build_deck.py`, 10 screenshots in `img/`, a presenter README.
- `README.md` rewritten around Track 3 with a full feature list and an honest real-versus-mocked table.

---

## 12. Behaviour changes a reviewer should know about

1. Old saved browser state is discarded (new storage key). Press Demo, Reset demo data before rehearsing.
2. Consent now starts off for new check-ins and is never wiped by a retake.
3. Demo personas load into a separate "(demo)" student, so Maya is never altered.
4. Overrides, audit trail and alert acknowledgement are role-limited.
5. A team with no consented field sees a limited view everywhere (queue, header, calendar, Insights, care-team panel, timeline).
6. The wait-time model remains but is secondary and labelled illustrative.

## 13. Known limits and open items

- Prototype only: no backend or sign-in, browser storage, synthetic data, no AI.
- Revoking consent stops further access but cannot un-see what a team already read.
- The 2-per-day emergency cap cannot be reached from the demo clock.
- Not verified against ServiceNow: field-level ACLs for consent, and a Virtual Agent check-in opening a case. Say "would be".
- No screen-reader testing and no formal accessibility audit. Chromium only.
- Placeholders to fill: `[Team name]`, speaker names, and the fake masked helpline numbers in the safety card (replace with your institution's verified contacts before real use).

## 14. Suggested review order

1. `src/engine/careTeam.ts` and its tests (the consent rules).
2. `src/store/actions.ts` and `state.ts` (authorization, referral state machine, persistence).
3. `src/components/staff/ConsentLens.tsx`, `CaseRow.tsx`, `CareTeamPanel.tsx` (are the views really minimum-necessary?).
4. `src/components/demo/SplitStage.tsx` (the live demo moment).
5. `docs/03-pitch-script.md` and the deck against `docs/06-fact-check-log.md`.

**To reproduce:** `npm install`, `npm test`, `npm run build`, `npm run dev`.


