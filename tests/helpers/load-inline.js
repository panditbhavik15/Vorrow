'use strict';

const fs = require('node:fs');
const vm = require('node:vm');

/**
 * Extracts a top-level or nested `function <name>(...) { ... }` declaration
 * from JS source text by matching balanced braces while respecting comments
 * and string/template literals. Throws if the function cannot be found.
 */
function extractFunctionSource(source, name) {
  const re = new RegExp(`(?:^|[\\s;{}])function\\s+${name}\\s*\\(`);
  const match = re.exec(source);
  if (!match) {
    throw new Error(`Could not find function "${name}" in source`);
  }
  const fnStart = source.indexOf('function', match.index);
  const openBrace = source.indexOf('{', fnStart);
  if (openBrace === -1) {
    throw new Error(`Could not find opening brace for function "${name}"`);
  }

  let depth = 0;
  let i = openBrace;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    // Line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < source.length && source[i] !== '\n') i++;
      continue;
    }
    // Block comment
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    // Regex literal (heuristic: preceded by operator/delimiter or keyword like return)
    if (ch === '/' && next !== '/' && next !== '*') {
      const before = source.slice(Math.max(0, i - 24), i).trimEnd();
      const prevCh = before.slice(-1);
      const isRegexStart = !prevCh || '(=,:;!&|?{[+-*%^~'.includes(prevCh) || /\b(?:return|case|throw|in|of|typeof|void|delete)$/.test(before);
      if (isRegexStart) {
        i++;
        let inClass = false;
        while (i < source.length) {
          const rc = source[i];
          if (rc === '\\') {
            i += 2;
            continue;
          }
          if (rc === '[') inClass = true;
          else if (rc === ']') inClass = false;
          else if (rc === '/' && !inClass) {
            i++;
            while (i < source.length && /[a-z]/i.test(source[i])) i++;
            break;
          }
          i++;
        }
        continue;
      }
    }
    // String or template literal
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      i++;
      while (i < source.length) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return source.slice(fnStart, i + 1);
      }
    }
    i++;
  }

  throw new Error(`Unclosed brace while extracting function "${name}"`);
}

/**
 * Loads selected pure functions from an extension script into an isolated
 * node:vm context without modifying the shipped extension file.
 */
function loadFunctionsFromFile(filePath, fnNames, globals = {}, extraSetup = '') {
  const source = fs.readFileSync(filePath, 'utf8');
  const snippets = fnNames.map((name) => extractFunctionSource(source, name));
  const context = vm.createContext(Object.assign({}, globals));
  const exportObj = fnNames.map((n) => `${n}: ${n}`).join(', ');
  const script = `${snippets.join('\n\n')}\n${extraSetup}\n({ ${exportObj} });`;
  return vm.runInContext(script, context, { filename: filePath });
}

/**
 * Creates a deterministic Date subclass pinned to a fixed timestamp (ms or ISO).
 */
function createFixedDate(fixedInput) {
  const fixedMs = typeof fixedInput === 'number' ? fixedInput : Date.parse(fixedInput);
  if (!Number.isFinite(fixedMs)) {
    throw new Error(`Invalid fixed date input: ${fixedInput}`);
  }
  const RealDate = Date;
  return class FixedDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(fixedMs);
      else super(...args);
    }
    static now() {
      return fixedMs;
    }
  };
}

module.exports = {
  extractFunctionSource,
  loadFunctionsFromFile,
  createFixedDate
};
