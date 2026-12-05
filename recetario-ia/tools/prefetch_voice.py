"""Fill voices/.cache with edge-tts mp3s through the HTTPS proxy (edge-tts' websocket doesn't read proxy variables by itself),
under the same cache keys core/tts/tts_zh.py uses; then tts_zh.py decodes, trims and writes voices/*.wav + dur.json as usual.
python tools/prefetch_voice.py lines.json voices"""
import sys, os, json, hashlib, asyncio, edge_tts
lines, out = sys.argv[1], sys.argv[2]
os.makedirs(os.path.join(out, '.cache'), exist_ok=True)
proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
def rate_of(L, default='+0%'):
    r = L.get('rate')
    if r is None and 'speed' in L: r = float(L['speed'])
    if isinstance(r, (int, float)): r = f'{round((float(r) - 1) * 100):+d}%'
    return r or default
async def main():
    for L in json.load(open(lines)):
        voice, rate, pitch, say = L.get('voice', 'es-CO-SalomeNeural'), rate_of(L), L.get('pitch', '+0Hz'), L.get('say', L['text'])
        key = hashlib.sha1(json.dumps([voice, rate, pitch, say], ensure_ascii=False).encode('utf-8')).hexdigest()[:16]
        mp3 = os.path.join(out, '.cache', key + '.mp3')
        if os.path.exists(mp3) and os.path.getsize(mp3) > 0: continue
        await edge_tts.Communicate(say, voice, rate=rate, pitch=pitch, proxy=proxy).save(mp3 + '.part')
        os.replace(mp3 + '.part', mp3); print('fetched', L['id'])
asyncio.run(main())
