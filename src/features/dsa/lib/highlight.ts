/**
 * Small, dependency-free JavaScript tokenizer used by the Code Lab editor to
 * colourise source code.
 *
 * It is deliberately forgiving: anything it does not recognise is emitted as
 * plain text, so the highlight layer can never throw or swallow input. It only
 * needs to be *good enough* visually — correctness of execution is handled by
 * the real evaluator.
 */

export type TokenType =
  | 'plain'
  | 'comment'
  | 'string'
  | 'template'
  | 'number'
  | 'keyword'
  | 'control'
  | 'constant'
  | 'function'
  | 'class'
  | 'property'
  | 'operator'
  | 'punctuation'
  | 'regex'

export interface CodeToken {
  t: TokenType
  v: string
}

const CONTROL_KEYWORDS = new Set([
  'if',
  'else',
  'for',
  'while',
  'do',
  'switch',
  'case',
  'break',
  'continue',
  'return',
  'throw',
  'try',
  'catch',
  'finally',
  'yield',
  'await',
])

const RESERVED_KEYWORDS = new Set([
  'var',
  'let',
  'const',
  'function',
  'class',
  'new',
  'this',
  'super',
  'extends',
  'static',
  'import',
  'export',
  'from',
  'as',
  'default',
  'delete',
  'void',
  'typeof',
  'instanceof',
  'in',
  'of',
  'async',
  'get',
  'set',
  'debugger',
])

const CONSTANTS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity'])

/** Keywords after which a `/` starts a regular expression rather than division. */
const REGEX_PRECEDERS = new Set([
  'return',
  'throw',
  'case',
  'delete',
  'void',
  'typeof',
  'instanceof',
  'in',
  'of',
  'new',
  'do',
  'else',
  'yield',
  'await',
])

/** Longest first — the scanner takes the first match. */
const OPERATORS = [
  '>>>=',
  '===',
  '!==',
  '**=',
  '<<=',
  '>>=',
  '>>>',
  '&&=',
  '||=',
  '??=',
  '...',
  '=>',
  '==',
  '!=',
  '<=',
  '>=',
  '&&',
  '||',
  '??',
  '**',
  '++',
  '--',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '&=',
  '|=',
  '^=',
  '<<',
  '>>',
  '?.',
  '+',
  '-',
  '*',
  '/',
  '%',
  '&',
  '|',
  '^',
  '~',
  '!',
  '?',
  '<',
  '>',
  '=',
]

const PUNCTUATION = '{}()[],;:.'

const isDigit = (c: string) => c >= '0' && c <= '9'
const isHexDigit = (c: string) =>
  isDigit(c) || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F')
