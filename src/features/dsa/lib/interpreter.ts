import type {
  ArraySnapshot,
  BinaryTreeNodeSnap,
  BinaryTreeSnapshot,
  DataStructureKind,
  ExecutionMetrics,
  ExecutionResult,
  ExecutionStep,
  GraphEdgeSnap,
  GraphNodeSnap,
  GraphSnapshot,
  HashMapEntrySnap,
  HashMapSnapshot,
  HighlightRole,
  LinkedListNodeSnap,
  LinkedListSnapshot,
  QueueSnapshot,
  StackSnapshot,
  StructureSnapshot,
  VariablesSnapshot,
  VisualValue,
} from '@/features/dsa/types'

const MAX_TOKENS = 12_000
const MAX_SOURCE_LENGTH = 100_000
const MAX_OPS = 35_000
const MAX_STEPS = 400
const MAX_CALL_DEPTH = 64
const MAX_COLLECTION_SIZE = 1_000
const MAX_VISUAL_ITEMS = 80
const BLOCKED_PROPERTIES = new Set([
  '__proto__',
  'prototype',
  'constructor',
  'caller',
  'callee',
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__',
])

type Primitive = string | number | boolean | null | undefined

// ---------------------------------------------------------------------------
// 1. Tokenizer
// ---------------------------------------------------------------------------

type TokenKind =
  | 'number'
  | 'string'
  | 'ident'
  | 'keyword'
  | 'punct'
  | 'op'
  | 'eof'

interface Token {
  kind: TokenKind
  value: string
  line: number
}

const KEYWORDS = new Set([
  'let',
  'const',
  'var',
  'function',
  'return',
  'if',
  'else',
  'for',
  'of',
  'while',
  'break',
  'continue',
  'new',
  'true',
  'false',
  'null',
  'undefined',
  'in',
  'typeof',
])

const MULTI_OPS = [
  '===',
  '!==',
  '==',
  '!=',
  '<=',
  '>=',
  '&&',
  '||',
  '++',
  '--',
  '+=',
  '-=',
  '*=',
  '/=',
  '=>',
]

function tokenize(source: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  let line = 1

  while (i < source.length) {
    if (tokens.length > MAX_TOKENS) {
      throw new InterpreterError('Code exceeds maximum token limit.', line)
    }
    const ch = source[i]

    if (ch === '\n') {
      line += 1
      i += 1
      continue
    }
    if (ch === ' ' || ch === '\t' || ch === '\r') {
      i += 1
      continue
    }

    // Line comment
    if (ch === '/' && source[i + 1] === '/') {
      i += 2
      while (i < source.length && source[i] !== '\n') i += 1
      continue
    }

    // Block comment
    if (ch === '/' && source[i + 1] === '*') {
      const startLine = line
      i += 2
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') line += 1
        i += 1
      }
      if (i >= source.length) {
        throw new InterpreterError('Unterminated block comment.', startLine)
      }
      i += 2
      continue
    }

    // String literal ('...' or "..." or `...`)
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch
      const startLine = line
      i += 1
      let str = ''
      while (i < source.length && source[i] !== quote) {
        if (source[i] === '\\' && i + 1 < source.length) {
          const next = source[i + 1]
          str +=
            next === 'n'
              ? '\n'
              : next === 't'
                ? '\t'
                : next === 'r'
                  ? '\r'
                  : next
          i += 2
          continue
        }
        if (source[i] === '\n') line += 1
        str += source[i]
        i += 1
      }
      if (i >= source.length) {
        throw new InterpreterError('Unterminated string literal.', startLine)
      }
      i += 1
      tokens.push({ kind: 'string', value: str, line: startLine })
      continue
    }

    // Number literal
    if (/[0-9]/.test(ch)) {
      let numStr = ''
      let hasDot = false
      while (i < source.length && (/[0-9]/.test(source[i]) || (!hasDot && source[i] === '.'))) {
        if (source[i] === '.') hasDot = true
        numStr += source[i]
        i += 1
      }
      tokens.push({ kind: 'number', value: numStr, line })
      continue
    }

    // Identifier / keyword
    if (/[a-zA-Z_$]/.test(ch)) {
      let ident = ''
      while (i < source.length && /[a-zA-Z0-9_$]/.test(source[i])) {
        ident += source[i]
        i += 1
      }
      tokens.push({
        kind: KEYWORDS.has(ident) ? 'keyword' : 'ident',
        value: ident,
        line,
      })
      continue
    }

    // Multi-char operators
    const matchedMulti = MULTI_OPS.find((op) => source.startsWith(op, i))
    if (matchedMulti) {
      tokens.push({ kind: 'op', value: matchedMulti, line })
      i += matchedMulti.length
      continue
    }

    // Punctuation & single-char operators
    if ('(){}[],.;:?'.includes(ch)) {
      tokens.push({ kind: 'punct', value: ch, line })
      i += 1
      continue
    }
    if ('+-*/%<>=!'.includes(ch)) {
      tokens.push({ kind: 'op', value: ch, line })
      i += 1
      continue
    }

    throw new InterpreterError(`Unexpected character '${ch}'.`, line)
  }

  tokens.push({ kind: 'eof', value: '', line })
  return tokens
}

class InterpreterError extends Error {
  line?: number
  constructor(message: string, line?: number) {
    super(message)
    this.line = line
  }
}

// ---------------------------------------------------------------------------
// 2. AST & Recursive-Descent Parser
// ---------------------------------------------------------------------------

type Stmt =
  | { type: 'block'; body: Stmt[]; line: number }
  | { type: 'seq'; body: Stmt[]; line: number }
  | { type: 'var'; name: string; destructure?: string[]; init: Expr | null; line: number }
  | { type: 'fn'; name: string; params: string[]; body: Stmt; line: number }
  | { type: 'if'; test: Expr; cons: Stmt; alt: Stmt | null; line: number }
  | {
      type: 'for'
      init: Stmt | null
      test: Expr | null
      update: Expr | null
      body: Stmt
      line: number
    }
  | { type: 'forOf'; name: string; iterable: Expr; body: Stmt; line: number }
  | { type: 'while'; test: Expr; body: Stmt; line: number }
  | { type: 'return'; argument: Expr | null; line: number }
  | { type: 'break'; line: number }
  | { type: 'continue'; line: number }
  | { type: 'expr'; expression: Expr; line: number }
  | { type: 'empty'; line: number }

type Expr =
  | { type: 'lit'; value: Primitive; line: number }
  | { type: 'ident'; name: string; line: number }
  | { type: 'array'; elements: Expr[]; line: number }
  | { type: 'object'; entries: Array<{ key: string; value: Expr }>; line: number }
  | { type: 'arrow'; params: string[]; body: Stmt; line: number }
  | { type: 'unary'; op: string; arg: Expr; line: number }
  | { type: 'update'; op: '++' | '--'; prefix: boolean; arg: Expr; line: number }
  | { type: 'binary'; op: string; left: Expr; right: Expr; line: number }
  | { type: 'ternary'; test: Expr; cons: Expr; alt: Expr; line: number }
  | { type: 'assign'; op: string; left: Expr; right: Expr; line: number }
  | { type: 'member'; object: Expr; property: Expr; computed: boolean; line: number }
  | { type: 'call'; callee: Expr; args: Expr[]; line: number }
  | { type: 'new'; callee: Expr; args: Expr[]; line: number }

class Parser {
  private tokens: Token[]
  private pos = 0

  constructor(tokens: Token[]) {
    this.tokens = tokens
  }

  private peek(offset = 0): Token {
    return this.tokens[this.pos + offset] ?? this.tokens[this.tokens.length - 1]
  }

  private consume(): Token {
    const t = this.peek()
    if (t.kind !== 'eof') this.pos += 1
    return t
  }

  private match(value: string, kind?: TokenKind): boolean {
    const t = this.peek()
    if (t.value === value && (!kind || t.kind === kind)) {
      this.consume()
      return true
    }
    return false
  }

  private isPunct(value: string, offset = 0): boolean {
    const t = this.peek(offset)
    return t.kind === 'punct' && t.value === value
  }

  private expect(value: string, message?: string): Token {
    const t = this.peek()
    if ((t.kind !== 'punct' && t.kind !== 'op') || t.value !== value) {
      throw new InterpreterError(message ?? `Expected '${value}' but found '${t.value || 'end of file'}'.`, t.line)
    }
    return this.consume()
  }

  private skipSemi() {
    while (this.match(';', 'punct')) {
      // consume optional semicolons
    }
  }

  parseProgram(): Stmt[] {
    const body: Stmt[] = []
    while (this.peek().kind !== 'eof') {
      body.push(this.parseStmt())
    }
    return body
  }

  private parseStmt(): Stmt {
    const tok = this.peek()
    if (this.isPunct(';')) {
      this.consume()
      return { type: 'empty', line: tok.line }
    }
    if (this.isPunct('{')) return this.parseBlock()
    if (tok.kind === 'keyword') {
      if (tok.value === 'let' || tok.value === 'const' || tok.value === 'var') {
        return this.parseVarDecl()
      }
      if (tok.value === 'function') return this.parseFnDecl()
      if (tok.value === 'if') return this.parseIf()
      if (tok.value === 'for') return this.parseFor()
      if (tok.value === 'while') return this.parseWhile()
      if (tok.value === 'return') {
        this.consume()
        const isEnd =
          this.isPunct(';') ||
          this.isPunct('}') ||
          this.peek().kind === 'eof' ||
          this.peek().line > tok.line
        const argument = isEnd ? null : this.parseExpr()
        this.skipSemi()
        return { type: 'return', argument, line: tok.line }
      }
      if (tok.value === 'break') {
        this.consume()
        this.skipSemi()
        return { type: 'break', line: tok.line }
      }
      if (tok.value === 'continue') {
        this.consume()
        this.skipSemi()
        return { type: 'continue', line: tok.line }
      }
    }
    const expr = this.parseExpr()
    this.skipSemi()
    return { type: 'expr', expression: expr, line: tok.line }
  }

  private parseBlock(): Stmt {
    const open = this.expect('{')
    const body: Stmt[] = []
    while (!this.isPunct('}') && this.peek().kind !== 'eof') {
      body.push(this.parseStmt())
    }
    this.expect('}', "Missing closing '}'.")
    return { type: 'block', body, line: open.line }
  }

  private parseVarDecl(consumeSemi = true): Stmt {
    const kw = this.consume()
    const parseOne = (): Stmt => {
      if (this.isPunct('[')) {
        this.consume()
        const destructure: string[] = []
        while (!this.isPunct(']') && this.peek().kind !== 'eof') {
          const idTok = this.peek()
          if (idTok.kind !== 'ident') {
            throw new InterpreterError('Expected identifier in array destructuring.', idTok.line)
          }
          destructure.push(this.consume().value)
          if (!this.match(',', 'punct')) break
        }
        this.expect(']')
        this.expect('=', 'Destructuring declaration requires an initializer.')
        const init = this.parseExpr()
        return { type: 'var', name: destructure[0] ?? '_destr', destructure, init, line: kw.line }
      }
      const nameTok = this.peek()
      if (nameTok.kind !== 'ident') {
        throw new InterpreterError(`Expected variable name after '${kw.value}'.`, nameTok.line)
      }
      this.consume()
      const init = this.match('=', 'op') ? this.parseExpr() : null
      return { type: 'var', name: nameTok.value, init, line: kw.line }
    }

    const decls: Stmt[] = [parseOne()]
    while (this.match(',', 'punct')) {
      decls.push(parseOne())
    }
    if (consumeSemi) this.skipSemi()
    return decls.length === 1 ? decls[0] : { type: 'seq', body: decls, line: kw.line }
  }

