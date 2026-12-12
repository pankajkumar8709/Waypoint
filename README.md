# Waypoint · Maya tells her story once

A prototype for **ServiceNow Virtual Co-Innovation Day, Track 3: Joined-Up Case Management**. It connects support teams around one shared case per student, with the student in control of what each team sees. All data is synthetic.

> **Pitch:** *Maya tells her story once. Every team that needs to help can see what she has agreed to share, and no more.*

## Overview

In a mid-sized university with 40% more mental-health referrals, 12 departments giving fragmented support and a typical 3-week wait (the scenario from the brief), a student such as Maya retells her story to each team, nobody owns the case, and teams contact her twice. Waypoint gives each student **one shared case** with a lead team and contributing teams, one timeline, student-controlled consent per department and field, and a warm handover between teams. The primary user is the **case coordinator**; the secondary user is Maya, a first-year student.

## Features

- **Shared case per student:** a lead team plus contributing teams.
- **One shared timeline** across teams, with shared and restricted events (for example, clinical notes visible to the authoring team only).
- **Student-controlled consent** per department, per field (summary, topics, bookings, check-ins), which gates what each staff role sees.
- **Warm handover referral:** the referrer writes a reason, consent is checked, a consent-minimised handover note is generated, the receiving team accepts or declines with a reason, and the student is told she need not repeat her story.
- **Staff role switcher** to see each team's view.
- **Emergency-access override** with a mandatory reason that the student can see.
- **Overlap and duplicate-outreach detection.**
- **Tasks** with owners and overdue flags.
- **Case closure** with an outcome and follow-up.
- **Student "Your care team" view.**
- **Leader panel:** multi-team cases, stories told once, referral accept rate, time to first contact, overdue tasks, duplicate outreach flags.
- **Front-door check-in and triage:** how a case opens. Rule-based, not a diagnosis, no "in crisis" labels.

## Honest scope

| Real in the prototype | Mocked or not present |
|---|---|
| Consent gating of the staff view, shared case and timeline, referral flow, overlap detection (flags clear after a lead handover), tasks, leader panel calculations, rule-based triage. Revoking consent hides unsent or pending handover notes and blocks acceptance. | No backend, no real sign-in (the role switcher is a demo device), no email or notifications, no integration with student or clinical systems, placeholder helplines. Revocation cannot un-see what a team already read; it only stops further access. 'Stories told once' counts accepted referrals that passed a handover note. It is a count of handovers, not a measured reduction in retelling. State lives in browser local storage. No generative AI. |

Everything runs on synthetic data. The full "Working / Mocked / Would be ServiceNow" table is in [docs/04](docs/04-servicenow-mapping.md).

## Documents

| Doc | Contents |
|---|---|
| [docs/01-problem-statement.md](docs/01-problem-statement.md) | User, problem, why it matters, how we would know it is fixed |
| [docs/02-user-journey.md](docs/02-user-journey.md) | Maya's and the coordinator's before/after journeys |
| [docs/03-pitch-script.md](docs/03-pitch-script.md) | Timed 10-minute script, 90-second fallback, judge Q&A |
| [docs/04-servicenow-mapping.md](docs/04-servicenow-mapping.md) | Feature-to-ServiceNow mapping and honesty table |
| [docs/05-impact-and-evidence.md](docs/05-impact-and-evidence.md) | Sourced evidence, metrics, ethics and risk |

## Running Locally

```bash
npm install
npm run dev
```

Run unit tests (triage scoring, calendar cross-check, backfill matching, bridge escalation, wait-time model):

```bash
npm test
```

Run TypeScript check & production build:

```bash
npm run build
```

## 3-Minute Demo Script: "Maya tells her story once"

These steps match the in-app **Pitch guide** (the small "Pitch guide" button at the bottom right; it opens a compact bar docked at the bottom with the current step, Back, Go, Next and an All steps list) and the real labels in the UI. Press **Demo → Reset demo data** first.

1. **Maya's story is already told.** Student → Your care team. Maya's seeded check-in is already done. Show her single summary and the teams helping. Do not retake the check-in as Maya: that rewrites her case.
2. **Claire (Senior Counsellor) opens Maya: one shared timeline.** Staff → Queue → Maya. One case and one timeline across teams. The lead team is named.
3. **Priya (Academic Adviser) sees the same case through consent.** Same case, different view. Fields Maya has not shared with Academic Advising are locked.
4. **Claire refers Maya to Financial Aid, first with sharing off.** Go to Consent live. In the student column, expand 'Other teams' and leave Financial Aid OFF. As Claire, open 'Refer to another team'. Choose Financial Aid, type a short reason (it is required) and press Send. Read the kind 'Let's pause here' block, then press Cancel. Switch Financial Aid ON in the student column. Open 'Refer to another team' again, choose Financial Aid, type the reason again and press Send. On a phone, switch between the 'Maya (student)' and 'Staff view' tabs.
5. **Daniel (Accessibility Adviser) accepts the pending handover.** Staff → Referrals. Daniel accepts the pending handover to Accessibility. It was seeded earlier, not the one you just sent. Maya does not repeat her story.
6. **Claire sees the overlap flag and lets Academic Advising lead.** Staff → Queue → Maya. Scroll to the 'Care team' panel inside the case. Read the overlap flag: two teams were about to contact her about one deadline. Click 'Let Academic lead'. This makes Priya the main contact, which step 7 shows.
7. **Maya's 'Your care team' view.** Student → Your care team. Maya sees who is involved, who has asked to see her information, and what each can see.
8. **Revoke consent in Consent live and watch the staff view lock.** Stay in Consent live as Priya. Expand nothing. In the student column, switch Academic Advising off. Read the Live effect bar. Her choice gates what staff see. It cannot un-see what a team already read.
9. **Leader Insights panel.** Staff → Insights. Multi-team cases, stories told once, accept rate, time to first contact, overdue tasks, duplicate flags.

Full timed pitch with a 90-second fallback: [docs/03-pitch-script.md](docs/03-pitch-script.md).

