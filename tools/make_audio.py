# Record each phrase's `say` text in the app's Arabic voice into audio/<id>.mp3.
# The owner chose Microsoft's Syrian male voice (ar-SY-LaithNeural), 2026-11-30.
#
#   python -m venv .venv && .venv\Scripts\pip install edge-tts
#   .venv\Scripts\python tools\make_audio.py            # only missing files
#   .venv\Scripts\python tools\make_audio.py 5 43       # re-record these ids
#
# After recording, bump AUDIO_V in data.js so phones fetch the new files.
import asyncio, os, re, sys
import edge_tts

VOICE, RATE = 'ar-SY-LaithNeural', '-10%'
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, 'audio')
os.makedirs(out, exist_ok=True)

src = open(os.path.join(root, 'data.js'), encoding='utf-8').read()
phrases = [(int(m.group(1)), m.group(2)) for m in re.finditer(r"id: (\d+),.*?say: '([^']*)'", src, re.S)]
redo = {int(a) for a in sys.argv[1:]}

async def main():
    for pid, say in phrases:
        path = os.path.join(out, f'{pid}.mp3')
        if os.path.exists(path) and pid not in redo:
            continue
        await edge_tts.Communicate(say, VOICE, rate=RATE).save(path)
        print('recorded', pid)

asyncio.run(main())