  private parseFnDecl(): Stmt {
    const kw = this.consume()
    const nameTok = this.peek()
    if (nameTok.kind !== 'ident') {
      throw new InterpreterError('Expected function name.', nameTok.line)
    }
    this.consume()
    this.expect('(')
    const params: string[] = []
    while (!this.isPunct(')') && this.peek().kind !== 'eof') {
      const p = this.peek()
      if (p.kind !== 'ident') {
        throw new InterpreterError('Expected parameter identifier.', p.line)
      }
      params.push(this.consume().value)
      if (!this.match(',', 'punct')) break
    }
    this.expect(')')
    const body = this.parseBlock()
    return { type: 'fn', name: nameTok.value, params, body, line: kw.line }
  }

  private parseIf(): Stmt {
    const kw = this.consume()
    this.expect('(')
    const test = this.parseExpr()
    this.expect(')')
    const cons = this.parseStmt()
    const alt = this.match('else', 'keyword') ? this.parseStmt() : null
    return { type: 'if', test, cons, alt, line: kw.line }
  }

  private parseFor(): Stmt {
    const kw = this.consume()
    this.expect('(')

    // Detect `for (const x of arr)` / `for (let x of arr)`
    if (
      (this.peek().value === 'const' || this.peek().value === 'let' || this.peek().value === 'var') &&
      this.peek(1).kind === 'ident' &&
      this.peek(2).value === 'of'
    ) {
      this.consume()
      const varName = this.consume().value
      this.consume() // 'of'
      const iterable = this.parseExpr()
      this.expect(')')
      const body = this.parseStmt()
      return { type: 'forOf', name: varName, iterable, body, line: kw.line }
    }

    let init: Stmt | null = null
    if (!this.match(';', 'punct')) {
      if (
        this.peek().kind === 'keyword' &&
        (this.peek().value === 'let' || this.peek().value === 'const' || this.peek().value === 'var')
      ) {
        init = this.parseVarDecl(false)
      } else {
        const expr = this.parseExpr()
        init = { type: 'expr', expression: expr, line: expr.line }
      }
      this.expect(';')
    }

    const test = this.peek().value === ';' ? null : this.parseExpr()
    this.expect(';')
    const update = this.peek().value === ')' ? null : this.parseExpr()
    this.expect(')')
    const body = this.parseStmt()
    return { type: 'for', init, test, update, body, line: kw.line }
  }

  private parseWhile(): Stmt {
    const kw = this.consume()
    this.expect('(')
    const test = this.parseExpr()
    this.expect(')')
    const body = this.parseStmt()
    return { type: 'while', test, body, line: kw.line }
  }

  private parseExpr(): Expr {
    return this.parseAssign()
  }

  private parseAssign(): Expr {
    const left = this.parseTernary()
    const t = this.peek()
    if (t.kind === 'op' && (t.value === '=' || t.value === '+=' || t.value === '-=' || t.value === '*=' || t.value === '/=')) {
      this.consume()
      const right = this.parseAssign()
      return { type: 'assign', op: t.value, left, right, line: t.line }
    }
    return left
  }

  private parseTernary(): Expr {
    const test = this.parseOr()
    if (this.match('?', 'punct')) {
      const cons = this.parseAssign()
      this.expect(':')
      const alt = this.parseAssign()
      return { type: 'ternary', test, cons, alt, line: test.line }
    }
    return test
  }

  private isOp(ops: string | string[]): boolean {
    const t = this.peek()
    if (t.kind !== 'op') return false
    return Array.isArray(ops) ? ops.includes(t.value) : t.value === ops
  }

  private parseOr(): Expr {
    let expr = this.parseAnd()
    while (this.isOp('||')) {
      const op = this.consume()
      const right = this.parseAnd()
      expr = { type: 'binary', op: '||', left: expr, right, line: op.line }
    }
    return expr
  }

  private parseAnd(): Expr {
    let expr = this.parseEquality()
    while (this.isOp('&&')) {
      const op = this.consume()
      const right = this.parseEquality()
      expr = { type: 'binary', op: '&&', left: expr, right, line: op.line }
    }
    return expr
  }

  private parseEquality(): Expr {
    let expr = this.parseRelational()
    while (this.isOp(['===', '!==', '==', '!='])) {
      const op = this.consume()
      const right = this.parseRelational()
      expr = { type: 'binary', op: op.value, left: expr, right, line: op.line }
    }
    return expr
  }

  private parseRelational(): Expr {
    let expr = this.parseAdditive()
    while (this.isOp(['<', '<=', '>', '>=']) || (this.peek().kind === 'keyword' && this.peek().value === 'in')) {
      const op = this.consume()
      const right = this.parseAdditive()
      expr = { type: 'binary', op: op.value, left: expr, right, line: op.line }
    }
    return expr
  }

  private parseAdditive(): Expr {
    let expr = this.parseMultiplicative()
    while (this.isOp(['+', '-'])) {
      const op = this.consume()
      const right = this.parseMultiplicative()
      expr = { type: 'binary', op: op.value, left: expr, right, line: op.line }
    }
    return expr
  }

  private parseMultiplicative(): Expr {
    let expr = this.parseUnary()
    while (this.isOp(['*', '/', '%'])) {
      const op = this.consume()
      const right = this.parseUnary()
      expr = { type: 'binary', op: op.value, left: expr, right, line: op.line }
    }
    return expr
  }

  private parseUnary(): Expr {
    const t = this.peek()
    if (t.kind === 'op' && (t.value === '++' || t.value === '--')) {
      this.consume()
      return { type: 'update', op: t.value, prefix: true, arg: this.parseUnary(), line: t.line }
    }
    if (t.kind === 'op' && (t.value === '!' || t.value === '-' || t.value === '+')) {
      this.consume()
      return { type: 'unary', op: t.value, arg: this.parseUnary(), line: t.line }
    }
    if (t.kind === 'keyword' && t.value === 'typeof') {
      this.consume()
      return { type: 'unary', op: 'typeof', arg: this.parseUnary(), line: t.line }
    }
    if (t.kind === 'keyword' && t.value === 'new') {
      this.consume()
      const target = this.parsePrimary()
      let expr = target
      while (this.isPunct('.')) {
        this.consume()
        const prop = this.peek()
        if (prop.kind !== 'ident') throw new InterpreterError('Expected property name.', prop.line)
        this.consume()
        expr = {
          type: 'member',
          object: expr,
          property: { type: 'lit', value: prop.value, line: prop.line },
          computed: false,
          line: prop.line,
        }
      }
      const args = this.isPunct('(') ? this.parseArgs() : []
      return this.parsePostfixAfter({ type: 'new', callee: expr, args, line: t.line })
    }
    return this.parsePostfix()
  }

  private parsePostfix(): Expr {
    return this.parsePostfixAfter(this.parsePrimary())
  }

  private parsePostfixAfter(base: Expr): Expr {
    let expr = base
    while (true) {
      const t = this.peek()
      if (t.kind === 'punct' && t.value === '.') {
        this.consume()
        const prop = this.peek()
        if (prop.kind !== 'ident' && prop.kind !== 'keyword') {
          throw new InterpreterError('Expected property identifier after ".".', prop.line)
        }
        this.consume()
        expr = {
          type: 'member',
          object: expr,
          property: { type: 'lit', value: prop.value, line: prop.line },
          computed: false,
          line: prop.line,
        }
      } else if (t.kind === 'punct' && t.value === '[') {
        this.consume()
        const prop = this.parseExpr()
        this.expect(']')
        expr = { type: 'member', object: expr, property: prop, computed: true, line: t.line }
      } else if (t.kind === 'punct' && t.value === '(') {
        const args = this.parseArgs()
        expr = { type: 'call', callee: expr, args, line: t.line }
      } else if (t.kind === 'op' && (t.value === '++' || t.value === '--')) {
        this.consume()
        expr = { type: 'update', op: t.value, prefix: false, arg: expr, line: t.line }
      } else {
        break
      }
    }
    return expr
  }

  private parseArgs(): Expr[] {
    this.expect('(')
    const args: Expr[] = []
    while (!this.isPunct(')') && this.peek().kind !== 'eof') {
      args.push(this.parseExpr())
      if (!this.match(',', 'punct')) break
    }
    this.expect(')')
    return args
  }

  private isArrowAhead(): boolean {
    if (this.peek().kind === 'ident' && this.peek(1).value === '=>') return true
    if (!this.isPunct('(')) return false
    let look = 1
    while (true) {
      const t = this.peek(look)
      if (t.kind === 'eof') return false
      if (t.kind === 'punct' && t.value === ')') return this.peek(look + 1).value === '=>'
      if (t.kind !== 'ident' && !(t.kind === 'punct' && t.value === ',')) return false
      look += 1
    }
  }

  private parseArrow(): Expr {
    const start = this.peek()
    const params: string[] = []
    if (start.kind === 'ident') {
      params.push(this.consume().value)
    } else {
      this.expect('(')
      while (this.peek().value !== ')' && this.peek().kind !== 'eof') {
        const p = this.peek()
        if (p.kind !== 'ident') throw new InterpreterError('Expected parameter name.', p.line)
        params.push(this.consume().value)
        if (!this.match(',', 'punct')) break
      }
      this.expect(')')
    }
    this.expect('=>')
    if (this.peek().value === '{') {
      return { type: 'arrow', params, body: this.parseBlock(), line: start.line }
    }
    const expr = this.parseAssign()
    return {
      type: 'arrow',
      params,
      body: { type: 'return', argument: expr, line: expr.line },
      line: start.line,
    }
  }

  private parsePrimary(): Expr {
    if (this.isArrowAhead()) return this.parseArrow()

    const t = this.peek()
    if (t.kind === 'number') {
      this.consume()
      return { type: 'lit', value: Number(t.value), line: t.line }
    }
    if (t.kind === 'string') {
      this.consume()
      return { type: 'lit', value: t.value, line: t.line }
    }
    if (t.kind === 'keyword') {
      if (t.value === 'true') {
        this.consume()
        return { type: 'lit', value: true, line: t.line }
      }
      if (t.value === 'false') {
        this.consume()
        return { type: 'lit', value: false, line: t.line }
      }
      if (t.value === 'null') {
        this.consume()
        return { type: 'lit', value: null, line: t.line }
      }
      if (t.value === 'undefined') {
        this.consume()
        return { type: 'lit', value: undefined, line: t.line }
      }
    }
    if (t.kind === 'ident') {
      this.consume()
      return { type: 'ident', name: t.value, line: t.line }
    }
    if (t.kind === 'punct' && t.value === '(') {
      this.consume()
      const expr = this.parseExpr()
      this.expect(')')
      return expr
    }
    if (t.kind === 'punct' && t.value === '[') {
      this.consume()
      const elements: Expr[] = []
      while (!this.isPunct(']') && this.peek().kind !== 'eof') {
        elements.push(this.parseExpr())
        if (!this.match(',', 'punct')) break
      }
      this.expect(']')
      return { type: 'array', elements, line: t.line }
    }
    if (t.kind === 'punct' && t.value === '{') {
      this.consume()
      const entries: Array<{ key: string; value: Expr }> = []
      while (!this.isPunct('}') && this.peek().kind !== 'eof') {
        const keyTok = this.peek()
        if (keyTok.kind !== 'ident' && keyTok.kind !== 'string' && keyTok.kind !== 'number') {
          throw new InterpreterError('Expected object property key.', keyTok.line)
        }
        this.consume()
        this.expect(':')
        const value = this.parseExpr()
        entries.push({ key: keyTok.value, value })
        if (!this.match(',', 'punct')) break
      }
      this.expect('}')
      return { type: 'object', entries, line: t.line }
    }

    throw new InterpreterError(`Unexpected token '${t.value || 'EOF'}'.`, t.line)
  }
}

// ---------------------------------------------------------------------------
// 3. Instrumented Data Structures Runtime
// ---------------------------------------------------------------------------

interface Recorder {
  record: (line: number, label: string) => void
  snapshots: () => StructureSnapshot[]
  register: (inst: SnapshotProducer) => void
}

interface SnapshotProducer {
  setName: (name: string) => void
  toSnapshot: () => StructureSnapshot
}

