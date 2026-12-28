"""Writes scripts/describe-sites.ipynb (run it on a Colab L4 or A100). Edit the cells here, then: python scripts/describe-sites.build.py"""
import json, pathlib

CELLS = ['''
# 1. Listed websites and their public 1280px pictures. LIMIT = None does every site; a number does a fixed random sample.
LIMIT = None
import io, json, random, time, requests, torch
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
rows = sorted((s for s in sites.values() if s["thumbUrl"] and not s["thumbIsShareImage"] and "//apps.apple.com/" not in (s["url"] or "")), key=lambda s: s["id"])
if LIMIT:
    rows = random.Random(11).sample(rows, LIMIT)
print("TO DESCRIBE", len(rows))
''', '''
# 2. The largest model that fits the GPU, and the question. It sees only the picture, not the site's name.
from transformers import AutoModelForImageTextToText, AutoProcessor
GB = torch.cuda.get_device_properties(0).total_memory / 1e9
NAME = "Qwen/Qwen3-VL-30B-A3B-Instruct" if GB > 70 else "Qwen/Qwen3-VL-8B-Instruct"
assert GB > 20, "The 8B model needs an L4 or A100"
print("MODEL", NAME, round(GB), "GB")
proc = AutoProcessor.from_pretrained(NAME)
proc.tokenizer.padding_side = "left"
model = AutoModelForImageTextToText.from_pretrained(NAME, dtype=torch.bfloat16, device_map="cuda").eval()
STYLES = ["plain sans-serif", "serif", "slab serif", "monospace", "pixel", "blackletter", "script or handwritten", "decorative or custom", "no large text"]
# The lettering is asked on its own, in both list orders: where the answers differ it is not to be trusted.
def letters(order):
    return "Look only at the largest text in this web page screenshot. Which lettering style is it? Choose one:\\n" + "\\n".join("- " + s for s in order) + "\\nAnswer with the style only."
ASK = """This is the top of a website's home page. Describe how it looks so that a designer could find it by searching.
Answer with one JSON object and nothing else, like this, every list in square brackets:
{"background": "exact colour names, a few words", "accents": ["other prominent colours"], "layout": "how the page is arranged, under 12 words", "image": "the main picture or graphic, under 15 words, or null", "mood": ["2 or 3 specific words"]}
Don't mention fonts, typefaces or lettering anywhere. Never use these words: minimal, minimalist, modern, clean, sleek, professional, bold, simple, aesthetic, website, homepage. Don't name the brand, don't quote the page's text, don't mention what is absent."""
def ask(question, pics, most):
    text = proc.apply_chat_template([{"role": "user", "content": [{"type": "image"}, {"type": "text", "text": question}]}], tokenize=False, add_generation_prompt=True)
    x = proc(text=[text] * len(pics), images=pics, return_tensors="pt", padding=True).to("cuda")
    y = model.generate(**x, max_new_tokens=most, do_sample=False)
    return [a.strip() for a in proc.batch_decode(y[:, x["input_ids"].shape[1]:], skip_special_tokens=True)]
''', '''
# 3. Describe each picture. Results are printed every 80 sites, so they can be copied while it runs: [id, description, lettering, lettering in reverse order].
from concurrent.futures import ThreadPoolExecutor
def fetch(s):
    for wait in (0, 3, 10):
        time.sleep(wait)
        try:
            r = requests.get(s["thumbUrl"], timeout=30)
            r.raise_for_status()
            return s, Image.open(io.BytesIO(r.content)).convert("RGB")
        except Exception:
            pass
    return s, None
def answers(pics):
    try:
        return list(zip(ask(ASK, pics, 220), ask(letters(STYLES), pics, 12), ask(letters(STYLES[::-1]), pics, 12)))
    except torch.cuda.OutOfMemoryError:
        torch.cuda.empty_cache()
        if len(pics) == 1:
            raise
        return answers(pics[:len(pics) // 2]) + answers(pics[len(pics) // 2:])
result, failed, out, started = {}, [], [], time.time()
SIZE = 8
with torch.inference_mode(), ThreadPoolExecutor(8) as pool:
    batches = [rows[k:k + SIZE] for k in range(0, len(rows), SIZE)]
    jobs = [[pool.submit(fetch, s) for s in b] for b in batches[:2]]
    for n, b in enumerate(batches):
        got = [j.result() for j in jobs[n]]
        jobs[n] = None
        if n + 2 < len(batches):
            jobs.append([pool.submit(fetch, s) for s in batches[n + 2]])
        failed += [s["name"] for s, pic in got if pic is None]
        got = [g for g in got if g[1] is not None]
        if got:
            for (s, _), a in zip(got, answers([pic for _, pic in got])):
                result[s["id"]] = a
                out.append([s["id"], *a])
        if (n + 1) % 10 == 0 or n + 1 == len(batches):
            json.dump(result, open("/content/descriptions.json", "w"))
            print("PART" + json.dumps(out, ensure_ascii=True, separators=(",", ":")) + ":END", len(result), round(time.time() - started), "s", flush=True)
            out = []
print("DONE", len(result), "FAILED", failed, "SECONDS", round(time.time() - started))
''']
nb = {"nbformat": 4, "nbformat_minor": 5,
      "metadata": {"accelerator": "GPU", "colab": {"gpuType": "A100"}, "kernelspec": {"name": "python3", "display_name": "Python 3"}},
      "cells": [{"id": f"c{i}", "cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [], "source": c.strip()} for i, c in enumerate(CELLS)]}
pathlib.Path(__file__).with_name("describe-sites.ipynb").write_text(json.dumps(nb, indent=1) + "\n", encoding="utf-8")
