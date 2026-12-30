#!/usr/bin/env python3
"""Join the small source files in src/ into index.html, lake.js and lake.css. Needs Python 3 and nothing else."""
import gzip, html, json, re, sys
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
SRC = HERE / 'src'
sys.path.insert(0, str(HERE / 'tools'))
import codelines


def glsl(text):
    out = ''
    for line in text.split('\n'):
        line = re.sub(r'//.*$', '', line).strip()
        if not line:
            continue
        if line.startswith('#'):
            out += ('\n' if out and not out.endswith('\n') else '') + line + '\n'
        else:
            out += line + ' '
    return out


def js(text):
    out = []
    for line in text.split('\n'):
        t = line.strip()
        if t and not t.startswith('//'):
            out.append(re.sub(r'\s+//\s[^\'"`]*$', '', t))
    return '\n'.join(out)


def bundle(entry):
    """One script from the entry file and everything it imports."""
    seen, order = {}, []

    def visit(path):
        path = path.resolve()
        if path in seen:
            return seen[path]
        name = seen[path] = '_m%d' % len(seen)
        if path.suffix == '.glsl':
            order.append('const %s={default:%s};' % (name, json.dumps(glsl(path.read_text()))))
            return name
        text, heads, exports = path.read_text(), [], []

        def imported(m):
            dep = visit(path.parent / m.group(2))
            what = m.group(1).strip()
            if what.startswith('{'):
                heads.append('const %s=%s;' % (what.replace(' as ', ':'), dep))
            else:
                heads.append('const %s=%s.default;' % (what, dep))
            return ''

        def exported(m):
            exports.append(m.group(3))
            return '%s%s %s' % (m.group(1) or '', m.group(2), m.group(3))

        text = re.sub(r"^import\s+(.+?)\s+from\s+'([^']+)';\s*$", imported, text, flags=re.M)
        text = re.sub(r'^export\s+(async\s+)?(function|const|let|class)\s+([A-Za-z0-9_$]+)', exported, text, flags=re.M)
        if re.search(r'^export default ', text, flags=re.M):
            text = re.sub(r'^export default ', 'const _default=', text, flags=re.M)
            exports.append('default:_default')
        order.append('const %s=(()=>{%s\n%s\nreturn{%s};})();' % (name, ''.join(heads), js(text), ','.join(exports)))
        return name

    visit(SRC / entry)
    return '"use strict";\n(()=>{\n' + '\n'.join(order) + '\n})();'


def credits():
    """The rows of CREDITS.md as list items."""
    rows = []
    for line in (HERE / 'CREDITS.md').read_text().split('\n'):
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        if len(cells) != 3 or cells[0] == 'Technique' or set(cells[0]) <= {'-'}:
            continue
        what, who, licence = cells
        url = re.search(r'https?://\S+', who).group(0)
        name = who[:who.index(url)].rstrip(' ,')
        rows.append('<li>%s: <a href="%s" rel="noopener noreferrer">%s</a>. %s</li>' % tuple(html.escape(x, quote=True) for x in (what, url, name, licence)))
    return '\n'.join(rows)


def main():
    script = bundle('app.js').encode()
    (HERE / 'lake.js').write_bytes(script)
    (HERE / 'window/lake.js').write_text(bundle('window.js') + '\n')
    (HERE / 'lake.css').write_bytes((SRC / 'app-shell.css').read_bytes() + (SRC / 'page.css').read_bytes())
    page = (SRC / 'page.html').read_text()
    for key, value in {'VALUES': codelines.blocks(SRC), 'SIZE': str(round(len(gzip.compress(script, 9)) / 1000)), 'CREDITS': credits()}.items():
        page = page.replace('{{%s}}' % key, value)
    assert '{{' not in page, 'a slot was left empty'
    (HERE / 'index.html').write_text(page)
    print('built index.html, lake.js, lake.css and window/lake.js')


if __name__ == '__main__':
    main()
