# 03 · Waypoint pitch script (10 minutes, five speakers)

**Track 3, Joined-Up Case Management. ServiceNow Co-Innovation Day.**

**One-line pitch:** *Maya tells her story once. Every team that needs to help can see what she has agreed to share, and no more.*

**Closing line:** *No student should have to tell their story twice.*

How to read this page: spoken words are in quote blocks (`>`), word for word. Actions are marked **[CLICK]** with the exact label on screen and what you should see. Words in square brackets, such as `[Team name]` and `[Name 2]`, are placeholders to fill in before the day.

Facts on this page come only from [05](05-impact-and-evidence.md) and the "Safe to say on stage" list in [06](06-fact-check-log.md). The three headline numbers (40%, 12 departments, 3 weeks) are **from the brief**, not our research. ServiceNow mappings that are not verified are said as "would be".

---

## 1. Speaker plan

The slot is 10:00. We plan **9:30 of talking plus a 30-second buffer**, because slots run back to back.

| Speaker | Time | Slides | Goal | Judging criterion they carry (main, then support) |
|---|---|---|---|---|
| **1** | 0:00 to 2:00 | 1 to 4 | Hook. Make the judge feel Maya's four retellings, then show the problem is real, using the brief's numbers and vetted sources only. | **Problem understanding.** Supports Presentation. |
| **2** | 2:00 to 3:00 | 5 to 6 | One shared case, four principles, the journey from check-in to closed. | **Innovation** (shared case owned by the student, not a ticket). |
| **3** | 3:00 to 5:00 | 7, then live app | Demo part 1: Maya's "Your care team", Claire's shared case, Priya's locked fields, then the wow moment in Consent live (3 to 0). | **User experience**, with Innovation. |
| **4** | 5:00 to 7:00 | live app, then back to the deck | Demo part 2: kind block on a referral, warm handover, Daniel accepts, overlap flag cleared by a lead handover, Insights. | **Technical execution** (the rules working), with UX. |
| **5** | 7:00 to 9:30 | 10 to 13 | ServiceNow mapping, honest scope, impact and ethics, the close. Leads questions. | **Technical execution** (ServiceNow fit, honesty) and **Presentation** (the close). |
| Buffer | 9:30 to 10:00 | 13 | Questions or overrun. Never plan to use it. | |

**Timekeeper:** Speaker 2 holds the phone clock after their slot and gives silent signals: two fingers at 4:30 ("Speaker 3, wrap up"), a flat hand at 6:30 ("Speaker 4, wrap up"), a tap on the wrist at 9:00 ("Speaker 5, close"). This is our suggestion; change it if you prefer.

**Who answers what in Q&A:** see section 8. Speaker 5 leads questions and passes demo questions to Speaker 3 or 4.

---

## 2. Pre-demo checklist (before the call)

- [ ] `npm run dev`, then open `http://localhost:5173`.
- [ ] Top bar **Demo** tab, then **Reset demo data**, then confirm **Yes, reset**. You should see "Demo data is back to its starting state."
- [ ] After reset the app opens on **Student**, tab **My care**, acting as Claire Bennett (Senior Counsellor) with Maya Lin as the student. Leave it there.
- [ ] Browser zoom at **100%**. Window at **1440 × 900**, or full screen.
- [ ] Second browser tab open on the PDF backup slides (`docs/slides/Waypoint-pitch.pdf`), set to **slide 7**. The deck itself is open on slide 1 in a separate window.
- [ ] Alt+Tab order tested: deck first, app second. Everyone knows who switches (Speaker 3 to the app, Speaker 4 back to the deck).
- [ ] Notifications muted on every machine. Other tabs and chat apps closed.
- [ ] `[Team name]` replaced on slides 1 and 13, and in the first sentence of Speaker 1's script.
- [ ] Each speaker has their own block of this page open and has run their section twice against a stopwatch.
- [ ] Do **not** retake the check-in as Maya in the demo. It rewrites her case.

