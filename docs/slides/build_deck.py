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
SPEAKER_TAGS = []


def new_slide(notes, speaker, dark=False):
    s = prs.slides.add_slide(BLANK)
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = CREAM
    s.notes_slide.notes_text_frame.text = notes
    SPEAKER_TAGS.append((s, speaker, dark))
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
s = new_slide("TIMING: 0:00-0:20 (20 s). Speaker 1 owns 0:00-2:00, slides 1-4.\nSPEAKER: 1\nSAY: 'Imagine telling the worst week of your term to four different teams. This is Waypoint: tell it once.' Introduce the team of five and Track 3. Keep it under 20 seconds.\nCLICK: nothing; deck on slide 1.\nHANDOFF: 'First, meet Maya.' (advance to slide 2)\nLIKELY JUDGE QUESTION: None yet. Keep the opening short so the problem gets its time.", 'Speaker 1', dark=False)
box(s, 0, 0, 0.45, 7.5, fill=FOREST)
text(s, 1.0, 1.7, 11.5, 1.6, "Waypoint: tell it once", size=66, font=HEAD, bold=True)
text(s, 1.0, 3.3, 11.3, 1.0, "Joined-Up Case Management for student wellbeing", size=32, color=TERRA)
text(s, 1.0, 4.7, 11.3, 0.6, "[Team name]", size=28, bold=True)
text(s, 1.0, 5.3, 11.3, 0.5, "Team of five", size=22, color=MUTED)
text(s, 1.0, 5.95, 11.3, 0.6, "ServiceNow Virtual Co-Innovation Day  |  Track 3", size=24, color=MUTED)

