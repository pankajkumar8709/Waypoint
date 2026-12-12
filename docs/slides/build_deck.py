"""Build Waypoint-pitch.pptx (16:9). Run: python build_deck.py
Requires: python -m pip install python-pptx pillow
Screenshots are read from ./img (captured from the running app)."""
import os
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, "img")
OUT = os.path.join(HERE, "Waypoint-pitch.pptx")

CREAM = RGBColor(0xF8, 0xF3, 0xE9)
FOREST = RGBColor(0x23, 0x4B, 0x3C)
EUC = RGBColor(0x78, 0x9B, 0x83)
TERRA = RGBColor(0x9C, 0x49, 0x31)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
PALE = RGBColor(0xE6, 0xEE, 0xE4)   # pale eucalyptus tint
MUTED = RGBColor(0x4A, 0x6B, 0x5C)
HEAD, BODY = "Georgia", "Calibri"

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
BLANK = prs.slide_layouts[6]
MX = 0.6  # side margin (in)


def new_slide(notes):
    s = prs.slides.add_slide(BLANK)
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = CREAM
    s.notes_slide.notes_text_frame.text = notes
    return s


def text(s, x, y, w, h, paras, size=24, color=FOREST, font=BODY, bold=False,
         align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, space=0):
    """paras: str or list of str / (str, dict overrides)."""
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Inches(0.05)
    tf.margin_top = tf.margin_bottom = Inches(0.03)
    if isinstance(paras, str):
        paras = [paras]
    for i, p in enumerate(paras):
        o = {}
        if isinstance(p, tuple):
            p, o = p
        para = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        para.alignment = o.get("align", align)
        if space:
            para.space_after = Pt(space)
        r = para.add_run()
        r.text = p
        f = r.font
        f.name = o.get("font", font)
        f.size = Pt(o.get("size", size))
        f.bold = o.get("bold", bold)
        f.color.rgb = o.get("color", color)
    return tb


def heading(s, t, color=FOREST, y=0.4, w=12.1):
    return text(s, MX, y, w, 0.9, t, size=40, color=color, font=HEAD, bold=True,
                anchor=MSO_ANCHOR.MIDDLE)


def box(s, x, y, w, h, fill=WHITE, line=None, shape=MSO_SHAPE.ROUNDED_RECTANGLE, lw=1.5, radius=0.08):
    sh = s.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        sh.adjustments[0] = radius
    if fill is None:
        sh.fill.background()
    else:
        sh.fill.solid()
        sh.fill.fore_color.rgb = fill
    if line is None:
        sh.line.fill.background()
    else:
        sh.line.color.rgb = line
        sh.line.width = Pt(lw)
    sh.shadow.inherit = False
    return sh


def label_box(s, x, y, w, h, t, fill, color, size=24, bold=True, font=BODY, line=None,
              align=PP_ALIGN.CENTER, shape=MSO_SHAPE.ROUNDED_RECTANGLE):
    sh = box(s, x, y, w, h, fill=fill, line=line, shape=shape)
    tf = sh.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.08)
    paras = t if isinstance(t, list) else [t]
    for i, p in enumerate(paras):
        o = {}
        if isinstance(p, tuple):
            p, o = p
        para = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        para.alignment = align
        r = para.add_run()
        r.text = p
        r.font.name = o.get("font", font)
        r.font.size = Pt(o.get("size", size))
        r.font.bold = o.get("bold", bold)
        r.font.color.rgb = o.get("color", color)
    return sh


def arrow(s, x, y, w, h, color=TERRA):
    a = box(s, x, y, w, h, fill=color, shape=MSO_SHAPE.RIGHT_ARROW)
    return a


def picture(s, name, alt, x, y, w=None, h=None, border=True):
    path = os.path.join(IMG, name)
    iw, ih = Image.open(path).size
    if h is not None and w is None:
        w = h * iw / ih
    elif w is not None and h is None:
        h = w * ih / iw
    pic = s.shapes.add_picture(path, Inches(x), Inches(y), Inches(w), Inches(h))
    pic._element.nvPicPr.cNvPr.set("descr", alt)
    pic._element.nvPicPr.cNvPr.set("name", name)
    if border:
        pic.line.color.rgb = EUC
        pic.line.width = Pt(1.5)
    return pic, w, h


