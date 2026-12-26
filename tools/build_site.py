"""Render the main site and the standalone two-scene study from src/*.template.html.

Every visible string comes from source-extracted/website-copy-verbatim.json,
inserted exactly (only HTML-escaped). Placeholders:

  {{p:N}}      paragraph N as escaped text
  {{a:N}}      paragraph N escaped for an attribute value
  {{head:N}}   paragraph N split at the first " | " into number + title spans
               (textContent stays identical to the source string)
  {{pic:FILE;sizes=...;alt=N;eager}}
               <picture> with AVIF/WebP srcset from assets/image-manifest.json
  {{zoom:FILE}} data attributes for the full-size lightbox

Run after editing the JSON or the template:  python tools/build_site.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COPY = ROOT / "source-extracted" / "website-copy-verbatim.json"
EXTRA = ROOT / "source-extracted" / "website-copy-extra.json"
TEMPLATE = ROOT / "src" / "index.template.html"
MANIFEST = ROOT / "site" / "assets" / "image-manifest.json"
OUT = ROOT / "site" / "index.html"

paras = {p["paragraph"]: p["text"] for p in json.loads(COPY.read_text(encoding="utf-8"))["paragraphs"]}
extra = {e["key"]: e for e in json.loads(EXTRA.read_text(encoding="utf-8"))["entries"]}
images = {m["source"]: m for m in json.loads(MANIFEST.read_text(encoding="utf-8")) if "widths" in m}
used_images = set()


def esc(s):
    return html.escape(s, quote=False)


def attr(s):
    return html.escape(s, quote=True)


def head(n):
    text = paras[n]
    num, sep, rest = text.partition(" | ")
    if not sep:
        return esc(text)
    return f'<span class="sec-num">{esc(num)}</span><span class="sec-title">{esc(sep + rest)}</span>'


def pic(spec):
    parts = spec.split(";")
    name = parts[0]
    opts = dict(p.split("=", 1) if "=" in p else (p, True) for p in parts[1:])
    m = images[name]
    used_images.add(name)
    stem = Path(name).stem
    sizes = opts.get("sizes", "100vw")
    srcset = lambda ext: ", ".join(f"assets/img/{stem}-{w}.{ext} {w}w" for w in m["widths"])
    alt = attr(paras[int(opts["alt"])]) if "alt" in opts else ""
    eager = "eager" in opts
    load = 'loading="eager" fetchpriority="high"' if eager else 'loading="lazy"'
    fallback = f"assets/img/{stem}-{m['widths'][min(1, len(m['widths']) - 1)]}.webp"
    return (
        f'<picture>'
        f'<source type="image/avif" srcset="{srcset("avif")}" sizes="{sizes}">'
        f'<source type="image/webp" srcset="{srcset("webp")}" sizes="{sizes}">'
        f'<img src="{fallback}" alt="{alt}" width="{m["width"]}" height="{m["height"]}" '
        f'{load} decoding="async" data-src-name="{name}">'
        f'</picture>'
    )


def zoom(name):
    m = images[name]
    return f'data-full="assets/{m["original"]}" data-w="{m["width"]}" data-h="{m["height"]}"'


def strip(_):
    """One pass through the fourteen original photos."""
    items = []
    for name in images:
        m = images[name]
        stem = Path(name).stem
        w = m["widths"][0]
        h = round(m["height"] * w / m["width"])
        items.append(
            f'<li><picture><source type="image/avif" srcset="assets/img/{stem}-{w}.avif">'
            f'<img src="assets/img/{stem}-{w}.webp" alt="" width="{w}" height="{h}" loading="lazy" decoding="async"></picture></li>')
    return "".join(items)


PARTNERS = ROOT / "source-extracted" / "partners.json"
MAP = ROOT / "source-extracted" / "thailand-map.json"


def partner_logo(key):
    if key == "sunset":
        return "assets/logo.webp"
    return f"assets/partners/{key}.webp"


def pmap(_):
    """Thailand map with one drop-pin per partner place."""
    m = json.loads(MAP.read_text(encoding="utf-8"))
    places = json.loads(PARTNERS.read_text(encoding="utf-8"))["places"]
    _, _, w, h = (float(v) for v in m["viewBox"].split())
    f = m["frame"]
    out = [f'<div class="pmap" style="aspect-ratio:{w:.0f}/{h:.0f}">',
           f'<svg class="pmap-svg" viewBox="{m["viewBox"]}" aria-hidden="true" focusable="false">',
           '<defs><linearGradient id="thGrad" x1="0" y1="0" x2="0" y2="1">'
           '<stop offset="0" stop-color="#FFB25C"/><stop offset="1" stop-color="#F6861A"/></linearGradient></defs>']
    out += [f'<path class="pm-nb" d="{d}"/>' for d in m["neighbours"]]
    out.append(f'<path class="pm-th" d="{m["thailand"]}"/>')
    out.append('</svg>')
    for i, p in enumerate(places):
        x = (p["lon"] - f["lon0"]) * f["k"] * f["scale"] / w * 100
        y = (f["lat1"] - p["lat"]) * f["scale"] / h * 100
        shop = p["shops"][0]
        tip = " / ".join(s["name"] + (" " + s["branch"] if s.get("branch") else "") for s in p["shops"])
        count = f'<span class="pin-count">{len(p["shops"])}</span>' if len(p["shops"]) > 1 else ""
        out.append(
            f'<button type="button" class="pin" data-place="{p["id"]}" style="left:{x:.2f}%;top:{y:.2f}%;--i:{i}" aria-label="{attr(tip)}">'
            f'<span class="pin-shadow"></span>'
            f'<span class="pin-body"><img src="{partner_logo(shop["logo"])}" alt="" width="40" height="40" loading="lazy">{count}</span>'
            f'<span class="pin-tip">{esc(tip)}</span></button>')
    out.append('</div>')
    return "".join(out)


def plist(_):
    places = json.loads(PARTNERS.read_text(encoding="utf-8"))["places"]
    items = []
    for p in places:
        for s in p["shops"]:
            branch = f'<span class="pc-branch">{esc(s["branch"])}</span>' if s.get("branch") else ""
            items.append(
                f'<li class="pcard" data-place="{p["id"]}" tabindex="0" role="button">'
                f'<img class="pc-logo" src="{partner_logo(s["logo"])}" alt="" width="56" height="56" loading="lazy">'
                f'<span class="pc-text"><span class="pc-prov">{esc(p["province"])}</span>'
                f'<span class="pc-name">{esc(s["name"])}</span>{branch}</span></li>')
    return '<ul class="plist">' + "".join(items) + "</ul>"


FLAVORS = ROOT / "source-extracted" / "flavors.json"

def scoop_photo(code, cls):
    return (f'<picture><source type="image/webp" srcset="assets/flavors/{code}.webp">'
            f'<img class="{cls}" src="assets/flavors/{code}.png" alt="" width="400" height="400" loading="lazy" decoding="async"></picture>')


def tasting_reel(best, by_code):
    colors = {
        "ptm": "#C9D3DE", "hon": "#F3E3B8", "sck": "#F6CFC4", "mk": "#F7F1E3",
        "dc": "#3E2A22", "bn": "#EBCB8F", "rum": "#DCC7AE", "pis": "#D5DDA6",
        "bis": "#D9AE78", "scc": "#E6BC85", "strpf": "#F2907C", "org": "#FFB347",
    }
    slides = []
    dots = []
    for code in best:
        name = by_code[code]["name"]
        tone = "cream" if code == "dc" else "ink"
        slides.append(
            f'<li id="taste-{code}" style="--sky:{colors[code]};--text:var(--{tone})">'
            f'<a href="#flv-{code}">'
            f'<span class="taste-name">{esc(name)}</span>'
            f'<img src="assets/flavors/{code}.webp" alt="" width="400" height="400">'
            f'<span class="taste-code">{esc(code)}</span></a></li>'
        )
        dots.append(f'<a href="#taste-{code}" aria-label="{attr(name)}"></a>')
    return (
        '<ol class="reel">' + "".join(slides) + '</ol>'
        '<nav class="dots" aria-label="เลือกรสชาติ">' + "".join(dots) + '</nav>'
    )


def flavors(mode):
    """TOP12 best sellers (cut-out photos), then category chips and every flavor."""
    data = json.loads(FLAVORS.read_text(encoding="utf-8"))
    by_code = {f["code"]: f for c in data["categories"] for f in c["flavors"]}
    best = data["best"]
    if mode == "reel":
        return tasting_reel(best, by_code)
    total = len(by_code)

    out = []
    chips = [f'<button class="flv-chip" type="button" data-cat="all" aria-pressed="true">'
             f'<span data-x="flavors_all">{esc(extra["flavors_all"]["text"])}</span> <span class="chip-n">{total}</span></button>']
    for c in data["categories"]:
        chips.append(f'<button class="flv-chip" type="button" data-cat="{c["id"]}" aria-pressed="false">'
                     f'{esc(c["name"])} <span class="chip-n">{len(c["flavors"])}</span></button>')
    out.append('<div class="flv-chips" role="group" aria-label="หมวดรสชาติ">' + "".join(chips) + '</div>')

    out.append('<div class="flv-groups">')
    for c in data["categories"]:
        out.append(f'<div class="flv-group" data-cat="{c["id"]}"><h3 class="flv-cat">{esc(c["name"])}</h3><ul class="flv-list">')
        for f in c["flavors"]:
            is_best = f["code"] in best
            art = (scoop_photo(f["code"], "fl-svg") if is_best else
                   f'<span class="swatch" aria-hidden="true" style="background:{f["color"][0]}"></span>')
            tag = '<span class="fl-best">BEST SELLER</span>' if is_best else ""
            out.append(
                f'<li class="fl-card{" is-best" if is_best else ""}" id="flv-{f["code"]}">'
                f'{art}'
                f'<span class="fl-text"><span class="fl-head"><span class="fl-name">{esc(f["name"])}</span>'
                f'<span class="flv-code">{esc(f["code"])}</span>{tag}</span>'
                f'<span class="fl-desc">{esc(f["desc"])}</span></span></li>')
        out.append('</ul></div>')
    out.append('</div>')
    return "".join(out)


def render(tpl):
    def sub(match):
        kind, arg = match.group(1), match.group(2)
        if kind == "p":
            return esc(paras[int(arg)])
        if kind == "a":
            return attr(paras[int(arg)])
        if kind == "head":
            return head(int(arg))
        if kind == "pic":
            return pic(arg)
        if kind == "zoom":
            return zoom(arg)
        if kind == "x":
            return esc(extra[arg]["text"])
        if kind == "xhref":
            return attr(extra[arg]["href"])
        if kind == "pmap":
            return pmap(arg)
        if kind == "plist":
            return plist(arg)
        if kind == "flavors":
            return flavors(arg)
        if kind == "strip":
            return strip(arg)
        raise ValueError(kind)

    return re.sub(r"\{\{(p|a|head|pic|zoom|strip|x|xhref|pmap|plist|flavors):([^}]+)\}\}", sub, tpl)


def main():
    template = TEMPLATE.read_text(encoding="utf-8")
    blocks = {}

    def share(match):
        name, markup = match.groups()
        blocks[name] = markup
        return markup

    main_template = re.sub(r"{% block (\w+) %}\n(.*?)\n{% endblock %}", share, template, flags=re.S)
    out = render(main_template)
    missing = set(images) - used_images
    if missing:
        raise SystemExit(f"images not used: {sorted(missing)}")
    shown = {int(n) for n in re.findall(r'data-p="(\d+)"', out)}
    missing_p = set(paras) - shown
    if missing_p:
        raise SystemExit(f"paragraphs not shown: {sorted(missing_p)}")
    OUT.write_text(out, encoding="utf-8", newline="\n")
    study = TEMPLATE.with_name("one-scoop.template.html").read_text(encoding="utf-8")
    # Only the two scenes are local. Other links retain their original main-page anchors.
    header = re.sub(r'href="#(?!hero"|flavors")', 'href="index.html#', blocks["header"])
    study = study.replace("{% header %}", header).replace("{% controls %}", blocks["controls"])
    study = study.replace("{% sunrise %}", blocks["sunrise"].replace('href="#intro"', 'href="#flavors"'))
    study = study.replace("{% tasting %}", blocks["tasting"])
    study = render(study).replace('href="#flv-', 'href="index.html#flv-')
    study = study.replace('href="#catalog"', 'href="index.html#catalog"')
    OUT.with_name("one-scoop.html").write_text(study, encoding="utf-8", newline="\n")
    print(f"wrote {OUT.relative_to(ROOT)}: {len(shown)} paragraphs, {len(used_images)} images")


if __name__ == "__main__":
    main()
