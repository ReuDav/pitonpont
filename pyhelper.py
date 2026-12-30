"""PitonPont fordító – futtatás és soronkénti nyomkövetés (AST alapú debugger).

A böngészőben futó Python (Pyodide) tölti be. A pont_run() egy JSON szöveget ad
vissza, amit a felület dolgoz fel.
"""
import ast
import builtins
import io
import json
import sys
import types

FILENAME = '<program>'
MAX_OUTPUT = 20000
MAX_VAL_LEN = 120

_TYPE_NAMES = {
    'int': 'egész szám',
    'float': 'tizedes szám',
    'complex': 'komplex szám',
    'str': 'szöveg',
    'bool': 'logikai érték',
    'list': 'lista',
    'dict': 'szótár',
    'tuple': 'sor',
    'set': 'halmaz',
    'frozenset': 'halmaz',
    'NoneType': 'None',
    'range': 'tartomány',
    'bytes': 'bájtok',
    'bytearray': 'bájtok',
    'ndarray': 'numpy tömb',
    'generic': 'numpy szám',
    'matrix': 'numpy mátrix',
}


class _Writer:
    """A print() kimenetét gyűjti, és megőrzi az előállt szöveg hosszát is."""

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


class _NoInput(Exception):
    """Az input() nem kapott több sort a Bemenet mezőből.

    A kivétel üzenete a kérdőszöveg (prompt), hogy a felület ki tudja írni.
    """


def _make_input(lines, echo=True):
    """Az input() a Bemenet mező sorait adja vissza.

    echo=True esetén (fordító) a kérdőszöveget és a választ is kiírja, mint egy
    terminál; ha elfogy a bemenet, a kérdőszöveget kiírja, és a felület
    interaktív választ kér. echo=False esetén (kihívás) a kérdőszöveg nem kerül
    a kimenetbe, így csak a program print() sorai számítanak.
    """
    it = iter(lines)

    def _input(prompt=''):
        try:
            value = next(it)
        except StopIteration:
            if echo:
                sys.stdout.write(str(prompt))
            raise _NoInput(str(prompt))
        if echo:
            sys.stdout.write(str(prompt) + value + '\n')
        return value

    return _input


_TRACE = {'steps': None, 'limit': 0, 'truncated': False, 'writer': None}


def _type_label(value):
    name = type(value).__name__
    mod = getattr(type(value), '__module__', '') or ''
    if mod.startswith('numpy'):
        if name == 'ndarray':
            return 'numpy tömb'
        if name in _TYPE_NAMES:
            return _TYPE_NAMES[name]
        return 'numpy érték'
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


def _value_text(value):
    mod = getattr(type(value), '__module__', '') or ''
    if mod.startswith('numpy'):
        try:
            if hasattr(value, 'shape') and hasattr(value, 'tolist'):
                shape = tuple(int(n) for n in value.shape)
                return _short_repr('tömb(' + _short_repr(value.tolist()) + ') · alak ' + str(shape))
            if hasattr(value, 'item'):
                return _short_repr(value.item())
        except Exception:
            return 'numpy érték'
    return _short_repr(value)


def _pont_trace(lineno, loc, func):
    state = _TRACE
    steps = state['steps']
    if steps is None or state['truncated']:
        return
    if len(steps) >= state['limit']:
        state['truncated'] = True
        return
    variables = []
    for name in sorted(loc.keys()):
        if name.startswith('_'):
            continue
        value = loc[name]
        if isinstance(value, types.ModuleType):
            continue
        if isinstance(value, (types.FunctionType, types.BuiltinFunctionType,
                              types.MethodType, types.BuiltinMethodType, type)):
            continue
        if isinstance(value, (types.GeneratorType, io.IOBase)):
            continue
        if type(value).__name__ == '_Feature':
            continue
        variables.append([name, _value_text(value), _type_label(value)])
    steps.append({
        'line': lineno,
        'func': func,
        'vars': variables,
        'out': state['writer'].length if state['writer'] else 0,
    })


def _is_trace_call(node):
    return (isinstance(node, ast.Expr) and isinstance(node.value, ast.Call)
            and isinstance(node.value.func, ast.Name)
            and node.value.func.id == '__pont_trace__')


def _is_future_import(node):
    return isinstance(node, ast.ImportFrom) and node.module == '__future__'


def _trace_stmt(lineno, func):
    call = ast.Expr(value=ast.Call(
        func=ast.Name(id='__pont_trace__', ctx=ast.Load()),
        args=[
            ast.Constant(value=lineno),
            ast.Call(func=ast.Name(id='locals', ctx=ast.Load()), args=[], keywords=[]),
            ast.Constant(value=func),
        ],
        keywords=[],
    ))
    return call


