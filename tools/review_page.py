# Read-and-listen page for the owner, built from the app's own data.js + audio/:
# every phrase in app order with its transliteration, word breakdown (💡) and
# recording. Publish <outdir>/index.html with <outdir>/audio.json as an artifact.
#
#   python tools/review_page.py . <outdir>
import base64, html, json, os, re, sys

proj, outdir = sys.argv[1], sys.argv[2]
os.makedirs(outdir, exist_ok=True)
src = open(os.path.join(proj, 'data.js'), encoding='utf-8').read()
un = lambda s: s.replace("\\'", "'").replace('\\\\', '\\')
items, audio = [], {}
for rank, m in enumerate(re.finditer(
        r"\{ id: (\d+), cat: '([^']*)',\s*he: '((?:[^'\\]|\\.)*)', tr: '((?:[^'\\]|\\.)*)',.*?bd: \[(.*?)\] \}", src, re.S), 1):
    pid, cat, he, tr = m.group(1), m.group(2), un(m.group(3)), un(m.group(4))
    bd = [un(s) for s in re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(5))]
    audio[pid] = base64.b64encode(open(os.path.join(proj, 'audio', pid + '.mp3'), 'rb').read()).decode()
    # '+' before a letter marks it doubled; bold like the app. Pointed words in a breakdown are transliteration.
    trh = re.sub(r"\+([א-ת](?:'|[֑-ׇ])*)", r'<b>\1</b>', html.escape(tr, quote=False))
    bdh = ''.join('<li>' + re.sub(r'(\S*[ְ-ׇ]\S*)', r'<b>\1</b>', html.escape(l, quote=False)) + '</li>' for l in bd)
    items.append(f'<li data-id="{pid}"><button class="play" type="button" aria-label="השמע {rank}">▶</button>'
                 f'<div class="txt"><div class="num">{rank} · {html.escape(cat)}</div><div class="he">{html.escape(he)}</div>'
                 f'<div class="tr">{trh}</div><ul class="bd">{bdh}</ul></div></li>')
json.dump(audio, open(os.path.join(outdir, 'audio.json'), 'w'))
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'review_template.html'), encoding='utf-8').read()
page = page.replace('{{ITEMS}}', ''.join(items)).replace('{{COUNT}}', str(len(items)))
open(os.path.join(outdir, 'index.html'), 'w', encoding='utf-8').write(page)
print(len(items), 'phrases;', round(os.path.getsize(os.path.join(outdir, 'audio.json')) / 1e6, 1), 'MB')
