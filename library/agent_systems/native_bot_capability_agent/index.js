const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const asText = (value, field, max = 20000) => {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new TypeError(field + " must be a non-empty string of at most " + max + " characters");
  }
  return value.trim();
};
const finite = (value, field) => {
  if (!Number.isFinite(value)) throw new TypeError(field + " must be a finite number");
  return value;
};
const boundedArray = (value, field, max = 100) => {
  if (!Array.isArray(value) || value.length > max) throw new TypeError(field + " must be an array with at most " + max + " items");
  return value;
};

function solveExpression(expression) {
  const source = asText(expression, "expression", 300);
  const tokens = [];
  let remaining = source;
  while (remaining.trim()) {
    const match = remaining.match(/^\s*(\d+(?:\.\d+)?|[()+\-*\/^])/);
    if (!match) throw new TypeError("Expression contains unsupported characters");
    tokens.push(match[1]);
    remaining = remaining.slice(match[0].length);
  }
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];
  function primary() {
    const token = take();
    if (token === "(") {
      const value = sum();
      if (take() !== ")") throw new TypeError("Missing closing parenthesis");
      return value;
    }
    if (!token || !/^\d+(?:\.\d+)?$/.test(token)) throw new TypeError("Expected a number or parenthesized expression");
    return Number(token);
  }
  function power() {
    const left = primary();
    return peek() === "^" ? (take(), Math.pow(left, unary())) : left;
  }
  function unary() {
    if (peek() === "+") { take(); return unary(); }
    if (peek() === "-") { take(); return -unary(); }
    return power();
  }
  function product() {
    let value = unary();
    while (peek() === "*" || peek() === "/") {
      const op = take(), right = unary();
      if (op === "/" && right === 0) throw new RangeError("Division by zero");
      value = op === "*" ? value * right : value / right;
    }
    return value;
  }
  function sum() {
    let value = product();
    while (peek() === "+" || peek() === "-") {
      const op = take(), right = product();
      value = op === "+" ? value + right : value - right;
    }
    return value;
  }
  const result = sum();
  if (index !== tokens.length || !Number.isFinite(result)) throw new TypeError("Expression is invalid or outside the finite numeric range");
  return { expression: source, result };
}

function normalizeTasks(tasks) {
  const items = boundedArray(tasks, "tasks", 100);
  if (items.length === 0) throw new TypeError("tasks must contain at least one task");
  const byId = new Map();
  for (const [index, item] of items.entries()) {
    if (!isRecord(item)) throw new TypeError("tasks[" + index + "] must be an object");
    const id = asText(item.id, "tasks[" + index + "].id", 100);
    if (byId.has(id)) throw new TypeError("Duplicate task id: " + id);
    const botId = item.botId === undefined || item.botId === null ? null : asText(item.botId, "tasks[" + index + "].botId", 100);
    const input = item.input === undefined ? null : item.input;
    if (input !== null && !(typeof input === "string" && input.trim()) && !isRecord(input)) {
      throw new TypeError("tasks[" + index + "].input must be a non-empty string or object");
    }
    byId.set(id, {
      id, title: asText(item.title || id, "tasks[" + index + "].title", 300),
      dependsOn: boundedArray(item.dependsOn || [], "tasks[" + index + "].dependsOn", 100),
      botId, input
    });
  }
  for (const task of byId.values()) {
    for (const dependency of task.dependsOn) {
      if (typeof dependency !== "string" || !byId.has(dependency)) throw new TypeError("Task " + task.id + " references unknown dependency " + dependency);
      if (dependency === task.id) throw new TypeError("Task " + task.id + " cannot depend on itself");
    }
  }
  return byId;
}

function orderTasks(tasks) {
  const byId = normalizeTasks(tasks);
  const visiting = new Set(), visited = new Set(), ordered = [];
  function visit(id) {
    if (visiting.has(id)) throw new TypeError("Task dependency cycle detected at " + id);
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dependency of byId.get(id).dependsOn) visit(dependency);
    visiting.delete(id);
    visited.add(id);
    ordered.push(byId.get(id));
  }
  for (const id of byId.keys()) visit(id);
  return ordered;
}