def footer(s, t, y=7.05):
    text(s, MX, y, 12.1, 0.35, t, size=12, color=MUTED)


# ---------------------------------------------------------------- 1 Title
s = new_slide(
    "TIMING 0:00-0:20 (20 s)\nSPEAKER: A (Host).\nSAY: 'Imagine telling the worst week of your term to four different teams. "
    "This is Waypoint: tell it once.' Introduce the team and Track 3.\nCLICK: nothing; deck on slide 1.\n"
    "JUDGE QUESTION TO EXPECT: none yet. Keep the opening under 20 seconds so the problem gets its full time.")
box(s, 0, 0, 0.45, 7.5, fill=FOREST)
text(s, 1.0, 1.7, 11.5, 1.6, "Waypoint: tell it once", size=66, font=HEAD, bold=True)
text(s, 1.0, 3.3, 11.3, 1.0, "Joined-Up Case Management for student wellbeing", size=32, color=TERRA)
text(s, 1.0, 5.2, 11.3, 0.6, "[Team name]", size=28, bold=True)
text(s, 1.0, 5.8, 11.3, 0.6, "ServiceNow Virtual Co-Innovation Day  |  Track 3", size=24, color=MUTED)

# ---------------------------------------------------------------- 2 Hook
s = new_slide(
    "TIMING 0:20-0:45 (25 s)\nSPEAKER: A (Host).\nSAY: 'Meet Maya, a synthetic first-year. Overwhelmed by a studio deadline, "
    "sleeping badly. She needs counselling, her department, accessibility support and finance. Four teams. She tells the story four times, "
    "and nobody owns it.' Do not call her 'in crisis'.\nCLICK: nothing.\n"
    "JUDGE QUESTION TO EXPECT: 'Is Maya a real student?' Answer: synthetic persona, all data in the prototype is synthetic.")
heading(s, "Maya told her story four times.")
label_box(s, MX, 3.0, 2.3, 1.5, ["Maya Lin", ("first-year", {"size": 24, "bold": False})], FOREST, CREAM, size=28, font=HEAD)
teams = ["Counselling", "Academic", "Accessibility", "Finance"]
for i, t in enumerate(teams):
    y = 1.65 + i * 1.3
    arrow(s, 3.15, y + 0.28, 1.7, 0.5)
    label_box(s, 5.05, y, 3.3, 1.05, t, WHITE, FOREST, size=28, line=EUC)
    text(s, 8.55, y + 0.12, 3.9, 0.8, "tells it again", size=24, color=TERRA, anchor=MSO_ANCHOR.MIDDLE)
text(s, MX, 6.75, 12.1, 0.5, "Same story. Four teams. Nobody owns the case.", size=28, bold=True, color=TERRA)

# ---------------------------------------------------------------- 3 Problem
s = new_slide(
    "TIMING 0:45-2:00 (75 s)\nSPEAKER: B (Problem lead).\nSAY: 'The brief sets the scenario: a mid-sized university, a 40% rise in mental-health referrals, "
    "12 departments giving support in fragments, a typical 3-week wait for a first appointment. These numbers are the scenario, not our research.' "
    "Then: no owner, retold story, duplicate contact, handovers by email. 'Our primary user is the case coordinator; our student is Maya.'\n"
    "CLICK: nothing.\nJUDGE QUESTION TO EXPECT: 'Where do the numbers come from?' Answer: from the brief; we do not claim them as our findings.")
heading(s, "One university, three numbers")
stats = [("40%", "rise in mental-health referrals"), ("12", "departments, support in fragments"),
         ("3 weeks", "typical wait for a first appointment")]