# ---------------------------------------------------------------- 2 Hook
s = new_slide("TIMING: 0:20-0:45 (25 s).\nSPEAKER: 1\nSAY: 'Meet Maya, a synthetic first-year. Overwhelmed by a studio deadline, sleeping badly. She needs counselling, her department, accessibility support and finance. Four teams. She tells the story four times, and nobody owns it.' Do not call her 'in crisis'.\nCLICK: nothing.\nHANDOFF: 'That is one student. Here is the scale of it.' (advance)\nLIKELY JUDGE QUESTION: 'Is Maya a real student?' Answer: synthetic persona; all prototype data is synthetic.", 'Speaker 1', dark=False)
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
s = new_slide("TIMING: 0:45-1:25 (40 s).\nSPEAKER: 1\nSAY: 'The brief sets the scenario: a mid-sized university, a 40% rise in mental-health referrals, 12 departments giving support in fragments, a typical 3-week wait for a first appointment. These numbers are the scenario, not our research.' Then: no owner, retold story, duplicate contact, handovers by email. 'Our primary user is the case coordinator; our student is Maya.'\nCLICK: nothing.\nHANDOFF: 'And this pattern is not only ours.' (advance)\nLIKELY JUDGE QUESTION: 'Where do the numbers come from?' Answer: the brief; we do not claim them as our findings.", 'Speaker 1', dark=False)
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
s = new_slide("TIMING: 1:25-1:57 (32 s). Finish by 2:00.\nSPEAKER: 1\nSAY: 'The Department for Education's response to the national review of student suicide deaths expects universities to strengthen information sharing between academic and non-academic teams. Two ServiceNow customers show the same pattern in service management: at Imperial, finance alone used 20 of 42 support inboxes across 16 departments; Georgian College's executive director says a ServiceNow dashboard merges up to 12 screens into one. Service-management stories, not mental-health outcomes; we do not claim Waypoint produced them.'\nCLICK: nothing. Do not use this slide as a shock opener; handle with care.\nNOT USED ON PURPOSE: the Cambridge 10-working-day aim and the Student Minds '1 in 4' figure (optional extras); the 169 case count (the DfE page says 'over 160').\nHANDOFF: 'So what would a joined-up answer look like? Speaker 2 will show you.' Speaker 2 takes over and advances to slide 5.\nLIKELY JUDGE QUESTION: 'Do these results come from your idea?' Answer: no. They are parallels, labelled as such.", 'Speaker 1', dark=False)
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
s = new_slide("TIMING: 2:00-2:38 (38 s). Speaker 2 owns 2:00-3:00, slides 5-6.\nSPEAKER: 2\nSAY: 'Waypoint gives each student one shared case, with a lead team and contributing teams, and one timeline. Maya owns consent, per team and per field. A referral is a warm handover: the reason and a consent-minimised note travel with it, so nobody retells. And there is always one lead.' The front-door check-in is only how a case opens.\nCLICK: nothing.\nHANDOFF: 'Here is how that looks in the prototype.' (advance to slide 6)\nLIKELY JUDGE QUESTION: 'Isn't this just a ticketing tool with extra steps?' Answer: a ticket belongs to one team; a shared case belongs to the student, and each team sees its part through her consent.", 'Speaker 2', dark=False)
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
s = new_slide("TIMING: 2:38-2:57 (19 s). Finish by 3:00.\nSPEAKER: 2\nSAY: 'The journey: a check-in opens the case, teams join, consent gates what each sees, a warm handover carries the reason, overlap is caught, and the case closes with a follow-up. Left is what Maya sees; right is what her counsellor sees: one summary, one timeline, only what she agreed to.' Say 'synthetic data' now.\nCLICK: advance to slide 7, then SPEAKER 3 SWITCHES TO THE LIVE APP (http://localhost:5173 or the deployed URL). Demo tab should already be reset (see slide 7).\nHANDOFF: 'Speaker 3 will now show you Maya's case, live.'\nLIKELY JUDGE QUESTION: 'Is the check-in the product?' Answer: no, it is only how a case opens; the product is the shared case and consent.", 'Speaker 2', dark=False)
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
s = new_slide("TIMING: 3:00-7:00 (4 min live demo). Speaker 3 3:00-5:00, Speaker 4 5:00-7:00.\nSPEAKER: 3 then 4. Say 'synthetic data' in the first minute.\nBEFORE THE CALL (whoever drives): Demo > Reset demo data > Yes, reset.\nSPEAKER 3 (3:00-5:00) CLICK PATH:\n1 Student view: Maya > 'Your care team'. Point at the one summary and the lead team.\n2 Staff > Claire > Maya's case. Show the shared timeline and the consent lens.\n3 Switch role to Priya: same case, locked fields.\n4 Consent live > turn Academic Advising off. Read the Live effect bar: 3 to 0 fields.\nSAY (S3): 'One case, one timeline, and Maya's choice decides what each team sees. Her switch locked Priya's view at once.'\nHANDOFF S3 to S4: 'Now Speaker 4 will show what happens when Claire tries to hand Maya over to another team.'\nSPEAKER 4 (5:00-7:00) CLICK PATH:\n1 Switch back to Claire. 'Refer to another team' > Financial Aid with sharing off: kind block. Cancel.\n2 In the student column, switch Financial Aid ON. Refer again and send; the handover note appears.\n3 Staff > Referrals: Daniel accepts the pending Accessibility handover.\n4 Maya's case: 'Let Academic lead'; the overlap flag clears.\n5 Staff > Insights.\nSAY (S4): 'Without consent, the referral stops kindly. With it, the reason travels and nobody retells.'\nHANDOFF S4 to S5: return the deck to slide 10. 'Speaker 5 will now show how this would run on ServiceNow.'\nFALLBACK: if the app fails, say so plainly and advance to slides 8 and 9 (backup screenshots). Speaker 3 covers the consent screens; Speaker 4 the referral.\nLIKELY JUDGE QUESTION: 'Is consent really enforced or just hidden in the UI?' Answer: it gates the staff view in the prototype; in ServiceNow it would be enforced server-side with ACLs. It cannot un-see what a team already read, and we say so.", 'Speaker 3 then Speaker 4', dark=True)
box(s, 0, 0, 13.333, 7.5, fill=FOREST, shape=MSO_SHAPE.RECTANGLE)
text(s, MX, 0.5, 12, 1.2, "Live demo", size=60, font=HEAD, bold=True, color=CREAM)
demo = ["Claire opens Maya's one shared case", "Priya sees the same case, fields locked",
        "Warm handover: Accessibility accepts", "Overlap flag: Academic takes the lead",
        "Maya switches off sharing; the view locks"]
