"""Writes scripts/similar-sites.ipynb (run it on a Colab GPU). Edit the cells here, then: python scripts/similar-sites.build.py"""
import json, pathlib

CELLS = ['''
# 1. The listed websites and their public card pictures, from the live site.
import io, json, time, requests, torch
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from urllib.parse import urlparse
!nvidia-smi --query-gpu=name,memory.total --format=csv,noheader
SITE = "https://openrefs.hahostudio.id/showcase.json"
sites, offset = {}, 0
while True:
    r = requests.get(SITE, params={"view": "all", "kind": "website", "offset": offset}, timeout=60)
    r.raise_for_status()
    page = r.json()
    if not page["items"]:
        break
    for s in page["items"]:
        sites[s["id"]] = s
    offset += len(page["items"])
    if offset >= page["total"]:
        break
# Share images are the site's own artwork, not its design, so they are left out.
rows = [s for s in sites.values() if s["thumbSmallUrl"] and not s["thumbIsShareImage"]]
def load(s):
    for _ in range(3):
        try:
            r = requests.get(s["thumbSmallUrl"], timeout=30)
            r.raise_for_status()
            return Image.open(io.BytesIO(r.content)).convert("RGB")
        except Exception:
            time.sleep(1)
with ThreadPoolExecutor(16) as pool:
    pics = list(pool.map(load, rows))
failed = [s["name"] for s, p in zip(rows, pics) if p is None]
rows, pics = zip(*[(s, p) for s, p in zip(rows, pics) if p is not None])
print("LISTED", len(sites), "PICTURES", len(rows), "FAILED", len(failed), failed[:10])
''', '''
# 2. One vector per picture (SigLIP 2, open weights).
from transformers import AutoModel, AutoImageProcessor
NAME = "google/siglip2-so400m-patch14-384"
model = AutoModel.from_pretrained(NAME, dtype=torch.float16).to("cuda").eval()
proc = AutoImageProcessor.from_pretrained(NAME)
started, out = time.time(), []
with torch.inference_mode():
    for i in range(0, len(pics), 32):
        x = proc(images=list(pics[i:i + 32]), return_tensors="pt")["pixel_values"].to("cuda", torch.float16)
        f = model.get_image_features(pixel_values=x)
        out.append((f if torch.is_tensor(f) else f.pooler_output).float())
E = torch.nn.functional.normalize(torch.cat(out), dim=1)
print("VECTORS", tuple(E.shape), "SECONDS", round(time.time() - started))
''', '''
# 3. The 12 closest sites for each one (the page shows 6; spares cover sites hidden later).
C = torch.nn.functional.normalize(E - E.mean(0), dim=1)  # centring stops a few generic sites matching everything
S = C @ C.T
host = [(urlparse(s["url"] or "").hostname or s["id"]).removeprefix("www.") for s in rows]
from collections import Counter
n = Counter(host)  # listings on a shared domain (apps.apple.com) are different sites, so they go by full address
host = [h if n[h] < 3 else s["url"] for h, s in zip(host, rows)]
matches = {}
for i, s in enumerate(rows):
    seen, best = {host[i]}, []
    for j in S[i].argsort(descending=True).tolist():
        if j != i and host[j] not in seen:
            seen.add(host[j])
            best.append([rows[j]["id"], round(S[i, j].item(), 4)])
        if len(best) == 12:
            break
    matches[s["id"]] = best
json.dump(matches, open("similar-sites.json", "w"), separators=(",", ":"))
hubs = Counter(m[0] for b in matches.values() for m in b[:6])
print("SHARED DOMAINS", [x for x in n.most_common(8) if x[1] > 2])
print("SITES", len(matches), "PAIRS", sum(map(len, matches.values())))
print("MOST SUGGESTED", [(sites[k]["name"], n) for k, n in hubs.most_common(5)], "NEVER SUGGESTED", len(rows) - len(hubs))
''', '''
# 4. A sample to judge by eye: the site on the left, then its six matches.
import random
import matplotlib.pyplot as plt
index = {s["id"]: i for i, s in enumerate(rows)}
picks = random.Random(7).sample(range(len(rows)), 8)
fig, axes = plt.subplots(len(picks), 7, figsize=(21, 2.3 * len(picks)))
for line, i in zip(axes, picks):
    for ax, j in zip(line, [i] + [index[m[0]] for m in matches[rows[i]["id"]][:6]]):
        ax.imshow(pics[j]); ax.axis("off")
        ax.set_title(rows[j]["name"][:26] + ("" if j == i else f" {S[i, j]:.2f}"), fontsize=9)
plt.tight_layout(); plt.show()
''']
nb = {"nbformat": 4, "nbformat_minor": 5,
      "metadata": {"accelerator": "GPU", "colab": {"gpuType": "T4"}, "kernelspec": {"name": "python3", "display_name": "Python 3"}},
      "cells": [{"id": f"c{i}", "cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [], "source": c.strip()} for i, c in enumerate(CELLS)]}
pathlib.Path(__file__).with_name("similar-sites.ipynb").write_text(json.dumps(nb, indent=1) + "\n", encoding="utf-8")
