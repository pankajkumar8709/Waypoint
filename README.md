# Waypoint · Never Wait Alone

A calming, human-centered frontend prototype for joined-up university student wellbeing case management.

> **Pitch:** *"We didn't just shorten the front door. We connected every team around one shared case, so no student waits alone and no slot goes to waste."*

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

---

## 3-Minute Demo Script

1. **Maya at the 24/7 Front Door (`Student view` → `My Care` / `Check-in`)**
   - Start as **Maya Lin** (1st year, overwhelmed, sleeping badly, falling behind, unsure whether she needs counselling, academic, financial, or disability support).
   - Click **Start 2-minute check-in**. Either answer live or click **Moderate · Maya (Main)** in the prefill strip to step through the 7 plain-language questions.
   - Review the **"Not a diagnosis"** notice and the explicit **Consent & Privacy** toggle before submitting.
   - Watch the **"Checking counsellor availability…"** cross-check run across counsellor calendars.

2. **Three Contrasting Outcomes (`Demo controls`)**
   - Open **Demo controls** at the top bar and test **Mild · Jordan** (instant calming tools, peer mentor stepped-care explanation, optional 3-day check-in reminder), **Moderate · Maya** (calming tools + 1-tap suggested slot), and **Severe · Maya (Priority)** (auto-held earliest slot using reserved emergency capacity + kind wording + duty staff alert).

3. **Non-Negotiable Safety Path (`Demo controls` → `Safety Flag · Immediate`)**
   - Load **Safety Flag · Immediate**.
   - Notice: scoring is overridden immediately, crisis helplines (clearly marked as placeholders) and "talk to someone now" options appear, the optional cold-water tip is **automatically hidden** in Self-Help, and a high-priority duty alert appears on the Staff side—with zero `"in crisis"` labels anywhere.

4. **Instant Self-Help Studio (`Student view` → `Self-Help`)**
   - Start the **4s inhale / 6s exhale** 2-minute animated breathing guide, step through **5-4-3-2-1 grounding** and **Progressive Muscle Relaxation**, and note the *"Clinician review required before real-world use"* notice.

5. **Highlight Moment: Smart Slot Backfill (`Demo controls` → `Cancel a slot now`)**
   - Click **Cancel a slot now**. Tessa Kim's tomorrow slot is cancelled and immediately offered to **Elena Vance** (highest-urgency waiting student), with a clear **Before → After** card.
   - Click **Accept as Elena Vance** (or inspect in Student Messages) and check **Staff view → Counsellor Calendars** to see the slot refilled live.

6. **Bridge Support Escalation (`Student view` → `My Care` or `Demo controls`)**
   - Tap **Getting harder** under `"How are you today?"` (or **Trigger worsening check-in** in Demo controls, or advance simulated time `+1 day` / `+1 week`).
   - Watch priority escalate automatically, a worsening alert appear for staff, and the check-in timeline update.

7. **Tell-It-Once Passport (`Student view` → `Passport` ↔ `Staff view`)**
   - Toggle sharing on/off across the **12 university departments** and fields (`Summary`, `Topics`, `Bookings`, `Check-ins`).
   - Switch to **Staff view → Queue & Shared Cases**, click **Log Passport view** for a consented vs. locked department, and verify the student's **"Who has seen what"** audit log updates live.

8. **Staff Queue, Overrides & Rules (`Staff view`)**
   - Filter/sort the queue, acknowledge duty alerts, confirm same-day human follow-up for Severe cases, apply a case override (requiring a written reason for the audit trail), inspect **Counsellor Calendars**, and review **Triage Rules ("How We Decide")**.

9. **Wait-Time Impact Simulator (`Demo controls`)**
   - Adjust **Counsellors on roster**, **Weekly referrals**, and **Cancellation rate**, and toggle **Smart Slot Backfill** and **Stepped-Care Routing** to watch the ~21-day baseline drop to just a few days using the exact same number of counsellors.
# Waypoint
