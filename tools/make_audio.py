# Record the app's audio from data.js.
#   Arabic: each phrase's `say` in Microsoft's Syrian male voice (ar-SY-LaithNeural)
#           → audio/<id>.mp3   (owner's pick, 2026-11-30)
#   Hebrew: each phrase's `he` in Microsoft's Hebrew female voice (he-IL-HilaNeural)
#           → audio/he/<id>.mp3 (owner's pick, 2026-11-30)
#
#   python -m venv .venv && .venv\Scripts\pip install edge-tts
#   .venv\Scripts\python tools\make_audio.py              # Arabic, only missing files
#   .venv\Scripts\python tools\make_audio.py 5 43         # Arabic, re-record these ids
#   .venv\Scripts\python tools\make_audio.py --he         # Hebrew, only missing files
#   .venv\Scripts\python tools\make_audio.py --he 12      # Hebrew, re-record these ids
#   .venv\Scripts\python tools\make_audio.py --sounds     # sounds page (sounds.js), only missing
#   .venv\Scripts\python tools\make_audio.py --sounds t-tin d-ard   # re-record these keys
#   .venv\Scripts\python tools\make_audio.py --dive      # Dive In chapters (dive.js), Laith
#
# After re-recording, bump AUDIO_V in data.js (SOUNDS_V in sounds.js for --sounds,
# DIVE_V in dive.js for --dive)
# so phones fetch the new files.
import asyncio, os, re, sys
import edge_tts

args = sys.argv[1:]
hebrew = '--he' in args
sounds = '--sounds' in args
dive = '--dive' in args
redo = {a for a in args if not a.startswith('--')}

if dive:
    # Dive In chapters: the phrases' voice (owner, 2026-12-01)
    VOICE, RATE, SUBDIR = 'ar-SY-LaithNeural', '-10%', os.path.join('audio', 'dive')
elif sounds:
    # Jordanian voice, slower: Laith barely makes the heavy letters heavy (owner, 2026-12-01)
    VOICE, RATE, SUBDIR = 'ar-JO-TaimNeural', '-35%', os.path.join('audio', 'sounds')
elif hebrew:
    VOICE, RATE, FIELD, SUBDIR = 'he-IL-HilaNeural', '+0%', 'he', os.path.join('audio', 'he')
else:
    VOICE, RATE, FIELD, SUBDIR = 'ar-SY-LaithNeural', '-10%', 'say', 'audio'

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, SUBDIR)
os.makedirs(out, exist_ok=True)

phrases = []
if sounds or dive:
    # One item per line in sounds.js / dive.js: { k: 'd-da', ..., say: 'دا' }
    src = open(os.path.join(root, 'dive.js' if dive else 'sounds.js'), encoding='utf-8').read()
    for m in re.finditer(r"\{ k: '([^']+)',.*?\bsay: '((?:[^'\\]|\\.)*)'", src):
        phrases.append((m.group(1), m.group(2).replace("\\'", "'")))
else:
    src = open(os.path.join(root, 'data.js'), encoding='utf-8').read()
    for m in re.finditer(r"\{ id: (\d+),.*?\b" + FIELD + r": '((?:[^'\\]|\\.)*)'", src, re.S):
        phrases.append((int(m.group(1)), m.group(2).replace("\\'", "'")))

async def record(text, path, tries=4):
    # Microsoft's service sometimes drops a connection (ConnectionClosedBeforeAudio):
    # retry with a growing pause. A failed attempt can leave a partial file: remove it.
    for n in range(tries):
        try:
            await edge_tts.Communicate(text, VOICE, rate=RATE).save(path)
            return True
        except Exception as e:
            if os.path.exists(path):
                os.remove(path)
            print(f'  try {n + 1} failed: {type(e).__name__}', flush=True)
            await asyncio.sleep(5 * (n + 1))
    return False

async def main():
    failed = []
    for pid, text in phrases:
        path = os.path.join(out, f'{pid}.mp3')
        if os.path.exists(path) and str(pid) not in redo:
            continue
        if await record(text, path):
            print('recorded', pid, flush=True)
        else:
            failed.append(pid)
    if failed:
        # The others are kept; run again later for these (only missing files are recorded).
        print('FAILED, run again for:', ' '.join(map(str, failed)))

asyncio.run(main())