---

## 3. Full script, word for word

Targets are about 130 words a minute. Each block shows its spoken word count and the time it should take. Clicks add time, so demo blocks have fewer words per minute than slide blocks.

### Speaker 1 · 0:00 to 2:00 · Hook and problem (slides 1 to 4)

**Slide 1, 0:00 to 0:20**

> Hello. Imagine telling the worst week of your term to four different teams. We are [Team name], a team of five, and this is Waypoint, our answer to Track 3. The idea is three words: tell it once.

**[CLICK]** Advance to slide 2.

**Slide 2, 0:20 to 0:45**

> Meet Maya. She is a first-year design student, and she is synthetic. She is overwhelmed by a studio deadline and sleeping badly. She needs counselling, her academic department, accessibility support and advice on money. Four teams. She tells the story four times, and nobody owns her case.

**[CLICK]** Advance to slide 3.

**Slide 3, 0:45 to 1:25**

> The brief sets the scenario. A mid-sized university. Mental-health referrals up 40 per cent. Support split across 12 departments. A typical wait of three weeks for a first appointment. Those numbers come from the brief. They are the scenario, not our research.
>
> In that world Maya retells her story, coordinators chase inboxes, and two teams can contact her in the same week. Handovers are an email and a hope. Our main user is the case coordinator. Our student is Maya.

**[CLICK]** Advance to slide 4.

**Slide 4, 1:25 to 1:57**

> This is not only our problem. After the national review of student suicides, the Department for Education says universities are expected to strengthen information sharing between academic and non-academic teams.
>
> Two ServiceNow customers show the same pattern. At Imperial, finance alone used 20 of 42 support inboxes. Georgian College's executive says one dashboard merges up to 12 screens. Those are service-management stories, not mental-health results, and not ours.

**Hand-off (one sentence):** "So what would a joined-up answer look like? [Name 2] will show you."

**[CLICK]** Speaker 2 advances to slide 5.

Do not say "169 cases". The source says "over 160". Do not use the DfE line as a shock opener.

### Speaker 2 · 2:00 to 3:00 · Solution and user journey (slides 5 to 6)

**Slide 5, 2:00 to 2:38**

> Waypoint gives each student one shared case. One lead team, contributing teams, and one timeline. Four principles.
>
> One case, one timeline: every team, same story. Maya owns consent, team by team and field by field. A warm handover, so the reason travels and nobody retells. And one lead, so nobody drops the ball.
>
> The check-in is only how a case opens. The product is the shared case.

**[CLICK]** Advance to slide 6.

**Slide 6, 2:38 to 2:57**

> The journey: a check-in opens the case, teams join, consent gates what each sees, a warm handover carries the reason, overlap is caught, and the case closes with a follow-up. Left is Maya's view. Right is her counsellor's. All of it is synthetic data.

**Hand-off:** "[Name 3] will now show you Maya's case, live."

**[CLICK]** Advance to slide 7 (Live demo). Speaker 3 takes over.

### Speaker 3 · 3:00 to 5:00 · Live demo part 1

Start on slide 7 with the deck. Say the first line, then switch to the browser.

**Slide 7, 3:00 to 3:05**

> This part is live, and every name and number you will see is synthetic.

**[CLICK]** Alt+Tab to the app. It should be on **Student**, tab **My care**.

**Beat 1, 3:05 to 3:25 · Maya's "Your care team" (student view, tell it once)**

**[CLICK]** In the row of student sections, click **Your care team**.
*You should see:* the heading "Your care team", the line "You only need to tell your story once. Everyone below works from the same plan.", a **Your main contact** card (Claire) and a list headed **The people helping you**.

> This is Maya's view. She told her story once, in a two-minute check-in. Now every team works from one plan. She sees who is helping, one named contact, and what happens next.

**Beat 2, 3:25 to 4:05 · Staff as Claire: shared timeline, consent lens, care team**

