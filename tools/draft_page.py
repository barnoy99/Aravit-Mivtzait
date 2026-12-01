# Listen-and-approve page for a draft phrase table (e.g. NEXT-CHECKPOINT.md):
# records each row's `say` in the app's Arabic voice, then builds a page with
# ▶, transliteration, 💡 and ✓ / ✗ / ✎ per phrase and a copy button.
# Publish <outdir>/index.html with <outdir>/audio.json as an artifact.
#
#   .venv\Scripts\python tools\draft_page.py NEXT-CHECKPOINT.md <outdir>          # record missing
#   .venv\Scripts\python tools\draft_page.py NEXT-CHECKPOINT.md <outdir> 5 12     # re-record rows
#   python tools/draft_page.py NEXT-RAID.md <outdir> --no-audio   # text only (no voice service)
#
# Table rows: | # | stage | he | tr | ar | say | bd (lines split by ‖) |
import asyncio, base64, html, json, os, re, sys

md, outdir = sys.argv[1], sys.argv[2]
no_audio = '--no-audio' in sys.argv
redo = {a for a in sys.argv[3:] if not a.startswith('--')}
title = open(md, encoding='utf-8').readline().lstrip('# ').strip()
rows = []
for line in open(md, encoding='utf-8'):
    c = [x.strip() for x in line.strip().strip('|').split('|')]
    if len(c) == 7 and c[0].isdigit():
        rows.append(dict(n=c[0], stage=c[1], he=c[2], tr=c[3], ar=c[4], say=c[5], bd=[b.strip() for b in c[6].split('‖')]))
for r in rows:
    if re.search('[א-ת]', r['say']):
        sys.exit(f"row {r['n']}: Hebrew letters in say: {r['say']}")

adir = os.path.join(outdir, 'audio')
os.makedirs(adir, exist_ok=True)

async def record():
    import edge_tts
    for r in rows:
        p = os.path.join(adir, r['n'] + '.mp3')
        if os.path.exists(p) and r['n'] not in redo:
            continue
        await edge_tts.Communicate(r['say'], 'ar-SY-LaithNeural', rate='-10%').save(p)
        print('recorded', r['n'])
if no_audio:
    audio = {}
else:
    asyncio.run(record())
    audio = {r['n']: base64.b64encode(open(os.path.join(adir, r['n'] + '.mp3'), 'rb').read()).decode() for r in rows}
json.dump(audio, open(os.path.join(outdir, 'audio.json'), 'w'))

def trh(s):  # '+' before a letter = doubled, bold like the app
    return re.sub(r"\+([א-ת](?:[֑-ׇ]|')*)", r'<b>\1</b>', html.escape(s, quote=False))
def bdh(s):  # pointed words are transliteration: bold
    return re.sub(r'(\S*[ְ-ׇ]\S*)', r'<b>\1</b>', html.escape(s, quote=False))

parts, stage = [], None
for r in rows:
    if r['stage'] != stage:
        if stage is not None:
            parts.append('</ul></section>')
        stage = r['stage']
        parts.append(f'<section class="stage"><h2>{html.escape(stage)}</h2><ul class="rows">')
    parts.append(
        f'<li class="row" data-n="{r["n"]}" data-he="{html.escape(r["he"])}">'
        f'<button class="play" type="button" aria-label="השמע {r["n"]}">▶</button>'
        f'<div class="txt"><div class="he"><span class="num">{r["n"]}</span>{html.escape(r["he"])}</div>'
        f'<div class="tr">{trh(r["tr"])}</div>'
        f'<ul class="bd">' + ''.join(f'<li>{bdh(b)}</li>' for b in r['bd']) + '</ul></div>'
        f'<div class="btns"><button class="b-keep" type="button" aria-label="מאושר" aria-pressed="false">✓</button>'
        f'<button class="b-drop" type="button" aria-label="לא נכון" aria-pressed="false">✗</button>'
        f'<button class="b-note" type="button" aria-label="הערה" aria-pressed="false">✎</button></div>'
        f'<div class="note" hidden><input type="text" id="note-{r["n"]}" placeholder="מה לתקן: מילה אחרת, הגייה, ניסוח…"></div></li>')
parts.append('</ul></section>')

page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'draft_template.html'), encoding='utf-8').read()
key = re.sub(r'\W+', '-', os.path.basename(md).lower())
page = (page.replace('{{TITLE}}', html.escape(title)).replace('{{NAME}}', html.escape(title.split(':')[0])).replace('{{COUNT}}', str(len(rows)))
            .replace('{{KEY}}', key).replace('{{ROWS}}', ''.join(parts)))
# "- stage: id phrase · id phrase" lines = existing phrases proposed for the task.
existing = [l[2:].strip() for l in open(md, encoding='utf-8') if l.startswith('- ') and ':' in l]
if existing:
    box = ('<section class="stage"><h2>משפטים קיימים למשימה</h2><p style="padding:0 12px">כבר מאושרים. '
           'אם אחד מהם לא מתאים, כותבים את המספר שלו בהערה בצ\'אט.</p><ul style="padding:0 28px 12px">' +
           ''.join(f'<li><b>{html.escape(e.split(":")[0])}</b>: {html.escape(e.split(":", 1)[1].strip())}</li>' for e in existing) +
           '</ul></section>')
    page = page.replace('<main><div class="wrap">', '<main><div class="wrap">' + box, 1)
if no_audio:   # no ▶: the page is for reading the Arabic; recordings come after approval
    page = page.replace('</style>', '.play, #playall { display: none !important; } li.row { grid-template-columns: 1fr auto !important; } '
                        '@media (max-width: 480px) { .btns { grid-column: 2 !important; } }</style>', 1)
    page = page.replace("לוחצים ▶ ושומעים את ליית'. ", 'בלי שמע בשלב הזה: ההקלטות נעשות אחרי האישור. ', 1)
open(os.path.join(outdir, 'index.html'), 'w', encoding='utf-8').write(page)
print(len(rows), 'rows ->', outdir)