for i, (n, l) in enumerate(stats):
    x = MX + i * 4.1
    box(s, x, 1.5, 3.9, 2.9, fill=WHITE, line=EUC)
    text(s, x, 1.6, 3.9, 1.3, n, size=54, font=HEAD, bold=True, color=TERRA, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.15, 2.95, 3.6, 0.9, l, size=24, align=PP_ALIGN.CENTER)
    text(s, x, 3.9, 3.9, 0.4, "from the brief", size=16, color=MUTED, align=PP_ALIGN.CENTER)
text(s, MX, 4.75, 12.1, 1.0,
     ["Maya retells her story. Coordinators chase inboxes.",
      "Nobody owns the case, and two teams contact her in one week."], size=26)
label_box(s, MX, 6.05, 5.9, 0.85, "User: the case coordinator", FOREST, CREAM, size=26)
label_box(s, MX + 6.2, 6.05, 5.9, 0.85, "Student: Maya, first-year", PALE, FOREST, size=26, line=EUC)

# ---------------------------------------------------------------- 4 Evidence
s = new_slide(
    "TIMING 1:45-2:30 (about 30 s; runs inside the Problem beat, finish by 2:30)\nSPEAKER: B (Problem lead).\n"
    "SAY: 'This is not only our scenario. The Department for Education's response to the national review of student suicide deaths expects universities to "
    "strengthen information sharing between academic and non-academic teams. Two ServiceNow customers show the same pattern in service management: "
    "At Imperial, the finance team alone used 20 of the university's 42 support inboxes, across 16 departments. Georgian College's executive director says a ServiceNow dashboard merges up to 12 screens into one. "
    "Those are service-management stories, not mental-health outcomes, and we do not claim Waypoint produced them.'\n"
    "CLICK: nothing. Do not use this slide as a shock opener; handle with care.\n"
    "JUDGE QUESTION TO EXPECT: 'Do these results come from your idea?' Answer: no. They are parallels, labelled as such.\n"
    "NOT USED ON PURPOSE: the Cambridge 10-working-day aim and the Student Minds '1 in 4' figure (both verified in docs/06, optional extras); the 169 case count (the DfE page says 'over 160').")
heading(s, "Why it matters")
box(s, MX, 1.5, 5.9, 4.5, fill=FOREST)
text(s, MX + 0.3, 1.7, 5.3, 0.5, "DEPARTMENT FOR EDUCATION RESPONSE", size=18, bold=True, color=PALE)
text(s, MX + 0.3, 2.25, 5.3, 3.0,
     "The national review of student suicide deaths looked at over 160 cases in 2023/24. Universities are expected to share information better between academic and non-academic teams.",
     size=26, color=CREAM)
box(s, MX + 6.2, 1.5, 5.9, 2.1, fill=WHITE, line=EUC)
text(s, MX + 6.4, 1.6, 5.5, 0.9, "Finance alone used 20 of 42 support inboxes", size=26, font=HEAD, bold=True, color=TERRA)
text(s, MX + 6.4, 2.6, 5.5, 0.9, "Imperial College London, 16 departments, per its ServiceNow story", size=22)
box(s, MX + 6.2, 3.9, 5.9, 2.1, fill=WHITE, line=EUC)
text(s, MX + 6.4, 4.0, 5.5, 0.9, "Up to 12 screens become one dashboard", size=26, font=HEAD, bold=True, color=TERRA)
text(s, MX + 6.4, 5.1, 5.5, 0.6, "Georgian College executive's figure, ServiceNow story", size=22)
text(s, MX, 6.15, 12.1, 0.4, "Imperial and Georgian: ServiceNow customer parallels. Service management, not mental-health outcomes.", size=18, bold=True, color=TERRA)
footer(s, "Sources: educationhub.blog.gov.uk/2025/05/supporting-students-in-crisis-how-were-supporting-students-with-their-mental-health-and-suicide-prevention/", y=6.85)
footer(s, "servicenow.com/uk/customers/imperial-college-london.html   |   servicenow.com/customers/georgian-college.html", y=7.1)

