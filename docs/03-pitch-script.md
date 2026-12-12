# 03 · Pitch script (10 minutes)

**Structure from the brief:** Problem → Solution → Prototype → Impact. One track, one user.

**One-line pitch:** *"Maya tells her story once. Every team that needs to help can see what she has agreed to share, and no more."*

## Speaker roles (4–7 people)

| Role | Owns | If the team is smaller |
|---|---|---|
| **A · Host** | Hook, close, timekeeping | Also takes F |
| **B · Problem lead** | Problem, Maya, coordinator | Also takes E |
| **C · Demo driver** | Hands on keyboard; says nothing except "now I will…" | Fixed |
| **D · Demo narrator** | Talks while C drives; consent story | Merge with B |
| **E · ServiceNow lead** | Sense → Decide → Act → Secure slide | Merge with F |
| **F · Impact and ethics lead** | Evidence, metrics, risk, Q&A lead | Merge with A |

With 4: A (host and F), B (problem and E), C (driver), D (narrator).

## Timed run of show

| Time | Beat | Who | Slide / screen | Say (summary) |
|---|---|---|---|---|
| 0:00–0:30 | Hook | A | Title | "Imagine telling the worst week of your term to four different teams." Introduce Maya, a synthetic first-year. |
| 0:30–2:00 | **Problem** | B | Slide 1: scenario | Brief scenario: 40% more referrals, 12 departments, 3-week wait. No owner, retold story, duplicate contact. The sector expects better information sharing between academic and non-academic teams. Primary user: the case coordinator. |
| 2:00–3:30 | **Solution** | E | Slide 2: Sense → Decide → Act → Secure | One shared case per student, lead plus contributing teams, one timeline. Student-controlled consent per department per field. Warm handover. The front-door check-in is only how a case opens. Name the ServiceNow concept for each box. |
| 3:30–7:30 | **Prototype** (live demo, 9 steps) | C drives, D narrates | Waypoint app | See the demo table below. |
| 7:30–9:00 | **Impact** | F | Slide 3: metrics and evidence | Leader panel measures. Evidence slide with caveats. "Our numbers are synthetic; here is how a pilot would measure." |
| 9:00–9:30 | Ethics and honesty | F | Slide 4: real / mocked / ServiceNow | What is working, what is mocked, what ServiceNow would deliver. Consent over necessity; no risk-scoring decides care. |
| 9:30–10:00 | Close | A | Title | "Maya told her story once." Ask: pilot with one team pair. |

## Demo (3:30–7:30): step by step

Steps match the in-app **Pitch guide** and the real UI labels.

| # | Time | C does (on screen) | D says |
|---|---|---|---|
| 1 | 3:30 | Student → Your care team. Maya's seeded check-in is already done. Show her single summary and the teams helping. | "Maya already told her story once. This is her single summary and the teams helping. Who sees it is her choice, per team, and we will show that live in a minute." |
| 2 | 4:00 | Staff → Queue → Maya. One case and one timeline across teams. The lead team is named. | "One case, one timeline across teams. The lead team is named." Point at the clinical note: "Visible to the authoring team only." |
| 3 | 4:30 | Same case, different view. Fields Maya has not shared with Academic Advising are locked. | "Same case, different view. Fields Maya did not share with Academic Advising are locked." |
| 4 | 5:00 | Go to Consent live. In the student column, expand 'Other teams' and leave Financial Aid OFF. As Claire, open 'Refer to another team'. Choose Financial Aid, type a short reason (it is required) and press Send. Read the kind 'Let's pause here' block, then press Cancel. Switch Financial Aid ON in the student column. Open 'Refer to another team' again, choose Financial Aid, type the reason again and press Send. On a phone, switch between the 'Maya (student)' and 'Staff view' tabs. | "Maya has money worries. With no consent the referral stops, kindly. Once she agrees, the note carries only what she shared." |
| 5 | 5:35 | Staff → Referrals. Daniel accepts the pending handover to Accessibility. It was seeded earlier, not the one you just sent. Maya does not repeat her story. | "The receiving team accepts or declines with a reason. Maya does not need to repeat her story." |
| 6 | 5:55 | Staff → Queue → Maya. Scroll to the 'Care team' panel inside the case. Read the overlap flag: two teams were about to contact her about one deadline. Click 'Let Academic lead'. This makes Priya the main contact, which step 7 shows. | "Residence and Academic were both about to contact her about the same deadline. The flag catches it, and the lead team can hand over. The flag then clears." |
| 7 | 6:20 | Student → Your care team. Maya sees who is involved, who has asked to see her information, and what each can see. | "Maya sees who is involved, who has asked to see her information, and what each can see." |
| 8 | 6:45 | Stay in Consent live as Priya. Expand nothing. In the student column, switch Academic Advising off. Read the Live effect bar. Her choice gates what staff see. It cannot un-see what a team already read. | "Her choice gates what staff see. It cannot un-see what a team already read, and we say so." |
| 9 | 7:10 | Staff → Insights. Multi-team cases, stories told once, accept rate, time to first contact, overdue tasks, duplicate flags. | "Multi-team cases, stories told once, accept rate, time to first contact, overdue tasks, duplicate flags." |
**Rehearsal rule:** run the demo twice before the pitch, then press **Reset demo data** (Demo tab) so you start from the seeded state.

