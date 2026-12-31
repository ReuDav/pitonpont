"""PitonPont – tanulási futtató a böngészős Pythonhoz (Pyodide).

Három szolgáltatás:
  * tanul_futtat(code, stdin, idokorlat, debug): futtatás időkorláttal; végtelen ciklusnál
    a ciklusfeltétel változóinak állapotával tér vissza;
  * tanul_tesztel(code, tesztek_json, ...): látható és rejtett tesztek futtatása
    (stdout-összehasonlítás és függvényhívásos teszt is);
  * tanul_debug(code, stdin): lépésenkénti nyomkövetés hívási lánccal (call stack).

Minden függvény JSON szöveget ad vissza. A tanuló kódja a böngészőben marad.
"""
import builtins
import io
import json
import sys
import time
import types

FILENAME = '<tanul>'
MAX_OUTPUT = 20000
MAX_VAL_LEN = 160

_TYPE_NAMES = {
    'int': 'egész szám', 'float': 'tizedes szám', 'str': 'szöveg', 'bool': 'logikai érték',
    'list': 'lista', 'dict': 'szótár', 'tuple': 'sor', 'set': 'halmaz', 'NoneType': 'None',
    'range': 'tartomány', 'bytes': 'bájtok', 'complex': 'komplex szám', 'function': 'függvény',
    'module': 'modul', 'type': 'osztály',
}


class IdokorlatError(BaseException):
    """A program nem fejeződött be az időkorláton belül (végtelen ciklus gyanúja)."""


class _NoInput(Exception):
    pass


class _Writer:
    def __init__(self):
        self.parts = []
        self.length = 0
        self.truncated = False

    def write(self, text):
        if not isinstance(text, str):
            text = str(text)
        if self.length < MAX_OUTPUT:
            room = MAX_OUTPUT - self.length
            if len(text) > room:
                self.parts.append(text[:room])
                self.length = MAX_OUTPUT
                self.truncated = True
            else:
                self.parts.append(text)
                self.length += len(text)
        else:
            self.truncated = True
        return len(text)

    def flush(self):
        pass

    def getvalue(self):
        return ''.join(self.parts)


def _make_input(lines):
    it = iter(lines)

    def _input(prompt=''):
        try:
            return next(it)
        except StopIteration:
            raise EOFError('Az input() több sort kért, mint amennyi a bemenetben van.')
    return _input


def _type_label(value):
    name = type(value).__name__
    return _TYPE_NAMES.get(name, name)


def _short_repr(value):
    try:
        text = repr(value)
    except Exception:
        return '<kiírhatatlan érték>'
    text = ' '.join(text.split())
    if ' object at 0x' in text:
        return '<' + type(value).__name__ + ' példány>'
    if len(text) > MAX_VAL_LEN:
        text = text[:MAX_VAL_LEN - 1] + '…'
    return text


def _valtozok(loc, limit=8):
    out = []
    for name in sorted(loc.keys()):
        if name.startswith('_'):
            continue
        value = loc[name]
        if isinstance(value, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType,
                              types.MethodType, type)):
            continue
        if isinstance(value, (io.IOBase, types.GeneratorType)):
            continue
        out.append([name, _short_repr(value), _type_label(value)])
        if len(out) >= limit:
            break
    return out


def _norm_text(text):
    lines = [ln.rstrip() for ln in str(text).replace('\r\n', '\n').replace('\r', '\n').split('\n')]
    while lines and lines[-1] == '':
        lines.pop()
    while lines and lines[0] == '':
        lines.pop(0)
    return '\n'.join(lines)


def _normal(value):
    if isinstance(value, bool) or value is None or isinstance(value, str):
        return value
    if isinstance(value, float):
        # A 5.0 és az 5 ugyanaz az eredmény (pl. atlag(4, 6) == 5), a lebegőpontos zaj pedig nem számít.
        if value != value or value in (float('inf'), float('-inf')):
            return str(value)
        if abs(value) < 1e18 and float(value).is_integer():
            return int(value)
        return round(value, 9)
    if isinstance(value, int):
        return value
    if isinstance(value, (list, tuple)):
        return [_normal(v) for v in value]
    if isinstance(value, dict):
        return {str(k): _normal(v) for k, v in value.items()}
    if isinstance(value, set):
        return sorted([_normal(v) for v in value], key=lambda v: str(v))
    return _short_repr(value)


def _source_line(source_lines, lineno):
    if lineno and 1 <= lineno <= len(source_lines):
        return source_lines[lineno - 1].strip()
    return ''


def _stack(frame):
    frames = []
    cur = frame
    while cur is not None:
        if cur.f_code.co_filename == FILENAME:
            frames.append(cur)
        cur = cur.f_back
    frames.reverse()
    out = []
    for fr in frames[-6:]:
        name = fr.f_code.co_name
        out.append({
            'func': 'főprogram' if name == '<module>' else name,
            'line': fr.f_lineno,
            'vars': _valtozok(fr.f_locals, 6),
        })
    return out