for i, t in enumerate(demo):
    y = 1.95 + i * 0.88
    label_box(s, MX, y, 0.7, 0.7, str(i + 1), TERRA, WHITE, size=26, shape=MSO_SHAPE.OVAL)
    text(s, MX + 0.95, y - 0.02, 11, 0.75, t, size=28, color=CREAM, anchor=MSO_ANCHOR.MIDDLE)
text(s, MX, 6.5, 12, 0.6, "Backup screenshots follow if the live demo fails.", size=24, color=PALE)

# ---------------------------------------------------------------- 8 Backup 1
s = new_slide("TIMING: BACKUP 1 of 2, only if the live demo fails; same 3:00-7:00 window.\nSPEAKER: 3 (left screenshot), then 4 (right screenshot).\nSAY (S3, left): 'Same case, Priya's view. Check-ins are hatched and locked because Maya has not shared them with Academic Advising.'\nSAY (S4, right): 'Claire's referral to Financial Aid. The warm handover note carries only what Maya agreed to share and leaves private notes out, so Maya will not have to repeat her story.'\nCLICK: advance with the arrow key at the change of speaker.\nHANDOFF: S3 to S4 on the right screenshot; S4 to S5 after slide 9 or 10.\nLIKELY JUDGE QUESTION: 'What happens if she says no?' Answer: with sharing off, the referral stops with a kind block ('Let's pause here'); an emergency override needs a reason and Maya can see it.", 'Backup: Speaker 3 then Speaker 4', dark=False)
heading(s, "Backup: same case, consent, handover")
ih = 4.55
picture(s, "d-priya-case.png", "Priya's view of Maya's case: summary, topics and bookings shared, and check-ins hatched and marked Locked.", 0.9, 1.55, h=ih)
pw = ih * 820 / 735
picture(s, "e-referral-dialog.png", "Referral dialog to Financial Aid and Bursaries showing the warm handover note preview that leaves out private notes, with the reason and the basis for sharing.", 0.9 + pw + 0.8, 1.55, h=ih)
ew = ih * 576 / 712
text(s, 0.9, 6.2, pw, 0.8, "Priya, Academic: check-ins locked", size=22, bold=True, align=PP_ALIGN.CENTER)
text(s, 0.9 + pw + 0.8, 6.2, ew + 1.6, 0.8, "Claire refers to Financial Aid: warm handover note", size=22, bold=True)

# ---------------------------------------------------------------- 9 Backup 2
s = new_slide("TIMING: BACKUP 2 of 2, only if the live demo fails; within Speaker 3's 3:00-5:00 or Speaker 4's slot, whichever has the consent step.\nSPEAKER: 3.\nSAY: 'This is the Consent live split screen. Maya's choices on the left, Priya's staff view on the right. Before: Priya can see three of four fields. After Maya switches off sharing with Academic Advising: none of four, and the view locks.' Add: 'It stops further access; it cannot un-see what a team already read.'\nCLICK: advance with the arrow key; go to slide 10 afterwards.\nHANDOFF: 'Speaker 5 will now show how this would run on ServiceNow.'\nLIKELY JUDGE QUESTION: 'Does revoking delete what they saw?' Answer: no. It stops further access and blocks unsent or pending handover notes; we say so openly.", 'Backup: Speaker 3', dark=False)
heading(s, "Backup: consent switched off, view locks")
pw = 6.05
picture(s, "f1-consent-live-before.png", "Consent live split screen before: the Live effect bar reads Priya can see 3 of 4 fields.", 0.5, 1.7, w=pw)
picture(s, "f2-consent-live-after.png", "Consent live split screen after Maya switches off sharing with Academic Advising: the Live effect bar reads none of the 4 fields, 3 to 0, and Priya's fields are locked.", 0.5 + pw + 0.25, 1.7, w=pw)
text(s, 0.5, 4.85, pw, 0.5, "Before: Priya sees 3 of 4 fields", size=24, bold=True, align=PP_ALIGN.CENTER)
text(s, 0.5 + pw + 0.25, 4.85, pw, 0.5, "After: Maya switches it off, 0 of 4", size=24, bold=True, align=PP_ALIGN.CENTER, color=TERRA)
text(s, 0.5, 5.7, 12.3, 0.9, "Her choice gates the staff view. It stops further access; it cannot un-see what was read.", size=24)