# ---------------------------------------------------------------- 5 Solution
s = new_slide(
    "TIMING 2:30-3:15 (45 s)\nSPEAKER: E (ServiceNow lead).\nSAY: 'Waypoint gives each student one shared case, with a lead team and contributing teams, "
    "and one timeline. Maya owns consent, per team and per field. A referral is a warm handover: the reason and a consent-minimised note travel with it, "
    "so nobody retells. And there is always one lead.' The front-door check-in is only how a case opens.\nCLICK: nothing.\n"
    "JUDGE QUESTION TO EXPECT: 'Isn't this just a ticketing tool with extra steps?' Answer: a ticket belongs to one team; a shared case belongs to the student, "
    "and each team sees its part through her consent.")
heading(s, "One shared case")
# diagram
cx, cy = 3.35, 4.2
nodes = [("Counselling (lead)", 0.75, 1.55), ("Academic", 4.15, 1.55), ("Accessibility", 0.75, 5.75), ("Finance", 4.15, 5.75)]
for t, x, y in nodes:
    ln = s.shapes.add_connector(1, Inches(cx), Inches(cy), Inches(x + 1.2), Inches(y + 0.42))
    ln.line.color.rgb = EUC
    ln.line.width = Pt(3)
for t, x, y in nodes:
    label_box(s, x, y, 2.4, 0.85, t, WHITE, FOREST, size=22, line=EUC)
label_box(s, cx - 1.35, cy - 0.7, 2.7, 1.4, ["Maya's case", ("one timeline", {"size": 22, "bold": False})], FOREST, CREAM, size=28, font=HEAD)
text(s, 0.75, 6.75, 5.8, 0.4, "Each line is a consent gate Maya controls.", size=18, color=MUTED)
pr = [("One case, one timeline", "Every team, same story."),
      ("Maya owns consent", "Per team, per field."),
      ("Warm handover", "The reason travels. Nobody retells."),
      ("One lead", "Nobody drops the ball.")]
for i, (a, b) in enumerate(pr):
    y = 1.55 + i * 1.3
    label_box(s, 7.2, y, 0.8, 0.8, str(i + 1), TERRA, WHITE, size=28, shape=MSO_SHAPE.OVAL)
    text(s, 8.2, y - 0.1, 4.6, 0.55, a, size=26, bold=True, font=HEAD)
    text(s, 8.2, y + 0.42, 4.6, 0.55, b, size=22)

# ---------------------------------------------------------------- 6 Prototype
s = new_slide(
    "TIMING 3:15-3:45 (30 s)\nSPEAKER: D (Demo narrator).\nSAY: 'Here is the journey the prototype supports: a check-in opens the case, teams join, "
    "consent gates what each sees, a warm handover carries the reason, overlap is caught, and the case closes with a follow-up. On the left is what Maya sees. "
    "On the right is what her counsellor sees: one summary, one timeline, only what she agreed to.' Say 'synthetic data' now.\n"
    "CLICK: nothing yet. Next slide is the live-demo switch.\n"
    "JUDGE QUESTION TO EXPECT: 'Is the check-in the product?' Answer: no, it is only how a case opens; the product is the shared case and consent.")
heading(s, "From check-in to closed, in one case")
steps = ["Check-in opens case", "Teams join", "Consent gates views", "Warm handover", "Overlap resolved", "Closed, follow-up"]
sw = 1.9
for i, t in enumerate(steps):
    x = MX + i * (sw + 0.14)
    label_box(s, x, 1.35, sw, 1.0, t, FOREST if i % 2 == 0 else PALE, CREAM if i % 2 == 0 else FOREST, size=22,
              shape=MSO_SHAPE.PENTAGON, line=None if i % 2 == 0 else EUC)
ih = 3.95
p1, w1, _ = picture(s, "a-care-team.png", "Maya's Your care team screen: one summary, her main contact Claire, and the four teams helping her, with the lead team marked.", 0.9, 2.55, h=ih)
p2, w2, _ = picture(s, "c-claire-case.png", "Claire's staff view of Maya's shared case: lead team and care team, a consent banner reading 3 of 4 fields, and the shared fields with check-ins locked.", 0.9 + w1 + 0.7, 2.55, h=ih)
text(s, 0.9, 6.55, w1, 0.4, "Maya sees her care team", size=20, bold=True, align=PP_ALIGN.CENTER)
text(s, 0.9 + w1 + 0.7, 6.55, w2, 0.4, "Claire sees one case, through consent", size=20, bold=True, align=PP_ALIGN.CENTER)
# right column: tiny key takeaway
text(s, 0.9 + w1 + w2 + 1.1, 3.4, 12.7 - (0.9 + w1 + w2 + 1.1), 2.5,
     ["Same case.", "Two views."], size=28, font=HEAD, bold=True, color=TERRA)

