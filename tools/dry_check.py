#!/usr/bin/env python3
"""Controllo anti-duplicazione (principio DRY). Esce con codice 1 se trova ripetizioni.

  python tools/dry_check.py            # controlla web/, citygreed/, tools/ e build.py
  python build.py check                # lo stesso

Cerca tre tipi di ripetizione, nello stesso file o tra file diversi:
  1. blocchi: BLOCK_LINES righe consecutive uguali (spazi e commenti ignorati);
  2. letterali: stringhe e espressioni regolari lunghe (>= LITERAL_MIN caratteri) scritte in piu' punti;
  3. nomi: la stessa funzione o costante di primo livello definita due volte.
JS: le funzioni di primo livello di tutti i file condividono lo stesso nome; Python: conta solo nello stesso file.
Un falso positivo si segnala con il commento  dry-ok: motivo  sulla riga (non va mai usato per saltare un controllo vero).
"""
import collections
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCES = {'web/js': '.js', 'web/css': '.css', 'web': '.html', 'citygreed': '.py', 'tools': '.py', '.': '.py'}   # cartella -> estensione (senza scendere nelle altre)
BLOCK_LINES = 3
LITERAL_MIN = 14
LITERAL = re.compile(r"""'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\\n]|\\.)*`|(?<![\w)\]])/(?![*/])(?:[^/\\\n]|\\.)+/[a-z]*""")
TOP_LEVEL = re.compile(r'^(?:async function\*?|function\*?|const|let|def|class)\s+([A-Za-z_$][\w$]*)')
TRIVIAL = re.compile(r'^(?:import|from) |^[\s{}()\[\];,]*$|^(?:else|try|return|break|continue)\W*$')


def files():
    for folder, ext in SOURCES.items():
        base = os.path.join(ROOT, folder)
        for name in sorted(os.listdir(base)):
            if name.endswith(ext) and os.path.isfile(os.path.join(base, name)):
                yield os.path.relpath(os.path.join(base, name), ROOT).replace(os.sep, '/')


def code_lines(path):
    """(numero, testo normalizzato) delle righe che contano: niente righe vuote, commenti interi o parentesi sole."""
    out, in_comment = [], False
    for n, raw in enumerate(open(os.path.join(ROOT, path), encoding='utf-8'), 1):
        if 'dry-ok' in raw:
            continue
        line = raw.strip()
        if in_comment:
            in_comment = '*/' not in line
            continue
        if line.startswith('/*') and '*/' not in line:
            in_comment = True
            continue
        if not line or line.startswith(('//', '#', '/*', '*')) or TRIVIAL.match(line):
            continue
        out.append((n, re.sub(r'\s+', ' ', line)))
    return out


def find_blocks(sources):
    """Finestre di BLOCK_LINES righe uguali in piu' punti; una serie di finestre sovrapposte conta come un solo blocco."""
    seen = collections.defaultdict(list)
    for path, lines in sources.items():
        for i in range(len(lines) - BLOCK_LINES + 1):
            seen['\n'.join(t for _, t in lines[i:i + BLOCK_LINES])].append((path, i))
    repeated = {k: v for k, v in seen.items() if len(v) > 1}
    starts = {loc for v in repeated.values() for loc in v}
    return [(k, [(p, sources[p][i][0]) for p, i in v]) for k, v in repeated.items()
            if not all((p, i - 1) in starts for p, i in v)]   # scarta le finestre che continuano un blocco gia' trovato


def find_literals(sources):
    seen = collections.defaultdict(list)
    for path, lines in sources.items():
        for n, text in lines:
            for m in (LITERAL.finditer(text) if not path.endswith('.html') else ()):   # negli attributi HTML non si puo' fattorizzare
                if len(m.group(0)) >= LITERAL_MIN + 2:
                    seen[(os.path.splitext(path)[1], m.group(0))].append((path, n))   # JS e Python non si confrontano tra loro
    return [(k[1], v) for k, v in seen.items() if len(v) > 1]


def raw_top_level(path):
    """Righe di primo livello (senza rientro) con il loro numero: serve a find_names, che non puo' usare il testo normalizzato."""
    return [(n, raw.rstrip('\n')) for n, raw in enumerate(open(os.path.join(ROOT, path), encoding='utf-8'), 1) if raw[:1].strip() and 'dry-ok' not in raw]


def find_names(paths):
    """Funzioni e costanti di primo livello (senza rientro) definite in piu' punti. Nello stesso HTML tutti gli script condividono i nomi."""
    seen = collections.defaultdict(list)
    for path in paths:
        for n, raw in raw_top_level(path):
            m = TOP_LEVEL.match(raw)
            if m:
                seen[m.group(1) if path.endswith('.js') else (path, m.group(1))].append((path, n))   # JS: un solo spazio dei nomi; Python: un modulo per volta
    return [(k if isinstance(k, str) else k[1], v) for k, v in seen.items() if len(v) > 1]


def main():
    paths = list(files())
    sources = {p: code_lines(p) for p in paths}
    found = 0
    for title, hits in (('blocco ripetuto', find_blocks(sources)), ('letterale ripetuto', find_literals(sources)),
                        ('nome definito due volte', find_names(paths))):
        for what, where in hits:
            found += 1
            print(f'{title}: {what.splitlines()[0][:100]}')
            for p, n in where:
                print(f'    {p}:{n}')
    print(f'{found} ripetizioni' if found else 'nessuna ripetizione trovata')
    return 1 if found else 0


if __name__ == '__main__':
    sys.exit(main())