## 90-second fallback demo (if the app misbehaves or time is short)

Use when the live demo fails, or when the slot is cut. C and D only.

| Time | Action | Say |
|---|---|---|
| 0:00–0:20 | Staff view: open Maya's shared case timeline. | "One case, one timeline, lead team named." |
| 0:20–0:45 | Switch role to Academic: consent-gated fields locked. | "Same case, different role, only what Maya agreed." |
| 0:45–1:10 | Referral with the handover note; Daniel accepts the pending Accessibility handover. | "Warm handover. She does not retell her story." |
| 1:10–1:30 | Student **Your care team** view, then leader panel. | "Maya sees who is involved. Leaders see stories told once (accepted handovers)." |

If the app will not load at all: use screenshots or a screen recording prepared in advance and say so plainly. The brief rewards a simple prototype explained well over a complex unfinished one.

## Anticipated judge Q&A

**1. Consent versus necessity: what if a student refuses to share but a team needs to know?**
Consent is the default and gates every field. Where there is a genuine safety need, a role can use the **emergency-access override**: a reason is mandatory, it is logged, and the student can see it in **Your care team**. We do not hide the override from Maya. In a real deployment the lawful basis, thresholds and who may use it are decided by the university's safeguarding and data protection leads, not by us.

**2. What is real and what is mocked?**
Real in the prototype: the consent gating logic, the shared case and timeline, the referral state machine, overlap detection, tasks and overdue flags, and the leader panel calculations, all running against synthetic data in the browser. Mocked: no login or authentication, no server, no real notifications or email, no integration with student, clinical or calendar systems, no emergency services link. See [04](04-servicenow-mapping.md) for the full table.

**3. Why not just use ServiceNow?**
We would. Waypoint is the design of the experience and the rules, not a rival platform. Each feature maps to a ServiceNow capability (CSM case in a workspace, Playbooks, Case Insights, flows in Workflow Studio, ACLs). What the prototype adds is the specific consent model, handover pattern and metrics worth configuring. Where we are unsure of exact product behaviour, the mapping doc marks it unverified.

**4. What if staff cannot respond to flags? Do flags create an obligation?**
Yes, and that is why flags are limited to a small set (duplicate outreach and overdue tasks), and tasks have owners. Showing a flag with no owner is worse than not showing it. The leader panel exposes overdue tasks so capacity problems are visible to managers, not hidden in individual inboxes. Alerting volume and staffing would be tuned in a pilot.

**5. Data protection and DPIA?**
A real deployment needs a DPIA before any live use, with a clear lawful basis per use, data minimisation (the handover note contains only consented fields), role-based access, retention rules, audit logging and a route for subject access requests. The prototype uses synthetic data only. We have designed for minimisation and transparency; we have not completed a DPIA, because there is no live data.

**6. How do you measure impact?**
Six measures on the leader panel: multi-team cases, stories told once (accepted referrals that passed a handover note; a count of handovers, not a measured reduction), referral accept rate, time to first contact, overdue tasks, duplicate-outreach flags. In a pilot, take a baseline from the pair of teams for a term, then compare. Add the student's own view in a short survey. The prototype's numbers are synthetic and are not claimed results.

**7. Bias: could this disadvantage some students?**
Waypoint does not score risk or decide who gets care. The front-door check-in only opens a case, and it uses transparent, rule-based triage that staff can inspect. Remaining risks: students who are less likely to consent or to complete a check-in could be less visible, and wording can be culturally narrow. A pilot should monitor access and wait times across groups, review the wording with student reps, and keep a human in every decision.

**8. Scalability?**
The prototype runs in a browser, so it does not scale and does not claim to. The design scales by being configuration: cases, roles, consent fields and tasks are standard CSM patterns. The main scaling challenge is organisational: agreeing which teams join and what each role may see.

**9. AI use?**
The prototype uses no generative AI; triage is rule-based and the handover note is built from consented fields. Where AI would help (case summaries, next-best-action suggestions), ServiceNow's AI features could provide it under AI governance, with a human reviewing anything before it reaches a student or a record. AI must never decide care or set a risk label.

**10. Won't a shared timeline make students feel watched?**
It might, which is why consent is per department and per field, clinical notes stay with their authors, the student can see her care team and any emergency access, and she can revoke at any time. Revoking stops further access and blocks unsent or pending handovers; it cannot un-see what a team has already read. Chilling effect is a design risk we test, not a solved problem.

**11. What if a team declines a referral?**
The decline needs a reason, which the referrer can see, and the case stays with its current lead team. The leader panel shows the accept rate so repeated declines become visible.

**12. Isn't this just a ticketing tool with extra steps?**
A ticket belongs to one team. A shared case belongs to the student, and each team sees their part through her consent. The innovative part is consent that actually changes the staff view, plus handover that carries the reason without carrying the whole record.

## Pitch tips

- Never label Maya "in crisis". Use "needs support" or her actual situation.
- Say "synthetic data" in the first minute of the demo.
- If asked something you cannot answer, say what you would test.
- Finish on Maya, not on technology.


