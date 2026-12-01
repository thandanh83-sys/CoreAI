const SECTION_RE = /^\s*\[([^\]]+)\]\s*$/;

function parseSections(profileText) {
  if (typeof profileText !== "string") {
    throw new TypeError("profileText must be a string");
  }

  const sections = Object.create(null);
  let current = "PREAMBLE";
  sections[current] = [];

  for (const rawLine of profileText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const header = line.match(SECTION_RE);
    if (header) {
      current = header[1].trim().toUpperCase();
      if (!sections[current]) sections[current] = [];
      continue;
    }

    sections[current].push(line);
  }

  return sections;
}

function finding(code, severity, title, detail, recommendation) {
  return { code, severity, title, detail, recommendation };
}

export function inspectNetworkProfile(profileText) {
  const sections = parseSections(profileText);
  const allLines = Object.entries(sections).flatMap(([section, lines]) =>
    lines.map((line) => ({ section, line }))
  );
  const ruleLines = sections.RULE || [];
  const normalizedRules = ruleLines.map((line) => line.toLowerCase());
  const duplicateRules = [];
  const seen = new Set();

  for (const rule of normalizedRules) {
    if (seen.has(rule)) duplicateRules.push(rule);
    else seen.add(rule);
  }

  const actions = ruleLines.map((line) => {
    const parts = line.split(",").map((part) => part.trim());
    return { line, directive: (parts[0] || "").toUpperCase(), action: (parts[parts.length - 1] || "").toUpperCase() };
  });
  const rejectCount = actions.filter((item) => item.action === "REJECT").length;
  const directCount = actions.filter((item) => item.action === "DIRECT").length;
  const findings = [];
  const add = (...args) => findings.push(finding(...args));

  const allText = allLines.map((item) => item.line).join("\n");

  if (/skip-server-cert-verify\s*=\s*true/i.test(allText)) {
    add(
      "TLS_CERTIFICATE_CHECK_DISABLED",
      "CRITICAL",
      "TLS certificate verification is disabled",
      "The profile asks the proxy client to skip server-certificate verification.",
      "Remove the bypass and retain normal certificate validation."
    );
  }

  if (sections.MITM && (sections.MITM.length > 0)) {
    add(
      "HTTPS_MITM_CONFIGURED",
      "HIGH",
      "HTTPS interception is configured",
      "The profile contains a MITM section. Interception changes how HTTPS traffic is inspected and may break certificate-pinned applications.",
      "Keep HTTPS interception disabled unless there is a narrow, documented, authorized need and a trusted certificate setup."
    );
  }

  const remoteScripts = allLines.filter((item) => /script-path\s*=\s*https?:\/\//i.test(item.line));
  if (remoteScripts.length > 0) {
    add(
      "REMOTE_SCRIPT_REFERENCE",
      "HIGH",
      "Remote scripts are referenced",
      remoteScripts.length + " rule(s) point to scripts hosted remotely. Their code and future updates are outside this profile.",
      "Review and pin trusted script source/version, or remove scripts that are not essential. Never execute unreviewed script content."
    );
  }

  if (/api\.revenuecat\.com/i.test(allText) && /(receipts|subscribers)/i.test(allText)) {
    add(
      "SUBSCRIPTION_ENDPOINT_INTERCEPTION",
      "HIGH",
      "Subscription receipt or subscriber endpoints are targeted",
      "The profile references purchase/subscriber API paths. This is not required for ordinary ad or tracker blocking.",
      "Remove subscription endpoint manipulation and keep the profile limited to privacy and routing rules."
    );
  }

  if (/YOUR_USERNAME|YOUR_REPO|TODO_SCRIPT_URL/i.test(allText)) {
    add(
      "UNRESOLVED_SCRIPT_PLACEHOLDER",
      "MEDIUM",
      "A script URL contains an unresolved placeholder",
      "At least one script reference still contains a template username or repository.",
      "Replace it only with a reviewed, reachable source, or remove the script reference."
    );
  }

  if (actions.some((item) => item.directive === "FINAL" && item.action === "DIRECT")) {
    add(
      "FINAL_DIRECT_POLICY",
      "MEDIUM",
      "Unmatched traffic is sent directly",
      "FINAL,DIRECT means requests that match no earlier rule bypass configured proxy routes.",
      "Confirm this is intentional. Use a proxy final policy if unmatched traffic is expected to use a proxy."
    );
  }

  if (actions.some((item) => item.directive === "DOMAIN-SUFFIX" && /^vn$/i.test(item.line.split(",")[1]?.trim() || "") && item.action === "DIRECT")) {
    add(
      "BROAD_VN_DIRECT_RULE",
      "LOW",
      "All .vn domains are routed directly",
      "The top-level .vn suffix rule can match a wide range of unrelated domains.",
      "Keep it only if broad direct routing for every .vn domain is intended; otherwise use a smaller allowlist."
    );
  }

  if (duplicateRules.length > 0) {
    add(
      "DUPLICATE_RULES",
      "LOW",
      "Duplicate rules were found",
      duplicateRules.length + " duplicate rule line(s) occur in the Rule section.",
      "Remove exact duplicates to make the profile easier to maintain."
    );
  }

  const dnsLine = allLines.find((item) => /^dns-server\s*=/i.test(item.line));
  if (dnsLine) {
    add(
      "DNS_RESOLVER_CONFIGURED",
      "INFO",
      "Explicit DNS resolvers are configured",
      "The profile specifies DNS resolvers. The selected resolver can receive DNS queries from this device.",
      "Choose a resolver you trust and check whether the client supports encrypted DNS if that is required."
    );
  }

  const severities = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];
  const severityCounts = Object.fromEntries(severities.map((severity) => [
    severity,
    findings.filter((item) => item.severity === severity).length
  ]));

  return {
    agent: "network-policy",
    analysis_type: "static_profile_review",
    read_only: true,
    summary: {
      section_count: Object.keys(sections).filter((key) => key !== "PREAMBLE").length,
      sections: Object.keys(sections).filter((key) => key !== "PREAMBLE"),
      rule_count: ruleLines.length,
      reject_rule_count: rejectCount,
      direct_rule_count: directCount,
      duplicate_rule_count: duplicateRules.length,
      finding_count: findings.length,
      severity_counts: severityCounts
    },
    findings,
    limitations: [
      "Static review only; no proxy client parser or live traffic test was run.",
      "Domain rules do not guarantee removal of in-stream advertisements.",
      "A rule match is not proof that a domain is malicious or safe."
    ]
  };
}