def _hiba(exc, source_lines, valtozok=None):
    tb = exc.__traceback__
    frames = []
    while tb is not None:
        if tb.tb_frame.f_code.co_filename == FILENAME:
            frames.append(tb.tb_frame)
        tb = tb.tb_next
    lineno = frames[-1].f_lineno if frames else getattr(exc, 'lineno', 0) or 0
    tipus = type(exc).__name__
    if isinstance(exc, SyntaxError):
        tipus = type(exc).__name__ if tipus in ('IndentationError', 'TabError') else 'SyntaxError'
        lines = ['Traceback (most recent call last):']
        lines.append('  File "%s", line %s' % (FILENAME, lineno))
        lines.append('    ' + _source_line(source_lines, lineno))
        msg = getattr(exc, 'msg', None) or str(exc)
        lines.append('%s: %s' % (tipus, msg))
        return {
            'type': tipus, 'message': msg, 'line': lineno, 'offset': getattr(exc, 'offset', 0) or 0,
            'text': _source_line(source_lines, lineno), 'traceback': '\n'.join(lines),
            'valtozok': [],
        }
    lines = ['Traceback (most recent call last):']
    for fr in frames:
        fname = fr.f_code.co_name
        lines.append('  File "%s", line %d, in %s' % (FILENAME, fr.f_lineno, fname))
        lines.append('    ' + _source_line(source_lines, fr.f_lineno))
    lines.append('%s: %s' % (tipus, exc))
    return {
        'type': tipus, 'message': str(exc), 'line': lineno, 'offset': 0,
        'text': _source_line(source_lines, lineno), 'traceback': '\n'.join(lines),
        'valtozok': valtozok or (_valtozok(frames[-1].f_locals) if frames else []),
    }


def _fut(source, stdin_lines, idokorlat=3.0, lepeskorlat=200000, debug=False, max_steps=250):
    source_lines = source.splitlines()
    result = {'ok': True, 'output': '', 'error': None, 'steps': [], 'truncated': False}
    writer = _Writer()
    old_stdout, old_stderr = sys.stdout, sys.stderr
    sys.stdout, sys.stderr = writer, writer
    env = {'__name__': '__main__', '__doc__': None, '__builtins__': builtins, 'input': _make_input(stdin_lines)}
    steps = result['steps'] if debug else None
    allapot = {'count': 0, 'start': time.monotonic(), 'lastLine': 0, 'lastVars': []}
    idokorlat = max(0.2, float(idokorlat))
    lepeskorlat = max(1000, int(lepeskorlat))

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != FILENAME:
            return None
        if event == 'line':
            allapot['count'] += 1
            if allapot['count'] % 100 == 0 and time.monotonic() - allapot['start'] > idokorlat:
                allapot['lastLine'] = frame.f_lineno
                allapot['lastVars'] = _valtozok(frame.f_locals)
                raise IdokorlatError()
            if allapot['count'] > lepeskorlat:
                allapot['lastLine'] = frame.f_lineno
                allapot['lastVars'] = _valtozok(frame.f_locals)
                raise IdokorlatError()
            if debug and len(steps) < max_steps:
                steps.append({'line': frame.f_lineno, 'stack': _stack(frame)})
        return tracer

    try:
        try:
            tree = compile(source, FILENAME, 'exec', dont_inherit=True)
        except (SyntaxError, ValueError, TypeError, RecursionError) as exc:
            result['ok'] = False
            result['error'] = _hiba(exc, source_lines)
            return result, env
        old_trace = sys.gettrace()
        sys.settrace(tracer)
        try:
            exec(tree, env)
        except IdokorlatError:
            result['ok'] = False
            result['error'] = {
                'type': 'IdokorlatError',
                'message': 'A program nem fejeződött be az időkorláton belül (%.1f másodperc).' % idokorlat,
                'line': allapot['lastLine'],
                'offset': 0,
                'text': _source_line(source_lines, allapot['lastLine']),
                'traceback': 'TimeoutError: a program %.1f másodperc után sem fejeződött be (végtelen ciklus).' % idokorlat,
                'valtozok': allapot['lastVars'],
            }
        except SystemExit:
            pass
        except BaseException as exc:
            if isinstance(exc, KeyboardInterrupt):
                raise
            result['ok'] = False
            result['error'] = _hiba(exc, source_lines)
        finally:
            sys.settrace(old_trace)
    finally:
        sys.stdout, sys.stderr = old_stdout, old_stderr
        result['output'] = writer.getvalue()
        result['outputTruncated'] = writer.truncated
        if debug:
            result['truncated'] = len(steps) >= max_steps
    return result, env