**[CLICK]** Top bar **Staff**. The tab opens on **Queue**. Under **Cases** click **Maya Lin**.
*You should see:* "Working as Claire Bennett, Counselling & Wellbeing · Senior Counsellor", the case header, then **What Maya has shared with you** reading "Viewing through Maya's consent: 3 of 4 fields" (Summary, Topics and Bookings shared, Check-ins locked).

**[CLICK]** Scroll down. Point at **One timeline, every team**, then at the event marked **Private to Counselling**, then at **Care team** with Counselling marked **Lead**.

> Now the staff side. I am Claire, Maya's counsellor. One case, one timeline, across every team. This panel shows what Maya has shared with me. Her check-ins are locked. This clinical note is private to Counselling, and no other team sees it. And here is the care team, with one named lead.

**Beat 3, 4:05 to 4:30 · Switch role to Priya: locked fields with reasons**

**[CLICK]** Scroll to the top. Click the **Working as** button (it shows "Claire Bennett"). In the list choose **Priya Nair, Academic Adviser**.
*You should see:* "Viewing as Priya Nair (Academic Advising)". **Check-ins** is hatched and labelled **Locked**, with the reason "Maya has not shared check-ins with Academic Advising." The clinical note is gone from the timeline.

> Now I switch to Priya, an academic adviser. Same case, different view. Check-ins are locked, with the reason in plain words. The clinical note has disappeared. Each team sees only what Maya agreed.

**Beat 4, 4:30 to 5:00 · The wow moment: Consent live**

**[CLICK]** Top bar **Consent live**.
*You should see:* Maya's Passport on the left, scrolled to **Choose who can see what**. On the right, Priya's case. At the top, the **Live effect** bar: "Priya (Academic Advising) can see 3 of 4 fields: Summary, Topics and Bookings".

> Here is the part I most want you to see. Maya on the left, Priya's screen on the right. Watch the Live effect bar. Priya can see three of four fields.

**[CLICK]** In **Most relevant to you**, on the **Academic Advising** card, click the switch (it reads **Sharing**). It changes to **Not sharing**.
*You should see:* the bar reads "Priya (Academic Advising) can see none of the 4 fields", a yellow chip **3 → 0**, and Priya's column locks.

> Maya switches Academic Advising off. Three becomes zero, at once. Her choice, not a policy document, decides what staff see. It stops further access. It cannot un-see what a team already read, and we say so.

**Hand-off:** "[Name 4] will now show what happens when Claire hands Maya to another team."

Leave the screen exactly as it is. Speaker 4 starts here.

### Speaker 4 · 5:00 to 7:00 · Live demo part 2

**Beat 0, 5:00 to 5:08 · Put Maya's sharing back and become Claire**

**[CLICK]** On the **Academic Advising** card click the switch back to **Sharing**. The chip shows **0 → 3**.

> Maya can change her mind, and the view follows.

**[CLICK]** In the **Live effect** bar click **Claire Counselling** (group "View as team member").
*You should see:* "Claire (Counselling & Wellbeing) can see 3 of 4 fields". Check this before you refer. Do not carry on if it says "none".

**Beat 1, 5:08 to 5:35 · Referral blocked kindly while sharing is off**

**[CLICK]** In the staff column, scroll to **Care team** and click **Refer to another team**.
**[CLICK]** In **Which team?** choose **Financial Aid & Bursaries**. In **Why are you referring? (required)** type `Money worries are adding to the pressure`. Click **Send referral**.
*You should see:* a box headed **Let's pause here**: "Maya has not chosen to share with Financial Aid & Bursaries yet. Please ask Maya first…". Nothing was sent.

> Claire wants to refer Maya to Financial Aid. Maya has not agreed to share with them. So the system stops, kindly. It tells Claire to ask Maya first. It does not send anything.

**[CLICK]** **Cancel**.

**Beat 2, 5:35 to 6:10 · Student turns sharing on; warm handover note; send**