# ---------------------------------------------------------------- 7 Live demo
s = new_slide(
    "TIMING 3:45-7:15 (about 3.5 min live demo). SWITCH TO THE LIVE APP NOW (http://localhost:5173 or the deployed URL).\n"
    "SPEAKERS: C drives (says only 'now I will'), D narrates. Say 'synthetic data' in the first minute.\n"
    "BEFORE: Demo tab > Reset demo data. Use the in-app Pitch guide (docked at the bottom of the screen) and its Go and Next buttons.\n"
    "CLICKS (pitch guide steps in brackets):\n"
    "1 Claire opens Maya: Staff > Queue > Maya (guide step 2). Point at the lead team, then the clinical note visible to its author only.\n"
    "2 Switch to Priya (Academic Adviser), same case: locked fields (step 3).\n"
    "3 Back as Claire: Refer to another team > Financial Aid & Bursaries > Send referral with sharing off: kind block. Consent live: switch on Financial Aid, "
    "return as Claire, send again; handover note appears (step 4). Daniel: Staff > Referrals > Accept (step 5).\n"
    "4 As Claire: overlap flag, 'Let Academic lead' (step 6). Student > Your care team (step 7).\n"
    "5 Consent live as Priya: switch off 'Sharing with Academic Advising'; watch the Live effect bar go 3 to 0 (step 8). If time allows: Staff > Insights (step 9).\n"
    "FALLBACK: if the app fails, press on to the next two slides (backup screenshots) and say so plainly. 90-second fallback in docs/03-pitch-script.md.\n"
    "AFTER: return to this deck at slide 10 (How this runs on ServiceNow). Slides 8 and 9 are backup only; skip them if the demo worked.\n"
    "JUDGE QUESTION TO EXPECT: 'Is consent really enforced or just hidden in the UI?' Answer: it gates the staff view in the prototype; "
    "in ServiceNow it would be enforced server-side with ACLs. It cannot un-see what a team already read, and we say so.")
box(s, 0, 0, 13.333, 7.5, fill=FOREST)
text(s, MX, 0.5, 12, 1.2, "Live demo", size=60, font=HEAD, bold=True, color=CREAM)
demo = ["Claire opens Maya's one shared case", "Priya sees the same case, fields locked",
        "Warm handover to Financial Aid, accepted", "Overlap flag: Academic takes the lead",
        "Maya switches off sharing; the view locks"]
for i, t in enumerate(demo):
    y = 1.95 + i * 0.88
    label_box(s, MX, y, 0.7, 0.7, str(i + 1), TERRA, WHITE, size=26, shape=MSO_SHAPE.OVAL)
    text(s, MX + 0.95, y - 0.02, 11, 0.75, t, size=28, color=CREAM, anchor=MSO_ANCHOR.MIDDLE)
text(s, MX, 6.5, 12, 0.6, "Backup screenshots follow if the live demo fails.", size=24, color=PALE)

# ---------------------------------------------------------------- 8 Backup 1
s = new_slide(
    "BACKUP 1 of 2 (use only if the live demo fails; same 3:45-7:15 window)\nSPEAKER: D narrates, C advances slides.\n"
    "SAY (left): 'Same case, Priya's view. Check-ins are hatched and locked because Maya has not shared them with Academic Advising.' "
    "SAY (right): 'Claire's referral to Financial Aid. The warm handover note carries only what Maya agreed to share and leaves private notes out, "
    "so Maya will not have to repeat her story.'\nCLICK: advance with the arrow key.\n"
    "JUDGE QUESTION TO EXPECT: 'What happens if she says no?' Answer: with sharing off, the referral stops with a kind block ('Let's pause here'); "
    "an emergency override needs a reason and Maya can see it.")
