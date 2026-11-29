#!/usr/bin/env python3
"""Voiceover yang mengikuti input props Remotion (title/naskah/aspect/duration/voice).

Tanpa --props, script ini memakai storyboard 55 detik bawaan supaya render lama tetap jalan.
"""
import argparse
import json
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent

DEFAULT_SCENES = [
    "Pernah kebayang bikin aplikasi, tapi kamu nggak nulis kodenya sama sekali? Kenalin, ini namanya vibe coding.",
    "Jadi alih-alih pusing mikirin sintaks atau hafalin rumus bahasa pemrograman, kamu cukup ngobrol pakai bahasa sehari-hari ke AI.",
    "Misalnya: buatin halaman kasir sederhana, warna hijau gelap, tombolnya rapi. AI langsung buatin kodenya.",
    "Enaknya, bikin prototipe atau alat bantu jadi super cepat. Tapi ingat, kalau aplikasinya sudah dipakai banyak orang.",
    "Kalau kamu bisa bikin satu aplikasi lewat vibe coding hari ini, mau bikin aplikasi apa? Tulis di kolom komentar!",
]

VOICES = {
    "id-ID": ("id-ID-ArdiNeural", "+3%", "+2Hz"),
    "pria_1": ("id-ID-ArdiNeural", "-5%", "-6Hz"),
    "pria_2": ("id-ID-ArdiNeural", "-12%", "-12Hz"),
    "wanita_1": ("id-ID-GadisNeural", "+3%", "+2Hz"),
    "wanita_2": ("id-ID-GadisNeural", "-2%", "-5Hz"),
    "wanita_3": ("id-ID-GadisNeural", "+8%", "+8Hz"),
    "en-US": ("en-US-AriaNeural", "+3%", "+2Hz"),
}

DEFAULT_VOICE = "id-ID"


def split_text(text: str, count: int) -> list[str]:
    clean = re.sub(r"\s+", " ", text or "").strip()
    if not clean:
        return ["Isi naskah belum tersedia."]
    parts = [p.strip() for p in re.split(r"(?<=[.!?])\s+", clean) if p.strip()]
    if len(parts) <= count:
        return parts
    size = -(-len(parts) // count)
    merged = [" ".join(parts[i:i + size]) for i in range(0, len(parts), size)]
    return merged[:count]


def build_timing(props: dict) -> tuple[float, list[tuple[float, float, str]]]:
    total = min(300, max(5, round(float(props.get("duration") or 55))))
    template = str(props.get("template") or "explainer")
    supplied = props.get("scenes") if isinstance(props.get("scenes"), list) else []
    count = 3 if template == "showcase" else 5
    if template == "custom" and supplied:
        count = max(1, len(supplied))

    if supplied:
        items = [(str(s.get("text") or "").strip(), max(0.5, float(s.get("duration") or 1))) for s in supplied[:count]]
        items = [x for x in items if x[0]]
    else:
        texts = split_text(str(props.get("naskah") or ""), count)
        items = [(t, max(1, len(t))) for t in texts]
    if not items:
        items = [(DEFAULT_SCENES[0], 1)]

    weight_sum = sum(w for _, w in items) or len(items)
    out: list[tuple[float, float, str]] = []
    start = 0.0
    for text, weight in items:
        dur = weight / weight_sum * total
        out.append((start, dur, text))
        start += dur
    return total, out


def make_silence(total: float, out: Path) -> None:
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-f", "lavfi",
        "-i", f"anullsrc=r=24000:cl=mono", "-t", str(total),
        "-c:a", "libmp3lame", "-b:a", "128k", str(out),
    ], check=True)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--props", default="")
    args = ap.parse_args()

    props: dict = {}
    if args.props and Path(args.props).exists():
        props = json.loads(Path(args.props).read_text(encoding="utf-8"))
    if props:
        total, timing = build_timing(props)
    else:
        total = 55.0
        timing = []
        start = 0.0
        for text, duration in zip(DEFAULT_SCENES, [5, 13, 15, 15, 7]):
            timing.append((start, float(duration), text))
            start += duration
    voice_key = str(props.get("voice") or DEFAULT_VOICE)
    if voice_key not in VOICES:
        voice_key = DEFAULT_VOICE
    voice, rate, pitch = VOICES[voice_key] if voice_key in VOICES else VOICES[DEFAULT_VOICE]

    assets = ROOT / "assets"
    assets.mkdir(exist_ok=True)
    output = assets / "voiceover.mp3"

    if voice_key == "none":
        make_silence(total, output)
    else:
        tmp = Path(tempfile.mkdtemp(prefix="remotion-voice-"))
        processed = []
        for i, (start, duration, text) in enumerate(timing):
            raw = tmp / f"raw{i}.mp3"
            subprocess.run([
                "python3", "-m", "edge_tts", "--voice", voice,
                f"--rate={rate}", f"--pitch={pitch}",
                "--text", text, "--write-media", str(raw),
            ], check=True, capture_output=True)
            raw_dur = float(json.loads(subprocess.check_output([
                "ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-of", "json", str(raw),
            ]))["format"]["duration"])
            fit = tmp / f"fit{i}.wav"
            af = (f"atempo={max(0.5, min(2.0, duration / raw_dur)):.4f}"
                  if raw_dur > duration else f"apad=whole_dur={duration}")
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", af, str(fit)], check=True)
            processed.append(fit)

        inputs = []
        for f in processed:
            inputs += ["-i", str(f)]
        filters = [f"[{i}:a]adelay={round(start * 1000)}|{round(start * 1000)}[a{i}]"
                   for i, (start, _, _) in enumerate(timing)]
        filters.append("".join(f"[a{i}]" for i in range(len(timing)))
                       + f"amix=inputs={len(timing)}:normalize=0,apad=whole_dur={total}[out]")
        subprocess.run([
            "ffmpeg", "-y", "-v", "error", *inputs,
            "-filter_complex", ";".join(filters), "-map", "[out]",
            "-b:a", "192k", str(output),
        ], check=True)

    (ROOT / "data.js").write_text(
        "window.__VIDEO_DATA=" + json.dumps(
            {"duration": total, "mode": "remotion", "segments": [
                {"text": text, "start": start, "duration": dur} for start, dur, text in timing
            ]}, ensure_ascii=False,
        ) + ";\n",
        encoding="utf-8",
    )
    # Frame timing dipakai Remotion agar Series.Sequence mengikuti panjang audio TTS.
    cues = [{"start": start, "duration": dur, "text": text} for start, dur, text in timing]
    timing_ts = ROOT / "remotion" / "src" / "generated" / "timing.ts"
    timing_ts.parent.mkdir(parents=True, exist_ok=True)
    timing_ts.write_text(
        "export type VoiceoverCue = {start: number; duration: number; text: string};\n\n"
        "/** Di-generate oleh make_remotion_voice.py saat workflow render. */\n"
        "export const VOICEOVER_TIMING: VoiceoverCue[] = "
        + json.dumps(cues, ensure_ascii=False, indent=2)
        + ";\n",
        encoding="utf-8",
    )
    print(f"voiceover ready: {total:.0f}s / {len(timing)} scenes / voice={props.get('voice', 'id-ID')}")


if __name__ == "__main__":
    main()
