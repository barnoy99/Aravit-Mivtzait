# Make the how-to video (VIDEO-SCRIPT.md) as one vertical MP4 for WhatsApp.
#
#   1. Hila (he-IL-HilaNeural) reads every narration line → video/build/tts/*.mp3
#   2. Edge (Playwright, headless) captures the app at phone size (360×640 @2x,
#      scaled into 720×1080) from the dev server at http://localhost:8100/index.html?local
#   3. Title cards and the subtitle band (720×200) are rendered as HTML → PNG
#   4. ffmpeg: one segment per line (picture on top, subtitle band below, the line's
#      audio), then all segments joined → video/aravit-mivtzait-howto.mp4
#
#   .venv\Scripts\pip install edge-tts playwright
#   (the arabic dev server running on port 8100, ffmpeg installed)
#   .venv\Scripts\python tools\make_video.py
#
# The narration lines below ARE the script: keep them in step with VIDEO-SCRIPT.md.
# `say` is what Hila reads when it differs from the subtitle: single Hebrew letters
# are read by name, and words she misreads get niqqud (owner, 2026-12-02: אלף was
# "elef", מחזור "mahzor", חופשיות "hofshiyut", הגייה "higya").
import asyncio, glob, hashlib, json, os, shutil, subprocess, sys

import edge_tts
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'video')
BUILD = os.path.join(OUT, 'build')
APP = 'http://localhost:8100/'
FINAL = os.path.join(OUT, 'aravit-mivtzait-howto.mp4')
CODE = '1234'   # a test code, never a soldier's