function toDisplayVal(val: unknown): string | number | boolean | null {
  if (val === null || val === undefined) return null
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') return val
  try {
    return JSON.stringify(val) ?? String(val)
  } catch {
    return String(val)
  }
}

class DSArray implements SnapshotProducer {
  private name = 'array'
  private items: Array<string | number | boolean | null>
  private highlights: Record<number, HighlightRole> = {}
  private pointers: Record<string, number> = {}
  private source?: unknown[]
  private recorder: Recorder
  private currentLine: () => number

  constructor(recorder: Recorder, currentLine: () => number, initial?: unknown[]) {
    this.recorder = recorder
    this.currentLine = currentLine
    this.source = Array.isArray(initial) ? initial : undefined
    this.items = Array.isArray(initial) ? initial.map(toDisplayVal) : []
    this.recorder.register(this)
    this.recorder.record(this.currentLine(), `Created Array [${this.items.join(', ')}]`)
  }

  setName(name: string) {
    this.name = name
  }

  represents(source: unknown[]): boolean {
    return this.source === source
  }

  length() {
    return this.items.length
  }

  size() {
    return this.items.length
  }

  get(index: number) {
    return this.items[index]
  }

  set(index: number, val: unknown) {
    const clean = toDisplayVal(val)
    this.items[index] = clean
    this.highlights = { [index]: 'active' }
    this.recorder.record(this.currentLine(), `${this.name}[${index}] = ${String(clean)}`)
    return clean
  }

  push(val: unknown) {
    const clean = toDisplayVal(val)
    this.items.push(clean)
    this.highlights = { [this.items.length - 1]: 'inserted' }
    this.recorder.record(this.currentLine(), `${this.name}.push(${String(clean)})`)
    return this.items.length
  }

  pop() {
    const removed = this.items.pop() ?? null
    this.highlights = {}
    this.recorder.record(this.currentLine(), `${this.name}.pop() -> ${String(removed)}`)
    return removed
  }

  swap(i: number, j: number) {
    if (i < 0 || j < 0 || i >= this.items.length || j >= this.items.length) return
    const tmp = this.items[i]
    this.items[i] = this.items[j]
    this.items[j] = tmp
    this.highlights = { [i]: 'active', [j]: 'active' }
    this.recorder.record(this.currentLine(), `${this.name}.swap(${i}, ${j})`)
  }

  compare(i: number, j: number) {
    this.highlights = { [i]: 'compare', [j]: 'compare' }
    this.recorder.record(
      this.currentLine(),
      `Compare ${this.name}[${i}] (${String(this.items[i])}) & ${this.name}[${j}] (${String(this.items[j])})`,
    )
    return (Number(this.items[i]) || 0) - (Number(this.items[j]) || 0)
  }

  highlight(index: number, label?: string) {
    this.highlights = { [index]: 'active' }
    this.recorder.record(this.currentLine(), label ?? `Highlight ${this.name}[${index}]`)
  }

  markFound(index: number) {
    this.highlights = { ...this.highlights, [index]: 'found' }
    this.recorder.record(this.currentLine(), `${this.name}[${index}] finalized`)
  }

  setPointer(label: string, index: number) {
    this.pointers = { ...this.pointers, [label]: index }
    this.recorder.record(this.currentLine(), `Pointer ${label} -> [${index}]`)
  }

  toArray() {
    return [...this.items]
  }

  toSnapshot(): ArraySnapshot {
    return {
      kind: 'array',
      name: this.name,
      items: this.items.slice(0, MAX_VISUAL_ITEMS),
      highlights: { ...this.highlights },
      pointers: { ...this.pointers },
      omitted: Math.max(0, this.items.length - MAX_VISUAL_ITEMS),
    }
  }
}

class DSLinkedList implements SnapshotProducer {
  private name = 'linkedList'
  private nodes: LinkedListNodeSnap[] = []
  private seq = 1
  private recorder: Recorder
  private currentLine: () => number

  constructor(recorder: Recorder, currentLine: () => number, initial?: unknown[]) {
    this.recorder = recorder
    this.currentLine = currentLine
    if (Array.isArray(initial)) {
      for (const item of initial) {
        this.nodes.push({ id: `ll_${this.seq++}`, value: toDisplayVal(item) })
      }
    }
    this.recorder.register(this)
    this.recorder.record(this.currentLine(), `Created LinkedList (${this.nodes.length} nodes)`)
  }

  setName(name: string) {
    this.name = name
  }

  private clearHighlights() {
    this.nodes = this.nodes.map((n) => ({ ...n, highlight: undefined }))
  }

  size() {
    return this.nodes.length
  }

  get(index: number) {
    return this.nodes[index]?.value ?? null
  }

  toArray() {
    return this.nodes.map((n) => n.value)
  }

  append(val: unknown) {
    this.clearHighlights()
    const clean = toDisplayVal(val)
    this.nodes.push({ id: `ll_${this.seq++}`, value: clean, highlight: 'inserted' })
    this.recorder.record(this.currentLine(), `${this.name}.append(${String(clean)})`)
  }

  prepend(val: unknown) {
    this.clearHighlights()
    const clean = toDisplayVal(val)
    this.nodes.unshift({ id: `ll_${this.seq++}`, value: clean, highlight: 'inserted' })
    this.recorder.record(this.currentLine(), `${this.name}.prepend(${String(clean)})`)
  }

  insertAt(index: number, val: unknown) {
    this.clearHighlights()
    const clean = toDisplayVal(val)
    const clamped = Math.max(0, Math.min(this.nodes.length, Math.trunc(index)))
    this.nodes.splice(clamped, 0, {
      id: `ll_${this.seq++}`,
      value: clean,
      highlight: 'inserted',
    })
    this.recorder.record(this.currentLine(), `${this.name}.insertAt(${clamped}, ${String(clean)})`)
  }

  deleteValue(val: unknown) {
    this.clearHighlights()
    const clean = toDisplayVal(val)
    const idx = this.nodes.findIndex((n) => n.value === clean)
    if (idx !== -1) {
      this.nodes[idx] = { ...this.nodes[idx], highlight: 'removed' }
      this.recorder.record(this.currentLine(), `Removing ${String(clean)} from ${this.name}`)
      this.nodes.splice(idx, 1)
      this.recorder.record(this.currentLine(), `${this.name}.deleteValue(${String(clean)})`)
    }
  }

  highlightValue(val: unknown) {
    const clean = toDisplayVal(val)
    this.nodes = this.nodes.map((n) => ({
      ...n,
      highlight: n.value === clean ? 'found' : undefined,
    }))
    this.recorder.record(this.currentLine(), `Highlighted ${String(clean)} in ${this.name}`)
  }

  reverse() {
    this.clearHighlights()
    this.nodes.reverse()
    if (this.nodes.length > 0) {
      this.nodes[0] = { ...this.nodes[0], highlight: 'active' }
    }
    this.recorder.record(this.currentLine(), `${this.name}.reverse()`)
  }

  removeTail() {
    if (this.nodes.length === 0) return null
    this.clearHighlights()
    const tail = this.nodes.pop()!
    this.recorder.record(this.currentLine(), `${this.name}.removeTail() -> ${String(tail.value)}`)
    return tail.value
  }

  toSnapshot(): LinkedListSnapshot {
    return {
      kind: 'linked_list',
      name: this.name,
      nodes: this.nodes.map((n) => ({ ...n })),
    }
  }
}

class DSStack implements SnapshotProducer {
  private name = 'stack'
  private items: Array<string | number | boolean | null>
  private highlightTop?: HighlightRole
  private recorder: Recorder
  private currentLine: () => number

  constructor(recorder: Recorder, currentLine: () => number, initial?: unknown[]) {
    this.recorder = recorder
    this.currentLine = currentLine
    this.items = Array.isArray(initial) ? initial.map(toDisplayVal) : []
    this.recorder.register(this)
    this.recorder.record(this.currentLine(), `Created Stack (${this.items.length} frames)`)
  }

  setName(name: string) {
    this.name = name
  }

  size() {
    return this.items.length
  }

  isEmpty() {
    return this.items.length === 0
  }

  push(val: unknown) {
    const clean = toDisplayVal(val)
    this.items.push(clean)
    this.highlightTop = 'inserted'
    this.recorder.record(this.currentLine(), `${this.name}.push(${String(clean)})`)
    return this.items.length
  }

  pop() {
    const popped = this.items.pop() ?? null
    this.highlightTop = 'active'
    this.recorder.record(this.currentLine(), `${this.name}.pop() -> ${String(popped)}`)
    return popped
  }

  peek() {
    this.highlightTop = 'found'
    const top = this.items[this.items.length - 1] ?? null
    this.recorder.record(this.currentLine(), `${this.name}.peek() -> ${String(top)}`)
    return top
  }

  toSnapshot(): StackSnapshot {
    return {
      kind: 'stack',
      name: this.name,
      items: this.items.slice(-MAX_VISUAL_ITEMS),
      highlightTop: this.highlightTop,
      omitted: Math.max(0, this.items.length - MAX_VISUAL_ITEMS),
    }
  }
}

class DSQueue implements SnapshotProducer {
  private name = 'queue'
  private items: Array<string | number | boolean | null>
  private highlightFront?: HighlightRole
  private highlightRear?: HighlightRole
  private recorder: Recorder
  private currentLine: () => number

  constructor(recorder: Recorder, currentLine: () => number, initial?: unknown[]) {
    this.recorder = recorder
    this.currentLine = currentLine
    this.items = Array.isArray(initial) ? initial.map(toDisplayVal) : []
    this.recorder.register(this)
    this.recorder.record(this.currentLine(), `Created Queue (${this.items.length} items)`)
  }

  setName(name: string) {
    this.name = name
  }

  size() {
    return this.items.length
  }

  isEmpty() {
    return this.items.length === 0
  }

  enqueue(val: unknown) {
    const clean = toDisplayVal(val)
    this.items.push(clean)
    this.highlightFront = undefined
    this.highlightRear = 'inserted'
    this.recorder.record(this.currentLine(), `${this.name}.enqueue(${String(clean)})`)
    return this.items.length
  }

  dequeue() {
    const front = this.items.shift() ?? null
    this.highlightFront = 'active'
    this.highlightRear = undefined
    this.recorder.record(this.currentLine(), `${this.name}.dequeue() -> ${String(front)}`)
    return front
  }

  peek() {
    this.highlightFront = 'found'
    this.highlightRear = undefined
    const front = this.items[0] ?? null
    this.recorder.record(this.currentLine(), `${this.name}.peek() -> ${String(front)}`)
    return front
  }

  toSnapshot(): QueueSnapshot {
    return {
      kind: 'queue',
      name: this.name,
      items: this.items.slice(0, MAX_VISUAL_ITEMS),
      highlightFront: this.highlightFront,
      highlightRear: this.highlightRear,
      omitted: Math.max(0, this.items.length - MAX_VISUAL_ITEMS),
    }
  }
}

class DSBinaryTree implements SnapshotProducer {
  private name = 'binaryTree'
  private rootId: string | null = null
  private nodes: Record<string, BinaryTreeNodeSnap> = {}
  private seq = 1
  private traversalOrder: Array<number | string> = []
  private traversalLabel?: 'In-order' | 'Level order'
  private recorder: Recorder
  private currentLine: () => number

  constructor(recorder: Recorder, currentLine: () => number) {
    this.recorder = recorder
    this.currentLine = currentLine
    this.recorder.register(this)
    this.recorder.record(this.currentLine(), 'Created empty Binary Search Tree')
  }

  setName(name: string) {
    this.name = name
  }

  private clearHighlights() {
    for (const id of Object.keys(this.nodes)) {
      this.nodes[id] = { ...this.nodes[id], highlight: undefined }
    }
  }

