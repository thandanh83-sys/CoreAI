#!/usr/bin/env python3
"""Static integrity checks for the CoreAI GitHub Pages presentation."""
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
HTML_FILE = ROOT / "index.html"
CSS_FILES = sorted((ROOT / "css").glob("*.css"))
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}
errors = []

class DocumentCheck(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.ids = set()
        self.fragments = []
        self.local_files = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        element_id = attrs.get("id")
        if element_id:
            if element_id in self.ids:
                errors.append(f"index.html: duplicate id #{element_id}")
            self.ids.add(element_id)
        href = attrs.get("href", "")
        src = attrs.get("src", "")
        if href.startswith("#") and len(href) > 1:
            self.fragments.append(href[1:])
        for value in (href, src):
            if value and not value.startswith(("#", "https://", "http://", "mailto:", "tel:", "data:", "javascript:")):
                self.local_files.append(value.split("?", 1)[0].split("#", 1)[0])
        if tag not in VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag in VOID:
            errors.append(f"index.html: void element </{tag}> must not have a closing tag")
        elif not self.stack:
            errors.append(f"index.html: unexpected closing tag </{tag}>")
        elif self.stack[-1] != tag:
            errors.append(f"index.html: closing </{tag}> does not match <{self.stack[-1]}>")
            if tag in self.stack:
                while self.stack and self.stack[-1] != tag:
                    self.stack.pop()
                if self.stack:
                    self.stack.pop()
        else:
            self.stack.pop()

def check_css(path):
    source = path.read_text(encoding="utf-8")
    source = re.sub(r"/\*.*?\*/", "", source, flags=re.S)
    stack = []
    quote = None
    escaped = False
    pairs = {")": "(", "]": "[", "}": "{"}
    for char in source:
        if quote:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == quote:
                quote = None
            continue
        if char in ("'", '"'):
            quote = char
        elif char in "([{":
            stack.append(char)
        elif char in ")]}":
            if not stack or stack[-1] != pairs[char]:
                errors.append(f"{path.relative_to(ROOT)}: unmatched {char}")
            else:
                stack.pop()
    if quote:
        errors.append(f"{path.relative_to(ROOT)}: unterminated string")
    if stack:
        errors.append(f"{path.relative_to(ROOT)}: unclosed delimiters {''.join(stack)}")

    for match in re.finditer(r"url\(\s*(['\"]?)(.*?)\1\s*\)", source, flags=re.I):
        target = match.group(2).strip()
        if not target or target.startswith(("data:", "https://", "http://", "#")):
            continue
        asset = (path.parent / target.split("?", 1)[0]).resolve()
        if not asset.is_file():
            errors.append(f"{path.relative_to(ROOT)}: missing asset {target}")

def main():
    html = HTML_FILE.read_text(encoding="utf-8")
    parser = DocumentCheck()
    parser.feed(html)
    parser.close()
    if parser.stack:
        errors.append("index.html: unclosed tags: " + ", ".join(parser.stack))
    for fragment in parser.fragments:
        if fragment not in parser.ids:
            errors.append(f"index.html: broken in-page link #{fragment}")
    for relative in parser.local_files:
        if not (ROOT / relative).resolve().is_file():
            errors.append(f"index.html: missing local file {relative}")
    if len(re.findall(r"<section\b[^>]*\bdata-view=", html, flags=re.I)) != 6:
        errors.append("index.html: expected exactly six independent views")
    if re.search(r"<img\b", html, flags=re.I):
        errors.append("index.html: use inline SVG artwork instead of image elements")
    for css_file in CSS_FILES:
        check_css(css_file)
    if errors:
        print("\n".join(f"ERROR: {item}" for item in errors))
        return 1
    print(f"Presentation integrity OK: index.html, {len(CSS_FILES)} CSS files, local assets and six independent views.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
