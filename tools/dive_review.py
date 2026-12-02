# Listen-and-approve page for Dive In chapters (dive.js), on the same template as
# review_page.py: each recorded item with its chapter, group, badge and meaning, and
# ✓ / ✗ / ✎ with a copy button. Items that are a whole approved phrase ("= phrase N")
# are left out; "new" items are tagged חדש, words cut from a phrase "ממשפט N".
# Publish <outdir>/index.html with <outdir>/audio.json as an artifact.
#
#   python tools/dive_review.py . <outdir>              # every chapter
#   python tools/dive_review.py . <outdir> sun pron     # only these chapter keys
#   python tools/dive_review.py . <outdir> --sounds r   # the הגייה page (sounds.js), section keys
import base64, html, json, os, re, sys

args = [a for a in sys.argv[1:] if a != '--sounds']
SOUNDS = '--sounds' in sys.argv
proj, outdir = args[0], args[1]
only = set(args[2:])
SRC, DIR = ('sounds.js', 'sounds') if SOUNDS else ('dive.js', 'dive')
os.makedirs(outdir, exist_ok=True)
un = lambda s: s.replace("\\'", "'").replace('\\\\', '\\')
Q = r"'((?:[^'\\]|\\.)*)'"
items, audio, seen = [], {}, set()
chap = 'הגייה' if SOUNDS else ''
sec = grp = ''
ckey = None
for line in open(os.path.join(proj, SRC), encoding='utf-8'):
    m = re.match(r"  \{ key: " + Q + r", (?:soon: true, )?title: " + Q, line)
    if m:
        ckey, chap = m.group(1), un(m.group(2))
        continue
    m = re.match(r"\s+\{ key: " + Q + r", tab: " + Q, line)
    if m:
        sec = un(m.group(2))
        if SOUNDS:
            ckey = m.group(1)   # on the הגייה page a section is what you pick
        continue
    m = re.match(r"\s+\{ title: " + Q, line)
    if m:
        grp = un(m.group(1))
        continue
    m = re.match(r"\s+\{ k: " + Q + r", l: " + Q + r", tr: " + Q + r", he: " + Q + r", say: " + Q + r" \},?\s*(?://\s*(.*))?$", line)
    if not m or (only and ckey not in only):
        continue
    k, l, tr, he, note = m.group(1), un(m.group(2)), un(m.group(3)), un(m.group(4)), (m.group(6) or '').strip()
    if not note or note.startswith('=') or note == 'chapter 1' or k in seen:   # approved already
        continue
    seen.add(k)
    path = os.path.join(proj, 'audio', DIR, k + '.mp3')
    if os.path.exists(path):
        audio[k] = base64.b64encode(open(path, 'rb').read()).decode()
    n = len(items) + 1
    tag = '<span class="tag new">חדש</span>' if note == 'new' else f'<span class="tag">{html.escape(note.replace("from phrase", "ממשפט"))}</span>'
    trh = re.sub(r"\+([א-ת](?:'|[֑-ׇ])*)", r'<b>\1</b>', html.escape(tr, quote=False))
    where = chap + (' · ' + sec if sec not in chap else '') + ' · ' + grp
    label = f'{he} ({l})' if l not in ('?', he) else he
    items.append(f'<li data-id="{html.escape(k)}" data-n="{n}" data-he="{html.escape(label)}"><button class="play" type="button" aria-label="השמע {n}">▶</button>'
                 f'<div class="txt"><div class="num">{n} · {html.escape(where)}{tag}</div><div class="he">{html.escape(label)}</div>'
                 f'<div class="tr">{trh}</div></div>'
                 f'<div class="btns"><button class="b-keep" type="button" aria-label="מאשר" aria-pressed="false">✓</button>'
                 f'<button class="b-drop" type="button" aria-label="לא מאשר" aria-pressed="false">✗</button>'
                 f'<button class="b-note" type="button" aria-label="הערה" aria-pressed="false">✎</button></div>'
                 f'<div class="note" hidden><input type="text" placeholder="מה לתקן? (מילה, הגייה, תעתיק, תרגום…)" aria-label="הערה לפריט {n}"></div></li>')
json.dump(audio, open(os.path.join(outdir, 'audio.json'), 'w'))
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'review_template.html'), encoding='utf-8').read()
swaps = [
    ('<h1>{{COUNT}} המשפטים, בקול הסורי</h1>', '<h1>צלילה לעומק: {{COUNT}} דוגמאות חדשות</h1>'),
    ('בדיוק כמו באפליקציה: הסדר, התעתיק, ההקלטה ופירוק המילים (💡). ▶ ליד משפט משמיע אותו; הכפתור למעלה משמיע את כולם ברצף מהמשפט שעל המסך.',
     'כל הדוגמאות בפרקים שעוד לא אישרת, לפי הסדר באפליקציה, בקול של לאית. <b>חדש</b> = ערבית חדשה (נקבה, רבים, זמנים, מספרים). <b>ממשפט N</b> = מילה מתוך משפט שכבר אישרת, בהקלטה משלה. משפטים שלמים שכבר אישרת לא מופיעים כאן. ▶ משמיע; הכפתור למעלה משמיע הכל ברצף.'),
    ('<title>ערבית מבצעית: כל המשפטים</title>', '<title>צלילה לעומק: אישור הדוגמאות</title>'),
    ("var SKEY = 'arabic-review-all'", "var SKEY = 'arabic-review-dive'"),
    ("var lines = ['כל המשפטים: סימונים'];", "var lines = ['צלילה לעומק: סימונים'];"),
]
if SOUNDS:
    swaps = [(a, b.replace('צלילה לעומק', 'הגייה').replace('arabic-review-dive', 'arabic-review-sounds')
              .replace('בקול של לאית', 'בקול של תַּיְם (ירדני, לאט)')) for a, b in swaps]
for a, b in swaps:
    assert a in page, a
    page = page.replace(a, b)
page = page.replace('{{ITEMS}}', ''.join(items)).replace('{{COUNT}}', str(len(items)))
open(os.path.join(outdir, 'index.html'), 'w', encoding='utf-8').write(page)
print(len(items), 'items,', len(audio), 'recordings;', round(os.path.getsize(os.path.join(outdir, 'audio.json')) / 1e6, 1), 'MB')