# ---------------------------------------------------------------- 10 ServiceNow
s = new_slide("TIMING: 7:00-7:50 (50 s). Speaker 5 owns 7:00-9:30, slides 10-13.\nSPEAKER: 5\nSAY: 'Waypoint is the design of the experience and the rules; ServiceNow would deliver it. Sense: live data through Workflow Data Fabric. Decide: the shared case is a CSM case in the workspace, with a Case Insights summary card and Guided Decisions for next-best-action, always a human decision. Act: the stage tracker is a Playbook and referral tasks are flows built in Workflow Studio. Secure: field-level consent maps to ACLs and role restrictions, and AI governance to AI Control Tower.'\nCLICK: Speaker 4 returns the deck from the live app to slide 10 (slides 8 and 9 are backup only; skip them if the demo worked).\nNAMING NOTE (do not put on the slide): say 'ServiceNow Otto, which is replacing the Now Assist name' (servicenow.com/au/platform/otto.html, checked 2026-12-12); do not say 'just a rename'. Re-check product naming on servicenow.com before presenting. Verified (docs/04): CSM case/workspace, Playbooks, Case Insights, Guided Decisions, Workflow Data Fabric; flows are built in Workflow Studio. NOT verified: field-level ACL design for consent, a Virtual Agent check-in opening a case, overdue/SLA flow logic. AI Control Tower is now branded Super Intelligence Control Tower. Say 'would be' and 'to confirm with an architect', never 'is'.\nHANDOFF: 'So what is real today, and what is mocked?' (advance)\nLIKELY JUDGE QUESTION: 'Why not just use ServiceNow?' Answer: we would. Waypoint adds the consent model, the handover pattern and the metrics worth configuring.", 'Speaker 5', dark=False)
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
s = new_slide("TIMING: 7:50-8:15 (25 s).\nSPEAKER: 5\nSAY: 'Here is what is real. The consent gating, the shared case and timeline, referral flow, overlap detection and the leader panel all run on synthetic data in the browser. Mocked: no backend, no real sign-in, no notifications or integrations, and revoking cannot un-see what a team already read. ServiceNow would deliver server-side enforcement, workflows, live data and governed AI. No generative AI is used in the prototype.'\nCLICK: nothing.\nHANDOFF: 'Now, what gets better, and how we would measure it.' (advance)\nLIKELY JUDGE QUESTION: 'What is real and what is mocked?' Answer: this slide. Also 'Where is the AI?' None in the prototype; triage is rule-based, no risk score decides care.", 'Speaker 5', dark=False)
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
s = new_slide("TIMING: 8:15-9:15 (60 s).\nSPEAKER: 5\nSAY: 'For students: tell it once and see who is involved. For coordinators: one view, no chasing. For leaders: seven measures: multi-team cases, stories told once, referral accept rate, time to first contact, overdue tasks and duplicate-outreach flags. These numbers are synthetic demo data; a pilot would take a baseline per team pair and measure. Stories told once counts accepted handovers; it is not a measured reduction in retelling. We do not claim results.' Ethics: consent over necessity, with an emergency override that needs a reason and that Maya can see; a human decides; no risk score decides care; a DPIA before any real data.\nCLICK: optional: show Staff > Insights in the live app, or stay on the slide.\nHANDOFF: 'Which brings us back to Maya.' (advance)\nLIKELY JUDGE QUESTION: 'How do you measure impact?' (baseline for a term, compare, add a student survey). 'Consent versus necessity?' (override with mandatory reason, visible to Maya; lawful basis is for the university's safeguarding and data protection leads). 'Bias or chilling effect?' (rule-based, inspectable triage; pilot monitors access across groups; consent per team and field).", 'Speaker 5', dark=False)
heading(s, "What gets better")
rows = [("Students", "Tell it once. See who is involved."), ("Coordinators", "One view. No chasing."),
        ("Leaders", "Seven measures across teams.")]
