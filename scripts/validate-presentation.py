#!/usr/bin/env python3
"""Static integrity checks for the OpenMind landing page and assistant workspace."""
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
        self.views = []
        self.view_links = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        element_id = attrs.get("id")
        if element_id:
            if element_id in self.ids:
                errors.append(f"index.html: duplicate id #{element_id}")
            self.ids.add(element_id)
        if attrs.get("data-view"):
            self.views.append(attrs["data-view"])
        if attrs.get("data-view-link"):
            self.view_links.append(attrs["data-view-link"])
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
    if "@font-face" in source.lower():
        errors.append(f"{path.relative_to(ROOT)}: external font declarations are not allowed")
    for family in re.findall(r"font-family\s*:\s*([^;}{]+)", source, flags=re.I):
        if path.name == "openmind.css" and "var(--font-main)" not in family:
            errors.append(f"{path.relative_to(ROOT)}: font family is not the Times New Roman token")
        if path.name == "assistant.css" and not (
            "var(--assistant-font)" in family or "var(--assistant-code-font)" in family
        ):
            errors.append(f"{path.relative_to(ROOT)}: font family must use an assistant font token")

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
    if len(parser.views) != 2 or set(parser.views) != {"home", "functions"}:
        errors.append("index.html: expected exactly two independent views: home and functions")
    if set(parser.view_links) - {"home", "functions"}:
        errors.append("index.html: navigation contains a view outside home/functions")
    if re.search(r"<img\b", html, flags=re.I):
        errors.append("index.html: use SVG artwork instead of raster image elements")
    assistant_html = ROOT / "assistant.html"
    assistant_source = assistant_html.read_text(encoding="utf-8")
    assistant_parser = DocumentCheck()
    assistant_parser.feed(assistant_source)
    assistant_parser.close()
    if assistant_parser.stack:
        errors.append("assistant.html: unclosed tags: " + ", ".join(assistant_parser.stack))
    for relative in assistant_parser.local_files:
        if relative and not (ROOT / relative).resolve().is_file():
            errors.append(f"assistant.html: missing local file {relative}")
    if re.search(r"<img\\b", assistant_source, flags=re.I):
        errors.append("assistant.html: use CSS/SVG artwork instead of raster image elements")
    for required_id in {"messages", "message-input", "send-button", "settings-dialog"}:
        if required_id not in assistant_parser.ids:
            errors.append(f"assistant.html: missing required element #{required_id}")

    if "Times New Roman" not in "".join(p.read_text(encoding="utf-8") for p in CSS_FILES):
        errors.append("CSS: Times New Roman is not defined as the site font")
    for css_file in CSS_FILES:
        check_css(css_file)
    if errors:
        print("\n".join(f"ERROR: {item}" for item in errors))
        return 1
    print(f"OpenMind integrity OK: two landing views plus assistant workspace, tokenized fonts, SVG/CSS-based UI and {len(CSS_FILES)} CSS files.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