**[CLICK]** In the student column, click **Other teams (8)** to open it. On the **Financial Aid & Bursaries** card click the switch, **Not sharing** to **Sharing**.
**[CLICK]** In the staff column click **Refer to another team** again. In **Which team?** choose **Financial Aid & Bursaries (Maya has agreed to share)**. Type `Money worries are adding to the pressure` in **Why are you referring? (required)**.
*You should see:* the green panel "Maya will not have to repeat her story" with a handover note built from her summary and topics, ending "Private notes are not included."
**[CLICK]** **Send referral**.
*You should see:* "Referral sent to Financial Aid & Bursaries. Maya has been told." and a line "Counselling asked Financial Aid to help" in the Care team panel.

> Maya turns sharing on. Now the referral can go. The warm handover note is written from only what she agreed to share. Private notes are left out. Financial Aid will not ask her to start again.

**Beat 3, 6:10 to 6:30 · Daniel accepts the pending Accessibility handover**

**[CLICK]** Top bar **Staff**. Click **Working as**, choose **Daniel Okafor, Accessibility Adviser**. Click the **Referrals** tab (it shows a badge, 1).
*You should see:* "Referrals to Accessibility (1 to answer)" and a card "Maya Counselling → Accessibility", **Waiting for reply**, with a handover note.
**[CLICK]** **Accept**.
*You should see:* "Accepted. A first-contact task is due …".

> A handover was already waiting for Accessibility. Daniel reads the note, and accepts. He has what he needs. Maya does not repeat herself.

**Beat 4, 6:30 to 6:50 · Overlap flag, then "Let Academic lead"**

**[CLICK]** **Working as**, choose **Claire Bennett, Senior Counsellor**. Click the **Queue** tab. Click **Maya Lin** (a yellow **Overlap** chip is on her row). Scroll to **Care team**.
*You should see:* a yellow flag "Academic and Residence both contacted Maya within 72 hours." with a button **Let Academic lead**.
**[CLICK]** **Let Academic lead**.
*You should see:* "Academic Advising is now the lead." The flag and the **Overlap** chip disappear.

> Academic and Residence both contacted Maya within 72 hours. Waypoint flags it. Claire is the lead, so she hands the lead to Academic. The flag clears, and Maya hears from one team.

**Beat 5, 6:50 to 7:00 · Insights, then back to the deck**

**[CLICK]** The **Insights** tab.
*You should see:* "Impact: is the joined-up case working?" with **Duplicate outreach flags 0** (it was 1 at reset) and **Handovers that passed a note, so the student was not asked to retell their story: 3** (it was 2 at reset).

> Leaders see the pattern: multi-team cases, handovers that passed a note, accept rate, overdue tasks, duplicate flags. Synthetic data. A pilot would measure it for real.

**[CLICK]** Alt+Tab to the deck and go to **slide 10**. Skip slides 8 and 9.

**Hand-off:** "[Name 5] will now show how this would run on ServiceNow."

### Speaker 5 · 7:00 to 9:30 · ServiceNow, honest scope, impact, close (slides 10 to 13)

**Slide 10, 7:00 to 7:50**

> Waypoint designs the experience and the rules. ServiceNow would deliver it.
>
> Sense: live data would come through Workflow Data Fabric. Decide: the shared case would be a CSM case in the workspace, with a Case Insights summary that ServiceNow says to validate before acting. Guided Decisions would suggest the next step, and a person still chooses.
>
> Act: the stage tracker would be a Playbook, and referral tasks would be flows in Workflow Studio. Secure: field-level consent would map to ACLs and role restrictions. That mapping is our design, and an architect would need to confirm it. Any AI would come from ServiceNow Otto, which is replacing the Now Assist name. The prototype has none.

**[CLICK]** Advance to slide 11.

**Slide 11, 7:50 to 8:15**

