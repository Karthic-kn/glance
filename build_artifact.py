#!/usr/bin/env python3
"""Bundle the prototype into ONE self-contained HTML file.

Artifacts are served under a strict CSP that blocks every external host, so
the ES modules, stylesheets, images and webfonts all have to be inlined.

    python3 build_artifact.py            # writes dist/glance-shop-for-others.html

What it does:
  • concatenates the ES modules into a tiny synchronous module registry
  • inlines all CSS
  • embeds every referenced image as a data: URI
  • downloads the Google fonts once and embeds them as base64 @font-face
"""

import base64
import mimetypes
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / 'src'
IMG = ROOT / 'assets' / 'img'
OUT = ROOT / 'dist' / 'glance-style-for-someone-else-v2.html'
FONT_CACHE = ROOT / '.fontcache'

CSS_FILES = ['styles/tokens.css', 'styles/base.css',
             'styles/components.css', 'styles/screens.css']
ENTRY = 'main.js'

FONTS = [
    # (family, weight, style, css2 url)
    ('Syne', 600, 'normal', 'https://fonts.googleapis.com/css2?family=Syne:wght@600&display=swap'),
    ('Syne', 700, 'normal', 'https://fonts.googleapis.com/css2?family=Syne:wght@700&display=swap'),
    ('Manrope', 400, 'normal', 'https://fonts.googleapis.com/css2?family=Manrope:wght@400&display=swap'),
    ('Manrope', 500, 'normal', 'https://fonts.googleapis.com/css2?family=Manrope:wght@500&display=swap'),
    ('Manrope', 600, 'normal', 'https://fonts.googleapis.com/css2?family=Manrope:wght@600&display=swap'),
    ('Manrope', 700, 'normal', 'https://fonts.googleapis.com/css2?family=Manrope:wght@700&display=swap'),
    ('DM Mono', 400, 'normal', 'https://fonts.googleapis.com/css2?family=DM+Mono:wght@400&display=swap'),
    ('DM Mono', 500, 'normal', 'https://fonts.googleapis.com/css2?family=DM+Mono:wght@500&display=swap'),
]

UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/120.0 Safari/537.36')


# --------------------------------------------------------------- modules ----
IMPORT_NAMED = re.compile(
    r'^import\s*\{([^}]*)\}\s*from\s*[\'"]([^\'"]+)[\'"]\s*;?\s*$', re.M)
IMPORT_DEFAULT = re.compile(
    r'^import\s+([\w$]+)\s+from\s*[\'"]([^\'"]+)[\'"]\s*;?\s*$', re.M)


def resolve(importer: str, spec: str) -> str:
    """Join a relative specifier against its importer; normalise() cleans it."""
    base = pathlib.PurePosixPath(importer).parent
    return (base / spec).as_posix()


def normalise(p: str) -> str:
    parts = []
    for seg in p.split('/'):
        if seg in ('', '.'):
            continue
        if seg == '..':
            if parts:
                parts.pop()
            continue
        parts.append(seg)
    return '/'.join(parts)


def read_module(rel: str) -> str:
    return (SRC / rel).read_text()


