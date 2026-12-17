#!/usr/bin/env python3
"""Tạo bộ ghi âm giọng máy cho hai bộ mẫu Shadowing và nhận xét lượt đọc, kèm nhãn từ bị đọc sai.

Chạy trên Windows: python perf/accuracy/make-tts-samples.py   (cần perf/accuracy/transcripts/*.json từ export-lesson-transcript.js)

- Chọn câu 6-12 từ trong lời thoại 3 bài (chỉ chữ cái, dấu nháy đơn và dấu câu cơ bản).
- Lỗi được tạo bằng cách nói một từ gần âm thay cho từ gốc (bảng PAIRS, ví dụ long -> lung, stress -> dress).
  Từ bị thay có nhãn `incorrect` ngay từ lúc tạo (trước khi chấm), các từ còn lại `correct`.
- Giọng: Microsoft David và Zira (System.Speech), WAV PCM 16 kHz mono, dùng đúng định dạng backend nhận.
- Ghi đè datasets/shadowing.json và datasets/shadowing-feedback.json (giữ nguyên các trường chung như guide, threshold).
"""
import glob, json, os, random, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.join(HERE, "audio")
VOICES = ["Microsoft David Desktop", "Microsoft Zira Desktop"]
RNG = random.Random(20261217)


def load_sentences():
    out = []
    for f in sorted(glob.glob(os.path.join(HERE, "transcripts", "*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        for s in d["sentences"]:
            t = s["textEn"].strip()
            words = re.findall(r"[A-Za-z']+", t)
            if re.fullmatch(r"[A-Za-z' ,.?!]+", t) and 6 <= len(words) <= 12:
                out.append({"lessonId": d["lessonId"], "sentenceId": s["id"], "text": t, "words": words})
    return out


# Cặp từ gần âm (khác một hoặc hai âm): người học nói từ bên phải thay cho từ bên trái.
# Dùng từ khác hẳn thay vì chỉ đổi âm đầu, vì lần thử đầu cho thấy Azure bỏ qua lỗi th->d.
PAIRS = {
    "birds": "beds", "houses": "horses", "house": "horse", "people": "purple", "apartments": "departments",
    "roommates": "classmates", "stress": "dress", "handle": "candle", "office": "officer",
    "problems": "promises", "computers": "commuters", "family": "formally", "trail": "trial",
    "such": "search", "flights": "frights", "start": "smart", "hawks": "hooks", "cooler": "color",
    "very": "berry", "future": "feature", "enjoy": "annoy", "culture": "couture", "mystery": "misery",
    "homes": "hams", "great": "late", "world": "wild", "price": "bride", "year": "beer", "once": "wins",
    "stay": "say", "less": "lace", "ropes": "robes",
    "coding": "cooking", "team": "tame", "usually": "unusually", "different": "difficult",
    "money": "mommy", "cities": "kitties", "expensive": "expansive", "sometimes": "summertime",
    "common": "coming", "countries": "country's", "buildings": "billions", "energy": "enemy",
    "dangerous": "danger us", "journeys": "journals", "navigate": "negotiate", "creativity": "creature",
    "innovation": "invasion", "projects": "products", "working": "walking", "challenging": "changing",
}


def mutate(word):
    """Trả về (từ nói ra, mô tả lỗi) hoặc None nếu không có cặp gần âm."""
    new = PAIRS.get(word.lower())
    if not new:
        return None
    return (new.capitalize() if word[0].isupper() else new), "đọc thành từ khác gần âm"


def with_error(sent, avoid_idx=None):
    cands = []
    for i, w in enumerate(sent["words"]):
        m = mutate(w)
        if m and i != avoid_idx:
            cands.append((i, w, m))
    if not cands:
        return None
    i, w, (spoken, desc) = RNG.choice(cands)
    text = re.sub(r"(?<![A-Za-z'])" + re.escape(w) + r"(?![A-Za-z'])", spoken, sent["text"], count=1)
    return {"index": i, "word": w, "spoken": spoken, "desc": desc, "spokenText": text}


def main():
    for name in ("shadowing", "shadowing-feedback"):
        cur = json.load(open(os.path.join(HERE, "datasets", f"{name}.json"), encoding="utf-8"))
        if os.environ.get("ACC_FORCE") != "1" and (cur.get("frozen") or any(i.get("ai") for i in cur.get("items", []))):
            sys.exit(f"{name}.json đã đóng băng hoặc đã có kết quả AI; chạy lại sẽ xóa chúng. Đặt ACC_FORCE=1 nếu thật sự muốn tạo lại.")
    sents = load_sentences()
    mutable = [s for s in sents if with_error(s)]
    RNG.shuffle(mutable)
    if len(mutable) < 45:
        sys.exit(f"Không đủ câu thay được: có {len(mutable)}, cần 45.")
    fb_sents = mutable[:30]                       # nhận xét lượt đọc: 30 câu, mỗi câu một lỗi
    sh_err = mutable[30:45]                       # shadowing: 15 câu có lỗi, khác bộ trên
    used = {s["sentenceId"] for s in fb_sents + sh_err}
    rest = [s for s in sents if s["sentenceId"] not in used]
    RNG.shuffle(rest)
    sh_ok = rest[:15]                             # shadowing: 15 câu đọc đúng
    if len(sh_ok) < 15:
        sys.exit("Không đủ câu đọc đúng.")

    manifest, sh_items, fb_items = [], [], []
    rows = [("ok", s) for s in sh_ok] + [("err", s) for s in sh_err]
    RNG.shuffle(rows)
    for n, (kind, s) in enumerate(rows, 1):
        voice = VOICES[n % 2]
        e = with_error(s) if kind == "err" else None
        text = e["spokenText"] if e else s["text"]
        fname = f"sh-{n:02d}.wav"
        manifest.append({"text": text, "file": os.path.join(AUDIO, fname), "voice": voice})
        words = [{"position": i, "word": w, "label": "incorrect" if e and i == e["index"] else "correct"} for i, w in enumerate(s["words"])]
        sh_items.append({"id": f"SH-{n:02d}", "lessonId": s["lessonId"], "sentenceId": s["sentenceId"], "referenceText": s["text"],
                         "audioFile": fname, "voice": voice, "spokenText": text, "words": words, "ai": None})
    for n, s in enumerate(fb_sents, 1):
        voice = VOICES[(n + 1) % 2]
        e = with_error(s)
        fname = f"fb-{n:02d}.wav"
        manifest.append({"text": e["spokenText"], "file": os.path.join(AUDIO, fname), "voice": voice})
        fb_items.append({"id": f"FB-{n:02d}", "lessonId": s["lessonId"], "sentenceId": s["sentenceId"], "referenceText": s["text"],
                         "audioFile": fname, "voice": voice, "spokenText": e["spokenText"],
                         "mainError": {"word": e["word"], "description": f"Từ \"{e['word']}\" bị đọc thành \"{e['spoken']}\" ({e['desc']})"},
                         "ai": None, "ratings": {"namesMainError": None, "suggestsFix": None}})

    os.makedirs(AUDIO, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tf:
        json.dump(manifest, tf, ensure_ascii=False); mpath = tf.name
    try:
        subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", os.path.join(HERE, "lib", "tts.ps1"), "-Manifest", mpath], check=True)
    finally:
        os.remove(mpath)

    for name, items, extra in [
        ("shadowing", sh_items, {"recordedBy": "Giọng máy Microsoft David/Zira (System.Speech), 16 kHz mono",
                                  "labelledBy": "Tạo cùng lúc với bản ghi: từ bị thay có nhãn incorrect, các từ còn lại correct"}),
        ("shadowing-feedback", fb_items, {"recordedBy": "Giọng máy Microsoft David/Zira (System.Speech), 16 kHz mono"}),
    ]:
        p = os.path.join(HERE, "datasets", f"{name}.json")
        d = json.load(open(p, encoding="utf-8"))
        d.update(extra); d["items"] = items
        json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2); open(p, "a").write("\n")
    print(f"Đã ghi {len(sh_items)} mục shadowing ({sum(1 for r in rows if r[0]=='err')} có lỗi) và {len(fb_items)} mục nhận xét.")


if __name__ == "__main__":
    main()
