// Decides whether a quoted model name is used by the code or only mentioned.

const DATA = new Set(['.json', '.yml', '.yaml', '.toml', '.ini']);
const TEST_PATH =
  /(^|\/)(tests?|__tests__|__mocks__|mocks?|fixtures?|spec|e2e)\/|(^|\/)(test_[^/]*\.py|conftest\.py|[^/]*(_test|\.test|\.spec)\.[a-z]+|fixtures?\.(json|ya?ml))$/i;
const CATALOG_PATH = /(catalog|pricing|prices)/i;

export const isTestPath = (path) => TEST_PATH.test(path);
export const isCatalogPath = (path, ext) => DATA.has(ext) && CATALOG_PATH.test(path);

// Same length as `text`: comments and docstrings become \x01, string contents become _.
export function skeleton(text, ext) {
  const python = ext === '.py';
  const out = text.split('');
  const blank = (from, to, char) => {
    for (let i = from; i < to && i < out.length; i++) if (out[i] !== '\n') out[i] = char;
  };
  const endOf = (token, from) => {
    const at = text.indexOf(token, from);
    return at === -1 ? text.length : at;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const triple = python && (c === '"' || c === "'") && text.startsWith(c.repeat(3), i);
    if (python ? c === '#' : text.startsWith('//', i)) {
      const end = endOf('\n', i);
      blank(i, end, '\x01');
      i = end;
    } else if (!python && text.startsWith('/*', i)) {
      const end = endOf('*/', i + 2) + 2;
      blank(i, end, '\x01');
      i = end - 1;
    } else if (triple) {
      const end = endOf(c.repeat(3), i + 3);
      const docstring = /(^|\n)[ \t]*[rRuUbBfF]{0,2}$/.test(text.slice(Math.max(0, i - 200), i));
      blank(i + (docstring ? 0 : 3), end + (docstring ? 3 : 0), docstring ? '\x01' : '_');
      i = end + 2;
    } else if (c === '"' || c === "'" || c === '`') {
      let end = i + 1;
      while (end < text.length && text[end] !== c && (c === '`' || text[end] !== '\n')) {
        end += text[end] === '\\' ? 2 : 1;
      }
      blank(i + 1, end, '_');
      i = end;
    }
  }
  return out.join('');
}

// Innermost bracket still open at the end of `code`.
function openBracket(code) {
  let depth = 0;
  for (let i = code.length - 1; i >= 0; i--) {
    if (')]}'.includes(code[i])) depth++;
    else if ('([{'.includes(code[i])) {
      if (depth === 0) return { char: code[i], before: code.slice(0, i).trimEnd() };
      depth--;
    }
  }
  return null;
}

// `open` and `close` are the offsets of the quotes around the model name.
export function isMention(code, open, close) {
  const head = code.slice(0, open);
  const before = head.trimEnd();
  const after = code.slice(close + 1, close + 200).trimStart();

  // Name comparisons: m == "x", case "x", m.startswith("x").
  if (/(===?|!==?|\bcase|\b(startsWith|startswith|endsWith|endswith|includes|indexOf)\s*\()$/.test(before)) return true;
  if (/^(===?|!==?|in\b)/.test(after)) return true;

  // Keys of a lookup table: {"x": price}.
  if (/(^|[{,\n])[ \t]*$/.test(head) && /^:(?!:)/.test(after)) return true;

  // Elements of a list, set or tuple.
  const bracket = openBracket(before);
  if (!bracket || !/[[({,]$/.test(before) || !/^[,\])}]/.test(after)) return false;
  if (bracket.char !== '(') return true;
  const isCall = /[\w$\])>]$/.test(bracket.before) && !/\b(in|return|and|or|not|yield)$/.test(bracket.before);
  return !isCall && (before.endsWith(',') || after.startsWith(','));
}

// Names that hold a model to call, and names that only describe or match one.
const MODEL_NAME = /model|deployment|^engine$/i;
const NOT_A_MODEL = /pattern|regex|label|display|desc|alias|list|supported|allowed|available|prefix|example/i;
const holdsModel = (name = '') => MODEL_NAME.test(name) && !NOT_A_MODEL.test(name);
const DOUBT_PATH =
  /(^|\/)(docs?|examples?|samples?|migrations?|seeds?)\/|(^|[/._-])(example|sample)([._-]|$)/i;
export const isDoubtfulPath = (path) => DOUBT_PATH.test(path);

// Calls that take the model as a positional argument.
const MODEL_CALL =
  /(\b(openai|anthropic|azure)(\.(chat|responses|completion|transcription|embedding|languageModel))?|\b(init_chat_model|ChatOpenAI|ChatAnthropic|a?completion)|(?<!\b(is|has|supports)\w*)(Model|_model))$/;

const ENV_DEFAULT = /(?:\bos\.getenv|\bgetenv|\benviron\.get|\benv\.get)\s*\(\s*(["'])(\w*)\1\s*(?:,|\)\s*(?:\bor|\|\||\?\?))$/;
const WRAPPER = /(?:\b(?:Field|field|Option)\s*\((?:\s*default\s*=)?|(?:[\w.]|\(\))*\.default\s*\()$/;
const OPERAND = /((?:[\w$.?[\]]|\(\)|(["'])[\w-]*\2)+)\s*(?:\|\||\?\?|\bor)$/;
const ASSIGNED = /([\w$-]+)["'`]?\]?\s*(?::\s*[\w.]+(?:\[[^\]=]*\])?(?:\s*\|\s*\w+)*\s*=|[:=])$/;

// True when the text before the quote shows the name being handed to a call.
// `before` keeps string contents; comments are blanked.
export function reachesCall(before, file = before) {
  let head = before.trimEnd();
  for (let previous = ''; previous !== head; ) {
    previous = head;
    const env = head.match(ENV_DEFAULT);
    if (env) {
      if (holdsModel(env[2])) return true;
      head = head.slice(0, env.index).trimEnd();
    }
    const operand = head.match(OPERAND);
    if (operand) {
      if (holdsModel(operand[1].split('.').pop())) return true;
      head = head.slice(0, operand.index).trimEnd();
    }
    head = head.replace(WRAPPER, '').trimEnd();
    head = head.replace(/[\w$.!]+\s*\?(?:[^?\n:]*:)?$/, '').trimEnd();
  }

  const name = head.match(ASSIGNED)?.[1];
  if (holdsModel(name)) return true;

  const bracket = openBracket(head);
  if (bracket?.char === '(') {
    if (MODEL_CALL.test(bracket.before)) return true;
    // add_argument("--model", default="x")
    if (name === 'default' && /["']--?[\w-]*model["']/i.test(head.slice(bracket.before.length))) return true;
  }
  // MODEL_DEFAULTS = {"openai": "x"}
  if (bracket?.char === '{' && /:$/.test(head)) {
    if (holdsModel(bracket.before.match(ASSIGNED)?.[1])) return true;
  }
  // DEFAULT = "x" ... create(model=DEFAULT)
  if (name && /^[A-Za-z_]\w*$/.test(name)) {
    return new RegExp(`model["']?\\s*[:=]\\s*(?:[\\w.]+\\.)?${name}\\b`, 'i').test(file);
  }
  return false;
}