> Here is what is real. Consent gating, the shared case and timeline, referrals, overlap detection and the leader panel all run on synthetic data, in a browser. Mocked: no backend, no real sign-in, no notifications, no integrations. And revoking consent cannot un-see what a team already read.

**[CLICK]** Advance to slide 12.

**Slide 12, 8:15 to 9:15**

> For students: tell it once, and see who is involved. For coordinators: one view, no chasing. For leaders: seven measures. Multi-team cases, handovers that passed a note, referral accept rate, time to first contact, overdue tasks, duplicate outreach flags, and cases with a named lead.
>
> Our numbers are synthetic. A pilot would take a baseline for one pair of teams for a term, then compare. We claim no results. The handover count is a count of handovers, not a measured drop in retelling.
>
> On ethics: consent for optional sharing, and a separate, logged, visible path for emergencies. A human decides. No risk score decides care. And a data protection impact assessment comes before any real data.

**[CLICK]** Advance to slide 13.

**Slide 13, 9:15 to 9:30**

> Maya told her story once. No student should have to tell their story twice. Next: a pilot with counselling and two neighbouring teams, designed with staff and students. Thank you.

Stop talking at 9:30 and invite questions. Say the closing line even if you are cutting everything else.

---

## 4. Hand-offs in one place

| From | To | Sentence |
|---|---|---|
| 1 | 2 | "So what would a joined-up answer look like? [Name 2] will show you." |
| 2 | 3 | "[Name 3] will now show you Maya's case, live." |
| 3 | 4 | "[Name 4] will now show what happens when Claire hands Maya to another team." |
| 4 | 5 | "[Name 5] will now show how this would run on ServiceNow." |
| 5 | Judges | "Maya told her story once. No student should have to tell their story twice. Thank you." |

---

## 5. Demo click path (one page)

Top bar tabs: **Student**, **Staff**, **Consent live**, **Demo**. Student sub-tabs: **My care**, **Your care team**, **Check-in**, **Self-help**, **Messages**, **Passport**. Staff sub-tabs: **Queue**, **Referrals**, **Calendars**, **Insights**, **How We Decide**.

| # | Who | Where to click | What you should see | Fallback |
|---|---|---|---|---|
| 0 | 3 | Slide 7, then Alt+Tab to the app (Student, My care) | App open, "Viewing as Maya Lin (student)" under the Waypoint name | App will not load: slide 8 now (section 7) |
| 1 | 3 | **Your care team** | "You only need to tell your story once." **Your main contact**, **The people helping you** | Reload the page. Data persists. Else slide 8 |
| 2 | 3 | **Staff**, then **Maya Lin** in the queue | "Working as Claire Bennett". **What Maya has shared with you**, "3 of 4 fields". **One timeline, every team**. **Care team** with a **Lead** badge | If another student is open, click **Maya Lin** in the list. If the list is empty, **All cases** |
| 3 | 3 | **Working as**, then **Priya Nair** | "Viewing as Priya Nair (Academic Advising)". **Check-ins** locked with its reason. Clinical note gone | Use **Consent live**, then the **Priya Academic** button in the bar |
| 4 | 3 | **Consent live**, then the **Academic Advising** switch (**Sharing** to **Not sharing**) | Bar: "Priya (Academic Advising) can see none of the 4 fields". Chip **3 → 0**. Priya's column locks | Slide 9 (before 3 of 4, after 0 of 4) |
| 5 | 4 | Switch back to **Sharing**. Bar button **Claire Counselling** | Chip **0 → 3**. "Claire (Counselling & Wellbeing) can see 3 of 4 fields" | If the bar says "none", toggle **Academic Advising** again |
| 6 | 4 | Staff column: **Care team**, **Refer to another team**. **Which team?** Financial Aid & Bursaries. Reason. **Send referral** | **Let's pause here**: "Maya has not chosen to share with Financial Aid & Bursaries yet." | Slide 8, right screenshot |
| 7 | 4 | **Cancel**. Student column: **Other teams (8)**, **Financial Aid & Bursaries** switch to **Sharing** | Switch reads **Sharing**. Staff dropdown now offers "(Maya has agreed to share)" | If the switch will not move, reload and redo step 6 first |
| 8 | 4 | **Refer to another team**, same team and reason, **Send referral** | Handover note panel "Maya will not have to repeat her story". Then "Referral sent to Financial Aid & Bursaries. Maya has been told." | Slide 8, right screenshot |
| 9 | 4 | **Staff**, **Working as** Daniel Okafor, **Referrals**, **Accept** | "Referrals to Accessibility (1 to answer)". After Accept: "Accepted. A first-contact task is due …" | If the list is empty, the seed was reset or already accepted. Say it from slide 8 and move on |
| 10 | 4 | **Working as** Claire Bennett, **Queue**, **Maya Lin**, **Care team**, **Let Academic lead** | Flag "Academic and Residence both contacted Maya within 72 hours." Then "Academic Advising is now the lead." Flag gone | If no flag shows, say "the flag clears once teams coordinate" and go to step 11 |
| 11 | 4 | **Insights** | "Impact: is the joined-up case working?" **Duplicate outreach flags 0**. Handover count 3 | Skip. Say the measures from slide 12 |
| 12 | 4 | Alt+Tab to the deck, slide 10 | Slide 10, "How this runs on ServiceNow" | Click the deck window, press the arrow keys |

