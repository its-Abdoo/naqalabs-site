#!/usr/bin/env python3
"""Builds naqalabs.com from src/.

  python3 build.py                 the production site in docs/ (served by GitHub Pages):
                                   pretty URLs, CSP, canonical and hreflang tags, sitemap
  python3 build.py --preview DIR   the same pages in DIR, with explicit index.html links,
                                   to open as plain files or publish as a preview

Pages live in src/pages/<lang>/<key>.html: a comment with title and description, then the
page's content. Tokens: {{link:key}}, {{link:lang:key}}, {{asset:path}}, {{icon:name}},
{{wm:First|Second}} (the spread wordmark), {{wmpro}}, and {{s:key}} for src/strings.json.
"""

from __future__ import annotations

import argparse
import html
import json
import os
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
SITE = "https://naqalabs.com"
UPDATED = "2026-12-20"

# Page key -> its folder under the language root. Arabic is the default language, at the root.
PAGES = {
    "home": "",
    "naqacut": "naqacut/",
    "naqacut-privacy": "naqacut/privacy/",
    "naqacut-terms": "naqacut/terms/",
    "support": "support/",
    "about": "about/",
    "privacy": "privacy/",
}
LANGS = {"ar": "", "en": "en/"}
DIRS = {"ar": "rtl", "en": "ltr"}
LOCALES = {"ar": "ar_AR", "en": "en_US"}
LANG_NAMES = {"ar": "العربية", "en": "English"}
TOP = ["home", "naqacut", "about", "support"]
TABS = [("home", "home"), ("naqacut", "scissors"), ("support", "message")]
SHEET = [
    ("home", "home"),
    ("naqacut", "scissors"),
    ("about", "info"),
    ("support", "message"),
    ("naqacut-privacy", "shield"),
    ("naqacut-terms", "file"),
    ("privacy", "lock"),
]
NAME = {
    "home": "page_home",
    "naqacut": "page_naqacut",
    "about": "page_about",
    "support": "page_support",
    "privacy": "page_privacy",
    "naqacut-privacy": "page_naqacut_privacy",
    "naqacut-terms": "page_naqacut_terms",
}
DOCS = {"naqacut-privacy", "naqacut-terms", "privacy"}

LOOK = (
    "It is dark, with frosted-glass cards over drifting cyan and violet light, a floating glass "
    "navigation bar and options panel, and Arabic and English versions."
)
SEARCH = {
    "home": "The home page of Naqa Labs, a small studio that makes ad-free Android apps. Visitors read the studio's four promises and meet its first app, NaqaCut, shown on a phone mock-up.",
    "naqacut": "The product page of NaqaCut, an Android app that splits long videos into story-length clips. Visitors try an interactive split demo, compare precise and fast cutting and the free and Pro plans, and read the questions.",
    "naqacut-privacy": "The privacy policy of the NaqaCut Android app: no data collected, no internet permission, and every permission explained.",
    "naqacut-terms": "The terms of use of the NaqaCut Android app: the licence, your content, the free plan, the one-time Pro purchase and refunds.",
    "support": "The support page of Naqa Labs, with a contact address, what to include in a message, quick answers about NaqaCut, and data deletion.",
    "about": "The about page of Naqa Labs: the meaning of the name, six working rules, and the Naqa Glass design language with its colours.",
    "privacy": "The privacy notice of the Naqa Labs website: no cookies, no analytics and nothing loaded from other sites.",
    "404": "The page-not-found page of the Naqa Labs website, in Arabic and English.",
}
CSP = (
    "default-src 'self'; script-src 'self' 'inline-speculation-rules'; style-src 'self'; "
    "img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; "
    "base-uri 'self'; form-action 'none'; upgrade-insecure-requests"
)
SPECULATION = (
    '<script type="speculationrules">'
    '{"prerender":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}'
    "</script>"
)
TOKEN = re.compile(r"\{\{([a-z_]+)(?::([^}]*))?\}\}")


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def page_dir(lang: str, key: str) -> str:
    return LANGS[lang] + PAGES[key]


def href(from_dir: str, target: str, mode: str) -> str:
    """A link from a page in from_dir to target: a page folder ending in '/' or a file, both from the site root."""
    if mode == "abs":
        return "/" + target
    is_page = target == "" or target.endswith("/")
    rel = os.path.relpath(target.rstrip("/") or ".", from_dir.rstrip("/") or ".")
    if not is_page:
        return rel
    if mode == "preview":
        return ("" if rel == "." else rel + "/") + "index.html"
    return "./" if rel == "." else rel + "/"


def icon(name: str) -> str:
    cls = "i flip" if name == "arrow" else "i"
    return f'<svg class="{cls}" aria-hidden="true"><use href="#i-{name}"/></svg>'