def transform(rel: str, code: str):
    """Rewrite one ES module into a registry factory, returning (code, deps)."""
    deps = []

    def _named(m):
        names, spec = m.group(1), m.group(2)
        target = normalise(resolve(rel, spec))
        deps.append(target)
        clean = ', '.join(n.strip() for n in names.split(',') if n.strip())
        return f'const {{ {clean} }} = __req("{target}");'

    def _default(m):
        name, spec = m.group(1), m.group(2)
        target = normalise(resolve(rel, spec))
        deps.append(target)
        return f'const {name} = __req("{target}").default;'

    code = IMPORT_NAMED.sub(_named, code)
    code = IMPORT_DEFAULT.sub(_default, code)

    exported, default_name = [], None

    def _exp_default(m):
        nonlocal default_name
        default_name = m.group(2)
        return f'{m.group(1)}function {m.group(2)}('

    code = re.sub(r'^export\s+default\s+(async\s+)?function\s+([\w$]+)\s*\(',
                  lambda m: _exp_default(
                      type('M', (), {'group': lambda s, i: (m.group(1) or '', m.group(2))[i - 1]})()),
                  code, flags=re.M)

    def _exp_fn(m):
        exported.append(m.group(2))
        return f'{m.group(1)}function {m.group(2)}('
    code = re.sub(r'^export\s+(async\s+)?function\s+([\w$]+)\s*\(',
                  lambda m: _exp_fn(type('M', (), {'group': lambda s, i: (m.group(1) or '', m.group(2))[i - 1]})()),
                  code, flags=re.M)

    def _exp_const(m):
        exported.append(m.group(1))
        return f'const {m.group(1)} ='
    code = re.sub(r'^export\s+const\s+([\w$]+)\s*=', _exp_const, code, flags=re.M)

    if re.search(r'^export\s', code, re.M):
        leftover = re.findall(r'^export\s.*$', code, re.M)
        sys.exit(f'  ✗ {rel}: unhandled export form -> {leftover}')

    tail = ''
    if exported:
        tail += '\n  Object.assign(__x, { %s });' % ', '.join(exported)
    if default_name:
        tail += f'\n  __x.default = {default_name};'

    body = '\n'.join('  ' + ln if ln.strip() else ln for ln in code.split('\n'))
    factory = f'__def("{rel}", function (__x, __req) {{\n{body}{tail}\n}});'
    return factory, deps


def collect(entry: str):
    """Depth-first walk so every module is defined before it is required."""
    order, seen = [], set()

    def visit(rel):
        if rel in seen:
            return
        seen.add(rel)
        code, deps = transform(rel, read_module(rel))
        for d in deps:
            visit(d)
        order.append((rel, code))

    visit(entry)
    return order


