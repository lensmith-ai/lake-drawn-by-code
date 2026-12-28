"""The code panel: the values the engine takes, and the line of the program that uses each one.

Every line shown as program code is cut from the source files here, at build time. If a line is no longer in the
source, the build stops. Nothing is retyped."""
import html
import re

# key: label, smallest, largest, step, unit said to screen readers, one plain sentence
VALUES = [
    ('time', 'Time of day', 0, 24, 0.25, 'hours', 'The hour sets how high the sun stands, and with it every color.'),
    ('snow', 'Snow', 0, 1, 0.1, 'of 1', 'More snow turns more spots white: flat ground first, then bough tops.'),
    ('mist', 'Mist', 0, 1, 0.1, 'of 1', 'More mist makes far things fade into the sky sooner.'),
    ('wind', 'Wind', 0, 1, 0.1, 'of 1', 'More wind makes the ripples faster and taller.'),
    ('season', 'Season', 0, 1, 0.25, 'of 1', 'Each step turns the trees and grass further into autumn.'),
    ('seed', 'Valley number', 1, 999999, 1, '', 'Every tree, stone and ripple comes from this number: a new one is a new valley.'),
    ('zoom', 'Zoom', 1, 3.5, 0.25, 'times', 'Zoom makes the window you look through smaller, so things look bigger, and then they are painted again sharp.'),
    ('heightLine', 'Height line', 0, 1, 0.1, 'of 1', ''),
    ('shadows', 'Shadows', 0, 1, 0.1, 'of 1', ''),
]
MAIN = ['time', 'snow', 'mist', 'wind', 'season', 'seed', 'zoom']

# id: file in src/, words that find the line, value name put in place (or None), shortened, steps it shows in, sentence
LINES = {
    'time': ('light.js', 'const a = (time - 6)', r'\btime\b', False),
    'snow': ('glsl/light.glsl', 'snow=clamp((uSnow*1.7', r'uSnow', False),
    'mist': ('glsl/air.glsl', 'float haze=', r'uMist', False),
    'wind': ('glsl/water.glsl', 'float t=uClock*(.35+uWind)', r'uWind', False),
    'season': ('glsl/light.glsl', 'float fall=uSeason*', r'uSeason', False),
    'seed': ('glsl/noise.glsl', 'float h1(vec2 p)', r'uSeed', True),
    'zoom': ('camera.js', 'return { win:', r'\bz\b', False),
    'heightLine': ('glsl/relight.glsl', 'float mk=uHeightLine*uHeightLine*700.+1.;', r'uHeightLine', False),
    'shadows': ('glsl/light.glsl', 'return uStage<3.5?mix(1.,s,uShadows):s;', r'uShadows', True),
    'light': ('glsl/light.glsl', 'float dif=leaf?', None, False),
    'place': ('glsl/scatter_vs.glsl', 'vec2 xz=uGrid.xy+(cell+j)*uGrid.zw;', None, False),
}
NAMES = {r'\btime\b': 'time', r'\bz\b': 'z'}


def source_line(src, file, words, shortened):
    found = [l for l in (src / file).read_text().split('\n') if words in l]
    assert found, 'the line "%s" is no longer in %s: the page must not show it' % (words, file)
    line = found[0].strip()
    if shortened:
        # keep the statement that does the work and say that the rest is left out
        if 'float h1(' in line:
            line = '… ' + line[line.index('return '):].rstrip('}')
        elif line.endswith('}'):
            line = line[:-1] + ' …'
    return line


def used(src, key):
    """The program line for one value, with its name replaced by a slot the page fills, and where it is from."""
    file, words, pattern, shortened = LINES[key]
    line = html.escape(source_line(src, file, words, shortened), quote=False)
    note = '%s%s' % (file.split('/')[-1], ' (shortened)' if shortened else '')
    name = NAMES.get(pattern, pattern)
    line, n = re.subn(pattern, '<b class="lx-slot"></b>', line)
    assert n, 'no %s in the line for %s' % (pattern, key)
    return ('<div class="lx-used" data-used="%s" hidden><code class="lx-real">%s</code>'
            '<small class="lx-from">%s: your number stands where <code>%s</code> does</small></div>') % (key, line, note, name)


def blocks(src):
    """One hidden entry per value: its range, its sentence, and its program line."""
    out = []
    for key, label, low, high, step, unit, sentence in VALUES:
        if key == 'zoom':
            continue
        out.append('<div class="lk-v" data-k="%s" data-label="%s" data-min="%s" data-max="%s" data-step="%s" data-unit="%s" data-say="%s">%s</div>'
                   % (key, label, low, high, step, unit, html.escape(sentence, quote=True), used(src, key)))
    return ''.join(out)