def wordmark(spec: str) -> str:
    parts = spec.split("|")
    first, second = parts[0], parts[1]
    extra = parts[2] if len(parts) > 2 else ""

    def letters(word: str) -> str:
        return "".join(f'<span class="wm-l">{esc(c)}</span>' for c in word)

    name = first + second if (first + second).isdigit() else f"{first} {second}"
    label = "" if extra in ("s-wm", "pane-wm") else f' role="img" aria-label="{esc(name)}"'
    cls = " ".join(c for c in ("wm", extra) if c)
    return (
        f'<div class="{cls}"{label} dir="ltr"><span class="wm-h">{letters(first)}</span>'
        f'<span class="wm-cut"></span><span class="wm-h">{letters(second)}</span></div>'
    )


WMPRO = (
    '<div class="wm pro" role="img" aria-label="PRO" dir="ltr"><span class="wm-h">'
    '<span class="wm-l">P</span><span class="wm-l">R</span><span class="wm-l">O</span></span></div>'
)


def fill(text: str, ctx: dict, lang: str, from_dir: str, mode: str, strings: dict) -> str:
    def sub(m: re.Match) -> str:
        kind, arg = m.group(1), m.group(2)
        if kind == "icon":
            return icon(arg)
        if kind == "wm":
            return wordmark(arg)
        if kind == "wmpro":
            return WMPRO
        if kind == "asset":
            return href(from_dir, "assets/" + arg, mode)
        if kind == "link":
            parts = arg.split(":")
            target_lang, key = (parts[0], parts[1]) if len(parts) == 2 else (lang, parts[0])
            return href(from_dir, page_dir(target_lang, key), mode)
        if kind == "s":
            return esc(strings[lang][arg])
        if arg is None and kind in ctx:
            return ctx[kind]
        raise KeyError(f"unknown token {m.group(0)}")

    return TOKEN.sub(sub, text)


def read_page(path: Path) -> tuple[dict, str]:
    text = path.read_text(encoding="utf-8")
    m = re.match(r"<!--\n(.*?)\n-->\n", text, re.S)
    if not m:
        raise ValueError(f"{path}: missing the header comment")
    meta = dict(line.split(": ", 1) for line in m.group(1).splitlines() if line.strip())
    return meta, text[m.end():]


def seo(lang: str, key: str, title: str, description: str) -> str:
    url = f"{SITE}/{page_dir(lang, key)}"
    out = [f'<link rel="canonical" href="{url}">']
    for other in LANGS:
        out.append(f'<link rel="alternate" hreflang="{other}" href="{SITE}/{page_dir(other, key)}">')
    out.append(f'<link rel="alternate" hreflang="x-default" href="{SITE}/{page_dir("ar", key)}">')
    out += [
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="Naqa Labs">',
        f'<meta property="og:title" content="{esc(title)}">',
        f'<meta property="og:description" content="{esc(description)}">',
        f'<meta property="og:url" content="{url}">',
        f'<meta property="og:image" content="{SITE}/assets/img/og.png">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:locale" content="{LOCALES[lang]}">',
        '<meta name="twitter:card" content="summary_large_image">',
    ]
    if key == "home":
        org = {
            "@context": "https://schema.org",
            "@type": "Organization",
            "name": "Naqa Labs",
            "url": f"{SITE}/",
            "logo": f"{SITE}/assets/img/apple-touch-icon.png",
            "email": "hello@naqalabs.com",
        }
        out.append(f'<script type="application/ld+json">{json.dumps(org, ensure_ascii=False)}</script>')
    return "\n".join(out)


def render(layout: str, sprite: str, strings: dict, lang: str, key: str, src: Path, mode: str) -> str:
    """Renders one page. mode: 'pretty' (production), 'abs' (production 404) or 'preview'."""
    meta, body = read_page(src)
    from_dir = "" if key == "404" else page_dir(lang, key)
    S = strings[lang]
    other = "en" if lang == "ar" else "ar"
    link_key = "home" if key == "404" else key
    production = mode != "preview"

    def a(k: str, inner: str, indent: str) -> str:
        current = ' aria-current="page"' if k == key else ""
        return f'{indent}<a href="{href(from_dir, page_dir(lang, k), mode)}"{current}>{inner}</a>'

    seg = "\n".join(
        f'        <a href="{href(from_dir, page_dir(l, link_key), mode)}" lang="{l}" hreflang="{l}" '
        f'data-lang="{l}" aria-current="{"true" if l == lang else "false"}">{LANG_NAMES[l]}</a>'
        for l in LANGS
    )
    ctx = {
        "lang": lang,
        "dir": DIRS[lang],
        "key": key,
        "title": esc(meta["title"]),
        "description": esc(meta["description"]),
        "search": "" if production else f'<meta name="claude:search" content="{esc(SEARCH[key] + " " + LOOK)}">',
        "csp": f'<meta http-equiv="Content-Security-Policy" content="{CSP}">' if production else "",
        "seo": seo(lang, key, meta["title"], meta["description"]) if production and key != "404" else "",
        "speculation": SPECULATION if production else "",
        "progress": '<div class="progress" aria-hidden="true"></div>' if key in DOCS else "",
        "other_lang": other,
        "other_href": href(from_dir, page_dir(other, link_key), mode),
        "nav_links": "\n".join(a(k, esc(S[NAME[k]]), "    ") for k in TOP),
        "tabs": "\n".join(a(k, f"{icon(ic)}<span>{esc(S[NAME[k]])}</span>", "  ") for k, ic in TABS),
        "sheet_links": "\n".join(a(k, f"{icon(ic)}{esc(S[NAME[k]])}", "        ") for k, ic in SHEET),
        "lang_seg": seg,
        "sprite": sprite,
    }
    ctx["content"] = fill(body.strip(), ctx, lang, from_dir, mode, strings)
    return fill(layout, ctx, lang, from_dir, mode, strings)