Starting values after **Reset demo data** (checked against the seed data): Priya sees 3 of 4 fields. Duplicate outreach flags 1. Handovers that passed a note 2. Numbers will differ if anyone clicks around before the pitch, so reset again.

---

## 6. If we are running over

Check the clock at each hand-off. Cut in this order.

| Clock | Where | Cut |
|---|---|---|
| 2:15 or later at the end of Speaker 1 | Speaker 1, slide 4 | Drop the Imperial and Georgian sentences. Keep the DfE sentence and "those are not our results". Saves 15 s. |
| 5:20 or later when Speaker 4 starts | **Speaker 4: drop the Financial Aid block** | Do **step 5** of the click path (the **Claire Counselling** button, check "3 of 4"), then skip steps 6 to 8. Go straight to **Staff**, Daniel, **Referrals**, **Accept**. Say: "Without consent a referral stops kindly. That is on the backup slide." Saves 60 to 70 s. |
| 6:30 or later and Speaker 4 has not reached Daniel | Speaker 4 | Same cut, then drop Insights (step 11). End on the overlap flag clearing. Go to slide 10. |
| 8:05 or later when Speaker 5 reaches slide 11 (nominal 7:50) | **Speaker 5: shorten the honest-scope slide** | Cut point: after "ServiceNow would deliver it" on slide 10, say only this on slide 11 and advance: "Real: the rules and the views, on synthetic data. Mocked: no backend, no sign-in, no integrations. No AI." Saves 15 s. |
| 8:30 or later at slide 12 (nominal 8:15) | Speaker 5, slide 12 | Say only: "Students tell it once. Coordinators get one view. Leaders get seven measures, synthetic here, baselined in a pilot. Consent first, a human decides, no risk score, and a DPIA before real data." Saves 25 s. |
| 9:30 | Speaker 5 | Say the closing line on whatever slide you are on, then thank the judges. |

Never cut: the Live effect bar moment (3 to 0), "synthetic data", the honest-scope message that revoking cannot un-see what was read, and the closing line.

---

## 7. 90-second emergency fallback (app will not load or crashes)

Say it plainly, once, and move on: *"The live app is not cooperating, so here are the same screens from earlier today."* Press **Next** from slide 7 to **slide 8**. Everything below is narrated from the screenshots. Do not try to fix the app on stage.