heading(s, "Backup: same case, consent, handover")
ih = 4.55
picture(s, "d-priya-case.png", "Priya's view of Maya's case: summary, topics and bookings shared, and check-ins hatched and marked Locked.", 0.9, 1.55, h=ih)
pw = ih * 820 / 735
picture(s, "e-referral-dialog.png", "Referral dialog to Financial Aid and Bursaries showing the warm handover note preview that leaves out private notes, with the reason and the basis for sharing.", 0.9 + pw + 0.8, 1.55, h=ih)
ew = ih * 576 / 712
text(s, 0.9, 6.2, pw, 0.8, "Priya, Academic: check-ins locked", size=22, bold=True, align=PP_ALIGN.CENTER)
text(s, 0.9 + pw + 0.8, 6.2, ew + 1.6, 0.8, "Claire refers to Financial Aid: warm handover note", size=22, bold=True)

# ---------------------------------------------------------------- 9 Backup 2
s = new_slide(
    "BACKUP 2 of 2 (use only if the live demo fails)\nSPEAKER: D narrates.\n"
    "SAY: 'This is the Consent live split screen. Maya's choices on the left, Priya's staff view on the right. Before: Priya can see three of four fields. "
    "After Maya switches off sharing with Academic Advising: none of four, and the view locks.' Add: 'It stops further access; it cannot un-see what a team already read.'\n"
    "CLICK: advance with the arrow key; return to slide 10 afterwards.\n"
    "JUDGE QUESTION TO EXPECT: 'Does revoking delete what they saw?' Answer: no. It stops further access and blocks unsent or pending handover notes; we say so openly.")
heading(s, "Backup: consent switched off, view locks")
pw = 6.05
picture(s, "f1-consent-live-before.png", "Consent live split screen before: the Live effect bar reads Priya can see 3 of 4 fields.", 0.5, 1.7, w=pw)
picture(s, "f2-consent-live-after.png", "Consent live split screen after Maya switches off sharing with Academic Advising: the Live effect bar reads none of the 4 fields, 3 to 0, and Priya's fields are locked.", 0.5 + pw + 0.25, 1.7, w=pw)
text(s, 0.5, 4.85, pw, 0.5, "Before: Priya sees 3 of 4 fields", size=24, bold=True, align=PP_ALIGN.CENTER)
text(s, 0.5 + pw + 0.25, 4.85, pw, 0.5, "After: Maya switches it off, 0 of 4", size=24, bold=True, align=PP_ALIGN.CENTER, color=TERRA)
text(s, 0.5, 5.7, 12.3, 0.9, "Her choice gates the staff view. It stops further access; it cannot un-see what was read.", size=24)

# ---------------------------------------------------------------- 10 ServiceNow
s = new_slide(
    "TIMING 7:15-8:00 (45 s)\nSPEAKER: E (ServiceNow lead). Return to the deck after the demo.\n"
    "SAY: 'Waypoint is the design of the experience and the rules; ServiceNow would deliver it. Sense: live data through Workflow Data Fabric. "
    "Decide: the shared case is a CSM case in the workspace, with a Case Insights summary card and Guided Decisions for next-best-action, always a human decision. "
    "Act: the stage tracker is a Playbook and referral tasks are flows built in Workflow Studio. Secure: field-level consent maps to ACLs and role restrictions, "
    "and AI governance to AI Control Tower.'\n"
    "CLICK: nothing.\n"
    "NAMING NOTE (do not put on the slide): say 'ServiceNow Otto, which is replacing the Now Assist name' (servicenow.com/au/platform/otto.html, checked 2026-12-12); do not say 'just a rename'. Re-check the current "
    "product naming on servicenow.com before presenting. Verification status from docs/04: CSM case/workspace, Playbooks, Case Insights, Guided Decisions, Workflow Data Fabric "
    "verified on ServiceNow community articles. Flows are built in Workflow Studio. Field-level ACL design for consent, a Virtual Agent check-in opening a case, and overdue/SLA flow logic are NOT verified; AI Control Tower is now branded Super Intelligence Control Tower: "
    "say 'would be' and 'to confirm with an architect', never 'is'.\n"
    "JUDGE QUESTION TO EXPECT: 'Why not just use ServiceNow?' Answer: we would. Waypoint adds the consent model, the handover pattern and the metrics worth configuring.")