class _Tracer(ast.NodeTransformer):
    """Minden utasítás elé beilleszt egy __pont_trace__ hívást."""

    def __init__(self):
        self.func_stack = ['']

    def _wrap_node(self, node):
        for attr in ('body', 'orelse', 'finalbody'):
            block = getattr(node, attr, None)
            if not isinstance(block, list) or not block:
                continue
            if not all(isinstance(item, ast.stmt) for item in block):
                continue
            new_block = []
            for stmt in block:
                if _is_trace_call(stmt) or _is_future_import(stmt):
                    new_block.append(stmt)
                    continue
                call = _trace_stmt(stmt.lineno, self.func_stack[-1])
                ast.copy_location(call, stmt)
                ast.copy_location(call.value, stmt)
                ast.copy_location(call.value.func, stmt)
                for arg in call.value.args:
                    ast.copy_location(arg, stmt)
                new_block.append(call)
                new_block.append(stmt)
            setattr(node, attr, new_block)

    def visit(self, node):
        push = None
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            push = node.name
        elif isinstance(node, ast.ClassDef):
            push = node.name
        if push is not None:
            self.func_stack.append(push)
        node = super().visit(node)
        if push is not None:
            # A függvény/osztály saját törzse még a saját nevével legyen jelölve.
            self._wrap_node(node)
            self.func_stack.pop()
            return node
        block_types = (ast.Module, ast.Interactive, ast.If, ast.For, ast.AsyncFor,
                       ast.While, ast.With, ast.AsyncWith, ast.Try, ast.ExceptHandler,
                       ast.match_case)
        if isinstance(block_types, tuple) and hasattr(ast, 'TryStar'):
            block_types = block_types + (ast.TryStar,)
        if isinstance(node, block_types):
            self._wrap_node(node)
        return node


def _frame_lines(tb):
    lines = []
    while tb is not None:
        if tb.tb_frame.f_code.co_filename == FILENAME:
            lines.append(tb.tb_lineno)
        tb = tb.tb_next
    return lines


def _line_text(source_lines, lineno):
    if lineno and 1 <= lineno <= len(source_lines):
        return source_lines[lineno - 1].strip()
    return ''


def pont_run(source, stdin_text='', debug=False, max_steps=3000, echo_input=True, raw_lines=False):
    source = source if isinstance(source, str) else ''
    raw_lines = bool(raw_lines)
    if isinstance(stdin_text, str):
        # raw_lines=True: a fordító már soronként adja át a bemenetet, ezért a
        # záró üres sor is valódi (üres) válasz lehet.
        stdin_lines = stdin_text.split('\n') if (raw_lines and stdin_text != '') else stdin_text.splitlines()
    else:
        stdin_lines = []
    debug = bool(debug)
    echo_input = bool(echo_input)
    try:
        max_steps = int(max_steps)
    except Exception:
        max_steps = 3000
    max_steps = max(1, min(max_steps, 20000))

    writer = _Writer()
    steps = [] if debug else None
    _TRACE.update({'steps': steps, 'limit': max_steps, 'truncated': False, 'writer': writer})
    result = {'ok': True, 'output': '', 'error': None, 'steps': steps or [], 'truncated': False,
              'needInput': False, 'prompt': ''}
    source_lines = source.splitlines()
    old_stdout, old_stderr = sys.stdout, sys.stderr
    old_trace = getattr(builtins, '__pont_trace__', None)
    builtins.__pont_trace__ = _pont_trace
    sys.stdout = writer
    sys.stderr = writer

    try:
        try:
            tree = ast.parse(source, filename=FILENAME, mode='exec')
            if debug:
                tree = _Tracer().visit(tree)
                ast.fix_missing_locations(tree)
            code_obj = compile(tree, FILENAME, 'exec')
        except (SyntaxError, ValueError, TypeError, RecursionError) as exc:
            lineno = getattr(exc, 'lineno', 0) or 0
            msg = getattr(exc, 'msg', None) or str(exc)
            result['ok'] = False
            result['error'] = {
                'type': type(exc).__name__ if isinstance(exc, SyntaxError) else 'SyntaxError',
                'message': msg,
                'line': lineno,
                'offset': getattr(exc, 'offset', 0) or 0,
                'text': _line_text(source_lines, lineno),
            }
            return json.dumps(result, ensure_ascii=False)

        env = {
            '__name__': '__main__',
            '__doc__': None,
            '__builtins__': builtins,
            'input': _make_input(stdin_lines, echo_input),
        }
        try:
            exec(code_obj, env)
        except _NoInput as stop:
            frames = _frame_lines(sys.exc_info()[2])
            lineno = frames[-1] if frames else 0
            if echo_input:
                # A fordító interaktív választ kér: a program addig vár a felületen.
                result['needInput'] = True
                result['prompt'] = str(stop)
            else:
                result['ok'] = False
                result['error'] = {
                    'type': 'EOFError',
                    'message': 'Az input() több sort kért, mint amennyi a Bemenet mezőben van.',
                    'line': lineno,
                    'offset': 0,
                    'text': _line_text(source_lines, lineno),
                }
        except SystemExit:
            pass
        except BaseException as exc:
            if isinstance(exc, KeyboardInterrupt):
                raise
            frames = _frame_lines(exc.__traceback__)
            lineno = frames[-1] if frames else 0
            result['ok'] = False
            result['error'] = {
                'type': type(exc).__name__,
                'message': str(exc),
                'line': lineno,
                'offset': 0,
                'text': _line_text(source_lines, lineno),
            }
    finally:
        sys.stdout = old_stdout
        sys.stderr = old_stderr
        if old_trace is None:
            try:
                del builtins.__pont_trace__
            except AttributeError:
                pass
        else:
            builtins.__pont_trace__ = old_trace
        result['output'] = writer.getvalue()
        result['outputTruncated'] = writer.truncated
        if debug:
            result['steps'] = steps or []
            result['truncated'] = bool(_TRACE['truncated'])
    return json.dumps(result, ensure_ascii=False)