export function explainNetworkRule(ruleText) {
  if (typeof ruleText !== "string" || !ruleText.trim()) {
    throw new TypeError("ruleText must be a non-empty string");
  }

  const rule = ruleText.trim();
  const parts = rule.split(",").map((part) => part.trim());
  const directive = (parts[0] || "").toUpperCase();
  const action = (parts[parts.length - 1] || "").toUpperCase();

  if (directive === "FINAL") {
    return {
      rule,
      type: "final-policy",
      action,
      explanation: action === "DIRECT"
        ? "Traffic that did not match earlier rules is sent directly."
        : "This is the fallback action for traffic that did not match earlier rules."
    };
  }

  if (directive === "DOMAIN-SUFFIX" && parts.length >= 3) {
    return {
      rule,
      type: "domain-suffix",
      domain: parts[1],
      action,
      explanation: "Matches the specified domain and its subdomains, then applies the configured action."
    };
  }

  if (directive === "DOMAIN" && parts.length >= 3) {
    return {
      rule,
      type: "domain",
      domain: parts[1],
      action,
      explanation: "Matches the specified domain according to the proxy client's rule semantics."
    };
  }

  return {
    rule,
    type: "unclassified",
    action,
    explanation: "The agent does not have enough format information to interpret this rule reliably."
  };
}

export const NetworkPolicyAgent = {
  async inspectProfile(input = {}) {
    const content = typeof input === "string" ? input : input.content;
    const report = inspectNetworkProfile(content);
    return {
      answer: "Đã kiểm tra tĩnh cấu hình mạng và tạo báo cáo các điểm cần chú ý.",
      detail: "Agent chỉ đọc và phân tích văn bản cấu hình; không kết nối mạng, không chạy script và không áp dụng cấu hình.",
      source: "network-policy-agent",
      meta: report
    };
  },

  async explainRule(input = {}) {
    const rule = typeof input === "string" ? input : input.rule;
    return {
      answer: explainNetworkRule(rule).explanation,
      detail: "Giải thích dựa trên cú pháp rule nhìn thấy; cần kiểm tra tài liệu đúng phiên bản proxy client.",
      source: "network-policy-agent",
      meta: explainNetworkRule(rule)
    };
  }
};

NetworkPolicyAgent.agentInfo = {
  id:"agent:network-policy",
  key: "network-policy",
  name: "Network Policy Agent",
  description: "Read-only assistant for reviewing proxy, DNS, ad-block and privacy policy profiles.",
  capabilities: {
    "inspect-network-profile": "inspectProfile",
    "explain-network-rule": "explainRule"
  },
  canRead: ["network_profile_text", "individual_rule_text"],
  canDelegate: [],
  intentPatterns: {
    "inspect-network-profile": [
      "inspect network profile",
      "review proxy config",
      "check dns rules",
      "phân tích cấu hình mạng",
      "kiểm tra cấu hình proxy",
      "kiểm tra adblock",
      "đánh giá privacy rules"
    ],
    "explain-network-rule": [
      "explain network rule",
      "what does this rule mean",
      "giải thích rule",
      "giải thích quy tắc mạng"
    ]
  },
  safety: {
    readOnly: true,
    executesScripts: false,
    makesNetworkRequests: false,
    modifiesDeviceConfiguration: false,
    subscriptionEndpointManipulation: false,
    disablesTlsVerification: false,
    treatsProfileTextAsUntrustedData: true
  }
};
