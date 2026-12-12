# 04 — ServiceNow mapping

Waypoint is a design prototype. This page maps each feature to the ServiceNow concept that would deliver it, and states what is working, mocked, or would come from ServiceNow.

Facts on this page were re-checked on **2026-12-12** against the pages listed under Sources. Full quotes and verdicts are in [06-fact-check-log.md](06-fact-check-log.md). Labels used below: **VERIFIED** (read on the cited page), **PARTIAL** (page supports part of the claim), **UNVERIFIED** (our design intent, no source read).

> **Naming note (use this wording on stage):** say **"ServiceNow Otto"** for the AI layer and, if asked, "Otto is replacing the Now Assist name". ServiceNow's own pages say Otto "replaces Now Assist and Moveworks across all ServiceNow products, channels and surfaces" [7], and that the Now Assist Community hub "has become" the ServiceNow Otto hub [9]. Do not say "just a rename" or "formerly Now Assist" without qualification: ServiceNow describes Otto as combining Now Assist, Moveworks and AI Experience [7][8], and rollout is staged ("will be rolled out across all products in the year ahead", Knowledge 2026 press release [8]). Older ServiceNow pages, including the Case Insights page we cite, still say "Now Assist" in the body [2][9], so a judge may use either name.

> **AI governance naming:** the product page now reads **"Super Intelligence Control Tower"** [10]; the Otto press release [8] and Community article [3] still say "AI Control Tower". Say "ServiceNow's AI Control Tower" and, if challenged, "now branded Super Intelligence Control Tower".

## 1. Feature-to-concept table