heading(s, "How this runs on ServiceNow")
cols = [("Sense", ["Live data:", "Workflow Data Fabric"]),
        ("Decide", ["Shared case: CSM case in Workspace", "Summary card: Case Insights", "Next best action: Guided Decisions"]),
        ("Act", ["Stage tracker: Playbook", "Referral tasks: Flows (Workflow Studio)"]),
        ("Secure", ["Field-level consent: ACLs and role restrictions", "AI governance: AI Control Tower"])]
cw = 2.7
for i, (t, items) in enumerate(cols):
    x = MX + i * (cw + 0.43)
    label_box(s, x, 1.55, cw, 0.9, t, FOREST if i != 3 else TERRA, CREAM if i != 3 else WHITE, size=28, font=HEAD)
    box(s, x, 2.6, cw, 3.7, fill=WHITE, line=EUC)
    paras = []
    for it in items:
        paras.append((it, {"size": 22}))
    text(s, x + 0.12, 2.7, cw - 0.24, 3.5, paras, size=22, space=10)
    if i < 3:
        arrow(s, x + cw + 0.05, 1.8, 0.33, 0.4, color=EUC)
text(s, MX, 6.5, 12.1, 0.6, "Waypoint designs the experience and the rules. ServiceNow would deliver it.", size=24, bold=True, color=TERRA)

# ---------------------------------------------------------------- 11 Honest scope
s = new_slide(
    "TIMING 8:00-8:30 (30 s)\nSPEAKER: F (Impact and ethics lead).\n"
    "SAY: 'Here is what is real. The consent gating, the shared case and timeline, referral flow, overlap detection and the leader panel all run on synthetic data in the browser. "
    "Mocked: there is no backend, no real sign-in, no notifications or integrations, and revoking cannot un-see what a team already read. "
    "ServiceNow would deliver server-side enforcement, workflows, live data and governed AI. No generative AI is used in the prototype.'\n"
    "CLICK: nothing.\n"
    "JUDGE QUESTION TO EXPECT: 'What is real and what is mocked?' Answer: this slide. Also: 'Where is the AI?' None in the prototype; triage is rule-based, no risk score decides care.")
heading(s, "Honest scope")
cols3 = [("Working in the prototype", FOREST, CREAM,
          ["Consent gates what each team sees", "Shared case and one timeline", "Referral with handover note", "Overlap detection", "Leader panel (synthetic data)"]),
         ("Mocked", PALE, FOREST,
          ["No backend, no real sign-in", "No notifications or integrations", "Revoking cannot un-see what was read", "Data lives in browser storage"]),
         ("Would be ServiceNow", TERRA, WHITE,
          ["Server-side ACLs", "CSM case and Playbooks", "Flows (Workflow Studio), notifications", "Workflow Data Fabric", "Case Insights, AI governance"])]
for i, (t, f, c, items) in enumerate(cols3):
    x = MX + i * 4.1
    label_box(s, x, 1.5, 3.9, 0.9, t, f, c, size=24, line=EUC if f == PALE else None)
    box(s, x, 2.55, 3.9, 4.2, fill=WHITE, line=EUC)
    text(s, x + 0.15, 2.65, 3.6, 4.0, [(it, {"size": 22}) for it in items], size=22, space=9)