  insert(rawVal: unknown) {
    const val = typeof rawVal === 'number' ? rawVal : Number(rawVal)
    this.clearHighlights()
    const newId = `bt_${this.seq++}`
    if (!this.rootId) {
      this.rootId = newId
      this.nodes[newId] = { id: newId, value: val, leftId: null, rightId: null, highlight: 'inserted' }
      this.recorder.record(this.currentLine(), `${this.name}.insert(${val}) as root`)
      return
    }
    let curId: string | null = this.rootId
    while (curId) {
      const cur: BinaryTreeNodeSnap = this.nodes[curId]
      this.nodes[curId] = { ...cur, highlight: 'compare' }
      if (val < Number(cur.value)) {
        if (!cur.leftId) {
          this.nodes[newId] = { id: newId, value: val, leftId: null, rightId: null, highlight: 'inserted' }
          this.nodes[curId] = { ...cur, leftId: newId, highlight: 'active' }
          break
        }
        curId = cur.leftId
      } else if (val > Number(cur.value)) {
        if (!cur.rightId) {
          this.nodes[newId] = { id: newId, value: val, leftId: null, rightId: null, highlight: 'inserted' }
          this.nodes[curId] = { ...cur, rightId: newId, highlight: 'active' }
          break
        }
        curId = cur.rightId
      } else {
        this.nodes[curId] = { ...cur, highlight: 'found' }
        break
      }
    }
    this.recorder.record(this.currentLine(), `${this.name}.insert(${val})`)
  }

  search(rawVal: unknown) {
    const target = typeof rawVal === 'number' ? rawVal : Number(rawVal)
    this.clearHighlights()
    let curId: string | null = this.rootId
    while (curId) {
      const cur: BinaryTreeNodeSnap = this.nodes[curId]
      if (Number(cur.value) === target) {
        this.nodes[curId] = { ...cur, highlight: 'found' }
        this.recorder.record(this.currentLine(), `${this.name}.search(${target}) -> Found`)
        return true
      }
      this.nodes[curId] = { ...cur, highlight: 'compare' }
      curId = target < Number(cur.value) ? cur.leftId : cur.rightId
    }
    this.recorder.record(this.currentLine(), `${this.name}.search(${target}) -> Not found`)
    return false
  }

  inOrder() {
    this.clearHighlights()
    const order: Array<number | string> = []
    const visitOrder: string[] = []
    const walk = (id: string | null) => {
      if (!id) return
      const n = this.nodes[id]
      walk(n.leftId)
      order.push(n.value)
      visitOrder.push(id)
      walk(n.rightId)
    }
    walk(this.rootId)
    const currentId = visitOrder[visitOrder.length - 1]
    for (const id of visitOrder) {
      this.nodes[id] = {
        ...this.nodes[id],
        highlight: id === currentId ? 'active' : 'found',
      }
    }
    this.traversalOrder = order
    this.traversalLabel = 'In-order'
    this.recorder.record(this.currentLine(), `In-order: [${order.join(', ')}]`)
    return order
  }

  delete(rawVal: unknown) {
    const target = typeof rawVal === 'number' ? rawVal : Number(rawVal)
    this.clearHighlights()
    const removeRec = (id: string | null, val: number): string | null => {
      if (!id) return null
      const node = this.nodes[id]
      const nodeVal = Number(node.value)
      if (val < nodeVal) {
        node.leftId = removeRec(node.leftId, val)
        return id
      }
      if (val > nodeVal) {
        node.rightId = removeRec(node.rightId, val)
        return id
      }
      if (!node.leftId) {
        const right = node.rightId
        delete this.nodes[id]
        return right
      }
      if (!node.rightId) {
        const left = node.leftId
        delete this.nodes[id]
        return left
      }
      let succId = node.rightId
      while (this.nodes[succId].leftId) {
        succId = this.nodes[succId].leftId!
      }
      const succVal = Number(this.nodes[succId].value)
      node.value = succVal
      node.highlight = 'active'
      node.rightId = removeRec(node.rightId, succVal)
      return id
    }

    this.rootId = removeRec(this.rootId, target)
    this.recorder.record(this.currentLine(), `${this.name}.delete(${target})`)
  }

  buildFromArray(arr: unknown[]) {
    if (!Array.isArray(arr) || arr.length === 0 || arr[0] === null || arr[0] === undefined) return
    this.nodes = {}
    this.traversalOrder = []
    this.traversalLabel = undefined
    const rootId = `bt_${this.seq++}`
    this.rootId = rootId
    this.nodes[rootId] = {
      id: rootId,
      value: typeof arr[0] === 'number' ? arr[0] : String(arr[0]),
      leftId: null,
      rightId: null,
    }
    const q: string[] = [rootId]
    let i = 1
    while (q.length > 0 && i < arr.length) {
      const parentId = q.shift()!
      const parent = this.nodes[parentId]
      const leftVal = arr[i++]
      if (leftVal !== null && leftVal !== undefined) {
        const lid = `bt_${this.seq++}`
        this.nodes[lid] = {
          id: lid,
          value: typeof leftVal === 'number' ? leftVal : String(leftVal),
          leftId: null,
          rightId: null,
        }
        parent.leftId = lid
        q.push(lid)
      }
      if (i < arr.length) {
        const rightVal = arr[i++]
        if (rightVal !== null && rightVal !== undefined) {
          const rid = `bt_${this.seq++}`
          this.nodes[rid] = {
            id: rid,
            value: typeof rightVal === 'number' ? rightVal : String(rightVal),
            leftId: null,
            rightId: null,
          }
          parent.rightId = rid
          q.push(rid)
        }
      }
    }
    this.recorder.record(this.currentLine(), `Built Binary Tree (${Object.keys(this.nodes).length} nodes)`)
  }

  invert() {
    const swapChildren = (id: string | null) => {
      if (!id || !this.nodes[id]) return
      const n = this.nodes[id]
      const tmp = n.leftId
      n.leftId = n.rightId
      n.rightId = tmp
      this.nodes[id] = { ...n, highlight: 'active' }
      this.recorder.record(this.currentLine(), `Swapped children of node ${String(n.value)}`)
      swapChildren(n.leftId)
      swapChildren(n.rightId)
    }
    this.clearHighlights()
    swapChildren(this.rootId)
  }

  maxDepth(): number {
    this.clearHighlights()
    const depthOf = (id: string | null): number => {
      if (!id || !this.nodes[id]) return 0
      const l = depthOf(this.nodes[id].leftId)
      const r = depthOf(this.nodes[id].rightId)
      const d = 1 + Math.max(l, r)
      this.nodes[id] = { ...this.nodes[id], highlight: 'found' }
      return d
    }
    const maxD = depthOf(this.rootId)
    this.recorder.record(this.currentLine(), `${this.name}.maxDepth() -> ${maxD}`)
    return maxD
  }

  bfsLevels() {
    this.clearHighlights()
    if (!this.rootId) return []
    const levels: Array<Array<number | string>> = []
    const q: string[] = [this.rootId]
    const order: Array<number | string> = []
    const processed = new Set<string>()
    this.traversalLabel = 'Level order'
    while (q.length > 0) {
      const sz = q.length
      const level: Array<number | string> = []
      const levelIds: string[] = []
      for (let k = 0; k < sz; k++) {
        const id = q.shift()!
        const n = this.nodes[id]
        level.push(n.value)
        levelIds.push(id)
        processed.add(id)
        order.push(n.value)
        if (n.leftId) q.push(n.leftId)
        if (n.rightId) q.push(n.rightId)
      }
      const currentLevel = new Set(levelIds)
      for (const id of Object.keys(this.nodes)) {
        const node = this.nodes[id]
        this.nodes[id] = {
          ...node,
          highlight: currentLevel.has(id)
            ? 'active'
            : processed.has(id)
              ? 'found'
              : undefined,
        }
      }
      levels.push(level)
      this.traversalOrder = [...order]
      this.recorder.record(this.currentLine(), `Level ${levels.length}: [${level.join(', ')}]`)
    }
    return levels
  }

  kthSmallest(k: number) {
    const order = this.inOrder()
    const target = order[k - 1] ?? null
    if (target !== null) {
      for (const id of Object.keys(this.nodes)) {
        if (this.nodes[id].value === target) {
          this.nodes[id] = { ...this.nodes[id], highlight: 'found' }
        }
      }
      this.recorder.record(this.currentLine(), `${this.name}.kthSmallest(${k}) -> ${String(target)}`)
    }
    return target
  }

  toSnapshot(): BinaryTreeSnapshot {
    const cloned: Record<string, BinaryTreeNodeSnap> = {}
    for (const [k, v] of Object.entries(this.nodes)) {
      cloned[k] = { ...v }
    }
    return {
      kind: 'binary_tree',
      name: this.name,
      rootId: this.rootId,
      nodes: cloned,
      traversalOrder: this.traversalOrder.length > 0 ? [...this.traversalOrder] : undefined,
      traversalLabel: this.traversalLabel,
    }
  }
}

class DSGraph implements SnapshotProducer {
  private name = 'graph'
  private directed: boolean
  private nodes: GraphNodeSnap[] = []
  private edges: GraphEdgeSnap[] = []
  private traversalOrder: string[] = []
  private recorder: Recorder
  private currentLine: () => number

  constructor(recorder: Recorder, currentLine: () => number, directed = true) {
    this.recorder = recorder
    this.currentLine = currentLine
    this.directed = Boolean(directed)
    this.recorder.register(this)
    this.recorder.record(
      this.currentLine(),
      `Created ${this.directed ? 'Directed' : 'Undirected'} Graph`,
    )
  }

  setName(name: string) {
    this.name = name
  }

  private clearHighlights() {
    this.nodes = this.nodes.map((n) => ({ ...n, highlight: undefined }))
    this.edges = this.edges.map((e) => ({ ...e, highlight: undefined }))
  }

  addNode(rawId: unknown) {
    const id = String(rawId)
    if (!this.nodes.some((n) => n.id === id)) {
      this.clearHighlights()
      this.nodes.push({ id, label: id, highlight: 'inserted' })
      this.recorder.record(this.currentLine(), `${this.name}.addNode("${id}")`)
    }
  }

  addEdge(rawFrom: unknown, rawTo: unknown, weight?: number) {
    const from = String(rawFrom)
    const to = String(rawTo)
    if (!this.nodes.some((n) => n.id === from)) this.nodes.push({ id: from, label: from })
    if (!this.nodes.some((n) => n.id === to)) this.nodes.push({ id: to, label: to })
    this.clearHighlights()
    this.edges.push({
      from,
      to,
      weight: typeof weight === 'number' ? weight : undefined,
      directed: this.directed,
      highlight: 'inserted',
    })
    this.recorder.record(
      this.currentLine(),
      `${this.name}.addEdge("${from}" -> "${to}"${typeof weight === 'number' ? `, ${weight}` : ''})`,
    )
  }

  private neighbors(id: string): string[] {
    const out: string[] = []
    for (const edge of this.edges) {
      if (edge.from === id) out.push(edge.to)
      else if (!this.directed && edge.to === id) out.push(edge.from)
    }
    return out
  }

  bfs(rawStart: unknown) {
    const start = String(rawStart)
    if (!this.nodes.some((n) => n.id === start)) return []
    this.clearHighlights()
    const visited = new Set<string>([start])
    const queue = [start]
    const order: string[] = []
    this.traversalOrder = []

    while (queue.length > 0) {
      const cur = queue.shift()!
      order.push(cur)
      this.traversalOrder = [...order]
      this.nodes = this.nodes.map((n) => ({
        ...n,
        highlight: n.id === cur ? 'active' : visited.has(n.id) ? 'found' : undefined,
      }))
      this.recorder.record(this.currentLine(), `BFS visit "${cur}"`)

      for (const next of this.neighbors(cur)) {
        if (!visited.has(next)) {
          visited.add(next)
          queue.push(next)
          this.edges = this.edges.map((e) =>
            (e.from === cur && e.to === next) || (!this.directed && e.to === cur && e.from === next)
              ? { ...e, highlight: 'active' }
              : e,
          )
        }
      }
    }
    return order
  }

