# Read-listen-and-approve page for the owner, built from the app's own data.js + audio/:
# every phrase in app order with its transliteration, word breakdown (💡), recording,
# task stage, and ✓ / ✗ / ✎ per phrase with a copy button for the verdicts.
# Publish <outdir>/index.html with <outdir>/audio.json as an artifact.
#
#   python tools/review_page.py . <outdir>              # every phrase
#   python tools/review_page.py . <outdir> 150-188 12   # only these ids
import base64, html, json, os, re, sys

proj, outdir = sys.argv[1], sys.argv[2]
only = set()
for a in sys.argv[3:]:
    lo, _, hi = a.partition('-')
    only.update(str(i) for i in range(int(lo), int(hi or lo) + 1))
os.makedirs(outdir, exist_ok=True)
src = open(os.path.join(proj, 'data.js'), encoding='utf-8').read()
un = lambda s: s.replace("\\'", "'").replace('\\\\', '\\')
items, audio = [], {}
# Task stages per phrase id, e.g. {'114': ['מחסום · עצירת הרכב']}
stage = {}
tasks = re.search(r'var TASKS = \[(.*?)\n\];', src, re.S).group(1)
for tm in re.finditer(r"name: '([^']*)', stages: \[(.*?)(?=name: '|$)", tasks, re.S):
    for sm in re.finditer(r"t: '([^']*)', ids: \[([\d, ]*)\]", tm.group(2)):
        for i in re.findall(r'\d+', sm.group(2)):
            stage.setdefault(i, []).append(tm.group(1) + ' · ' + sm.group(1))
for rank, m in enumerate(re.finditer(
        r"\{ id: (\d+), cat: '([^']*)',\s*he: '((?:[^'\\]|\\.)*)', tr: '((?:[^'\\]|\\.)*)',.*?bd: \[(.*?)\] \}", src, re.S), 1):
    pid, cat, he, tr = m.group(1), m.group(2), un(m.group(3)), un(m.group(4))
    if only and pid not in only:
        continue
    bd = [un(s) for s in re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(5))]
    audio[pid] = base64.b64encode(open(os.path.join(proj, 'audio', pid + '.mp3'), 'rb').read()).decode()
    # '+' before a letter marks it doubled; bold like the app. Pointed words in a breakdown are transliteration.
    trh = re.sub(r"\+([א-ת](?:'|[֑-ׇ])*)", r'<b>\1</b>', html.escape(tr, quote=False))
    bdh = ''.join('<li>' + re.sub(r'(\S*[ְ-ׇ]\S*)', r'<b>\1</b>', html.escape(l, quote=False)) + '</li>' for l in bd)
    tags = ''.join(f'<span class="tag">{html.escape(t)}</span>' for t in stage.get(pid, []))
    items.append(f'<li data-id="{pid}" data-n="{rank}" data-he="{html.escape(he)}"><button class="play" type="button" aria-label="השמע {rank}">▶</button>'
                 f'<div class="txt"><div class="num">{rank} · {html.escape(cat)}{tags}</div><div class="he">{html.escape(he)}</div>'
                 f'<div class="tr">{trh}</div><ul class="bd">{bdh}</ul></div>'
                 f'<div class="btns"><button class="b-keep" type="button" aria-label="מאשר" aria-pressed="false">✓</button>'
                 f'<button class="b-drop" type="button" aria-label="לא מאשר" aria-pressed="false">✗</button>'
                 f'<button class="b-note" type="button" aria-label="הערה" aria-pressed="false">✎</button></div>'
                 f'<div class="note" hidden><input type="text" placeholder="מה לתקן? (מילה, הגייה, ניסוח, תרגום…)" aria-label="הערה למשפט {rank}"></div></li>')
json.dump(audio, open(os.path.join(outdir, 'audio.json'), 'w'))
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'review_template.html'), encoding='utf-8').read()
page = page.replace('{{ITEMS}}', ''.join(items)).replace('{{COUNT}}', str(len(items)))
open(os.path.join(outdir, 'index.html'), 'w', encoding='utf-8').write(page)
print(len(items), 'phrases;', round(os.path.getsize(os.path.join(outdir, 'audio.json')) / 1e6, 1), 'MB')