def check(out: Path, production: bool) -> list[str]:
    """Unfilled tokens, inline styles under the CSP, missing icons, broken links and anchors."""
    errors = []
    files = {f: f.read_text(encoding="utf-8") for f in out.rglob("*.html")}
    ids = {f: set(re.findall(r'\sid="([^"]+)"', t)) for f, t in files.items()}
    for f, text in files.items():
        name = f.relative_to(out)
        if "{{" in text:
            errors.append(f"{name}: unfilled token")
        if production and re.search(r'\sstyle="', text):
            errors.append(f"{name}: inline style attribute, blocked by the CSP")
        for sym in set(re.findall(r'<use href="#(i-[a-z-]+)"', text)):
            if sym not in ids[f]:
                errors.append(f"{name}: missing icon {sym}")
        for url in re.findall(r'(?:href|src)="([^"]+)"', text):
            if re.match(r"^(https?:|mailto:|data:)", url) or url.startswith("#i-"):
                continue
            path, _, anchor = url.partition("#")
            if path.startswith("/"):
                target = out / path.lstrip("/")
            elif path:
                target = f.parent / path
            else:
                target = f
            target = Path(os.path.normpath(target))
            if target.is_dir():
                target = target / "index.html"
            if not target.exists():
                errors.append(f"{name}: broken link {url}")
            elif anchor and target.suffix == ".html" and anchor not in ids.get(target, set()):
                errors.append(f"{name}: missing anchor {url}")
    return errors


def build(out: Path, mode: str) -> None:
    production = mode != "preview"
    layout = (SRC / "layout.html").read_text(encoding="utf-8")
    sprite = (SRC / "icons.svg").read_text(encoding="utf-8").strip()
    strings = json.loads((SRC / "strings.json").read_text(encoding="utf-8"))

    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(SRC / "assets", out / "assets")

    for lang in LANGS:
        for key in PAGES:
            page = render(layout, sprite, strings, lang, key, SRC / "pages" / lang / f"{key}.html", mode)
            dest = out / page_dir(lang, key) / "index.html"
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(page, encoding="utf-8")
    lost_mode = "abs" if production else "preview"
    (out / "404.html").write_text(
        render(layout, sprite, strings, "ar", "404", SRC / "pages" / "404.html", lost_mode), encoding="utf-8"
    )

    if production:
        (out / "CNAME").write_text("naqalabs.com\n", encoding="utf-8")
        (out / ".nojekyll").write_text("", encoding="utf-8")
        (out / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8")
        urls = []
        for key in PAGES:
            for lang in LANGS:
                alts = "".join(
                    f'\n    <xhtml:link rel="alternate" hreflang="{l}" href="{SITE}/{page_dir(l, key)}"/>' for l in LANGS
                )
                urls.append(f"  <url>\n    <loc>{SITE}/{page_dir(lang, key)}</loc>\n    <lastmod>{UPDATED}</lastmod>{alts}\n  </url>")
        (out / "sitemap.xml").write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
            + "\n".join(urls)
            + "\n</urlset>\n",
            encoding="utf-8",
        )

    errors = check(out, production)
    if errors:
        print("\n".join(errors), file=sys.stderr)
        sys.exit(1)
    if production:
        write_redirects(out)
    count = sum(1 for _ in out.rglob("*.html"))
    print(f"Built {count} pages into {out}")


# The app was called CutFlow until December 2026: its old addresses lead to the NaqaCut pages.
OLD_PATHS = {"cutflow/": "naqacut/", "cutflow/privacy/": "naqacut/privacy/", "cutflow/terms/": "naqacut/terms/"}


def write_redirects(out: Path) -> None:
    for lang_dir in LANGS.values():
        for old, new in OLD_PATHS.items():
            target = f"{SITE}/{lang_dir}{new}"
            page = (
                '<!DOCTYPE html><html><head><meta charset="utf-8"><title>NaqaCut</title>'
                f'<meta name="robots" content="noindex"><link rel="canonical" href="{target}">'
                f'<meta http-equiv="refresh" content="0; url={target}"></head>'
                f'<body><a href="{target}">{target}</a></body></html>\n'
            )
            dest = out / lang_dir / old / "index.html"
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(page, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--preview", metavar="DIR", help="build a preview with explicit index.html links into DIR")
    args = parser.parse_args()
    if args.preview:
        build(Path(args.preview).resolve(), "preview")
    else:
        build(ROOT / "docs", "pretty")