  dfs(rawStart: unknown) {
    const start = String(rawStart)
    if (!this.nodes.some((n) => n.id === start)) return []
    this.clearHighlights()
    const visited = new Set<string>()
    const order: string[] = []
    this.traversalOrder = []

    const visit = (cur: string) => {
      visited.add(cur)
      order.push(cur)
      this.traversalOrder = [...order]
      this.nodes = this.nodes.map((n) => ({
        ...n,
        highlight: n.id === cur ? 'active' : visited.has(n.id) ? 'found' : undefined,
      }))
      this.recorder.record(this.currentLine(), `DFS visit "${cur}"`)
      for (const next of this.neighbors(cur)) {
        if (!visited.has(next)) {
          this.edges = this.edges.map((e) =>
            (e.from === cur && e.to === next) || (!this.directed && e.to === cur && e.from === next)
              ? { ...e, highlight: 'active' }
              : e,
          )
          visit(next)
        }
      }
    }
    visit(start)
    return order
  }

  hasCycle(): boolean {
    this.clearHighlights()
    const state = new Map<string, number>() // 0 = unvisited, 1 = visiting, 2 = done
    let cycleFound = false

    const dfsCheck = (id: string): boolean => {
      state.set(id, 1)
      this.nodes = this.nodes.map((n) => ({
        ...n,
        highlight: n.id === id ? 'compare' : state.get(n.id) === 2 ? 'found' : undefined,
      }))
      this.recorder.record(this.currentLine(), `Inspect dependencies of "${id}"`)
      for (const next of this.neighbors(id)) {
        const st = state.get(next) ?? 0
        if (st === 1) {
          this.nodes = this.nodes.map((n) => ({
            ...n,
            highlight: n.id === next || n.id === id ? 'removed' : n.highlight,
          }))
          this.recorder.record(this.currentLine(), `Cycle detected at "${id}" -> "${next}"`)
          return true
        }
        if (st === 0 && dfsCheck(next)) return true
      }
      state.set(id, 2)
      return false
    }

    for (const node of this.nodes) {
      if ((state.get(node.id) ?? 0) === 0) {
        if (dfsCheck(node.id)) {
          cycleFound = true
          break
        }
      }
    }
    return cycleFound
  }

  toSnapshot(): GraphSnapshot {
    return {
      kind: 'graph',
      name: this.name,
      directed: this.directed,
      nodes: this.nodes.map((n) => ({ ...n })),
      edges: this.edges.map((e) => ({ ...e })),
      traversalOrder: this.traversalOrder.length > 0 ? [...this.traversalOrder] : undefined,
    }
  }
}

class DSHashMap implements SnapshotProducer {
  private name = 'hashMap'
  private capacity: number
  private buckets: HashMapEntrySnap[][]
  private lastHashedKey?: { key: string; bucket: number }
  private recorder: Recorder
  private currentLine: () => number

  constructor(recorder: Recorder, currentLine: () => number, capacity = 6) {
    this.recorder = recorder
    this.currentLine = currentLine
    this.capacity = Math.max(2, Math.min(12, Math.trunc(capacity)))
    this.buckets = Array.from({ length: this.capacity }, () => [])
    this.recorder.register(this)
    this.recorder.record(this.currentLine(), `Created HashMap (${this.capacity} buckets)`)
  }

  setName(name: string) {
    this.name = name
  }

  private hash(key: string): number {
    let h = 0
    for (let i = 0; i < key.length; i++) {
      h = (h * 31 + key.charCodeAt(i)) % this.capacity
    }
    return Math.abs(h)
  }

  private clearHighlights() {
    this.buckets = this.buckets.map((bucket) =>
      bucket.map((entry) => ({ ...entry, highlight: undefined })),
    )
  }

  set(rawKey: unknown, rawVal: unknown) {
    const key = String(rawKey)
    const value = toDisplayVal(rawVal)
    const idx = this.hash(key)
    this.clearHighlights()
    this.lastHashedKey = { key, bucket: idx }

    const bucket = this.buckets[idx]
    const existing = bucket.findIndex((entry) => entry.key === key)
    if (existing !== -1) {
      bucket[existing] = { key, value, highlight: 'active' }
    } else {
      bucket.push({ key, value, highlight: 'inserted' })
    }
    this.recorder.record(
      this.currentLine(),
      `${this.name}.set("${key}", ${String(value)}) -> bucket[${idx}]`,
    )
  }

  has(rawKey: unknown) {
    const key = String(rawKey)
    const idx = this.hash(key)
    return this.buckets[idx].some((e) => e.key === key)
  }

  size() {
    return this.buckets.reduce((sum, bucket) => sum + bucket.length, 0)
  }

  get(rawKey: unknown) {
    const key = String(rawKey)
    const idx = this.hash(key)
    this.clearHighlights()
    this.lastHashedKey = { key, bucket: idx }
    const entry = this.buckets[idx].find((e) => e.key === key)
    if (entry) {
      entry.highlight = 'found'
      this.recorder.record(
        this.currentLine(),
        `${this.name}.get("${key}") -> ${String(entry.value)} (bucket[${idx}])`,
      )
      return entry.value
    }
    this.recorder.record(this.currentLine(), `${this.name}.get("${key}") -> null`)
    return null
  }

  delete(rawKey: unknown) {
    const key = String(rawKey)
    const idx = this.hash(key)
    this.clearHighlights()
    this.lastHashedKey = { key, bucket: idx }
    const pos = this.buckets[idx].findIndex((e) => e.key === key)
    if (pos !== -1) {
      this.buckets[idx].splice(pos, 1)
      this.recorder.record(this.currentLine(), `${this.name}.delete("${key}") from bucket[${idx}]`)
      return true
    }
    return false
  }

  toSnapshot(): HashMapSnapshot {
    return {
      kind: 'hash_map',
      name: this.name,
      capacity: this.capacity,
      buckets: this.buckets.map((bucket) => bucket.map((entry) => ({ ...entry }))),
      lastHashedKey: this.lastHashedKey ? { ...this.lastHashedKey } : undefined,
    }
  }
}

class DSMap extends DSHashMap {
  constructor(recorder: Recorder, currentLine: () => number, entries?: unknown) {
    super(recorder, currentLine, 6)
    this.setName('map')
    if (Array.isArray(entries)) {
      for (const pair of entries) {
        if (Array.isArray(pair) && pair.length >= 2) {
          this.set(pair[0], pair[1])
        }
      }
    }
  }

  get propSize(): number {
    return super.size()
  }

  override set(rawKey: unknown, rawVal: unknown) {
    super.set(rawKey, rawVal)
    return this
  }

  clear() {
    for (const k of this.keysList()) {
      this.delete(k)
    }
  }

  keysList(): string[] {
    const snap = this.toSnapshot()
    const keys: string[] = []
    for (const bucket of snap.buckets) {
      for (const e of bucket) keys.push(e.key)
    }
    return keys
  }
}

class DSSet implements SnapshotProducer {
  private name = 'set'
  private items: Array<string | number | boolean | null> = []
  private highlightIdx: number | null = null
  private recorder: Recorder
  private currentLine: () => number

  constructor(recorder: Recorder, currentLine: () => number, initial?: unknown) {
    this.recorder = recorder
    this.currentLine = currentLine
    if (Array.isArray(initial)) {
      for (const v of initial) {
        const clean = toDisplayVal(v)
        if (!this.items.includes(clean)) this.items.push(clean)
      }
    }
    this.recorder.register(this)
    this.recorder.record(this.currentLine(), `Created Set (${this.items.length} items)`)
  }

  setName(name: string) {
    this.name = name
  }

  get propSize(): number {
    return this.items.length
  }

  size(): number {
    return this.items.length
  }

  has(val: unknown): boolean {
    const clean = toDisplayVal(val)
    const idx = this.items.indexOf(clean)
    if (idx !== -1) {
      this.highlightIdx = idx
      return true
    }
    return false
  }

  add(val: unknown) {
    const clean = toDisplayVal(val)
    const idx = this.items.indexOf(clean)
    if (idx === -1) {
      this.items.push(clean)
      this.highlightIdx = this.items.length - 1
      this.recorder.record(this.currentLine(), `${this.name}.add(${String(clean)})`)
    } else {
      this.highlightIdx = idx
    }
    return this
  }

  delete(val: unknown): boolean {
    const clean = toDisplayVal(val)
    const idx = this.items.indexOf(clean)
    if (idx !== -1) {
      this.items.splice(idx, 1)
      this.highlightIdx = null
      this.recorder.record(this.currentLine(), `${this.name}.delete(${String(clean)})`)
      return true
    }
    return false
  }

  clear() {
    this.items = []
    this.highlightIdx = null
    this.recorder.record(this.currentLine(), `${this.name}.clear()`)
  }

  values(): Array<string | number | boolean | null> {
    return [...this.items]
  }

  toSnapshot(): ArraySnapshot {
    return {
      kind: 'array',
      name: `${this.name} (Set)`,
      items: this.items.slice(0, MAX_VISUAL_ITEMS),
      highlights: this.highlightIdx !== null ? { [this.highlightIdx]: 'inserted' } : {},
      omitted: Math.max(0, this.items.length - MAX_VISUAL_ITEMS),
    }
  }
}

// ---------------------------------------------------------------------------
// 4. Tree-Walking Evaluator
// ---------------------------------------------------------------------------

class ReturnSignal {
  value: unknown
  constructor(value: unknown) {
    this.value = value
  }
}

class BreakSignal {}
class ContinueSignal {}

interface Env {
  vars: Map<string, unknown>
  visualizedVars: Set<string>
  parent: Env | null
}

function lookupEnv(env: Env, name: string): Env | null {
  let cur: Env | null = env
  while (cur) {
    if (cur.vars.has(name)) return cur
    cur = cur.parent
  }
  return null
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v))
}

function isProducer(v: unknown): v is SnapshotProducer {
  return Boolean(v && typeof v === 'object' && 'toSnapshot' in v && 'setName' in v)
}

function computeStaticMaxLoopDepth(stmts: Stmt[]): number {
  const walkStmt = (s: Stmt | null, depth: number): number => {
    if (!s) return depth
    switch (s.type) {
      case 'block':
      case 'seq':
        return s.body.reduce((m, inner) => Math.max(m, walkStmt(inner, depth)), depth)
      case 'if':
        return Math.max(walkStmt(s.cons, depth), walkStmt(s.alt, depth))
      case 'for':
      case 'forOf':
      case 'while':
        return walkStmt(s.body, depth + 1)
      case 'fn':
        return walkStmt(s.body, depth)
      default:
        return depth
    }
  }
  return stmts.reduce((m, s) => Math.max(m, walkStmt(s, 0)), 0)
}

const POINTER_VAR_LABELS: Record<string, string> = {
  l: 'L',
  left: 'L',
  low: 'L',
  r: 'R',
  right: 'R',
  high: 'R',
  mid: 'mid',
  m: 'mid',
  i: 'i',
  j: 'j',
  buy: 'buy',
  sell: 'sell',
  read: 'read',
  write: 'write',
  slow: 'slow',
  fast: 'fast',
}

export interface ExecuteCodeOptions {
  problemKind?: DataStructureKind
  suppressStepRecording?: boolean
  injectedCall?: {
    fnName: string
    args: unknown[]
  }
}