for i, (a, b) in enumerate(rows):
    y = 1.5 + i * 1.25
    box(s, MX, y, 5.3, 1.1, fill=WHITE, line=EUC)
    text(s, MX + 0.15, y + 0.05, 5.0, 0.5, a, size=24, bold=True, font=HEAD, color=TERRA)
    text(s, MX + 0.15, y + 0.52, 5.0, 0.5, b, size=22)
pic, w, h = picture(s, "g-insights.png", "Leader Insights panel: multi-team cases 4, handovers that passed a note 2, referral accept rate 100 percent, average 5.5 hours to first contact, overdue tasks 1, duplicate outreach flags 1, cases with a named lead 100 percent.", 6.2, 1.5, w=6.55)
text(s, 6.2, 1.5 + h + 0.05, 6.55, 0.5, "Synthetic demo data; to be measured in a pilot", size=22, bold=True, color=TERRA)
label_box(s, MX, 5.4, 12.15, 1.45,
          [("Consent, not just necessity. A human decides. No risk scoring.", {"size": 24, "bold": True}),
           ("A DPIA comes before any real data.", {"size": 24, "bold": False})], FOREST, CREAM, size=24)

# ---------------------------------------------------------------- 13 Close
s = new_slide("TIMING: 9:15-9:30 (15 s). Buffer 9:30-10:00 for questions or overrun.\nSPEAKER: 5\nSAY: 'Maya told her story once. No student should have to tell their story twice. Next: a phased rollout with counselling and two neighbouring teams, co-designed with staff and students, with a DPIA first. Thank you.' Finish on Maya, not on technology. Offer questions.\nCLICK: nothing.\nHANDOFF: No next speaker. Invite questions; Speaker 5 leads Q&A and passes demo questions to Speakers 3 or 4 and ServiceNow mapping questions to Speaker 5.\nLIKELY JUDGE QUESTION: Data protection and DPIA; scalability (a browser prototype does not scale and does not claim to; the design is configuration of standard CSM patterns); a team declining a referral (a reason is required and the case stays with its lead); 'won't a shared timeline make students feel watched?' (consent per team and field, clinical notes stay with authors, she can see and revoke).", 'Speaker 5', dark=True)
box(s, 0, 0, 13.333, 7.5, fill=FOREST, shape=MSO_SHAPE.RECTANGLE)
text(s, 0.9, 0.9, 11.6, 2.4, "No student should have to tell their story twice.", size=54, font=HEAD, bold=True, color=CREAM)
nxt = ["Phase 1: Counselling and two neighbouring teams", "Co-design with staff and students", "DPIA before any real data"]
for i, t in enumerate(nxt):
    y = 3.75 + i * 0.8
    box(s, 0.95, y + 0.2, 0.3, 0.3, fill=TERRA, shape=MSO_SHAPE.OVAL)
    text(s, 1.5, y, 11, 0.7, t, size=28, color=CREAM, anchor=MSO_ANCHOR.MIDDLE)
text(s, 0.9, 6.5, 11.6, 0.6, "Thank you.  [Team name]", size=28, bold=True, color=PALE)
text(s, 0.9, 7.0, 11.6, 0.4, "Team of five", size=18, color=PALE)

# speaker tags drawn last so they sit on top of full-bleed dark backgrounds
for sl, spk, dk in SPEAKER_TAGS:
    text(sl, 8.3, 0.08, 4.43, 0.3, spk, size=12, color=PALE if dk else MUTED, bold=True, align=PP_ALIGN.RIGHT)

prs.save(OUT)
print("saved", OUT, "slides:", len(prs.slides))