export const NativeBotCapabilityAgent = {
  agentInfo: {
    id:"agent:native-bot-capabilities",
    key: "native-bot-capabilities",
    name: "OpenMind Native Bot Capability Agent",
    description: "Deterministic, bounded local task capabilities shared by OpenMind bots; no external network, model inference, file writes, shell execution, speech recognition or visual perception.",
    capabilities: {
      "structure-research-sources": "structureResearchSources",
      "solve-arithmetic-expression": "solveArithmeticExpression",
      "check-numeric-answer": "checkNumericAnswer",
      "review-code-snippet": "reviewCodeSnippet",
      "analyze-text-document": "analyzeTextDocument",
      "compare-text-documents": "compareTextDocuments",
      "build-content-outline": "buildContentOutline",
      "normalize-transcript": "normalizeTranscript",
      "validate-modality-envelope": "validateModalityEnvelope",
      "validate-project-task-graph": "validateProjectTaskGraph",
      "simulate-constant-acceleration": "simulateConstantAcceleration"
    },
    canRead: ["caller-provided-text", "caller-provided-source-metadata", "caller-provided-task-graph", "caller-provided-simulation-state"],
    canDelegate: [],
    intentPatterns: {
      "structure-research-sources": ["structure research sources", "organize supplied sources", "kiem tra nguon da cung cap"],
      "solve-arithmetic-expression": ["solve arithmetic expression", "calculate arithmetic expression", "tinh bieu thuc so hoc"],
      "check-numeric-answer": ["check numeric answer", "verify arithmetic result", "kiem tra ket qua tinh"],
      "review-code-snippet": ["review code snippet", "static code review", "phan tich doan code"],
      "analyze-text-document": ["analyze text document", "analyze extracted document text", "phan tich van ban"],
      "compare-text-documents": ["compare text documents", "compare two text versions", "so sanh hai van ban"],
      "build-content-outline": ["build content outline", "create article outline", "lap dan y noi dung"],
      "normalize-transcript": ["normalize transcript", "clean speech transcript", "chuan hoa ban ghi am"],
      "validate-modality-envelope": ["validate modality envelope", "check image metadata envelope", "kiem tra goi du lieu da phuong thuc"],
      "validate-project-task-graph": ["validate project task graph", "check task dependencies", "kiem tra ke hoach cong viec"],
      "simulate-constant-acceleration": ["simulate constant acceleration", "kinematics simulation", "mo phong chuyen dong gia toc khong doi"]
    }
  },

  structureResearchSources({ sources = [] } = {}) {
    const items = boundedArray(sources, "sources", 100);
    if (items.length === 0) throw new TypeError("sources must contain at least one source");
    const normalized = items.map((source, index) => {
      if (!isRecord(source)) throw new TypeError("sources[" + index + "] must be an object");
      const title = asText(source.title, "sources[" + index + "].title", 500);
      const reference = asText(source.url || source.path || source.reference, "sources[" + index + "].reference", 2000);
      return { title, reference, suppliedByCaller: true, contentProvided: typeof source.content === "string" && source.content.length > 0, verification: "NOT_INDEPENDENTLY_VERIFIED" };
    });
    return { ok: true, status: "completed", mode: "source-structuring-only", count: normalized.length, sources: normalized, limitations: ["No web lookup was performed.", "Caller-provided references have not been independently verified."] };
  },

  solveArithmeticExpression({ expression } = {}) {
    return { ok: true, status: "completed", mode: "bounded-arithmetic-parser", ...solveExpression(expression) };
  },

  checkNumericAnswer({ expression, expected, tolerance = 1e-9 } = {}) {
    const solved = solveExpression(expression);
    finite(expected, "expected");
    finite(tolerance, "tolerance");
    if (tolerance < 0 || tolerance > 1) throw new RangeError("tolerance must be between 0 and 1");
    const difference = Math.abs(solved.result - expected);
    return { ok: true, status: "completed", expression: solved.expression, calculated: solved.result, expected, absoluteDifference: difference, matches: difference <= tolerance, tolerance };
  },

  reviewCodeSnippet({ code, language = "unknown" } = {}) {
    const source = asText(code, "code", 50000);
    const lines = source.split(/\r?\n/);
    const findings = [];
    const checks = [
      ["TODO_MARKER", /\bTODO\b|\bFIXME\b/g, "Review unfinished implementation markers."],
      ["DEBUG_OUTPUT", /\bconsole\.(?:log|debug)\s*\(/g, "Check whether debug output should remain."],
      ["DYNAMIC_CODE", /\beval\s*\(|new\s+Function\s*\(/g, "Review dynamic code execution and input boundaries."],
      ["SECRET_LITERAL_CANDIDATE", /(?:api[_-]?key|secret|password|token)\s*[:=]\s*["'][^"']{8,}["']/gi, "Inspect possible hard-coded credentials; this heuristic may produce false positives."]
    ];
    for (const [codeName, pattern, recommendation] of checks) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(source)) !== null) {
        findings.push({ code: codeName, line: source.slice(0, match.index).split(/\r?\n/).length, excerpt: match[0].slice(0, 120), recommendation });
      }
    }
    return { ok: true, status: "completed", mode: "static-pattern-review-not-a-compiler", language: String(language).slice(0, 40), lineCount: lines.length, characterCount: source.length, findings, checksRun: checks.map(item => item[0]), limitations: ["No code was executed.", "No parser, type checker or test suite was run.", "Pattern findings are heuristic and are not a complete security audit."] };
  },

  analyzeTextDocument({ text, title = "Untitled document" } = {}) {
    const source = asText(text, "text", 200000);
    const headings = source.split(/\r?\n/).map((line, index) => ({ line: index + 1, text: line.trim(), level: (line.match(/^#{1,6}(?=\s)/) || [""])[0].length })).filter(item => item.level > 0);
    const paragraphs = source.split(/\r?\n\s*\r?\n/).map(part => part.trim()).filter(Boolean);
    const words = source.match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu) || [];
    return { ok: true, status: "completed", mode: "plain-text-structure-analysis", title: String(title).slice(0, 300), characterCount: source.length, wordCount: words.length, paragraphCount: paragraphs.length, headings, preview: paragraphs.slice(0, 3).map(part => part.slice(0, 500)), limitations: ["This method analyzes supplied plain text only.", "It does not parse PDF/DOCX files, perform OCR or establish page-level citations."] };
  },

  compareTextDocuments({ left, right } = {}) {
    const a = asText(left, "left", 200000), b = asText(right, "right", 200000);
    const leftLines = a.split(/\r?\n/), rightLines = b.split(/\r?\n/);
    const max = Math.max(leftLines.length, rightLines.length);
    const differences = [];
    for (let index = 0; index < max && differences.length < 500; index += 1) {
      if (leftLines[index] !== rightLines[index]) differences.push({ line: index + 1, left: leftLines[index] ?? null, right: rightLines[index] ?? null });
    }
    return { ok: true, status: "completed", mode: "line-by-line-text-comparison", equal: differences.length === 0 && leftLines.length === rightLines.length, leftLineCount: leftLines.length, rightLineCount: rightLines.length, differences, truncated: differences.length === 500 };
  },

  buildContentOutline({ brief, audience = "general", sections = 5 } = {}) {
    const goal = asText(brief, "brief", 4000);
    if (!Number.isInteger(sections) || sections < 2 || sections > 12) throw new RangeError("sections must be an integer from 2 to 12");
    const headings = ["Bối cảnh và vấn đề", "Khái niệm hoặc luận điểm chính", "Phân tích và dẫn chứng", "Ví dụ hoặc ứng dụng", "Kết luận và hướng tiếp theo", "Điểm cần kiểm chứng", "Góc nhìn bổ sung", "Câu hỏi thường gặp", "So sánh và đánh giá", "Khuyến nghị", "Tóm tắt", "Tài liệu tham khảo"];
    return { ok: true, status: "completed", mode: "deterministic-outline-scaffold", brief: goal, audience: String(audience).slice(0, 200), outline: headings.slice(0, sections).map((heading, index) => ({ order: index + 1, heading, purpose: "Triển khai nội dung liên quan đến mục tiêu: " + goal.slice(0, 240) })), limitations: ["This is a structural scaffold, not a researched or fully written article."] };
  },

  normalizeTranscript({ transcript } = {}) {
    const source = asText(transcript, "transcript", 50000);
    const normalized = source.replace(/\s+/g, " ").replace(/\s+([,.!?;:])/g, "$1").trim();
    return { ok: true, status: "completed", mode: "transcript-text-normalization-only", transcript: normalized, changed: normalized !== source, limitations: ["No audio was captured or recognized.", "No speaker identity or acoustic property was inferred."] };
  },

  validateModalityEnvelope({ modality, metadata } = {}) {
    const type = asText(modality, "modality", 20).toLowerCase();
    if (!["image", "video", "audio"].includes(type)) throw new TypeError("modality must be image, video or audio");
    if (!isRecord(metadata)) throw new TypeError("metadata must be an object supplied by the caller");
    const allFields = Object.keys(metadata);
    if (allFields.length === 0) throw new TypeError("metadata must contain at least one caller-supplied field");
    const fields = allFields.slice(0, 40);
    return { ok: true, status: "completed", mode: "metadata-envelope-validation-only", modality: type, metadataFields: fields, metadataFieldCount: allFields.length, contentPerceived: false, limitations: ["Metadata validation is not image, video or audio perception.", "A configured modality adapter is required to interpret media content."] };
  },

  validateProjectTaskGraph({ tasks = [] } = {}) {
    const ordered = orderTasks(tasks);
    return { ok: true, status: "completed", mode: "dependency-validated-task-graph", taskCount: ordered.length, executionOrder: ordered.map(item => item.id), tasks: ordered };
  },

  simulateConstantAcceleration({ initialPosition = 0, initialVelocity = 0, acceleration = 0, durationSeconds, steps = 20 } = {}) {
    finite(initialPosition, "initialPosition");
    finite(initialVelocity, "initialVelocity");
    finite(acceleration, "acceleration");
    finite(durationSeconds, "durationSeconds");
    if (durationSeconds < 0 || durationSeconds > 3600) throw new RangeError("durationSeconds must be between 0 and 3600");
    if (!Number.isInteger(steps) || steps < 1 || steps > 1000) throw new RangeError("steps must be an integer from 1 to 1000");
    const dt = durationSeconds / steps;
    const samples = Array.from({ length: steps + 1 }, (_, index) => {
      const time = index * dt;
      return { timeSeconds: time, position: initialPosition + initialVelocity * time + 0.5 * acceleration * time * time, velocity: initialVelocity + acceleration * time };
    });
    return { ok: true, status: "completed", mode: "offline-constant-acceleration-model", assumptions: ["One-dimensional motion.", "Constant acceleration.", "No actuator, sensor or physical device is connected."], samples, finalState: samples[samples.length - 1] };
  }
};

export default NativeBotCapabilityAgent;
