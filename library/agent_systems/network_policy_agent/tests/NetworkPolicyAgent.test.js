import test from "node:test";
import assert from "node:assert/strict";
import { inspectNetworkProfile, explainNetworkRule, NetworkPolicyAgent } from "../index.js";
import { AgentMap, AgentRegistry, dispatchDetectedIntent } from "../../registry.js";

test("inspects rule counts and reports duplicate and broad routing rules", () => {
  const sample = [
    "[General]",
    "dns-server = 1.1.1.1",
    "[Rule]",
    "DOMAIN-SUFFIX,ads.example,REJECT",
    "DOMAIN-SUFFIX,ads.example,REJECT",
    "DOMAIN-SUFFIX,vn,DIRECT",
    "FINAL,DIRECT"
  ].join("\n");
  const report = inspectNetworkProfile(sample);
  assert.equal(report.summary.rule_count, 4);
  assert.equal(report.summary.reject_rule_count, 2);
  assert.equal(report.summary.duplicate_rule_count, 1);
  assert.ok(report.findings.some((item) => item.code === "DUPLICATE_RULES"));
  assert.ok(report.findings.some((item) => item.code === "BROAD_VN_DIRECT_RULE"));
  assert.ok(report.findings.some((item) => item.code === "FINAL_DIRECT_POLICY"));
});

test("flags unsafe certificate, MITM, remote script and subscription interception directives", () => {
  const sample = [
    "[Script]",
    "revenuecat = pattern=https://api.revenuecat.com/v1/receipts, script-path=https://host/script.js",
    "youtube = script-path=https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_REPO/script.js",
    "[MITM]",
    "hostname = api.example.com",
    "skip-server-cert-verify = true"
  ].join("\n");
  const report = inspectNetworkProfile(sample);
  const codes = report.findings.map((item) => item.code);
  assert.ok(codes.includes("TLS_CERTIFICATE_CHECK_DISABLED"));
  assert.ok(codes.includes("HTTPS_MITM_CONFIGURED"));
  assert.ok(codes.includes("REMOTE_SCRIPT_REFERENCE"));
  assert.ok(codes.includes("SUBSCRIPTION_ENDPOINT_INTERCEPTION"));
  assert.ok(codes.includes("UNRESOLVED_SCRIPT_PLACEHOLDER"));
});

test("explains common domain and final rules", () => {
  assert.equal(explainNetworkRule("DOMAIN-SUFFIX,example.vn,DIRECT").domain, "example.vn");
  assert.equal(explainNetworkRule("FINAL,DIRECT").type, "final-policy");
  assert.equal(explainNetworkRule("DOMAIN-SUFFIX,example.vn,DIRECT").action, "DIRECT");
});

test("agent metadata matches the shared registry contract", () => {
  assert.equal(NetworkPolicyAgent.agentInfo.key, "network-policy");
  assert.ok(AgentRegistry.getAllAgentKeys().includes("network-policy"));
  assert.equal(AgentMap["network-policy"], NetworkPolicyAgent);
});

test("intent detection dispatches profile inspection through the registry", async () => {
  const dispatched = await dispatchDetectedIntent("Kiểm tra cấu hình proxy", {
    content: "[Rule]\nDOMAIN-SUFFIX,ads.example,REJECT"
  });
  assert.equal(dispatched.intent, "inspect-network-profile");
  assert.equal(dispatched.result.source, "network-policy-agent");
  assert.equal(dispatched.result.meta.read_only, true);
});