# ---------------------------------------------------------------- assets ----
def data_uri(path: pathlib.Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or 'application/octet-stream'
    return f'data:{mime};base64,{base64.b64encode(path.read_bytes()).decode()}'


def inline_images(text: str) -> str:
    """`assets/img/${var}` -> runtime lookup; literal paths -> data: URI."""
    text = re.sub(r'assets/img/\$\{([\w$.]+)\}', r'${__asset(\1)}', text)

    missing = []

    def _sub(m):
        name = m.group(1)
        p = IMG / name
        if not p.exists():
            missing.append(name)
            return m.group(0)
        return data_uri(p)

    text = re.sub(r'assets/img/([\w.\-]+)', _sub, text)
    if missing:
        sys.exit(f'  ✗ missing images: {sorted(set(missing))}')
    return text


def build_asset_map() -> str:
    entries = [f'  {p.name!r}: "{data_uri(p)}"' for p in sorted(IMG.iterdir())
               if p.suffix.lower() in ('.jpg', '.jpeg', '.png', '.webp')]
    return '{\n' + ',\n'.join(entries).replace("'", '"') + '\n}'


def ascii_escape_js(s: str) -> str:
    """Escape non-ASCII as \\uXXXX.

    The artifact host supplies its own <head>, so we can't declare a charset.
    Without one the browser decodes as Latin-1 and characters like ₹ break.
    Escaping keeps the payload pure ASCII, so the encoding no longer matters.
    """
    out = []
    for ch in s:
        o = ord(ch)
        if o < 128:
            out.append(ch)
        elif o > 0xFFFF:
            o -= 0x10000
            out.append('\\u%04x\\u%04x' % (0xD800 + (o >> 10), 0xDC00 + (o & 0x3FF)))
        else:
            out.append('\\u%04x' % o)
    return ''.join(out)


def strip_css_comments(css: str) -> str:
    """CSS can't use \\u escapes, and its non-ASCII lives only in comments."""
    return re.sub(r'/\*.*?\*/', '', css, flags=re.S)


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def strip_local_font_urls(css: str) -> str:
    """Drop url() sources pointing at assets/fonts.

    A published artifact is one file — those relative URLs cannot resolve.
    The local('Baskerville') source stays, so the serif still renders on any
    machine that has Baskerville installed; otherwise the CSS fallback stack
    (Libre Baskerville → Hoefler → Georgia) takes over.
    """
    return re.sub(r",\s*\n?\s*url\('\.\./\.\./assets/fonts/[^)]*\)\s*format\([^)]*\)", "", css)


def build_fonts() -> str:
    FONT_CACHE.mkdir(exist_ok=True)
    faces = []
    for family, weight, style, css_url in FONTS:
        key = f"{family.replace(' ', '')}-{weight}-{style}.woff2"
        cached = FONT_CACHE / key
        if not cached.exists():
            css = fetch(css_url).decode()
            urls = re.findall(r'url\((https://[^)]+\.woff2)\)', css)
            if not urls:
                sys.exit(f'  ✗ no woff2 for {family} {weight}')
            cached.write_bytes(fetch(urls[-1]))
            print(f'    fetched {key} ({cached.stat().st_size // 1024} KB)')
        b64 = base64.b64encode(cached.read_bytes()).decode()
        faces.append(
            f"@font-face{{font-family:'{family}';font-style:{style};"
            f"font-weight:{weight};font-display:swap;"
            f"src:url(data:font/woff2;base64,{b64}) format('woff2');}}")
    return '\n'.join(faces)


# ------------------------------------------------------------------ main ----
def main():
    print('Bundling Glance → single-file artifact\n')

    print('  fonts…')
    font_css = build_fonts()

    print('  css…')
    css = strip_local_font_urls(strip_css_comments('\n'.join((SRC / f).read_text() for f in CSS_FILES)))
    if any(ord(c) > 127 for c in css):
        bad = sorted({c for c in css if ord(c) > 127})
        sys.exit(f'  ✗ non-ASCII left in CSS outside comments: {bad}')

    print('  modules…')
    modules = collect(ENTRY)
    print('    ' + ', '.join(rel for rel, _ in modules))

    runtime = """
const __mods = {};
function __def(id, fn) { __mods[id] = { fn, exports: {}, done: false }; }
function __req(id) {
  const m = __mods[id];
  if (!m) throw new Error('missing module: ' + id);
  if (!m.done) { m.done = true; m.fn(m.exports, __req); }
  return m.exports;
}
const __ASSETS = __ASSET_MAP__;
const __asset = p => __ASSETS[String(p).replace(/^.*\\//, '')] || p;

/* The artifact host supplies its own <head>, so the mobile viewport is set here. */
(function () {
  if (!document.querySelector('meta[name=viewport]')) {
    const m = document.createElement('meta');
    m.name = 'viewport';
    m.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
    document.head.appendChild(m);
  }
})();
"""
    runtime = runtime.replace('__ASSET_MAP__', build_asset_map())

    js = runtime + '\n' + '\n\n'.join(code for _, code in modules)
    js += f'\n\n__req("{ENTRY}");\n'

    print('  inlining images…')
    js = inline_images(js)

    js = ascii_escape_js(js)
    if any(ord(c) > 127 for c in js):
        sys.exit('  ✗ non-ASCII survived escaping')

    html = f"""<style>
{font_css}
{css}
</style>

<div class="device">
  <div class="device__screen">
    <main id="stack" class="stack"></main>
    <div id="nav-slot"></div>
    <div id="overlay-slot"></div>
  </div>
</div>

<script>
{js}
</script>
"""

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(html)
    mb = OUT.stat().st_size / 1024 / 1024
    print(f'\n  ✓ {OUT.relative_to(ROOT)} — {mb:.2f} MB')
    if mb > 16:
        sys.exit('  ✗ over the 16 MB artifact limit')


if __name__ == '__main__':
    main()