| Time | Slide | Who | Say |
|---|---|---|---|
| 0:00 to 0:25 | **8**, left screenshot | Speaker 3 | "This is Priya's view of Maya's case. Check-ins are hatched and locked, because Maya has not shared them with Academic Advising. Same case as Claire's, different view." |
| 0:25 to 0:55 | **8**, right screenshot | Speaker 4 | "This is Claire's referral to Financial Aid. With sharing off, the referral stops kindly. With Maya's agreement, the warm handover note carries only what she shared, and leaves private notes out. A handover was also waiting for Accessibility, and Daniel accepts it. Maya does not repeat her story." |
| 0:55 to 1:30 | **9** | Speaker 3 | "This is Consent live. Before: Priya can see three of four fields. After Maya switches off sharing with Academic Advising: none of four, and the view locks. It stops further access. It cannot un-see what a team already read. Speaker 5 will show how this would run on ServiceNow." |

Then advance to **slide 10**. If the app dies **mid-demo**, switch to slide 8 or 9 for the step you were on, narrate it, and move to the next speaker's slot. The overlap flag and Insights are not on the backup slides: say them in one sentence each from the Speaker 4 script.

---

## 8. Hard judge questions and answers

Speaker 5 leads Q&A and hands each question to the named speaker. Answers use only facts in [05](05-impact-and-evidence.md), [06](06-fact-check-log.md) and what the app does today. If you do not know, say what you would test.

**1. Consent versus necessity: what if a student refuses and a team needs to know?** · *Speaker 4*
Consent is the default for optional sharing. A referral has three bases in the dialog: "Maya agreed (recommended)", "Necessary to keep Maya safe or supported" and "Emergency". The last two need a written reason, are logged, and the emergency one is shown to Maya. Emergency access opens every field for 4 hours, needs a clear reason and is told to the student. Private notes stay private even then. The ICO says consent is the wrong basis if you would share anyway, and calls vital interests very limited, so we keep the two paths separate. Who may use the override, and on what lawful basis, is for the university's safeguarding and data protection leads.

**2. What is real and what is mocked?** · *Speaker 5*
Real, on synthetic data in the browser: consent gating, the shared case and timeline, referral flow, overlap detection, tasks, the leader panel calculations, rule-based triage. Mocked: no backend, no real sign-in (the role switcher is a demo device), no email or notifications, no integrations, placeholder helplines. Revoking consent cannot un-see what a team already read. Full table in [04](04-servicenow-mapping.md).

**3. Why not just use ServiceNow?** · *Speaker 5*
We would. Waypoint is the design of the experience and the rules, not a rival platform. Each part maps to a ServiceNow capability, such as a CSM case in a workspace, Playbooks, Case Insights, flows in Workflow Studio and ACLs. What we add is the consent model, the handover pattern and the measures worth configuring. Where we have not verified a mapping, we say "would be".

**4. What if staff cannot respond to flags? Do flags create a duty?** · *Speaker 4*
Yes, so we kept them few: duplicate outreach, no named lead, and an overdue next step. Each has a team behind it. A flag nobody owns is a liability, so a pilot must agree response times and capacity before flags go on. The leader panel shows overdue tasks, so a capacity problem is visible to managers.

**5. Data protection and DPIA?** · *Speaker 5*
Not legal advice. A real deployment needs a DPIA before real data. The ICO says one is required for likely high-risk processing, and its list includes combining data from multiple sources. That Waypoint would trigger one is our inference, and the university's DPO decides. The prototype uses synthetic data, browser storage only, and no network calls. The handover note carries only consented fields.

**6. How do you measure impact?** · *Speaker 1*
Seven measures on the leader panel: multi-team cases, handovers that passed a note, referral accept rate, time to first contact, overdue tasks, duplicate outreach flags and cases with a named lead. In a pilot we would take a baseline for one pair of teams for a term, then compare, and add a short student survey. The handover count is a count of accepted handovers, not a measured drop in retelling. Our values are synthetic. We claim no results.