# ---------------------------------------------------------------- 12 Impact
s = new_slide(
    "TIMING 8:30-9:30 (60 s)\nSPEAKER: F (Impact and ethics lead).\n"
    "CLICK (optional): Staff > Insights in the live app, or stay on the slide.\n"
    "SAY: 'For students: tell it once and see who is involved. For coordinators: one view, no chasing. For leaders: six measures: multi-team cases, stories told once, "
    "referral accept rate, time to first contact, overdue tasks and duplicate-outreach flags. These numbers are synthetic demo data; a pilot would take a baseline per team pair "
    "and measure. Stories told once counts accepted handovers; it is not a measured reduction in retelling. We do not claim results.' "
    "Ethics: consent over necessity, with an emergency override that needs a reason and that Maya can see; a human decides; no risk score decides care; a DPIA before any real data.\n"
    "JUDGE QUESTIONS TO EXPECT: 'How do you measure impact?' (baseline for a term, compare, add a student survey). "
    "'Consent versus necessity?' (override with mandatory reason, visible to Maya; the lawful basis is for the university's safeguarding and data protection leads). "
    "'Bias or chilling effect?' (rule-based, inspectable triage; pilot monitors access across groups; consent per team and field).")
heading(s, "What gets better")
rows = [("Students", "Tell it once. See who is involved."), ("Coordinators", "One view. No chasing."),
        ("Leaders", "Six measures across teams.")]
for i, (a, b) in enumerate(rows):
    y = 1.5 + i * 1.25
    box(s, MX, y, 5.3, 1.1, fill=WHITE, line=EUC)
    text(s, MX + 0.15, y + 0.05, 5.0, 0.5, a, size=24, bold=True, font=HEAD, color=TERRA)
    text(s, MX + 0.15, y + 0.52, 5.0, 0.5, b, size=22)
pic, w, h = picture(s, "g-insights.png", "Leader Insights panel: multi-team cases 4, handovers that passed a note 2, referral accept rate 100 percent, average 5.5 hours to first contact, overdue tasks 1, duplicate outreach flags 1, cases with a named lead 100 percent.", 6.2, 1.5, w=6.55)
text(s, 6.2, 1.5 + h + 0.05, 6.55, 0.5, "Synthetic demo data; measured on pilot", size=22, bold=True, color=TERRA)
label_box(s, MX, 5.4, 12.15, 1.45,
          [("Consent, not just necessity. A human decides. No risk scoring.", {"size": 24, "bold": True}),
           ("A DPIA comes before any real data.", {"size": 24, "bold": False})], FOREST, CREAM, size=24)

# ---------------------------------------------------------------- 13 Close
s = new_slide(
    "TIMING 9:30-10:00 (30 s)\nSPEAKER: A (Host).\n"
    "SAY: 'Maya told her story once. No student should have to tell their story twice. Next: a phased rollout with counselling and two neighbouring teams, "
    "co-designed with staff and students, with a DPIA first. Thank you.' Finish on Maya, not on technology. Offer questions.\n"
    "CLICK: nothing.\n"
    "JUDGE QUESTIONS TO EXPECT (Q&A led by F; full set in docs/03-pitch-script.md): data protection and DPIA; scalability (a browser prototype does not scale and does not claim to; "
    "the design is configuration of standard CSM patterns); what happens when a team declines a referral (a reason is required and the case stays with its lead); "
    "won't a shared timeline make students feel watched (consent per team and field, clinical notes stay with authors, she can see and revoke).")
box(s, 0, 0, 13.333, 7.5, fill=FOREST)
text(s, 0.9, 0.9, 11.6, 2.4, "No student should have to tell their story twice.", size=54, font=HEAD, bold=True, color=CREAM)
nxt = ["Phase 1: Counselling and two neighbouring teams", "Co-design with staff and students", "DPIA before any real data"]
for i, t in enumerate(nxt):
    y = 3.75 + i * 0.8
    box(s, 0.95, y + 0.2, 0.3, 0.3, fill=TERRA, shape=MSO_SHAPE.OVAL)
    text(s, 1.5, y, 11, 0.7, t, size=28, color=CREAM, anchor=MSO_ANCHOR.MIDDLE)
text(s, 0.9, 6.5, 11.6, 0.6, "Thank you.  [Team name]", size=28, bold=True, color=PALE)

prs.save(OUT)
print("saved", OUT, "slides:", len(prs.slides))



