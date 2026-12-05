#!/bin/sh
# Rebuild «Cómo crear un recetario con IA» from scratch, with one command:  sh build.sh   (run from anywhere)
#   sh build.sh stills   → only the review stills and the poster (needs fonts; no audio)
# Needs: the Lemo-Opuscar library (LIB below, with its .venv), node, ffmpeg ≥ 6, network for the fonts and the edge-tts voice.
LIB=${LIB:-/root/lemo-opuscar}
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder (LIB=/path sh build.sh)"; exit 1; }
PY="$LIB/.venv/bin/python"
sh "$HERE/tools/fonts.sh"                                                         # 0. fonts (OFL, not in git) → fonts/
cd "$LIB"
poster() {
  node core/render/still.mjs "$HERE" 9.0 --q nosubs=1 --prefix poster_ --out "$HERE/out/still"
  cp "$HERE/out/still/poster_9.0.jpg" "$HERE/poster.jpg"
}
if [ "$1" = "stills" ]; then
  node core/render/still.mjs "$HERE" --range 1:63:2 --out "$HERE/out/review"; poster; exit 0
fi
"$PY" "$HERE/tools/prefetch_voice.py" "$HERE/lines.json" "$HERE/voices"          # 1. edge-tts voice es-CO-SalomeNeural through the proxy → voices/.cache
"$PY" core/tts/tts_zh.py "$HERE/lines.json" "$HERE/voices"                       # 2. decode + trim → voices/*.wav + dur.json
"$PY" core/tts/asr_check.py "$HERE/lines.json" "$HERE/voices" --lang es          # 3. whisper check: every line must come back as written
"$PY" "$HERE/music/score.py"                                                     # 4. original cool-jazz score → music/score.wav, stems/, hits.json
node core/render/events.mjs "$HERE"                                              # 5. picture events → events.json (the same times drive the foley)
node core/render/readcheck.mjs "$HERE"                                           # 6. every on-screen text stays long enough to read
"$PY" "$HERE/mix.py"                                                             # 7. foley + voice + ducking + the two silences → out/mix.wav
mkdir -p "$HERE/out"
node "$HERE/tools/cues.mjs" > "$HERE/out/cues.json" && "$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_es.srt"   # 8. subtitles
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"                                              # 9. every frame
# 10. master: −14 LUFS integrated, −1.2 dBTP, light grain, BT.709.
#     core/render/mux.sh does all of this but needs ffmpeg ≥ 7; with ffmpeg 6 the loudness pass is done in Python (tools/master.py).
FFV=$(ffmpeg -version | sed -n 's/^ffmpeg version n\{0,1\}\([0-9]*\).*/\1/p')
if [ "${FFV:-0}" -ge 7 ]; then
  sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/recetario-ia.mp4" 24
else
  "$PY" "$HERE/tools/master.py" "$HERE/out/mix.wav" "$HERE/out/master.wav"
  ffmpeg -y -loglevel error -i "$HERE/out/video.mp4" -i "$HERE/out/master.wav" \
    -filter_complex "[0:v]fps=24,noise=c0s=2:allf=t,scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709[v]" \
    -map "[v]" -map 1:a -c:v libx264 -preset slow -crf 19 -r 24 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
    -c:a aac -b:a 256k -movflags +faststart -shortest "$HERE/out/film_tmp.mp4"
  mv "$HERE/out/film_tmp.mp4" "$HERE/recetario-ia.mp4"
fi
poster                                                                           # 11. poster.jpg (title frame, no subtitles)
echo "→ $HERE/recetario-ia.mp4"
