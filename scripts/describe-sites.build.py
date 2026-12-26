"""Writes scripts/describe-sites.ipynb (run it on a Colab GPU, T4 or better). Edit the cells here, then: python scripts/describe-sites.build.py"""
import json, pathlib

CELLS = ['''
# 1. A fixed random sample of listed websites and their public 1280px pictures. LIMIT = None does every site.
LIMIT = 50
import io, json, random, time, requests, torch
from PIL import Image
!nvidia-smi --query-gpu=name,memory.total --format=csv,noheader
sites, offset = {}, 0
while True:
    r = requests.get("https://openrefs.vercel.app/showcase.json", params={"view": "all", "kind": "website", "offset": offset}, timeout=60)
    r.raise_for_status()
    page = r.json()
    for s in page["items"]:
        sites[s["id"]] = s
    offset += len(page["items"])
    if not page["items"] or offset >= page["total"]:
        break
rows = sorted((s for s in sites.values() if s["thumbUrl"] and not s["thumbIsShareImage"] and "//apps.apple.com/" not in (s["url"] or "")), key=lambda s: s["id"])
if LIMIT:
    rows = random.Random(11).sample(rows, LIMIT)
print("TO DESCRIBE", len(rows))
''', '''
# 2. The model and the question. It sees only the picture, not the site's name, so it can't fall back on what it knows of a brand.
from transformers import AutoModelForImageTextToText, AutoProcessor
NAME = "Qwen/Qwen3-VL-4B-Instruct"
DTYPE = torch.float16 if "T4" in torch.cuda.get_device_name() else torch.bfloat16
proc = AutoProcessor.from_pretrained(NAME)
proc.tokenizer.padding_side = "left"
model = AutoModelForImageTextToText.from_pretrained(NAME, dtype=DTYPE, device_map="cuda").eval()
ASK = """This is the top of a website's home page. Describe its visual design so that a designer could find it by searching.
Write 2 or 3 plain sentences, at most 60 words in total. Cover: background and main colours, typography (serif, sans, size, weight), layout, the main image or graphic, and the mood.
Then write a line starting with "Terms:" and 8 to 12 short search phrases, separated by commas.
Describe only what is visible. Don't name the brand, don't quote text from the page, and don't guess about animation or other pages."""
text = proc.apply_chat_template([{"role": "user", "content": [{"type": "image"}, {"type": "text", "text": ASK}]}], tokenize=False, add_generation_prompt=True)
''', '''
# 3. Describe each picture.
result, failed, started = {}, [], time.time()
with torch.inference_mode():
    for k in range(0, len(rows), 4):
        part, pics = [], []
        for s in rows[k:k + 4]:
            try:
                r = requests.get(s["thumbUrl"], timeout=30)
                r.raise_for_status()
                pics.append(Image.open(io.BytesIO(r.content)).convert("RGB"))
                part.append(s)
            except Exception:
                failed.append(s["name"])
        if not part:
            continue
        x = proc(text=[text] * len(part), images=pics, return_tensors="pt", padding=True).to("cuda")
        y = model.generate(**x, max_new_tokens=200, do_sample=False)
        for s, t in zip(part, proc.batch_decode(y[:, x["input_ids"].shape[1]:], skip_special_tokens=True)):
            result[s["id"]] = t.strip()
        if k % 40 == 0:
            print(k, round(time.time() - started), "s", flush=True)
print("DONE", len(result), "FAILED", failed, "SECONDS", round(time.time() - started))
''', '''
# 4. The descriptions, as text to copy: [id, name, description].
print("DESCRIBED" + json.dumps([[k, sites[k]["name"], t] for k, t in result.items()], ensure_ascii=True, separators=(",", ":")) + ":END")
''']
nb = {"nbformat": 4, "nbformat_minor": 5,
      "metadata": {"accelerator": "GPU", "colab": {"gpuType": "T4"}, "kernelspec": {"name": "python3", "display_name": "Python 3"}},
      "cells": [{"id": f"c{i}", "cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [], "source": c.strip()} for i, c in enumerate(CELLS)]}
pathlib.Path(__file__).with_name("describe-sites.ipynb").write_text(json.dumps(nb, indent=1) + "\n", encoding="utf-8")
