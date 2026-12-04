const FUNCTIONS = Object.freeze({
  abs: {min: 1, max: 1, run: Math.abs},
  sqrt: {min: 1, max: 1, run: Math.sqrt},
  sin: {min: 1, max: 1, run: Math.sin},
  cos: {min: 1, max: 1, run: Math.cos},
  tan: {min: 1, max: 1, run: Math.tan},
  asin: {min: 1, max: 1, run: Math.asin},
  acos: {min: 1, max: 1, run: Math.acos},
  atan: {min: 1, max: 1, run: Math.atan},
  ln: {min: 1, max: 1, run: Math.log},
  log: {min: 1, max: 1, run: Math.log10},
  exp: {min: 1, max: 1, run: Math.exp},
  floor: {min: 1, max: 1, run: Math.floor},
  ceil: {min: 1, max: 1, run: Math.ceil},
  round: {min: 1, max: 1, run: Math.round},
  min: {min: 1, max: 16, run: Math.min},
  max: {min: 1, max: 16, run: Math.max}
});

function tokenize(source) {
  const tokens = [];
  let offset = 0;
  while (offset < source.length) {
    const rest = source.slice(offset);
    if (/^\s+$/u.test(rest)) break;
    const match = /^\s*(?:(\d+(?:\.\d*)?|\.\d+)([eE][+-]?\d+)?|([A-Za-z]+)|([()+\-*/^,]))/u.exec(rest);
    if (!match) throw new SyntaxError("Unsupported token at character " + offset);
    offset += match[0].length;
    if (match[1] !== undefined) {
      const value = Number(match[1] + (match[2] || ""));
      if (!Number.isFinite(value)) throw new RangeError("Numeric literal is not finite");
      tokens.push({type: "number", value});
    } else if (match[3] !== undefined) {
      tokens.push({type: "identifier", value: match[3].toLowerCase()});
    } else {
      tokens.push({type: "symbol", value: match[4]});
    }
    if (tokens.length > 256) throw new RangeError("Expression contains too many tokens");
  }
  return tokens;
}

export function calculateExpression(expression) {
  if (typeof expression !== "string" || !expression.trim() || expression.length > 512) {
    throw new TypeError("Expression must contain 1 to 512 characters");
  }
  const tokens = tokenize(expression);
  let cursor = 0;
  const peek = () => tokens[cursor];
  const take = () => tokens[cursor++];
  const expect = symbol => {
    const token = take();
    if (!token || token.value !== symbol) throw new SyntaxError("Expected '" + symbol + "'");
  };

  function parsePrimary() {
    const token = take();
    if (!token) throw new SyntaxError("Unexpected end of expression");
    if (token.type === "number") return token.value;
    if (token.value === "(") {
      const value = parseExpression(0);
      expect(")");
      return value;
    }
    if (token.type === "identifier") {
      if (token.value === "pi") return Math.PI;
      if (token.value === "e") return Math.E;
      const fn = FUNCTIONS[token.value];
      if (!fn) throw new SyntaxError("Unknown function or constant: " + token.value);
      expect("(");
      const args = [];
      if (peek()?.value !== ")") {
        while (true) {
          args.push(parseExpression(0));
          if (peek()?.value !== ",") break;
          take();
        }
      }
      expect(")");
      if (args.length < fn.min || args.length > fn.max) {
        throw new RangeError(token.value + " expects " + (fn.min === fn.max ? fn.min : fn.min + ".." + fn.max) + " arguments");
      }
      return fn.run(...args);
    }
    if (token.value === "+" || token.value === "-") {
      const value = parseExpression(3);
      return token.value === "-" ? -value : value;
    }
    throw new SyntaxError("Unexpected token: " + token.value);
  }

  function parseExpression(minPrecedence) {
    let left = parsePrimary();
    while (true) {
      const operator = peek()?.value;
      const precedence = operator === "+" || operator === "-" ? 1
        : operator === "*" || operator === "/" ? 2
        : operator === "^" ? 4 : -1;
      if (precedence < minPrecedence) break;
      take();
      const right = parseExpression(operator === "^" ? precedence : precedence + 1);
      if (operator === "+") left += right;
      else if (operator === "-") left -= right;
      else if (operator === "*") left *= right;
      else if (operator === "/") {
        if (right === 0) throw new RangeError("Division by zero");
        left /= right;
      } else left = left ** right;
      if (!Number.isFinite(left)) throw new RangeError("Calculation produced a non-finite result");
    }
    return left;
  }

  const value = parseExpression(0);
  if (cursor !== tokens.length) throw new SyntaxError("Unexpected token: " + tokens[cursor].value);
  if (!Number.isFinite(value)) throw new RangeError("Calculation produced a non-finite result");
  const normalized = Number(value.toPrecision(15));
  return Object.freeze({ok: true, expression: expression.trim(), value: normalized});
}

export default calculateExpression;
