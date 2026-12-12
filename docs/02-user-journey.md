# 02 · User journey

Maya Lin is a synthetic first-year student. She touches four teams: **Counselling**, **Academic department**, **Accessibility**, **Finance/Funding**. Team names are illustrative.

## A. Maya, as-is (today)

```mermaid
journey
    title Maya today: four teams, four retellings
    section Reaching out
      Fills in a web form for counselling: 3: Maya
      Waits about three weeks for a first slot: 1: Maya
    section Telling it again
      Explains her situation to her tutor: 2: Maya
      Explains it again to Accessibility: 2: Maya
      Explains it a third time to Finance: 1: Maya
    section Fragmentation
      Counselling and tutor both email in the same week: 2: Maya
      Nobody knows who is leading: 1: Maya
      Asks "who has seen what?" and gets no answer: 1: Maya
```

## B. Maya, to-be (with Waypoint)

```mermaid
journey
    title Maya with Waypoint: tell it once
    section Opening the case
      Takes the front-door check-in and chooses what to share: 5: Maya
      Case opens with a lead team and a named coordinator: 5: Maya
    section Warm handover
      Counsellor refers her to Accessibility with a reason: 4: Counsellor
      Consent checked, minimised handover note generated: 5: Maya
      Accessibility accepts and contacts her once: 5: Maya
    section Control and clarity
      Opens Your care team and sees who is involved and why: 5: Maya
      Turns one department's access off and sees it lock: 5: Maya
      Sees any emergency access with its reason: 4: Maya
```

### Pain points and opportunities (Maya)

| Stage | Pain point (as-is) | Waypoint opportunity | Feature |
|---|---|---|---|
| Opening | Different form per team; long wait with no sign of progress | One front door opens one shared case | Check-in opens case |
| Ownership | No one knows who leads | Lead team plus contributing teams, visible to Maya | Shared case; Your care team |
| Retelling | Story repeated to each team | Referral carries a consent-minimised handover note | Warm handover |
| Duplicate contact | Two teams reach out in the same week | Overlap detection flags it before the second message | Duplicate-outreach detection |
| Consent | All-or-nothing, or unclear | Per department, per field (summary, topics, bookings, check-ins), changeable any time | Consent controls |
| Transparency | Maya cannot see who looked | Care team view shows teams and any emergency access with reason | Care team view; emergency override log |
| Closure | Case just fades | Outcome and follow-up recorded | Case closure |

## C. Coordinator, as-is and to-be

**Persona:** a case coordinator / support adviser (synthetic) handling a caseload across teams.

```mermaid
flowchart TD
    subgraph ASIS["As-is"]
        A1[Student mentioned in an email chain] --> A2[Check three or four systems and inboxes]
        A2 --> A3[Ring colleagues to ask who is involved]
        A3 --> A4[Ask the student to repeat her story]
        A4 --> A5[Refer by email, hope it is picked up]
        A5 --> A6[Chase, then discover two teams already made contact]
    end
    subgraph TOBE["To-be with Waypoint"]
        B1[Open the shared case] --> B2[Read one chronological timeline across teams]
        B2 --> B3[See only what Maya has consented to for my role]
        B3 --> B4[Refer with a reason; handover note generated]
        B4 --> B5[Receiving team accepts or declines with a reason]
        B5 --> B6[Tasks have owners; overdue ones are flagged]
        B6 --> B7[Overlap flag prevents duplicate outreach]
        B7 --> B8[Close with outcome and follow-up]
    end
    ASIS ~~~ TOBE
```

### Pain points and opportunities (coordinator)

| Stage | Pain point (as-is) | Waypoint opportunity | Feature |
|---|---|---|---|
| Understanding the case | Information spread over inboxes and systems | One shared case and timeline | Shared case; timeline |
| Knowing what I may see | Unclear what the student agreed to | Staff view reflects consent by role and field; restricted events stay with the authoring team | Consent gating; shared vs restricted events |
| Handing over | Referral by email, no record of the answer | Reason, consent check, handover note, accept or decline with reason | Warm handover |
| Follow-through | Actions lost between teams | Tasks with owners and overdue flags | Tasks |
| Working in a different role | Hard to see what a colleague sees | Role switcher shows each team's view | Staff role switcher |
| Urgent access | Informal workarounds with no trace | Emergency override needs a reason, and the student can see it | Emergency-access override |
| Leading the service | No measures across teams | Leader panel metrics | Leader panel |

## Moments to show in the pitch

1. Maya tells her story once, not three times (a story told for the pitch, not a measurement).
2. The same case looks different to Counselling and Academic, because Maya chose.
3. Revoking consent locks the staff view immediately.