| Waypoint feature | ServiceNow concept | Verification |
|---|---|---|
| Shared case per student, lead team plus contributing teams | **CSM case** in **CSM Configurable Workspace** | **VERIFIED** [1]: playbooks appear "directly on the case record" in the CSM Configurable Workspace. Lead/contributor modelling is our design, not a named feature. We removed "Service Operations Workspace": ServiceNow describes it as the ITSM/ITOM workspace [14], not the CSM one. |
| Stage tracker (case opens → active → handover → closed) | **Playbooks** in CSM | **VERIFIED** [1]: playbooks display "progress across stages ... with related tasks, interactions, and knowledge visible in one view". |
| Case summary for a coordinator opening the case | **Case Insights** (case summary, customer summary, special handling notes), AI skills under ServiceNow Otto for CSM | **VERIFIED** [2]: "Case summary: Generates a summary of the reported issue, actions taken, and SLA status". The page says to "Always validate before acting" on any generated summary. Needs CSM Configurable Workspace 26.1.1 or later (earlier versions call it Case summary) [2]. Case Insights is generative AI, so it is not in the working prototype. |
| Next-best-action suggestion | **Guided Decisions** | **VERIFIED** [1]: "suggesting the agent's next best action either based on context or through a set of questions", shown in the Configurable Workspace and embeddable in playbooks. Built as decision trees in Workflow Studio. A human still picks the action. |
| Referral tasks with owners and overdue flags; accept/decline | **Flows** (built in **Workflow Studio**, the current home of Flow Designer) creating case tasks, with SLA/overdue conditions | **PARTIAL.** [1] confirms playbooks are authored in Workflow Studio with linked flows and sub-flows. [11] says flows, subflows and actions are now built in Workflow Studio (introduced in the Washington DC release). Overdue/SLA conditions and accept/decline logic are **UNVERIFIED**, our design. |
| Live data from other systems (student records, bookings, calendars) | **Workflow Data Fabric** with Zero Copy Connectors | **PARTIAL.** [3]: Zero Copy Connector for SQL gives access to "external data directly ... without copying anything to the instance". Whether a connector exists for a given student system is **UNVERIFIED**. Georgian College lists Workflow Data Fabric in its solution [6]. |
| Per-department, per-field consent that gates what a role sees | **ACLs and role restrictions** (table and field level) | **PARTIAL.** ServiceNow KB0541355 [13] describes ACL evaluation as table-level access checked before field-level access, so field-level ACLs exist. [2] notes that for the customer summary skill, user access and role restrictions are separate controls. Mapping *student-controlled consent* onto ACLs is our design and needs an architect. **UNVERIFIED.** |
| Emergency-access override with mandatory reason | Elevated role or access with a required justification, logged in the audit trail | **UNVERIFIED.** Would be designed, not out-of-the-box. |
| Overlap / duplicate-outreach detection | Flow or business rule over cases, tasks and outbound communications | **UNVERIFIED.** Would be configured. |
| Student 'Your care team' view | **Portal** with playbook on portal for the student | **VERIFIED** [4], [1]: case playbooks "enabled to appear on the customer portal" showing "progress in a case in clear delineated stages"; [1] says customers can modify "only certain stages or activities". [4] describes activity overrides that can hide or disable steps by role or state. Showing *another team's* involvement to the student is our design. |
| Front-door check-in | **Virtual Agent** guided conversation connected to case management | **PARTIAL.** [5]: "Customers can start with guided conversations and move to live support", and chat is "deeply connected to case management". The page does not say a chat opens a case; treat that as design. |
| Self-help content | **Knowledge Management** articles | **VERIFIED** [6]: Georgian reports "approximately 60,000 views by students of almost 500 knowledge articles on diverse topics, from mental health and well-being" (college's own figure, first year). |
| Governance of any AI used | **AI Control Tower** (branded Super Intelligence Control Tower) | **VERIFIED** [10]: "a central hub to discover, secure, govern, observe, and measure any AI across your enterprise". The Otto press release [8] says Control Tower "can log each AI interaction". Waypoint has no AI, so this is a deployment-time point. |
| Leader panel metrics | Dashboards and reporting on case and task data | **UNVERIFIED** here. Standard platform capability to confirm with an architect. |

**Sources** (all on servicenow.com; items marked *Community* are vendor-hosted Community articles, not formal product documentation):
[1] [Case Management: Guided Workflows and AI](https://www.servicenow.com/community/csm-articles/case-management-guided-workflows-and-ai/ta-p/3394899) (Community)
[2] [ServiceNow Otto for CSM - Case Insights](https://www.servicenow.com/community/csm-articles/servicenow-otto-for-csm-case-insights-case-customer-and-special/ta-p/3346546) (Community)
[3] [Starter Guide for Workflow Data Fabric](https://www.servicenow.com/community/workflow-data-fabric-articles/starter-guide-for-workflow-data-fabric/ta-p/3364887) (Community)
[4] [Customer Portal: Playbooks on Portal](https://www.servicenow.com/community/csm-articles/customer-portal-playbooks-on-portal/ta-p/3388730) (Community)
[5] [Chat in CSM Omnichannel](https://www.servicenow.com/community/csm-articles/chat-in-csm-omnichannel/ta-p/3455564) (Community)
[6] [Georgian College customer story](https://www.servicenow.com/customers/georgian-college.html)
[7] [ServiceNow Otto product page (AU site)](https://www.servicenow.com/au/platform/otto.html)
[8] [ServiceNow Otto press release, Knowledge 2026](https://investor.servicenow.com/news/news-details/2026/ServiceNow-Otto-creates-the-unified-AI-experience-for-the-enterprise/default.aspx)
[9] [ServiceNow Otto Has Arrived: What's Changing in Community](https://www.servicenow.com/community/developer-blog/servicenow-otto-has-arrived-what-s-changing-in-community-and/ba-p/3591256) (Community)
[10] [Super Intelligence Control Tower](https://www.servicenow.com/products/super-intelligence-control-tower.html)
[11] [Workflow Automation CoE: Flows FAQ](https://www.servicenow.com/community/workflow-automation-articles/flows-faq-workflow-automation-coe/ta-p/2359956) (Community)
[12] [Upgrades and Patching blog hub (Brazil EA/GA dates)](https://www.servicenow.com/community/upgrades-and-patching-blogs/bg-p/upgrades-and-patching-blog) (Community)
[13] [How ACL evaluation works, KB0541355](https://support.servicenow.com/kb/kb?id=kb_article_view&sysparm_article=KB0541355) (ServiceNow support KB; search snippet only, body not read)
[14] [Best Practices for Migrating to Workspaces](https://www.servicenow.com/community/servicenow-ai-platform-blog/best-practices-for-migrating-to-workspaces/ba-p/3428991) (Community; search snippet only)
[15] [Otto vs Now Assist: What Actually Changed](https://www.servicenow.com/community/developer-advocate-blog/otto-vs-now-assist-what-actually-changed/ba-p/3594171) (Community blog by a ServiceNow developer advocate)

Check the current docs on docs.servicenow.com or developer.servicenow.com before quoting version-specific detail.

**Release names.** Per ServiceNow Community [12], the Brazil family reached General Availability on 5 November 2026 (Early Availability 24 September 2026); Australia is the previous family and Zurich the one before. We do not know which family any judge's instance runs. On stage say "the current ServiceNow AI Platform release" and avoid naming one.

## 2. One-slide layout: Sense → Decide → Act → Secure

Four columns left to right, one row of three short bullets each, with the ServiceNow concept as a small tag under each column title. Maya's journey runs as a thin arrow across the top, from "Maya checks in" to "Maya tells her story once".

| Column | What Waypoint does | ServiceNow tag |
|---|---|---|
| **Sense** | Front-door check-in opens a case. Live context from other systems. Overlap detection notices duplicate outreach. | Virtual Agent · Workflow Data Fabric |
| **Decide** | One shared case and timeline. Summary for the coordinator. Suggested next step, always a human decision. No risk score decides care. | CSM case in workspace · Case Insights · Guided Decisions |
| **Act** | Warm handover with reason and note. Accept or decline with reason. Tasks with owners and overdue flags. Closure with outcome and follow-up. | Playbooks · Flows (Workflow Studio) |
| **Secure** | Student-controlled consent per department per field. Emergency override with reason, visible to the student. Audit trail. AI governance. | ACLs and role restrictions · AI Control Tower |

The Sense / Decide / Act / Secure framing also appears in a ServiceNow Community developer post about Otto [15], where it describes ServiceNow's own stack. Treat it as a shared vocabulary, not a ServiceNow-endorsed Waypoint design.

Bottom strip: the six leader-panel metrics. Footer: "Synthetic data. Prototype by [Team name]."

## 3. Honesty table: Working / Mocked / Would be ServiceNow

| Capability | Working in prototype | Mocked or simplified | Would be ServiceNow |
|---|---|---|---|
| Shared case, lead and contributing teams | Yes (synthetic data) | Teams are fixed seed data | CSM case, workspace |
| Chronological shared timeline; shared vs restricted events | Yes | Events are seeded or created in-session | Case activity stream with restricted visibility |
| Consent per department per field gates the staff view | Yes: toggling consent changes what each role sees | Enforced in the browser, not on a server; no real authentication | ACLs and role restrictions enforced server-side |
| Warm handover referral | Yes: reason, consent check, generated note, accept/decline. Revoking consent hides unsent or pending handover notes and blocks acceptance | No real delivery to a team inbox. Revocation cannot un-see what a team already read | Flows (Workflow Studio), case tasks, notifications |
| Staff role switcher | Yes (demo device) | Replaces real sign-in | Real users, roles and groups |
| Emergency-access override | Yes: mandatory reason; student sees it | No real escalation or alerting | Elevated access with audit |
| Overlap / duplicate-outreach detection | Yes (rule-based). Flags clear after a lead handover | Uses seeded contact data | Flow or rules over live outreach data |
| Tasks, owners, overdue flags | Yes | Time is simulated | Case tasks with SLAs |
| Case closure with outcome and follow-up | Yes | No follow-up reminders sent | Case closure, flows, notifications |
| Student 'Your care team' view | Yes | Not a real portal | Portal, playbook on portal |
| Leader panel | Yes: computed from synthetic data. 'Stories told once' counts accepted referrals that passed a handover note | A count of handovers, not a measured reduction in retelling. Numbers are not real results | Dashboards and reports |
| Front-door check-in and triage | Yes: rule-based scoring, safety path | Helplines are placeholders; no clinical validation | Virtual Agent, Knowledge |
| AI summaries | Not present (no generative AI) | n/a | Case Insights via ServiceNow Otto, with AI Control Tower governance |
| Live data from other systems | Not present | Seed data only | Workflow Data Fabric |
| Data and storage | Browser local storage only | No backend, no real students | Platform database, DPIA, retention |

## Ownership of claims

- **VERIFIED** means we read the cited page on 2026-12-12 and the quoted words are on it. **PARTIAL** means the page supports only part of the sentence. **UNVERIFIED** is our design intent.
- No customer statistics are used on this page. Customer parallels appear in [05](05-impact-and-evidence.md) with caveats.
- Nothing here is a ServiceNow commitment or a statement by ServiceNow about Waypoint.
