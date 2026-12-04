const $ = selector => document.querySelector(selector);
const state = {
  apiBase: "",
  token: "",
  principal: null,
  sessionId: createId(),
  messages: [],
  pendingFiles: [],
  busy: false,
  controller: null
};

function createId() {
  return globalThis.crypto?.randomUUID?.() || "om-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
}
function normalizeBase(value) {
  const raw = String(value || "").trim().replace(/\/+$/, "");
  if (!raw) return "";
  const url = new URL(raw);
  if (!["https:", "http:"].includes(url.protocol)) throw new Error("API URL phải dùng HTTPS (hoặc HTTP trên localhost).");
  if (url.protocol === "http:" && !["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("API từ xa phải dùng HTTPS.");
  return url.origin + url.pathname.replace(/\/+$/, "");
}
function endpoint(path) { return state.apiBase + path; }
function headers(extra = {}) {
  const result = {...extra};
  if (state.token) result.Authorization = "Bearer " + state.token;
  return result;
}
async function request(path, options = {}) {
  const response = await fetch(endpoint(path), {
    ...options,
    headers: headers(options.headers || {}),
    credentials: "include",
    mode: "cors"
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.code || "HTTP_" + response.status);
    error.status = response.status;
    error.code = payload.code || "HTTP_" + response.status;
    throw error;
  }
  return payload;
}
function setConnection(status, detail = "") {
  const online = status === "online";
  ["#sidebar-status-dot", "#top-status-dot"].forEach(selector => {
    const dot = $(selector);
    dot?.classList.toggle("online", online);
    dot?.classList.toggle("warning", status === "degraded");
  });
  $("#sidebar-status").textContent = online ? "Đã kết nối" : status === "degraded" ? "Kết nối hạn chế" : "Chưa kết nối";
  $("#sidebar-model").textContent = detail || (online ? "API đã xác thực" : "Cần cấu hình API");
  $("#top-status").textContent = online ? "Connected" : status === "degraded" ? "Degraded" : "Offline";
}
function showFeedback(message, error = false) {
  const el = $("#settings-feedback");
  el.textContent = message;
  el.style.color = error ? "#ff9298" : "#aab5ff";
}
function openSettings() {
  $("#api-url").value = state.apiBase;
  $("#api-token").value = "";
  showFeedback("");
  $("#settings-dialog").showModal();
}
function renderMessages() {
  const list = $("#message-list");
  list.replaceChildren();
  for (const item of state.messages) {
    const article = document.createElement("article");
    article.className = "message " + (item.role === "user" ? "user" : "assistant") + (item.error ? " message-error" : "");
    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = item.role === "user" ? "Bạn" : "O";
    const content = document.createElement("div");
    content.className = "message-content";
    const role = document.createElement("div");
    role.className = "message-role";
    role.textContent = item.role === "user" ? "Bạn" : "OpenMind";
    const text = document.createElement("div");
    text.className = "message-text";
    text.textContent = item.content;
    content.append(role, text);
    if (item.meta) {
      const meta = document.createElement("div");
      meta.className = "message-meta";
      meta.textContent = item.meta;
      content.append(meta);
    }
    article.append(avatar, content);
    list.append(article);
  }
  $("#welcome").hidden = state.messages.length > 0;
  $("#session-label").textContent = state.messages.length ? "Đang trong cuộc trò chuyện" : "Phiên làm việc mới";
  $("#conversation").scrollTop = $("#conversation").scrollHeight;
}
function setBusy(value) {
  state.busy = value;
  $("#send-button").hidden = value;
  $("#stop-button").hidden = !value;
  $("#typing-row").hidden = !value;
  $("#message-input").disabled = value;
  $("#attach-file").disabled = value;
}
function addMessage(role, content, extra = {}) {
  state.messages.push({role, content, ...extra});
  renderMessages();
}
function mapFileType(file) {
  const type = (file.type || "").toLowerCase().split(";")[0];
  if (["image/png", "image/jpeg", "image/webp", "image/gif"].includes(type)) return "image";
  if (["audio/mpeg", "audio/wav", "audio/x-wav", "audio/ogg", "audio/webm", "audio/mp4"].includes(type)) return "audio";
  if (["text/plain", "text/markdown", "text/csv", "application/json"].includes(type)) return "document";
  const extension = file.name.split(".").pop().toLowerCase();
  if (["txt", "md", "csv", "json", "m4a"].includes(extension)) return "document";
  throw new Error("Định dạng chưa được hỗ trợ: " + file.name);
}
function renderAttachments() {
  const list = $("#attachment-list");
  list.replaceChildren();
  state.pendingFiles.forEach((file, index) => {
    const chip = document.createElement("span");
    chip.className = "attachment-chip";
    const name = document.createElement("span");
    name.textContent = file.name;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Bỏ tệp " + file.name);
    remove.addEventListener("click", () => {
      state.pendingFiles.splice(index, 1);
      renderAttachments();
    });
    chip.append(name, remove);
    list.append(chip);
  });
}
async function uploadFile(file) {
  const mediaType = mapFileType(file);
  if (file.size > 20 * 1024 * 1024) throw new Error("Tệp vượt giới hạn 20 MB: " + file.name);
  const response = await request("/v1/assets?mediaType=" + encodeURIComponent(mediaType), {
    method: "POST",
    headers: {
      "content-type": file.type || (mediaType === "document" ? "text/plain" : "application/octet-stream"),
      "x-file-name": file.name
    },
    body: file,
    signal: state.controller.signal
  });
  if (!response.asset || response.asset.type !== "asset_ref") throw new Error("Máy chủ không trả về asset reference hợp lệ.");
  return response.asset;
}
function extractAnswer(payload) {
  const candidates = [
    payload?.message,
    payload?.output?.message,
    payload?.output?.answer,
    payload?.output?.text,
    payload?.answer,
    payload?.result?.message
  ];
  return candidates.find(value => typeof value === "string" && value.trim()) || "";
}
function explainError(error) {
  const known = {
    GENERATIVE_CONVERSATION_UNAVAILABLE: "Model provider hoặc hội thoại chưa được cấu hình trên máy chủ.",
    AUDIT_UNAVAILABLE: "Dịch vụ audit bắt buộc hiện chưa sẵn sàng.",
    AUTHENTICATION_REQUIRED: "Phiên đăng nhập chưa được xác thực.",
    AUTHENTICATION_FAILED: "Xác thực thất bại. Kiểm tra phiên hoặc token.",
    PLATFORM_MODALITY_ADAPTER_REQUIRED: "Máy chủ chưa có adapter xử lý loại tệp này.",
    MEDIA_ASSET_STORAGE_UNAVAILABLE: "Lưu trữ tệp chưa được bật trên máy chủ.",
    RATE_LIMITED: "Bạn đang gửi yêu cầu quá nhanh. Hãy thử lại sau.",
    REQUEST_TOO_LARGE: "Yêu cầu vượt giới hạn kích thước."
  };
  return known[error.code] || error.message || "Không thể gửi yêu cầu tới OpenMind.";
}
async function connect() {
  if (!state.apiBase) {
    setConnection("offline");
    showFeedback("Nhập API base URL để kết nối.", true);
    return false;
  }
  setConnection("degraded", "Đang xác thực...");
  try {
    const session = await request("/v1/session", {method: "GET"});
    if (!session.ok || !session.principal?.id || !["user", "service"].includes(session.principal.type)) {
      throw new Error("API không trả về principal hợp lệ.");
    }
    state.principal = session.principal;
    let detail = "Đã xác thực · " + session.principal.type;
    try {
      const ready = await request("/health/ready", {method: "GET"});
      detail = ready.ok ? "Runtime sẵn sàng" : "API đã xác thực";
    } catch {
      detail = "Đã xác thực · readiness chưa xác minh";
    }
    setConnection("online", detail);
    showFeedback("Kết nối và xác thực thành công.");
    return true;
  } catch (error) {
    state.principal = null;
    setConnection("offline");
    showFeedback(explainError(error), true);
    return false;
  }
}
async function sendMessage(rawText) {
  const message = rawText.trim();
  if ((!message && !state.pendingFiles.length) || state.busy) return;
  if (!state.apiBase || !state.principal) {
    openSettings();
    showFeedback("Cần kết nối và xác thực API trước khi gửi.", true);
    return;
  }
  const files = [...state.pendingFiles];
  state.pendingFiles = [];
  renderAttachments();
  addMessage("user", message + (files.length ? "\n" + files.map(file => "Tệp: " + file.name).join("\n") : ""));
  $("#message-input").value = "";
  resizeComposer();
  state.controller = new AbortController();
  setBusy(true);
  try {
    const parts = [];
    if (message) parts.push({type: "text", text: message});
    for (const file of files) {
      const asset = await uploadFile(file);
      parts.push(asset);
    }
    const envelope = {
      schemaVersion: "1.0",
      requestId: createId(),
      source: "web",
      createdAt: new Date().toISOString(),
      actor: {type: state.principal.type, id: state.principal.id},
      session: {sessionId: state.sessionId},
      task: {mode: "sync", description: message.slice(0, 240) || "Phân tích tệp đính kèm", intent: "generative.reply"},
      input: {parts},
      output: {locale: "auto", format: "text"}
    };
    const payload = await request("/v1/requests", {
      method: "POST",
      headers: {"content-type": "application/json"},
      body: JSON.stringify(envelope),
      signal: state.controller.signal
    });
    const answer = extractAnswer(payload);
    if (!payload.ok || !answer) throw new Error(payload.code || "EMPTY_MODEL_RESPONSE");
    const meta = [payload.model, payload.providerId, payload.bot?.name].filter(Boolean).join(" · ");
    addMessage("assistant", answer, {meta});
    setConnection("online", "Runtime đã phản hồi");
  } catch (error) {
    if (error.name === "AbortError") {
      addMessage("assistant", "Yêu cầu đã được dừng.", {meta: "Đã hủy"});
    } else {
      addMessage("assistant", explainError(error), {error: true, meta: error.code || "REQUEST_FAILED"});
      if (error.status === 401 || error.status === 403) {
        state.principal = null;
        setConnection("offline");
      }
    }
  } finally {
    state.controller = null;
    setBusy(false);
    $("#message-input").focus();
  }
}
function resizeComposer() {
  const input = $("#message-input");
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 180) + "px";
}
function newChat() {
  if (state.busy) state.controller?.abort();
  state.sessionId = createId();
  state.messages = [];
  state.pendingFiles = [];
  renderAttachments();
  renderMessages();
  $("#message-input").value = "";
  resizeComposer();
}
function setup() {
  try { state.apiBase = normalizeBase(localStorage.getItem("openmind-api-base") || ""); } catch {}
  $("#open-settings").addEventListener("click", openSettings);
  $("#open-settings-side").addEventListener("click", openSettings);
  $("#new-chat").addEventListener("click", newChat);
  $("#composer").addEventListener("submit", event => {
    event.preventDefault();
    sendMessage($("#message-input").value);
  });
  $("#message-input").addEventListener("input", resizeComposer);
  $("#message-input").addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      $("#composer").requestSubmit();
    }
  });
  $("#attach-file").addEventListener("click", () => $("#file-input").click());
  $("#file-input").addEventListener("change", event => {
    const selected = [...event.target.files || []];
    for (const file of selected) {
      try { mapFileType(file); state.pendingFiles.push(file); }
      catch (error) { addMessage("assistant", error.message, {error: true}); }
    }
    event.target.value = "";
    renderAttachments();
  });
  document.querySelectorAll("[data-prompt]").forEach(button => button.addEventListener("click", () => {
    $("#message-input").value = button.dataset.prompt;
    resizeComposer();
    $("#message-input").focus();
  }));
  $("#save-settings").addEventListener("click", async () => {
    try {
      state.apiBase = normalizeBase($("#api-url").value);
      if (!state.apiBase) throw new Error("API base URL không được để trống.");
      state.token = $("#api-token").value.trim();
      try { localStorage.setItem("openmind-api-base", state.apiBase); } catch {}
      $("#api-token").value = "";
      await connect();
    } catch (error) { showFeedback(error.message, true); }
  });
  $("#disconnect-api").addEventListener("click", () => {
    state.apiBase = "";
    state.token = "";
    state.principal = null;
    try { localStorage.removeItem("openmind-api-base"); } catch {}
    setConnection("offline");
    showFeedback("Đã ngắt kết nối.");
  });
  $("#stop-button").addEventListener("click", () => state.controller?.abort());
  const sidebar = $("#sidebar");
  const scrim = $("#sidebar-scrim");
  $("#mobile-menu").addEventListener("click", () => {
    sidebar.classList.add("is-open");
    scrim.hidden = false;
  });
  scrim.addEventListener("click", () => {
    sidebar.classList.remove("is-open");
    scrim.hidden = true;
  });
  if (state.apiBase) connect();
  else setConnection("offline");
}
setup();