**7. Bias and risk scoring: could this disadvantage some students?** · *Speaker 2*
No risk score decides care. The check-in uses transparent, rule-based weights to suggest a tier and a team, and anyone can read the rules in **How We Decide**. A human can override with a written reason, and the safety path creates an alert for human outreach. The rules are not clinically validated. Students who are less likely to consent or to complete a check-in could be less visible, so a pilot must monitor access and waits across groups and review the wording with student representatives.

**8. Does it scale?** · *Speaker 4*
The prototype runs in a browser, so it does not scale and does not claim to. The design is configuration of standard case patterns: cases, roles, consent fields, tasks. The harder scaling problem is organisational: agreeing which teams join and what each role may see.

**9. Where is the AI?** · *Speaker 2*
There is none in the prototype. Triage is rule-based. The student's summary is built from templates, and the screen says so. Any AI would come from ServiceNow Otto, which is replacing the Now Assist name, with a human validating before anything reaches a record. Case Insights, for example, generates a summary, and ServiceNow says to validate it before acting. AI must never set a risk label or decide care.

**10. How does this map to ServiceNow?** · *Speaker 5*
Shared case: a CSM case in the CSM Configurable Workspace (verified). Stage tracker: a Playbook (verified). Summary card: Case Insights (verified). Next step: Guided Decisions, where a person still chooses (verified). Referral tasks: flows in Workflow Studio (the naming is verified, the overdue logic is our design). Live data: Workflow Data Fabric (partly verified). Consent: ACLs and role restrictions, which **would be** a design for an architect to confirm. Emergency override and overlap detection **would be** configured, not out of the box.

**11. Is emergency access private?** · *Speaker 3*
It is visible to the student and kept out of everyone else's way. Access needs a written reason, lasts 4 hours and is limited to two uses a day per person per case. It is logged in the audit trail, Maya gets a message, and it appears in her **Who has seen what** list marked "Emergency access" with the reason. Private clinical notes stay closed. A team that is not on the case sees no name and no tier. The prototype does not alert anyone or call emergency services.

**12. What happens when a student revokes consent after a referral?** · *Speaker 3*
If the referral is pending, it is withdrawn and the handover note can no longer be read. A team that was only invited is dropped. If the team has already accepted, it stays on the care team but its fields lock at once. Revoking cannot un-see what a team already read, and we say that on stage.

**13. Why a shared case and not a dashboard?** · *Speaker 2*
A dashboard shows data. It has no lead, no handover and no consent gate. A ticket belongs to one team. A shared case belongs to the student: it has a named lead, a warm handover that carries the reason, and consent that changes what each team sees. A dashboard-style data layer could still feed it, which is where Workflow Data Fabric would fit.

**14. What would you build next?** · *Speaker 1, with Speaker 5*
A phased pilot with counselling and two neighbouring teams, designed with staff and students. First a DPIA, and a baseline for the seven measures. Then server-side access rules, confirmed with a ServiceNow architect, and agreed response times for flags. We would test whether students feel more or less willing to disclose, and be ready to narrow sharing if they feel less.

### Held back on purpose

If a judge asks for evidence we did not put on a slide, these are verified but optional:

- "In a US vendor survey of about 1,000 students, nearly half said they had to repeat their story to several staff." It is vendor-run (Canyon GBS), US, and not mental-health specific. Directional only.
- "That review looked at over 160 cases from 2023/24." Use only if asked.
- "A 2023 Student Minds survey of over 1,000 UK students found about one in four would not know where to go for mental-health support." Optional context.

Do not say: "169 cases", "42 inboxes consolidated", "Otto is just a rename", "vital interests covers our override", any claim that Waypoint produced a result, or the word "crisis" about a student.

---

## 9. Delivery rules

- Say **synthetic data** in the first minute of the demo (Speaker 3's first line does it).
- Never label a student "in crisis". Say "needs support" or describe her situation.
- Say "would be" for anything we have not verified in ServiceNow.
- If asked something you cannot answer, say what you would test.
- The demo stays on Maya. Finish on Maya, not on technology.