def find_ffmpeg(name):
    p = shutil.which(name)
    if p: return p
    hits = glob.glob(os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Microsoft', 'WinGet', 'Packages', 'Gyan.FFmpeg*', '*', 'bin', name + '.exe'))
    if hits: return hits[0]
    sys.exit(name + ' not found')
FFMPEG, FFPROBE = find_ffmpeg('ffmpeg'), find_ffmpeg('ffprobe')

A = 'כל מה שצריך לדעת'
HF = 'יָדַיִם חוֹפְשִׁיּוֹת'   # read as hofshiyot, not hofshiyut
FENCE = 'סיור מול הגדר'      # the task shown as the example (owner, 2026-12-03)
# (section label, picture, subtitle, options). options: say (what Hila reads),
# clip (a file the app plays), phrase (a phrase's Arabic: the owner's recording
# when there is one, as the app plays it), pause (seconds of silence).
# Each example phrase appears once, so the video shows many (owner, 2026-12-03).
STEPS = [
    (A, 'card_open', 'ערבית מבצעית: המשפטים שצריך בשטח,', {}),
    (A, 'card_open', 'בערבית המדוברת של האזור, בלי צורך לקרוא בערבית.', {}),
    (A, 'card_open', 'הדקה הראשונה של הסרטון הזה היא כל מה שצריך בשביל להתחיל.', {}),
    (A, 'signin', 'נכנסים עם הקוד האישי שקיבלתם.', {}),
    (A, 'home_learn', 'באפליקציה יש כמה חלקים. הראשון: למידה.', {}),
    (A, 'learn_1', 'פשוט לומדים לפי סדר החשיבות:', {}),
    (A, 'learn_4', 'מהקצרים והשימושיים ביותר, כמו "תעצור את הרכב",', {}),
    (A, 'learn_4_play', 'וַקִּף אִסַּיָּארַה', {'phrase': 4}),
    (A, 'learn_2', 'ו"אל תזוז",', {}),
    (A, 'learn_206', 'ועד המורכבים יותר, כמו "אסור להיות בתחום של 200 מטר מהגדר",', {'say': 'ועד המורכבים יותר, כמו אסור להיות בתחום של מאתיים מטר מהגדר,'}),
    (A, 'learn_55', 'או "תביא איתך את כל התרופות שאתה צריך".', {}),
    (A, 'learn_3_play', 'בלמידה שומעים את המשפט וחוזרים בקול.', {}),
    (A, 'learn_3_know', 'כשיודעים אותו לגמרי בעל פה, מסמנים "למדתי".', {}),
    (A, 'home_hf', 'ואז, הדרך הטובה ביותר ללמוד, בלי ספק: ידיים חופשיות, עם אוזניה באוזן.', {'say': 'ואז, הדרך הטובה ביותר ללמוד, בלי ספק: %s, עם אוזניה באוזן.' % HF}),
    (A, 'hf_he', 'שומעים בעברית, מנסים לשלוף את המשפט בערבית, ומקבלים את התשובה.', {}),
    (A, 'hf_he', 'אל תזוז!', {'clip': 'audio/he/2.mp3'}),
    (A, 'hf_try', '…', {'pause': 1.4}),
    (A, 'hf_ar', 'מָא תִתְחַרַכִּשׁ', {'phrase': 2}),
    (A, 'card_a4', 'זה כל מה שצריך כדי להתחיל. מכאן, פרטים למי שרוצה.', {}),

    ('הכנה למשימה', 'home_task', 'לקראת משימה מתאמנים עליה: בוחרים אותה במסך הראשי של האפליקציה, חסם בדרך, יזומות או סיור מול הגדר.', {'say': 'לקראת משימה מתאמנים עליה: בוחרים אותה במסך הראשי של האפליקציה, חֲסַם בַּדֶּרֶךְ, יזומות או סיור מול הגדר.'}),
    ('הכנה למשימה', 'learn_task', 'המשפטים מגיעים לפי הסדר שבו אומרים אותם בשטח.', {}),
    ('הכרטיס', 'learn_word', 'נגיעה במילה מראה את המילה המקבילה.', {}),
    ('הכרטיס', 'learn_bd', 'ולמה יש נורה? כי שינון כמו תוכי נשכח מהר, ומה שמבינים נשאר.', {}),
    ('הכרטיס', 'learn_bd', 'הנורה מפרקת כל מילה לחלקיה, כדי לראות ממה המשפט בנוי ואיך השפה עובדת.', {}),
    ('הכרטיס', 'help_q', 'ושני כללי קריאה שכדאי להכיר מראש: ק נשמעת כמו א,', {'say': 'ושני כללי קריאה שכדאי להכיר מראש: האות קוף נשמעת כמו אָלֶף,'}),
    ('הכרטיס', 'help_bold', 'ואות מודגשת מחזיקים יותר זמן.', {}),
    ('למדתי ופח', 'learn_56_know', 'משפט שאתם כבר שולטים בו יוצא מהלמידה, ונשאר לחזרה.', {}),
    ('למדתי ופח', 'learn_bin', 'משפט שלא רלוונטי לכם? הפח מעביר אותו לסל המחזור,', {'say': 'משפט שלא רלוונטי לכם? הפח מעביר אותו לסל המִחְזוּר,'}),
    ('למדתי ופח', 'list_bin', 'ומ"כל המשפטים" אפשר להחזיר אותו.', {'say': 'ומכל המשפטים אפשר להחזיר אותו.'}),
    ('כוכב', 'learn_star', 'משפט קשה, או ששווה לחזור אליו? מסמנים בכוכב,', {}),
    ('כוכב', 'hf_staronly', 'ו"⭐ בלבד" מתרגל רק אותם.', {'say': 'וכוכב בלבד מתרגל רק אותם.'}),
    ('ידיים חופשיות', 'home_hf', 'ידיים חופשיות מתאים לנסיעה, להליכה, או לכל סיטואציה שבה אפשר להיות עם אוזניה באוזן.', {'say': '%s מתאים לנסיעה, להליכה, או לכל סיטואציה שבה אפשר להיות עם אוזניה באוזן.' % HF}),
    ('ידיים חופשיות', 'card_screen', 'אם המסך בידיים חופשיות נכבה אחרי דקה או שתיים, מאריכים את זמן כיבוי המסך בהגדרות הטלפון,', {'say': 'אם המסך ב%s נכבה אחרי דקה או שתיים, מאריכים את זמן כיבוי המסך בהגדרות הטלפון,' % HF}),
    ('ידיים חופשיות', 'card_screen', 'וזה ממשיך דקות ארוכות בלי לגעת בכלום.', {}),
    ('בשקט', 'home_silent', 'בסביבה שצריך לשמור בה על שקט: "בשקט".', {'say': 'בסביבה שצריך לשמור בה על שקט: בשקט.'}),
    ('בשקט', 'silent_hidden', 'רואים עברית, אומרים בראש, נוגעים כדי לגלות.', {}),
    ('בשקט', 'silent_know', 'ידעתם לחלוטין, בלי ספק? מסמנים "ידעתי".', {}),
    ('בשטח', 'home_list', 'ובשטח עצמו, "כל המשפטים" הם שליפה מהירה:', {'say': 'ובשטח עצמו, כל המשפטים הם שליפה מהירה:'}),
    ('בשטח', 'list_task_play', 'בוחרים סיור מול הגדר, וכל משפט מחכה בשלב שלו, עם השמעה.', {}),
    ('צלילה לעומק', 'home_dive', 'מי שרוצה להרחיב את ההבנה של השפה: צלילה לעומק.', {}),
    ('צלילה לעומק', 'dive_list', 'הכי חשוב שם, ולפי הסדר: "איך קוראים את התעתיק", ואז "הגייה".', {'say': 'הכי חשוב שם, ולפי הסדר: איך קוראים את התעתיק, ואז הֲגִיָּה.'}),
    ('צלילה לעומק', 'chapter_tr', 'הדוגמאות בכוונה מתוך המשפטים שלנו.', {}),
    ('לסיום', 'card_install', 'שמים את האפליקציה במסך הבית של הטלפון שלכם,', {}),
    ('לסיום', 'card_homescreen', 'והיא עובדת גם בלי קליטה.', {}),
    ('לסיום', 'home_help', 'וכל ההסבר מחכה תמיד ב"איך זה עובד".', {'say': 'וכל ההסבר מחכה תמיד באיך זה עובד.'}),
    ('לסיום', 'card_end', 'בהצלחה!', {'say': 'בהצלחה.'}),
]

RATE = '+15%'   # Hila brisker than the app's prompts, so part A fits the first minute
FONT = '<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Hebrew:wght@400;600;700;800&family=Noto+Serif+Hebrew:wght@600&display=swap" rel="stylesheet">'
BASE_CSS = """* { box-sizing: border-box; margin: 0; } html, body { width: 100%; height: 100%; }
body { font-family: 'Noto Sans Hebrew', 'Segoe UI', sans-serif; direction: rtl; }"""


def run(args):
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def duration(path):
    r = subprocess.run([FFPROBE, '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                       check=True, capture_output=True, text=True)
    return float(r.stdout.strip())


# ── 1. Narration ──────────────────────────────────────
def tts_path(text):
    return os.path.join(BUILD, 'tts', hashlib.sha1((RATE + text).encode('utf-8')).hexdigest()[:12] + '.mp3')


async def record_all():
    os.makedirs(os.path.join(BUILD, 'tts'), exist_ok=True)
    for _, _, sub, opt in STEPS:
        if 'clip' in opt or 'pause' in opt or 'phrase' in opt: continue
        text = opt.get('say', sub)
        p = tts_path(text)
        if not os.path.exists(p):
            for attempt in range(5):   # the service sometimes drops a request
                try:
                    await edge_tts.Communicate(text, 'he-IL-HilaNeural', rate=RATE).save(p); break
                except Exception:
                    if os.path.exists(p): os.remove(p)
                    if attempt == 4: raise
                    await asyncio.sleep(3 * (attempt + 1))
            print('tts', text)


# A phrase's Arabic as the app plays it: the owner's recording (Firebase rec/p/p<id>,
# readable by anyone) when there is one, else audio/<id>.mp3.
DB = 'https://grey-3141-default-rtdb.europe-west1.firebasedatabase.app/'


def phrase_audio(pid):
    import base64, urllib.request
    rec = json.load(urllib.request.urlopen(DB + 'rec/p/p%d.json' % pid, timeout=30))
    if not rec or not rec.get('wav'):
        return os.path.join(ROOT, 'audio', '%d.mp3' % pid)
    p = os.path.join(BUILD, 'rec', 'p%d-%s.wav' % (pid, rec.get('t')))
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        b64 = rec['wav'].split(',', 1)[-1]   # plain base64 or a data: URL
        open(p, 'wb').write(base64.b64decode(b64))
        print('owner recording', pid)
    return p


def step_audio(sub, opt):
    if 'phrase' in opt: return phrase_audio(opt['phrase'])
    if 'clip' in opt: return os.path.join(ROOT, opt['clip'])
    return tts_path(opt.get('say', sub))


# ── 2. Screens ────────────────────────────────────────
TAP_JS = """(sel) => {
  const el = document.querySelector(sel); if (!el) return false;
  el.scrollIntoView({ block: 'nearest' });
  const r = el.getBoundingClientRect(), d = document.createElement('div');
  d.className = 'vid-tap';
  Object.assign(d.style, { position: 'fixed', left: (r.left + r.width / 2 - 24) + 'px', top: (r.top + r.height / 2 - 24) + 'px',
    width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(194,132,31,0.35)',
    border: '3px solid #C2841F', zIndex: 9999, pointerEvents: 'none' });
  document.body.appendChild(d); return true;
}"""


def capture_screens(pw):
    shots = os.path.join(BUILD, 'shots'); os.makedirs(shots, exist_ok=True)
    browser = pw.chromium.launch(channel='msedge', headless=True)
    ctx = browser.new_context(viewport={'width': 360, 'height': 640}, device_scale_factor=2, locale='he-IL')
    page = ctx.new_page()

    def state(patch):
        page.evaluate("""(p) => { const k = 'arabic_state_' + p.code; const s = JSON.parse(localStorage.getItem(k) || '{}');
          Object.assign(s, p.patch); localStorage.setItem(k, JSON.stringify(s)); }""", {'code': CODE, 'patch': patch})

    def reload():   # the browser restores the old scroll position on reload: start every screen at its top
        page.reload(); page.wait_for_timeout(700)
        page.evaluate("() => { window.scrollTo(0, 0); document.querySelectorAll('.screen').forEach(e => e.scrollTop = 0); }")

    def shot(name, tap=None):
        page.evaluate("() => document.querySelectorAll('.vid-tap').forEach(e => e.remove())")
        if tap: page.evaluate(TAP_JS, tap)
        page.wait_for_timeout(150)
        page.screenshot(path=os.path.join(shots, name + '.png'))
        page.evaluate("() => document.querySelectorAll('.vid-tap').forEach(e => e.remove())")

    def go(sel):   # click the first visible match (hidden screens hold look-alikes)
        ok = page.evaluate("""(sel) => { const el = [...document.querySelectorAll(sel)].find(e => e.checkVisibility());
          if (!el) return false; el.click(); return true; }""", sel)
        if not ok: sys.exit('nothing visible to click: ' + sel)
        page.wait_for_timeout(350)

    page.goto(APP + 'index.html?local')
    page.evaluate("(c) => { localStorage.clear(); localStorage.setItem('arabic_user', JSON.stringify({ code: c }));"
                  " localStorage.setItem('arabic_state_' + c, JSON.stringify({ helpSeen: true, lastScreen: 'home' })); }", CODE)
    reload()
    page.evaluate("() => document.fonts.ready")

    fence = 'task:fence'
    # Main screen: the fence-patrol task, then each mode's row, where it sits
    shot('home_task', '#home-tasks [data-theme="%s"]' % fence)
    for go_to in ['learn', 'hf', 'silent', 'list', 'dive', 'help']:
        shot('home_' + go_to, '.home-rows [data-go="%s"]' % go_to)
    page.evaluate("() => window.scrollTo(0, 0)")
    # Learn, by importance: a different phrase for each point
    def learn_at(pid, theme=''):
        state({'theme': theme, 'lastScreen': 'learn', 'learnPosBy': {theme or '*': pid} if pid else {}}); reload()
    learn_at(0); shot('learn_1')
    learn_at(4); shot('learn_4'); shot('learn_4_play', '#learn-play')   # "תעצור את הרכב." (owner's pick)
    learn_at(2); shot('learn_2')
    learn_at(206); shot('learn_206')
    learn_at(55); shot('learn_55')
    learn_at(3); shot('learn_3_play', '#learn-play'); shot('learn_3_know', '#learn-know')
    learn_at(56); shot('learn_56_know', '#learn-know')
    # The card: "מה יש לך ביד?" – tapping ביד lights up בְּאִידַכּ; its 💡
    learn_at(107)
    go('#learn-he .w[data-i="3"]'); shot('learn_word', '#learn-he .w[data-i="3"]'); go('#learn-he .w[data-i="3"]')
    go('#learn-bd'); shot('learn_bd', '#learn-bd'); go('#learn-bd')
    # ⭐ on "תעצור בצד."
    learn_at(82); go('#learn-star'); shot('learn_star', '#learn-star')
    # A task in Learn: the fence patrol on "מה אתה עושה ליד הגדר?" (owner's pick)
    learn_at(190, fence); shot('learn_task')
    state({'theme': '', 'learnPosBy': {}}); reload()
    # Hands-free on "אל תזוז!" (shown as it looks while playing, without playing)
    state({'lastScreen': 'hf', 'hfPos': {'new': 2}}); reload()
    def hf(caption, reveal):
        page.evaluate("""(a) => { document.getElementById('hf-caption').textContent = a[0];
          document.getElementById('hf-tr').style.visibility = a[1] ? 'visible' : 'hidden';
          document.getElementById('hf-toggle').textContent = '⏸ עצור'; }""", [caption, reveal])
    hf('בעברית…', False); shot('hf_he')
    hf('עכשיו להגיד בערבית…', False); shot('hf_try')
    hf('בערבית (1/3)', True); shot('hf_ar')
    shot('hf_staronly', '#hf-options [data-staronly]')
    # Silent
    state({'lastScreen': 'silent', 'slPos': {'new': 19}}); reload()   # תוריד את החלון
    shot('silent_hidden', '#sl-body .card')
    go('#sl-advance'); shot('silent_know', '#sl-know')
    # The list as a cheat sheet: the fence patrol, stage by stage
    state({'lastScreen': 'list', 'theme': ''}); reload()
    go('#list-themes [data-theme-pick="%s"]' % fence)
    page.evaluate("""() => { const li = [...document.querySelectorAll('#list .item')].find(x => x.textContent.includes('ליד הגדר'));
      li.scrollIntoView({ block: 'center' }); li.querySelector('[data-act="play"]').id = 'vid-target'; }""")
    page.wait_for_timeout(200)
    shot('list_task_play', '#vid-target')
    # Dive In
    state({'lastScreen': 'dive', 'theme': ''}); reload()
    shot('dive_list', '#dive-list [data-chapter="tr"]')
    go('#dive-list [data-chapter="tr"]'); shot('chapter_tr')
    go('[data-go="dive"]')
    go('#dive-list [data-chapter="sounds"]'); shot('chapter_sounds')
    # Help page: top, the ק rule, the bold rule, adding to the phone's home screen
    go('[data-go="dive"]'); go('[data-go="home"]')
    go('.home-rows [data-go="help"]'); page.evaluate("() => window.scrollTo(0, 0)"); shot('help_top')
    def help_at(text, name):
        page.evaluate("""(t) => { const h = [...document.querySelectorAll('#screen-help h3')].find(x => x.textContent.includes(t));
          h.style.scrollMarginTop = '64px'; h.scrollIntoView({ block: 'start' }); }""", text)
        page.wait_for_timeout(200); shot(name)
    help_at('ק נשמעת', 'help_q'); help_at('אות מודגשת', 'help_bold'); help_at('למסך הבית', 'help_home')
    # Recycle bin (last: it changes the progress)
    page.evaluate("() => window.scrollTo(0, 0)")
    learn_at(202)   # "תעמוד במקום, אל תתקרב."
    go('#learn-bin'); shot('learn_bin', '#toast-undo')
    state({'lastScreen': 'list', 'theme': fence}); reload()
    page.evaluate("() => document.getElementById('list-bin').scrollIntoView({ block: 'end' })"); page.wait_for_timeout(200)
    shot('list_bin', '#list-bin')
    # Sign-in with the test code typed
    page.evaluate("() => { localStorage.removeItem('arabic_user'); }"); reload()
    page.fill('#in-code', CODE); page.evaluate("() => document.activeElement.blur()")
    shot('signin', '#btn-signin')
    browser.close()


# ── 3. Cards and subtitle bands ───────────────────────
CARD_CSS = BASE_CSS + """
body { background: #F3F0E6; color: #1E2318; display: flex; flex-direction: column; align-items: center;
  justify-content: center; text-align: center; padding: 70px 60px; gap: 28px; }
img { width: 150px; height: 150px; border-radius: 34px; }
h1 { font-size: 76px; font-weight: 800; color: #3F4E2A; line-height: 1.1; }
.sub { font-size: 38px; color: #565C4C; line-height: 1.35; }
.big { font-size: 46px; font-weight: 800; background: #3F4E2A; color: #fff; padding: 26px 34px; border-radius: 26px; line-height: 1.3; }
.shot { position: relative; width: 620px; border-radius: 28px; overflow: hidden; border: 3px solid #DDD8C8; }
.shot img { display: block; width: 100%; height: auto; border-radius: 0; }
.ring { position: absolute; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%;
  border: 6px solid #C2841F; background: rgba(194,132,31,0.18); }
.path { font-size: 40px; font-weight: 700; background: #FFFDF7; border: 3px solid #DDD8C8; border-radius: 24px; padding: 26px 30px; line-height: 1.5; }
"""
CARDS = {
    'card_open': '<img src="%sicon-512.png"><h1>ערבית מבצעית</h1><p class="sub">המשפטים שצריך בשטח,<br>בערבית המדוברת של האזור</p>'
                 '<p class="big">הדקה הראשונה בסרטון<br>= כל מה שצריך להתחלה</p>' % APP,
    'card_a4': '<h1>זה כל מה שצריך ✓</h1><p class="sub">מכאן: פרטים, למי שרוצה</p>',
    'card_screen': '<h1>המסך נכבה?</h1><p class="path">הגדרות הטלפון<br>← תצוגה<br>← זמן כיבוי המסך</p><p class="sub">מאריכים, וידיים חופשיות<br>ממשיך בלי לגעת בכלום</p>',
    'card_install': '<h1>למסך הבית</h1><p class="path">אנדרואיד (Chrome):<br>⋮ ← הוספה למסך הבית</p>'
                    '<p class="path">אייפון (Safari):<br>שיתוף ⬆ ← הוספה למסך הבית</p>',
    'card_end': '<img src="%sicon-512.png"><h1>בהצלחה!</h1><p class="sub">הכל מוסבר גם באפליקציה,<br>ב"איך זה עובד"</p>' % APP,
}
BAND_CSS = BASE_CSS + """
body { background: #1E2318; color: #fff; display: flex; flex-direction: column; justify-content: center;
  align-items: center; text-align: center; padding: 14px 34px 18px; gap: 8px; }
.sec { font-size: 22px; font-weight: 700; color: #E2B45E; letter-spacing: 0.02em; }
.line { font-size: 31px; font-weight: 600; line-height: 1.35; }
.tr { font-family: 'Noto Serif Hebrew', serif; font-size: 40px; color: #F6E8CC; }
"""


def render_html(pw):
    os.makedirs(os.path.join(BUILD, 'cards'), exist_ok=True)
    os.makedirs(os.path.join(BUILD, 'bands'), exist_ok=True)
    browser = pw.chromium.launch(channel='msedge', headless=True)
    page = browser.new_page(viewport={'width': 720, 'height': 1080})

    def html(css, body):
        return '<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">' + FONT + '<style>' + css + '</style></head><body>' + body + '</body></html>'

    shot = os.path.join(OUT, 'home-screen.png')
    if os.path.exists(shot):
        import base64
        src = 'data:image/png;base64,' + base64.b64encode(open(shot, 'rb').read()).decode()
        CARDS['card_homescreen'] = ('<h1>מסך הבית</h1><div class="shot"><img src="%s">'
                                    '<span class="ring" style="left:38.5%%;top:30%%"></span></div>'
                                    '<p class="sub">אחרי פתיחה אחת עם קליטה,<br>עובדת גם בלי קליטה</p>' % src)
    for name, body in CARDS.items():
        page.set_content(html(CARD_CSS, body), wait_until='networkidle'); page.evaluate("() => document.fonts.ready")
        page.screenshot(path=os.path.join(BUILD, 'cards', name + '.png'))
    page.set_viewport_size({'width': 720, 'height': 200})
    for i, (sec, _, sub, opt) in enumerate(STEPS):
        is_tr = 'phrase' in opt
        cls = 'line tr' if is_tr else 'line'
        body = '<div class="sec"></div><div class="%s"></div>' % cls
        page.set_content(html(BAND_CSS, body), wait_until='networkidle')
        page.evaluate("(a) => { document.querySelector('.sec').textContent = a[0]; document.querySelector('.line').textContent = a[1]; return document.fonts.ready; }", [sec, sub])
        page.screenshot(path=os.path.join(BUILD, 'bands', '%02d.png' % i))
    browser.close()


# ── 4. Assemble ───────────────────────────────────────
def picture(name):
    if name == 'card_homescreen' and not os.path.exists(os.path.join(BUILD, 'cards', name + '.png')):
        name = 'card_install'   # no video/home-screen.png
    p = os.path.join(BUILD, 'cards' if name.startswith('card_') else 'shots', name + '.png')
    if not os.path.exists(p): sys.exit('missing picture ' + p)
    return p


def assemble():
    segdir = os.path.join(BUILD, 'seg'); os.makedirs(segdir, exist_ok=True)
    listing = []
    total = 0.0
    for i, (sec, pic, sub, opt) in enumerate(STEPS):
        top, band, seg = picture(pic), os.path.join(BUILD, 'bands', '%02d.png' % i), os.path.join(segdir, '%02d.mp4' % i)
        if 'pause' in opt:
            audio, d = ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono'], opt['pause']
        else:
            src = step_audio(sub, opt)
            audio, d = ['-i', src], duration(src) + (0.3 if ('clip' in opt or 'phrase' in opt) else 0.15)
        if i + 1 < len(STEPS) and STEPS[i + 1][0] != sec: d += 0.5   # a breath between topics
        run([FFMPEG, '-y', '-loop', '1', '-framerate', '30', '-i', top, '-loop', '1', '-framerate', '30', '-i', band] + audio +
            ['-filter_complex', '[0:v]scale=-2:1080,pad=720:1080:(ow-iw)/2:0:color=0xF3F0E6[t];[t][1:v]vstack=inputs=2,format=yuv420p[v];[2:a]aresample=44100,apad[a]',
             '-map', '[v]', '-map', '[a]', '-t', '%.3f' % d, '-r', '30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '22',
             '-tune', 'stillimage', '-c:a', 'aac', '-b:a', '128k', '-ac', '1', '-ar', '44100', seg])
        listing.append("file '%s'" % seg.replace('\\', '/'))
        total += d
    lst = os.path.join(BUILD, 'list.txt')
    open(lst, 'w', encoding='utf-8').write('\n'.join(listing) + '\n')
    run([FFMPEG, '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', FINAL])
    print('video: %s  (%.1f s, %.1f MB)' % (FINAL, duration(FINAL), os.path.getsize(FINAL) / 1e6))
    # Where each topic starts, for checking against VIDEO-SCRIPT.md
    t, last = 0.0, None
    for i, (sec, pic, sub, opt) in enumerate(STEPS):
        if sec != last: print('  %d:%04.1f  %s' % (t // 60, t % 60, sec)); last = sec
        t += duration(os.path.join(segdir, '%02d.mp4' % i))


if __name__ == '__main__':
    os.makedirs(BUILD, exist_ok=True)
    asyncio.run(record_all())
    with sync_playwright() as pw:
        capture_screens(pw)
        render_html(pw)
    assemble()