export function executeDataStructureCode(
  source: string,
  options: ExecuteCodeOptions = {},
): ExecutionResult {
  if (source.length > MAX_SOURCE_LENGTH) {
    return {
      steps: [],
      logs: [],
      error: {
        message: `Code exceeds maximum size of ${MAX_SOURCE_LENGTH} characters.`,
      },
    }
  }
  const trimmed = source.trim()
  if (!trimmed) {
    return { steps: [], logs: [], error: null }
  }

  let ast: Stmt[]
  try {
    const tokens = tokenize(source)
    ast = new Parser(tokens).parseProgram()
  } catch (err) {
    const e = err instanceof InterpreterError ? err : new InterpreterError('Syntax error.')
    return { steps: [], logs: [], error: { message: e.message, line: e.line } }
  }

  const startedAt = performance.now()
  const maxLoopDepth = computeStaticMaxLoopDepth(ast)
  const producers: SnapshotProducer[] = []
  const logs: string[] = []
  const steps: ExecutionStep[] = []
  const detectedFunctions: string[] = []
  let activeLine = 1
  let opCount = 0
  let comparisons = 0
  let reads = 0
  let writes = 0
  let allocations = 0
  let maxAuxItems = 0
  let callDepth = 0
  let maxCallDepth = 0
  let currentEnv: Env

  // Track plain JS arrays & objects for automatic visualization when no DS* class is instantiated
  const trackedArrays = new Map<unknown[], { name: string; highlight?: { index: number; role: HighlightRole } }>()
  const trackedObjects = new Map<Record<string, unknown>, { name: string; lastKey?: string }>()

  const rootEnv: Env = { vars: new Map(), visualizedVars: new Set(), parent: null }
  currentEnv = rootEnv

  const formatLogArg = (val: unknown): string => {
    if (Array.isArray(val)) return `[${val.map(formatLogArg).join(', ')}]`
    if (val === null) return 'null'
    if (val === undefined) return 'undefined'
    if (typeof val === 'object') {
      if (isProducer(val)) {
        const snap = val.toSnapshot()
        if (snap.kind === 'array') return `[${snap.items.join(', ')}]`
      }
      try {
        return JSON.stringify(val)
      } catch {
        return String(val)
      }
    }
    return String(val)
  }

  const measureAuxItems = (snaps: StructureSnapshot[]): number => {
    let total = 0
    for (const s of snaps) {
      switch (s.kind) {
        case 'array':
        case 'stack':
        case 'queue':
          total += s.items.length + (s.omitted ?? 0)
          break
        case 'linked_list':
          total += s.nodes.length
          break
        case 'binary_tree':
          total += Object.keys(s.nodes).length
          break
        case 'graph':
          total += s.nodes.length + s.edges.length
          break
        case 'hash_map':
          total += s.buckets.reduce((acc, b) => acc + b.length, 0)
          break
      }
    }
    return total
  }

  const collectPointerMap = (arrayLen: number): Record<string, number> => {
    const pointers: Record<string, number> = {}
    let env: Env | null = currentEnv
    const seen = new Set<string>()
    while (env) {
      for (const [varName, varVal] of env.vars.entries()) {
        if (seen.has(varName)) continue
        seen.add(varName)
        const label = POINTER_VAR_LABELS[varName]
        if (
          label &&
          typeof varVal === 'number' &&
          Number.isInteger(varVal) &&
          varVal >= 0 &&
          varVal < arrayLen
        ) {
          pointers[label] = varVal
        }
      }
      env = env.parent
    }
    return pointers
  }

  const collectPlainSnapshots = (): StructureSnapshot[] => {
    const out: StructureSnapshot[] = []
    const seenArrs = new Set<unknown[]>()

    const addArraySnap = (name: string, arr: unknown[], highlight?: { index: number; role: HighlightRole }) => {
      if (seenArrs.has(arr)) return
      seenArrs.add(arr)
      const lower = name.toLowerCase()
      if (options.problemKind === 'stack' && (lower.includes('stack') || lower === 'st' || lower === 'stk')) {
        const items = arr.slice(-MAX_VISUAL_ITEMS).map(toDisplayVal)
        out.push({
          kind: 'stack',
          name,
          items,
          highlightTop: highlight ? highlight.role : undefined,
          omitted: Math.max(0, arr.length - items.length),
        })
        return
      }
      if (options.problemKind === 'queue' && (lower.includes('queue') || lower === 'q' || lower === 'win')) {
        const items = arr.slice(0, MAX_VISUAL_ITEMS).map(toDisplayVal)
        out.push({
          kind: 'queue',
          name,
          items,
          highlightRear: highlight ? highlight.role : undefined,
          omitted: Math.max(0, arr.length - items.length),
        })
        return
      }
      const highlights: Record<number, HighlightRole> = {}
      if (highlight && highlight.index >= 0 && highlight.index < arr.length) {
        highlights[highlight.index] = highlight.role
      }
      const pointers = out.length === 0 ? collectPointerMap(arr.length) : undefined
      const items = arr.slice(0, MAX_VISUAL_ITEMS).map(toDisplayVal)
      out.push({
        kind: 'array',
        name,
        items,
        highlights,
        pointers,
        omitted: Math.max(0, arr.length - items.length),
      })
    }

    for (const [arr, meta] of trackedArrays.entries()) {
      if (
        producers.some(
          (producer) =>
            producer instanceof DSArray && producer.represents(arr),
        )
      ) {
        seenArrs.add(arr)
        continue
      }
      addArraySnap(meta.name, arr, meta.highlight)
    }

    // Fallback: any arrays visible in currentEnv -> rootEnv not yet registered
    let env: Env | null = currentEnv
    while (env) {
      for (const [k, v] of env.vars.entries()) {
        if (Array.isArray(v) && !seenArrs.has(v)) {
          addArraySnap(k, v)
        }
      }
      env = env.parent
    }

    // Keep the hash-map layout for hash-map problems; other objects use the
    // generic variable view below.
    if (options.problemKind === 'hash_map') {
      for (const [obj, meta] of trackedObjects.entries()) {
        const entries = Object.entries(obj)
        if (entries.length === 0) continue
        const cap = 6
        const buckets: HashMapEntrySnap[][] = Array.from({ length: cap }, () => [])
        let lastHashedKey: { key: string; bucket: number } | undefined
        for (const [k, v] of entries) {
          let h = 0
          for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) % cap
          const bucketIdx = Math.abs(h)
          const isLast = meta.lastKey === k
          if (isLast) lastHashedKey = { key: k, bucket: bucketIdx }
          buckets[bucketIdx].push({
            key: k,
            value: toDisplayVal(v),
            highlight: isLast ? 'active' : undefined,
          })
        }
        out.push({
          kind: 'hash_map',
          name: meta.name,
          capacity: cap,
          buckets,
          lastHashedKey,
        })
      }
    }

    const snapshotValue = (
      value: unknown,
      seen: WeakSet<object>,
      depth: number,
    ): VisualValue => {
      if (value === null || typeof value === 'string' || typeof value === 'boolean') {
        return typeof value === 'string' && value.length > 180
          ? `${value.slice(0, 177)}...`
          : value
      }
      if (typeof value === 'number') {
        return Number.isFinite(value) ? value : String(value)
      }
      if (value === undefined) return { kind: 'special', value: 'undefined' }
      if (typeof value === 'function') return { kind: 'special', value: 'function' }
      if (typeof value !== 'object') return { kind: 'special', value: String(value) }
      if (depth >= 5) return { kind: 'special', value: 'Maximum display depth reached' }
      if (seen.has(value)) return { kind: 'special', value: 'Circular reference' }
      if (isProducer(value) || (!Array.isArray(value) && !isPlainObject(value))) {
        return { kind: 'special', value: 'Object' }
      }

      seen.add(value)
      if (Array.isArray(value)) {
        const items = value.slice(0, 24).map((item) => snapshotValue(item, seen, depth + 1))
        return {
          kind: 'array',
          items,
          omitted: Math.max(0, value.length - items.length),
        }
      }

      const entries = Object.entries(value as Record<string, unknown>).slice(0, 24)
      return {
        kind: 'object',
        entries: entries.map(([key, item]) => ({
          key: key.length > 80 ? `${key.slice(0, 77)}...` : key,
          value: snapshotValue(item, seen, depth + 1),
        })),
        omitted: Math.max(0, Object.keys(value).length - entries.length),
      }
    }

    if (!options.suppressStepRecording && steps.length < MAX_STEPS) {
      const variables: VariablesSnapshot['entries'] = []
      const seenNames = new Set<string>()
      let variableEnv: Env | null = currentEnv
      while (variableEnv) {
        for (const name of variableEnv.visualizedVars) {
          if (seenNames.has(name)) continue
          seenNames.add(name)
          const value = variableEnv.vars.get(name)
          if (Array.isArray(value) || isProducer(value)) continue
          if (
            options.problemKind === 'hash_map' &&
            isPlainObject(value) &&
            trackedObjects.has(value)
          ) {
            continue
          }
          variables.push({
            name,
            value: snapshotValue(value, new WeakSet(), 0),
          })
        }
        variableEnv = variableEnv.parent
      }
      if (variables.length > 0) {
        out.push({ kind: 'variables', name: 'Variables', entries: variables })
      }
    }

    return out
  }

  const recorder: Recorder = {
    register(inst) {
      producers.push(inst)
      allocations += 1
    },
    snapshots() {
      const snaps =
        producers.length > 0
          ? [...producers.map((p) => p.toSnapshot()), ...collectPlainSnapshots()]
          : collectPlainSnapshots()
      const aux = measureAuxItems(snaps)
      if (aux > maxAuxItems) maxAuxItems = aux
      return snaps
    },
    record(line, label) {
      const snaps = recorder.snapshots()
      if (options.suppressStepRecording || steps.length >= MAX_STEPS) return
      steps.push({
        index: steps.length,
        line,
        label,
        structures: snaps,
        logs: [...logs],
      })
    },
  }

  // Built-ins
  rootEnv.vars.set('console', {
    log: (...args: unknown[]) => {
      const msg = args.map(formatLogArg).join(' ')
      logs.push(msg)
      recorder.record(activeLine, `log: ${msg}`)
    },
  })
  rootEnv.vars.set('log', (...args: unknown[]) => {
    const msg = args.map(formatLogArg).join(' ')
    logs.push(msg)
    recorder.record(activeLine, `log: ${msg}`)
  })
  rootEnv.vars.set('Math', {
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    trunc: Math.trunc,
    max: Math.max,
    min: Math.min,
    abs: Math.abs,
    sqrt: Math.sqrt,
    pow: Math.pow,
    log2: Math.log2,
    log10: Math.log10,
    sign: Math.sign,
  })
  rootEnv.vars.set('String', String)
  rootEnv.vars.set(
    'Number',
    Object.assign((v?: unknown) => Number(v), {
      MAX_SAFE_INTEGER: Number.MAX_SAFE_INTEGER,
      MIN_SAFE_INTEGER: Number.MIN_SAFE_INTEGER,
      isFinite: Number.isFinite,
      isInteger: Number.isInteger,
      parseInt,
      parseFloat,
    }),
  )
  rootEnv.vars.set('Boolean', Boolean)
  rootEnv.vars.set('Infinity', Infinity)
  rootEnv.vars.set('NaN', NaN)
  rootEnv.vars.set('parseInt', parseInt)
  rootEnv.vars.set('parseFloat', parseFloat)
  rootEnv.vars.set('isNaN', isNaN)
  rootEnv.vars.set('Array', {
    isArray: Array.isArray,
    from: (iterable: unknown, mapFn?: (x: unknown, idx: number) => unknown) => {
      const ensureWithinLimit = (length: number) => {
        if (length > MAX_COLLECTION_SIZE) {
          throw new InterpreterError(
            `Array.from is limited to ${MAX_COLLECTION_SIZE} items.`,
            activeLine,
          )
        }
      }
      if (iterable instanceof DSSet) {
        const vals = iterable.values()
        ensureWithinLimit(vals.length)
        return mapFn ? vals.map(mapFn) : vals
      }
      if (Array.isArray(iterable)) {
        ensureWithinLimit(iterable.length)
        return mapFn ? iterable.map(mapFn) : [...iterable]
      }
      if (typeof iterable === 'string') {
        ensureWithinLimit(iterable.length)
        const chars = Array.from(iterable)
        return mapFn ? chars.map(mapFn) : chars
      }
      if (typeof iterable === 'object' && iterable !== null && 'length' in iterable) {
        const len = Number((iterable as { length: unknown }).length) || 0
        if (len > MAX_COLLECTION_SIZE) {
          throw new InterpreterError(
            `Array.from is limited to ${MAX_COLLECTION_SIZE} items.`,
            activeLine,
          )
        }
        return Array.from({ length: len }, (_, i) => (mapFn ? mapFn(undefined, i) : undefined))
      }
      return []
    },
  })
  rootEnv.vars.set('Object', {
    keys: (o: unknown) => (o && typeof o === 'object' ? Object.keys(o) : []),
    values: (o: unknown) => (o && typeof o === 'object' ? Object.values(o) : []),
    entries: (o: unknown) => (o && typeof o === 'object' ? Object.entries(o) : []),
  })
  rootEnv.vars.set('JSON', {
    stringify: JSON.stringify,
    parse: JSON.parse,
  })

  // Register instrumented DS constructors + standard JS Map / Set
  const makeArray = (initial?: unknown[]) => new DSArray(recorder, () => activeLine, initial)
  const makeLinkedList = (initial?: unknown[]) =>
    new DSLinkedList(recorder, () => activeLine, initial)
  const makeStack = (initial?: unknown[]) => new DSStack(recorder, () => activeLine, initial)
  const makeQueue = (initial?: unknown[]) => new DSQueue(recorder, () => activeLine, initial)
  const makeBST = () => new DSBinaryTree(recorder, () => activeLine)
  const makeGraph = (directed?: boolean) => new DSGraph(recorder, () => activeLine, directed)
  const makeHashMap = (capacity?: number) => new DSHashMap(recorder, () => activeLine, capacity)
  const makeJsMap = (entries?: unknown) => new DSMap(recorder, () => activeLine, entries)
  const makeJsSet = (initial?: unknown) => new DSSet(recorder, () => activeLine, initial)

  rootEnv.vars.set('DSArray', makeArray)
  rootEnv.vars.set('ArrayDS', makeArray)
  rootEnv.vars.set('DSLinkedList', makeLinkedList)
  rootEnv.vars.set('LinkedList', makeLinkedList)
  rootEnv.vars.set('DSStack', makeStack)
  rootEnv.vars.set('Stack', makeStack)
  rootEnv.vars.set('DSQueue', makeQueue)
  rootEnv.vars.set('Queue', makeQueue)
  rootEnv.vars.set('DSBinaryTree', makeBST)
  rootEnv.vars.set('BinaryTree', makeBST)
  rootEnv.vars.set('BST', makeBST)
  rootEnv.vars.set('DSGraph', makeGraph)
  rootEnv.vars.set('Graph', makeGraph)
  rootEnv.vars.set('DSHashMap', makeHashMap)
  rootEnv.vars.set('HashMap', makeHashMap)
  rootEnv.vars.set('Map', makeJsMap)
  rootEnv.vars.set('Set', makeJsSet)

  const tickOp = (line: number) => {
    activeLine = line
    opCount += 1
    if (opCount > MAX_OPS) {
      throw new InterpreterError(
        `Execution stopped after ${MAX_OPS} operations (possible infinite loop).`,
        line,
      )
    }
  }

  const makeUserFn =
    (params: string[], body: Stmt, closureEnv: Env) =>
    (...args: unknown[]): unknown => {
      if (callDepth >= MAX_CALL_DEPTH) {
        throw new InterpreterError(`Maximum call stack depth (${MAX_CALL_DEPTH}) exceeded.`, activeLine)
      }
      callDepth += 1
      if (callDepth > maxCallDepth) maxCallDepth = callDepth
      const fnEnv: Env = {
        vars: new Map(),
        visualizedVars: new Set(params),
        parent: closureEnv,
      }
      params.forEach((p, idx) => {
        const argVal = args[idx]
        if (Array.isArray(argVal)) {
          trackedArrays.set(argVal, { name: p })
        }
        fnEnv.vars.set(p, argVal)
      })
      const prevEnv = currentEnv
      currentEnv = fnEnv
      try {
        const res = evalStmt(body, fnEnv)
        if (res instanceof ReturnSignal) return res.value
        return undefined
      } finally {
        currentEnv = prevEnv
        callDepth -= 1
      }
    }

  const evalStmt = (stmt: Stmt, env: Env): unknown => {
    tickOp(stmt.line)
    switch (stmt.type) {
      case 'empty':
        return undefined
      case 'seq': {
        for (const inner of stmt.body) {
          const signal = evalStmt(inner, env)
          if (
            signal instanceof ReturnSignal ||
            signal instanceof BreakSignal ||
            signal instanceof ContinueSignal
          ) {
            return signal
          }
        }
        return undefined
      }
      case 'block': {
        const blockEnv: Env = {
          vars: new Map(),
          visualizedVars: new Set(),
          parent: env,
        }
        const prevEnv = currentEnv
        currentEnv = blockEnv
        try {
          for (const inner of stmt.body) {
            const signal = evalStmt(inner, blockEnv)
            if (
              signal instanceof ReturnSignal ||
              signal instanceof BreakSignal ||
              signal instanceof ContinueSignal
            ) {
              return signal
            }
          }
        } finally {
          currentEnv = prevEnv
        }
        return undefined
      }
      case 'var': {
        const val = stmt.init ? evalExpr(stmt.init, env) : undefined
        if (stmt.destructure && Array.isArray(val)) {
          stmt.destructure.forEach((varName, i) => {
            env.vars.set(varName, val[i])
            env.visualizedVars.add(varName)
          })
          recorder.record(stmt.line, 'Destructure values')
          return undefined
        }
        env.vars.set(stmt.name, val)
        env.visualizedVars.add(stmt.name)
        if (isProducer(val)) {
          val.setName(stmt.name)
          if (steps.length > 0) {
            steps[steps.length - 1] = {
              ...steps[steps.length - 1],
              structures: recorder.snapshots(),
            }
          }
        } else if (Array.isArray(val)) {
          allocations += 1
          trackedArrays.set(val, { name: stmt.name })
          if (producers.length === 0) {
            recorder.record(stmt.line, `Created ${stmt.name} = [${val.map(formatLogArg).join(', ')}]`)
          }
        } else if (isPlainObject(val)) {
          trackedObjects.set(val, { name: stmt.name })
          recorder.record(stmt.line, `Created ${stmt.name}`)
        } else if (typeof val === 'function' && env === rootEnv && !detectedFunctions.includes(stmt.name)) {
          detectedFunctions.push(stmt.name)
        } else {
          recorder.record(stmt.line, `Set ${stmt.name} = ${formatLogArg(val)}`)
        }
        return undefined
      }
      case 'fn': {
        if (env === rootEnv && !detectedFunctions.includes(stmt.name)) {
          detectedFunctions.push(stmt.name)
        }
        env.vars.set(stmt.name, makeUserFn(stmt.params, stmt.body, env))
        env.visualizedVars.add(stmt.name)
        return undefined
      }
      case 'if': {
        if (evalExpr(stmt.test, env)) {
          return evalStmt(stmt.cons, env)
        }
        if (stmt.alt) {
          return evalStmt(stmt.alt, env)
        }
        return undefined
      }
      case 'for': {
        const loopEnv: Env = {
          vars: new Map(),
          visualizedVars: new Set(),
          parent: env,
        }
        const prevEnv = currentEnv
        currentEnv = loopEnv
        try {
          if (stmt.init) evalStmt(stmt.init, loopEnv)
          while (!stmt.test || Boolean(evalExpr(stmt.test, loopEnv))) {
            tickOp(stmt.line)
            const signal = evalStmt(stmt.body, loopEnv)
            if (signal instanceof ReturnSignal) return signal
            if (signal instanceof BreakSignal) break
            if (stmt.update) {
              evalExpr(stmt.update, loopEnv)
              recorder.record(stmt.update.line, 'Update loop variable')
            }
          }
        } finally {
          currentEnv = prevEnv
        }
        return undefined
      }
      case 'forOf': {
        const iterable = evalExpr(stmt.iterable, env)
        const arr = Array.isArray(iterable)
          ? iterable
          : typeof iterable === 'string'
            ? Array.from(iterable)
            : iterable instanceof DSSet
              ? iterable.values()
              : isProducer(iterable)
                ? (() => {
                    const snap = iterable.toSnapshot()
                    return snap.kind === 'array' ? snap.items : []
                  })()
                : []
        const prevEnv = currentEnv
        try {
          for (const item of arr) {
            tickOp(stmt.line)
            const iterEnv: Env = {
              vars: new Map([[stmt.name, item]]),
              visualizedVars: new Set([stmt.name]),
              parent: env,
            }
            currentEnv = iterEnv
            recorder.record(stmt.line, `${stmt.name} = ${formatLogArg(item)}`)
            const signal = evalStmt(stmt.body, iterEnv)
            if (signal instanceof ReturnSignal) return signal
            if (signal instanceof BreakSignal) break
          }
        } finally {
          currentEnv = prevEnv
        }
        return undefined
      }
      case 'while': {
        while (evalExpr(stmt.test, env)) {
          tickOp(stmt.line)
          const signal = evalStmt(stmt.body, env)
          if (signal instanceof ReturnSignal) return signal
          if (signal instanceof BreakSignal) break
        }
        return undefined
      }
      case 'return': {
        const value = stmt.argument ? evalExpr(stmt.argument, env) : undefined
        recorder.record(stmt.line, 'Return value')
        return new ReturnSignal(value)
      }
      case 'break':
        return new BreakSignal()
      case 'continue':
        return new ContinueSignal()
      case 'expr': {
        evalExpr(stmt.expression, env)
        recorder.record(stmt.line, 'Evaluate expression')
        return undefined
      }
    }
  }

  const getMember = (
    obj: unknown,
    key: string | number,
    line: number,
    isComputedIndex = false,
  ): { value: unknown; thisArg: unknown } => {
    if (obj === null || obj === undefined) {
      throw new InterpreterError(`Cannot read property '${String(key)}' of ${String(obj)}.`, line)
    }
    if (typeof key === 'string' && BLOCKED_PROPERTIES.has(key)) {
      throw new InterpreterError(`Access to '${key}' is not allowed.`, line)
    }
    if (obj instanceof DSMap || obj instanceof DSSet) {
      if (key === 'size') {
        return { value: obj.propSize, thisArg: obj }
      }
    }
    if (obj instanceof DSArray || obj instanceof DSHashMap || obj instanceof DSStack || obj instanceof DSQueue || obj instanceof DSLinkedList) {
      if (key === 'get' || key === 'has' || key === 'peek' || key === 'search') reads += 1
      if (key === 'set' || key === 'push' || key === 'pop' || key === 'enqueue' || key === 'dequeue' || key === 'insert' || key === 'delete' || key === 'append' || key === 'prepend') writes += 1
      if (key === 'compare') comparisons += 1
    }
    if (Array.isArray(obj)) {
      if (isComputedIndex && typeof key === 'number' && Number.isInteger(key)) {
        reads += 1
        const meta = trackedArrays.get(obj)
        if (meta && producers.length === 0) {
          meta.highlight = { index: key, role: 'compare' }
          if (!options.suppressStepRecording && steps.length < MAX_STEPS) {
            recorder.record(activeLine, `Inspect ${meta.name}[${key}] = ${formatLogArg(obj[key])}`)
          }
        }
      }
      if (key === 'push') {
        return {
          thisArg: obj,
          value: (...items: unknown[]) => {
            writes += 1
            const len = obj.push(...items)
            const meta = trackedArrays.get(obj)
            if (meta) meta.highlight = { index: Math.max(0, len - 1), role: 'inserted' }
            if (producers.length === 0) {
              recorder.record(activeLine, `${meta?.name ?? 'array'}.push(${items.map(formatLogArg).join(', ')})`)
            }
            return len
          },
        }
      }
      if (key === 'pop') {
        return {
          thisArg: obj,
          value: () => {
            writes += 1
            const val = obj.pop()
            const meta = trackedArrays.get(obj)
            if (meta) meta.highlight = obj.length > 0 ? { index: obj.length - 1, role: 'active' } : undefined
            if (producers.length === 0) {
              recorder.record(activeLine, `${meta?.name ?? 'array'}.pop() -> ${formatLogArg(val)}`)
            }
            return val
          },
        }
      }
      if (key === 'shift') {
        return {
          thisArg: obj,
          value: () => {
            writes += 1
            const val = obj.shift()
            const meta = trackedArrays.get(obj)
            if (meta) meta.highlight = obj.length > 0 ? { index: 0, role: 'active' } : undefined
            if (producers.length === 0) {
              recorder.record(activeLine, `${meta?.name ?? 'array'}.shift() -> ${formatLogArg(val)}`)
            }
            return val
          },
        }
      }
      if (key === 'unshift') {
        return {
          thisArg: obj,
          value: (...items: unknown[]) => {
            writes += 1
            const len = obj.unshift(...items)
            const meta = trackedArrays.get(obj)
            if (meta) meta.highlight = { index: 0, role: 'inserted' }
            if (producers.length === 0) {
              recorder.record(activeLine, `${meta?.name ?? 'array'}.unshift(${items.map(formatLogArg).join(', ')})`)
            }
            return len
          },
        }
      }
      if (key === 'reverse') {
        return {
          thisArg: obj,
          value: () => {
            writes += obj.length
            obj.reverse()
            const meta = trackedArrays.get(obj)
            if (producers.length === 0) {
              recorder.record(activeLine, `${meta?.name ?? 'array'}.reverse()`)
            }
            return obj
          },
        }
      }
      const raw = (obj as unknown as Record<string | number, unknown>)[key]
      return { value: typeof raw === 'function' ? raw.bind(obj) : raw, thisArg: obj }
    }
    if (typeof obj === 'object') {
      const record = obj as Record<string | number, unknown>
      if (isComputedIndex && isPlainObject(obj)) {
        reads += 1
      }
      const raw = record[key]
      if (typeof raw === 'function') {
        return { value: raw.bind(obj), thisArg: obj }
      }
      return { value: raw, thisArg: obj }
    }
    if (typeof obj === 'string') {
      if (key === 'repeat' || key === 'padStart' || key === 'padEnd') {
        return {
          thisArg: obj,
          value: (length: unknown, ...args: unknown[]) => {
            const requestedLength = Number(length)
            const outputLength =
              key === 'repeat'
                ? obj.length * Math.max(0, Math.trunc(requestedLength))
                : Math.max(obj.length, Math.trunc(requestedLength))
            if (outputLength > MAX_SOURCE_LENGTH) {
              throw new InterpreterError(
                `String result exceeds maximum size of ${MAX_SOURCE_LENGTH} characters.`,
                line,
              )
            }
            if (key === 'repeat') return obj.repeat(requestedLength)
            const fill = args[0] === undefined ? ' ' : String(args[0])
            return key === 'padStart'
              ? obj.padStart(requestedLength, fill)
              : obj.padEnd(requestedLength, fill)
          },
        }
      }
      const raw = (obj as unknown as Record<string | number, unknown>)[key]
      return { value: typeof raw === 'function' ? raw.bind(obj) : raw, thisArg: obj }
    }
    return { value: undefined, thisArg: obj }
  }

  const assignTarget = (target: Expr, op: string, rhsVal: unknown, env: Env): unknown => {
    const computeNew = (cur: unknown) => {
      if (op === '=') return rhsVal
      if (op === '+=') {
        if (typeof cur === 'string' || typeof rhsVal === 'string') return String(cur) + String(rhsVal)
        return Number(cur) + Number(rhsVal)
      }
      if (op === '-=') return Number(cur) - Number(rhsVal)
      if (op === '*=') return Number(cur) * Number(rhsVal)
      if (op === '/=') return Number(cur) / Number(rhsVal)
      return rhsVal
    }

    if (target.type === 'ident') {
      const owner = lookupEnv(env, target.name) ?? env
      const next = computeNew(owner.vars.get(target.name))
      owner.vars.set(target.name, next)
      if (isProducer(next)) next.setName(target.name)
      else if (Array.isArray(next)) trackedArrays.set(next, { name: target.name })
      if (target.name in POINTER_VAR_LABELS && trackedArrays.size > 0 && producers.length === 0) {
        recorder.record(activeLine, `${target.name} = ${formatLogArg(next)}`)
      }
      return next
    }
    if (target.type === 'member') {
      const obj = evalExpr(target.object, env)
      const prop = target.computed
        ? evalExpr(target.property, env)
        : (target.property as { type: 'lit'; value: string }).value
      if (typeof prop === 'string' && BLOCKED_PROPERTIES.has(prop)) {
        throw new InterpreterError(`Access to '${prop}' is not allowed.`, target.line)
      }
      if (Array.isArray(obj) || isPlainObject(obj)) {
        writes += 1
        const rec = obj as Record<string | number, unknown>
        const key = typeof prop === 'number' ? prop : String(prop)
        const next = computeNew(rec[key])
        rec[key] = next
        if (Array.isArray(obj)) {
          const meta = trackedArrays.get(obj)
          if (meta && typeof key === 'number') {
            meta.highlight = { index: key, role: 'active' }
          }
          if (producers.length === 0) {
            recorder.record(activeLine, `${meta?.name ?? 'array'}[${String(key)}] = ${formatLogArg(next)}`)
          }
        } else if (isPlainObject(obj)) {
          const meta = trackedObjects.get(obj) ?? { name: 'map' }
          meta.lastKey = String(key)
          trackedObjects.set(obj, meta)
          if (producers.length === 0) {
            recorder.record(activeLine, `${meta.name}["${String(key)}"] = ${formatLogArg(next)}`)
          }
        }
        return next
      }
    }
    throw new InterpreterError('Invalid assignment target.', target.line)
  }

  const evalExpr = (expr: Expr, env: Env): unknown => {
    tickOp(expr.line)
    switch (expr.type) {
      case 'lit':
        return expr.value
      case 'ident': {
        const owner = lookupEnv(env, expr.name)
        if (!owner) {
          throw new InterpreterError(`ReferenceError: '${expr.name}' is not defined.`, expr.line)
        }
        return owner.vars.get(expr.name)
      }
      case 'array':
        return expr.elements.map((el) => evalExpr(el, env))
      case 'object': {
        const out: Record<string, unknown> = {}
        for (const entry of expr.entries) {
          if (BLOCKED_PROPERTIES.has(entry.key)) {
            throw new InterpreterError(
              `Access to '${entry.key}' is not allowed.`,
              expr.line,
            )
          }
          out[entry.key] = evalExpr(entry.value, env)
        }
        return out
      }
      case 'arrow':
        return makeUserFn(expr.params, expr.body, env)
      case 'unary': {
        const v = evalExpr(expr.arg, env)
        if (expr.op === '!') return !v
        if (expr.op === '-') return -Number(v)
        if (expr.op === '+') return +Number(v)
        if (expr.op === 'typeof') return typeof v
        return v
      }
      case 'update': {
        const cur = Number(evalExpr(expr.arg, env))
        const next = expr.op === '++' ? cur + 1 : cur - 1
        assignTarget(expr.arg, '=', next, env)
        return expr.prefix ? next : cur
      }
      case 'binary': {
        if (expr.op === '&&') {
          const left = evalExpr(expr.left, env)
          return left ? evalExpr(expr.right, env) : left
        }
        if (expr.op === '||') {
          const left = evalExpr(expr.left, env)
          return left ? left : evalExpr(expr.right, env)
        }
        const l = evalExpr(expr.left, env)
        const r = evalExpr(expr.right, env)
        switch (expr.op) {
          case '+':
            return typeof l === 'string' || typeof r === 'string'
              ? `${String(l)}${String(r)}`
              : Number(l) + Number(r)
          case '-':
            return Number(l) - Number(r)
          case '*':
            return Number(l) * Number(r)
          case '/':
            return Number(l) / Number(r)
          case '%':
            return Number(l) % Number(r)
          case '===':
            comparisons += 1
            return l === r
          case '!==':
            comparisons += 1
            return l !== r
          case '==':
            comparisons += 1
            return l == r
          case '!=':
            comparisons += 1
            return l != r
          case '<':
            comparisons += 1
            return (l as number | string) < (r as number | string)
          case '<=':
            comparisons += 1
            return (l as number | string) <= (r as number | string)
          case '>':
            comparisons += 1
            return (l as number | string) > (r as number | string)
          case '>=':
            comparisons += 1
            return (l as number | string) >= (r as number | string)
          case 'in':
            reads += 1
            return r !== null && typeof r === 'object' ? String(l) in (r as Record<string, unknown>) : false
          default:
            return undefined
        }
      }
      case 'ternary':
        return evalExpr(expr.test, env) ? evalExpr(expr.cons, env) : evalExpr(expr.alt, env)
      case 'assign': {
        const rhs = evalExpr(expr.right, env)
        return assignTarget(expr.left, expr.op, rhs, env)
      }
      case 'member': {
        const obj = evalExpr(expr.object, env)
        const prop = expr.computed
          ? evalExpr(expr.property, env)
          : (expr.property as { type: 'lit'; value: string }).value
        const key = typeof prop === 'number' ? prop : String(prop)
        return getMember(obj, key, expr.line, expr.computed).value
      }
      case 'new':
      case 'call': {
        const callee = evalExpr(expr.callee, env)
        if (typeof callee !== 'function') {
          throw new InterpreterError('Target is not callable.', expr.line)
        }
        const args = expr.args.map((a) => evalExpr(a, env))
        return (callee as (...callArgs: unknown[]) => unknown)(...args)
      }
    }
  }

  let returnValue: unknown = undefined

  try {
    // Hoist top-level function declarations first
    for (const stmt of ast) {
      if (stmt.type === 'fn') {
        detectedFunctions.push(stmt.name)
        rootEnv.vars.set(stmt.name, makeUserFn(stmt.params, stmt.body, rootEnv))
        rootEnv.visualizedVars.add(stmt.name)
      }
    }
    for (const stmt of ast) {
      if (stmt.type !== 'fn') {
        evalStmt(stmt, rootEnv)
      }
    }

    if (options.injectedCall) {
      const fn = rootEnv.vars.get(options.injectedCall.fnName)
      if (typeof fn === 'function') {
        returnValue = (fn as (...callArgs: unknown[]) => unknown)(...options.injectedCall.args)
        if (returnValue !== undefined && logs.length === 0) {
          const formatted = formatLogArg(returnValue)
          logs.push(`return ${formatted}`)
          recorder.record(activeLine, `${options.injectedCall.fnName}(...) -> ${formatted}`)
        }
      }
    }

    // If only plain arrays/objects were declared without explicit steps, capture final snapshot
    if (steps.length === 0 && !options.suppressStepRecording) {
      const snaps = recorder.snapshots()
      if (snaps.length > 0 || logs.length > 0) {
        steps.push({
          index: 0,
          line: activeLine,
          label: 'Initial state',
          structures: snaps,
          logs: [...logs],
        })
      }
    }

    const metrics: ExecutionMetrics = {
      ops: opCount,
      comparisons,
      reads,
      writes,
      allocations,
      maxAuxItems,
      maxCallDepth,
      durationMs: Math.max(0.01, Number((performance.now() - startedAt).toFixed(2))),
      maxLoopDepth,
      detectedFunctions,
      returnValue,
    }

    return { steps, logs, error: null, metrics }
  } catch (err) {
    const e =
      err instanceof InterpreterError
        ? err
        : new InterpreterError(err instanceof Error ? err.message : 'Runtime error.', activeLine)
    const metrics: ExecutionMetrics = {
      ops: opCount,
      comparisons,
      reads,
      writes,
      allocations,
      maxAuxItems,
      maxCallDepth,
      durationMs: Math.max(0.01, Number((performance.now() - startedAt).toFixed(2))),
      maxLoopDepth,
      detectedFunctions,
      returnValue,
    }
    return {
      steps,
      logs,
      error: { message: e.message, line: e.line },
      metrics,
    }
  }
}