const isIdStart = (c: string) =>
  (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_' || c === '$'
const isIdPart = (c: string) => isIdStart(c) || isDigit(c)
const isWhitespace = (c: string) =>
  c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f' || c === '\v'

/**
 * Tokenise a JavaScript source string into colourable runs.
 */
export function tokenizeCode(source: string): CodeToken[] {
  const tokens: CodeToken[] = []
  const n = source.length

  let prevType: TokenType | null = null
  let prevValue = ''

  const emit = (t: TokenType, v: string) => {
    if (v.length === 0) return
    tokens.push({ t, v })
    prevType = t
    prevValue = v
  }

  const regexAllowed = (): boolean => {
    if (prevType === null) return true
    if (prevType === 'operator') return true
    if (prevType === 'punctuation') return '([{,;:'.includes(prevValue)
    if (prevType === 'keyword' || prevType === 'control') {
      return REGEX_PRECEDERS.has(prevValue)
    }
    return false
  }

  const readWhitespace = (start: number): number => {
    let j = start
    while (j < n && isWhitespace(source[j])) j++
    // Whitespace must not affect the "previous token" used for regex detection.
    tokens.push({ t: 'plain', v: source.slice(start, j) })
    return j
  }

  const readTemplate = (start: number): number => {
    let j = start
    let buf = ''
    while (j < n) {
      const c = source[j]
      if (c === '\\') {
        buf += source.slice(j, j + 2)
        j += 2
        continue
      }
      if (c === '`') {
        buf += '`'
        j++
        break
      }
      if (c === '$' && source[j + 1] === '{') {
        buf += '${'
        emit('template', buf)
        buf = ''
        // Inside `${ … }` a fresh expression starts, so `/` may open a regex.
        prevType = null
        prevValue = ''
        j = readTemplateExpression(j + 2)
        continue
      }
      buf += c
      j++
    }
    emit('template', buf)
    return j
  }

  const readTemplateExpression = (start: number): number => {
    let depth = 1
    let j = start
    while (j < n) {
      const c = source[j]
      if (c === '{') {
        depth++
        emit('punctuation', '{')
        j++
        continue
      }
      if (c === '}') {
        depth--
        if (depth === 0) {
          emit('template', '}')
          return j + 1
        }
        emit('punctuation', '}')
        j++
        continue
      }
      j = readToken(j)
    }
    return j
  }

  const readToken = (start: number): number => {
    const c = source[start]

    if (isWhitespace(c)) return readWhitespace(start)

    // Comments (checked before the regex branch so `//` never becomes one).
    if (c === '/' && source[start + 1] === '/') {
      let j = source.indexOf('\n', start)
      if (j === -1) j = n
      emit('comment', source.slice(start, j))
      return j
    }
    if (c === '/' && source[start + 1] === '*') {
      let j = source.indexOf('*/', start + 2)
      j = j === -1 ? n : j + 2
      emit('comment', source.slice(start, j))
      return j
    }

    // Quoted strings
    if (c === '"' || c === "'") {
      let j = start + 1
      while (j < n) {
        const ch = source[j]
        if (ch === '\\') {
          j += 2
          continue
        }
        if (ch === c) {
          j++
          break
        }
        if (ch === '\n') break
        j++
      }
      emit('string', source.slice(start, Math.min(j, n)))
      return Math.min(j, n)
    }

    if (c === '`') return readTemplate(start)

    // Numbers (decimal, hex, binary, octal, exponents, separators)
    if (isDigit(c) || (c === '.' && isDigit(source[start + 1] ?? ''))) {
      let j = start
      const second = source[j + 1]
      if (source[j] === '0' && (second === 'x' || second === 'X')) {
        j += 2
        while (j < n && (isHexDigit(source[j]) || source[j] === '_')) j++
      } else if (source[j] === '0' && (second === 'b' || second === 'B')) {
        j += 2
        while (j < n && (source[j] === '0' || source[j] === '1' || source[j] === '_')) j++
      } else if (source[j] === '0' && (second === 'o' || second === 'O')) {
        j += 2
        while (j < n && ((source[j] >= '0' && source[j] <= '7') || source[j] === '_')) j++
      } else {
        while (j < n && (isDigit(source[j]) || source[j] === '_' || source[j] === '.')) j++
        if (source[j] === 'e' || source[j] === 'E') {
          let k = j + 1
          if (source[k] === '+' || source[k] === '-') k++
          if (isDigit(source[k] ?? '')) {
            k++
            while (k < n && (isDigit(source[k]) || source[k] === '_')) k++
            j = k
          }
        }
      }
      emit('number', source.slice(start, j))
      return j
    }

    // Identifiers & keywords
    if (isIdStart(c)) {
      let j = start
      while (j < n && isIdPart(source[j])) j++
      const word = source.slice(start, j)
      const afterDot =
        (prevType === 'punctuation' && prevValue === '.') ||
        (prevType === 'operator' && prevValue === '?.')

      let t: TokenType = 'plain'
      if (afterDot) t = 'property'
      else if (CONTROL_KEYWORDS.has(word)) t = 'control'
      else if (RESERVED_KEYWORDS.has(word)) t = 'keyword'
      else if (CONSTANTS.has(word)) t = 'constant'
      else if (word.charCodeAt(0) >= 65 && word.charCodeAt(0) <= 90) t = 'class'
      else if (source[j] === '(') t = 'function'
      emit(t, word)
      return j
    }

    // Regular expression literal vs. division
    if (c === '/' && regexAllowed()) {
      let j = start + 1
      let inClass = false
      let closed = false
      while (j < n) {
        const ch = source[j]
        if (ch === '\\') {
          j += 2
          continue
        }
        if (ch === '\n') break
        if (ch === '[') inClass = true
        else if (ch === ']') inClass = false
        else if (ch === '/' && !inClass) {
          j++
          closed = true
          break
        }
        j++
      }
      if (closed) {
        while (j < n && isIdPart(source[j])) j++
        emit('regex', source.slice(start, j))
        return j
      }
    }

    for (const op of OPERATORS) {
      if (source.startsWith(op, start)) {
        emit('operator', op)
        return start + op.length
      }
    }

    if (PUNCTUATION.includes(c)) {
      emit('punctuation', c)
      return start + 1
    }

    emit('plain', c)
    return start + 1
  }

  let i = 0
  while (i < n) i = readToken(i)
  return tokens
}

/**
 * Split a token stream into per-line token arrays so each rendered line can be
 * a block (needed for full-bleed cursor / execution line highlights).
 */
export function splitTokensByLine(tokens: CodeToken[]): CodeToken[][] {
  const lines: CodeToken[][] = [[]]
  for (const token of tokens) {
    if (!token.v.includes('\n')) {
      lines[lines.length - 1].push(token)
      continue
    }
    const parts = token.v.split('\n')
    for (let i = 0; i < parts.length; i++) {
      if (i > 0) lines.push([])
      if (parts[i].length > 0) lines[lines.length - 1].push({ t: token.t, v: parts[i] })
    }
  }
  return lines
}

/** Convenience helper for single-line strings (console output, snippets). */
export function tokenizeLines(source: string): CodeToken[][] {
  return splitTokensByLine(tokenizeCode(source))
}
