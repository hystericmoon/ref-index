"""Writes scripts/find-popups.ipynb (run it on a Colab GPU, T4 or better). Edit the cells here, then: python scripts/find-popups.build.py"""
import json, pathlib

CELLS = ['''
# 1. The listed websites and their public 1280px pictures. App Store pages are skipped: Apple's page has no popups.
import io, json, time, requests, torch
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
!nvidia-smi --query-gpu=name,memory.total --format=csv,noheader
sites, offset = {}, 0
while True:
    r = requests.get("https://openrefs.hahostudio.id/showcase.json", params={"view": "all", "kind": "website", "offset": offset}, timeout=60)
    r.raise_for_status()
    page = r.json()
    for s in page["items"]:
        sites[s["id"]] = s
    offset += len(page["items"])
    if not page["items"] or offset >= page["total"]:
        break
rows = [s for s in sites.values() if s["thumbUrl"] and not s["thumbIsShareImage"] and "//apps.apple.com/" not in (s["url"] or "")]
def load(s):
    for _ in range(3):
        try:
            r = requests.get(s["thumbUrl"], timeout=30)
            r.raise_for_status()
            return r.content  # kept compressed: 2,400 decoded pictures would fill a T4 machine's memory
        except Exception:
            time.sleep(1)
with ThreadPoolExecutor(16) as pool:
    pics = list(pool.map(load, rows))
print("LISTED", len(sites), "TO CHECK", len(rows), "FAILED", [s["name"] for s, p in zip(rows, pics) if p is None])
''', '''
# 2. One question per picture, answered with a single letter; the letters' probabilities give a score.
from transformers import AutoModelForImageTextToText, AutoProcessor
NAME = "Qwen/Qwen3-VL-4B-Instruct"
DTYPE = torch.float16 if "T4" in torch.cuda.get_device_name() else torch.bfloat16  # a T4 has no bfloat16
proc = AutoProcessor.from_pretrained(NAME)
proc.tokenizer.padding_side = "left"
model = AutoModelForImageTextToText.from_pretrained(NAME, dtype=DTYPE, device_map="cuda").eval()
ASK = """This is a screenshot of the top of a website's home page. Is something in the way of the design?
A: No. The page is shown normally. Its own menus, hero text, cards and chat buttons are part of the design.
B: A small cookie or consent notice, or a small promotion, sits in a corner or along an edge. Most of the page is visible.
C: A popup, dialog or overlay (cookie consent, newsletter sign-up, country or age check) covers the middle or a large part of the page, or dims the page behind it.
D: The page did not load properly: blank, only a loading indicator, an error message, or a bot check.
Answer with one letter."""
text = proc.apply_chat_template([{"role": "user", "content": [{"type": "image"}, {"type": "text", "text": ASK}]}], tokenize=False, add_generation_prompt=True)
letters = [proc.tokenizer.encode(c, add_special_tokens=False)[0] for c in "ABCD"]
todo = [i for i, p in enumerate(pics) if p is not None]
result, started = {}, time.time()
with torch.inference_mode():
    for k in range(0, len(todo), 8):
        part = todo[k:k + 8]
        x = proc(text=[text] * len(part), images=[Image.open(io.BytesIO(pics[i])).convert("RGB") for i in part], return_tensors="pt", padding=True).to("cuda")
        p = model(**x, logits_to_keep=1).logits[:, -1, letters].float().softmax(-1).cpu()
        assert p.isfinite().all(), "invalid scores: use another GPU or bfloat16"
        for i, q in zip(part, p.tolist()):
            result[rows[i]["id"]] = [round(v, 3) for v in q]
        if k % 400 == 0:
            print(k, round(time.time() - started), "s", flush=True)
from collections import Counter
print("DONE", len(result), Counter("ABCD"[max(range(4), key=q.__getitem__)] for q in result.values()))
''', '''
for k, s in sites.items():  # known popups, as a check
    if s["name"] in ("FRAMA", "Fume", "Face Formula", "Ashley & Co", "Charlotte Beaude") and k in result:
        print(s["name"], result[k])
# 3. Everything that isn't clearly clean, as text to copy: [id, name, A, B, C, D].
flagged = [[k, sites[k]["name"], *q] for k, q in result.items() if q[0] < 0.6]
print("FLAGGED" + json.dumps(flagged, ensure_ascii=True, separators=(",", ":")) + ":END")
''']
nb = {"nbformat": 4, "nbformat_minor": 5,
      "metadata": {"accelerator": "GPU", "colab": {"gpuType": "T4"}, "kernelspec": {"name": "python3", "display_name": "Python 3"}},
      "cells": [{"id": f"c{i}", "cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [], "source": c.strip()} for i, c in enumerate(CELLS)]}
pathlib.Path(__file__).with_name("find-popups.ipynb").write_text(json.dumps(nb, indent=1) + "\n", encoding="utf-8")