def tanul_futtat(code, stdin_text='', idokorlat=3.0, debug=False):
    source = code if isinstance(code, str) else ''
    stdin_lines = str(stdin_text).splitlines() if stdin_text else []
    result, _env = _fut(source, stdin_lines, idokorlat=idokorlat, debug=bool(debug))
    return json.dumps(result, ensure_ascii=False)


def tanul_debug(code, stdin_text=''):
    source = code if isinstance(code, str) else ''
    stdin_lines = str(stdin_text).splitlines() if stdin_text else []
    result, _env = _fut(source, stdin_lines, idokorlat=4.0, debug=True, max_steps=250)
    return json.dumps(result, ensure_ascii=False)


def tanul_ellenoriz(code, hivas, env, idokorlat=1.5):
    """Egy függvényhívás kiértékelése a tanuló kódjának névterében, időkorláttal."""
    source_lines = code.splitlines()
    try:
        kifejezes = compile(hivas, FILENAME, 'eval', dont_inherit=True)
    except (SyntaxError, ValueError, TypeError) as exc:
        return {'ok': False, 'kapt': None, 'hiba': _hiba(exc, source_lines)}

    class _Kesz(Exception):
        pass

    allapot = {'start': time.monotonic(), 'count': 0, 'eredmeny': None}

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != FILENAME:
            return None
        if event == 'line':
            allapot['count'] += 1
            if (allapot['count'] % 100 == 0 and time.monotonic() - allapot['start'] > idokorlat) or allapot['count'] > 100000:
                raise IdokorlatError()
        return tracer

    old_trace = sys.gettrace()
    sys.settrace(tracer)
    try:
        allapot['eredmeny'] = eval(kifejezes, env)
        return {'ok': True, 'kapt': _normal(allapot['eredmeny']), 'hiba': None}
    except IdokorlatError:
        return {'ok': False, 'kapt': None, 'hiba': {
            'type': 'IdokorlatError', 'message': 'A függvényhívás nem fejeződött be az időkorláton belül.',
            'line': 0, 'text': '', 'valtozok': []}}
    except BaseException as exc:
        if isinstance(exc, KeyboardInterrupt):
            raise
        return {'ok': False, 'kapt': None, 'hiba': _hiba(exc, source_lines)}
    finally:
        sys.settrace(old_trace)


def tanul_tesztel(code, tesztek_json, idokorlat=2.0, ossz_ido=6.0):
    source = code if isinstance(code, str) else ''
    try:
        tesztek = json.loads(tesztek_json) if isinstance(tesztek_json, str) else list(tesztek_json)
    except Exception:
        tesztek = []
    eredmenyek = []
    hatarido = time.monotonic() + float(ossz_ido)
    for t in tesztek:
        if not isinstance(t, dict):
            continue
        tid = t.get('id')
        if time.monotonic() > hatarido:
            eredmenyek.append({'id': tid, 'ok': False, 'kapt': None, 'hiba': {
                'type': 'IdokorlatError', 'message': 'A tesztelésre szánt idő elfogyott. Egyszerűsítsd a kódot, vagy nézd meg a lassú ciklust.',
                'line': 0, 'text': '', 'valtozok': []}})
            continue
        if t.get('tipus') == 'funkcio':
            res, env = _fut(source, [], idokorlat=idokorlat, lepeskorlat=100000)
            if not res['ok']:
                eredmenyek.append({'id': tid, 'ok': False, 'kapt': None, 'hiba': res['error']})
                continue
            ki = tanul_ellenoriz(source, str(t.get('hivas') or ''), env, idokorlat=idokorlat)
            if not ki['ok']:
                eredmenyek.append({'id': tid, 'ok': False, 'kapt': None, 'hiba': ki['hiba']})
                continue
            kapt = ki['kapt']
            vart = t.get('vart')
            ok = json.dumps(_normal(kapt), ensure_ascii=False, sort_keys=True) == json.dumps(_normal(vart), ensure_ascii=False, sort_keys=True)
            eredmenyek.append({'id': tid, 'ok': ok, 'kapt': kapt, 'hiba': None})
        else:
            bemenet = t.get('bemenet')
            lines = str(bemenet).splitlines() if bemenet not in (None, '') else []
            res, _env = _fut(source, lines, idokorlat=idokorlat, lepeskorlat=100000)
            if not res['ok']:
                eredmenyek.append({'id': tid, 'ok': False, 'kapt': _norm_text(res['output']), 'hiba': res['error']})
                continue
            kapt = _norm_text(res['output'])
            vart = _norm_text(t.get('vart'))
            eredmenyek.append({'id': tid, 'ok': kapt == vart, 'kapt': kapt, 'hiba': None})
    return json.dumps({'eredmenyek': eredmenyek}, ensure_ascii=False)
