const config = window.OPENMIND_CONFIG || {};
const $ = selector => document.querySelector(selector);
const elements = {
  messages: $("#messages"), welcome: $("#welcome"), scroll: $("#chat-scroll"),
  input: $("#message-input"), send: $("#send-button"), apiUrl: $("#api-url"),
  actorId: $("#actor-id"), dialog: $("#settings-dialog"), feedback: $("#settings-feedback"),
  status: $("#sidebar-status"), detail: $("#sidebar-detail"), dot: $("#sidebar-dot"),
  model: $("#model-label"), pulse: $(".pulse-dot"), sidebar: $("#sidebar"),
  scrim: $("#sidebar-scrim"), voice: $("#voice-button"), voiceLabel: $("#voice-label"), voiceStatus: $("#voice-status"), attach: $("#attach-button"), attachment: $("#attachment-input")
};
const SETTINGS_KEY = "openmind-assistant-settings";
const SESSION_KEY = "openmind-assistant-session";
const HISTORY_KEY = "openmind-assistant-history";
let busy = false;
let abortController = null;
let settings = loadSettings();
let sessionId = getSessionId();
let mediaRecorder = null;
let recordingStream = null;
let recordingChunks = [];

function loadSettings() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"); } catch {}
  return {
    apiBaseUrl: String(saved.apiBaseUrl ?? config.apiBaseUrl ?? "").trim().replace(/\/$/, ""),
    actorId: String(saved.actorId ?? config.actor?.id ?? "").trim()
  };
}
function getSessionId() {
  try {
    const current = sessionStorage.getItem(SESSION_KEY);
    if (current) return current;
    const next = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, next);
    return next;
  } catch { return crypto.randomUUID(); }
}
function saveSettings() {
  settings = {apiBaseUrl: elements.apiUrl.value.trim().replace(/\/$/, ""), actorId: elements.actorId.value.trim()};
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  elements.feedback.textContent = "Đã lưu cấu hình. Đang kiểm tra kết nối…";
  elements.feedback.classList.remove("error");
  checkHealth();
}
function endpoint(path) {
  const base = settings.apiBaseUrl || window.location.origin;
  return base + path;
}
function setConnection(ready, label, detail) {
  elements.status.textContent = label;
  elements.detail.textContent = detail;
  elements.dot.classList.toggle("ready", ready);
  elements.pulse.classList.toggle("ready", ready);
  elements.model.textContent = ready ? "Runtime sẵn sàng" : "OpenMind Runtime";
}
async function checkHealth() {
  if (!settings.apiBaseUrl && location.hostname.endsWith("github.io")) {
    setConnection(false, "Chưa kết nối", "Cần cấu hình API riêng");
    return false;
  }
  try {
    const response = await fetch(endpoint("/health/ready"), {method:"GET", credentials:"include", headers:{accept:"application/json"}});
    const data = await response.json().catch(() => ({}));
    const ready = response.ok && data.ok === true;
    setConnection(ready, ready ? "Đã kết nối" : "Máy chủ chưa sẵn sàng", ready ? "Runtime và host đã sẵn sàng" : "Kiểm tra model, audit và host adapter");
    if (elements.dialog.open) {
      elements.feedback.textContent = ready ? "Kết nối thành công." : "Máy chủ phản hồi nhưng chưa sẵn sàng.";
      elements.feedback.classList.toggle("error", !ready);
    }
    return ready;
  } catch {
    setConnection(false, "Chưa kết nối", "Không thể truy cập API");
    if (elements.dialog.open) {
      elements.feedback.textContent = "Không thể kết nối. Kiểm tra URL, máy chủ và CORS.";
      elements.feedback.classList.add("error");
    }
    return false;
  }
}
function showWelcome(show) {
  elements.welcome.hidden = !show;
}
function scrollToBottom() {
  requestAnimationFrame(() => { elements.scroll.scrollTop = elements.scroll.scrollHeight; });
}
function addMessage(role, text, {typing=false}={}) {
  showWelcome(false);
  const article = document.createElement("article");
  article.className = "message " + role;
  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "assistant" ? "OM" : "BẠN";
  const body = document.createElement("div");
  body.className = "message-body";
  const meta = document.createElement("div");
  meta.className = "message-meta";
  const name = document.createElement("span");
  name.textContent = role === "assistant" ? "OpenMind" : "Bạn";
  const time = document.createElement("time");
  time.textContent = new Intl.DateTimeFormat("vi-VN",{hour:"2-digit",minute:"2-digit"}).format(new Date());
  meta.append(name,time);
  const content = document.createElement("div");
  content.className = "message-content";
  if (typing) {
    content.innerHTML = '<span class="typing" aria-label="Đang suy nghĩ"><span></span><span></span><span></span></span>';
    article.dataset.typing = "true";
  } else {
    renderPlainText(content, text);
  }
  body.append(meta,content);
  article.append(avatar,body);
  elements.messages.append(article);
  scrollToBottom();
  return article;
}
function renderPlainText(container, text) {
  const blocks = String(text || "").replace(/\r/g,"").split(/\n{2,}/);
  for (const block of blocks) {
    const p = document.createElement("p");
    p.textContent = block;
    container.append(p);
  }
}
function attachAudioPlayer(article, asset) {
  if (!asset || asset.type !== "asset_ref" || asset.mediaType !== "audio" || typeof asset.assetId !== "string") return;
  const content = article.querySelector(".message-content");
  if (!content) return;
  const audio = document.createElement("audio");
  audio.controls = true;
  audio.preload = "none";
  audio.crossOrigin = "use-credentials";
  audio.src = endpoint("/v1/assets/" + encodeURIComponent(asset.assetId));
  audio.setAttribute("aria-label", "Phát câu trả lời bằng giọng nói");
  content.append(audio);
}
function extractAnswer(data) {
  const candidates = [
    data?.message, data?.output?.message, data?.output?.response?.message,
    data?.response?.message, data?.output?.response?.output?.answer,
    data?.output?.answer, data?.output?.response?.output?.text
  ];
  return candidates.find(value => typeof value === "string" && value.trim()) || "";
}
function persistHistory() {
  try {
    const snapshot = [...elements.messages.querySelectorAll(".message")].map(node => ({
      role: node.classList.contains("user") ? "user" : "assistant",
      text: node.querySelector(".message-content")?.innerText || ""
    })).filter(item => item.text);
    sessionStorage.setItem(HISTORY_KEY, JSON.stringify(snapshot));
  } catch {}
}
function restoreHistory() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(HISTORY_KEY) || "[]");
    for (const item of saved) if (item && ["user","assistant"].includes(item.role) && typeof item.text === "string") addMessage(item.role,item.text);
  } catch {}
  if (elements.messages.children.length) showWelcome(false);
}
function friendlyError(data, status) {
  const code = data?.code || "REQUEST_FAILED";
  const messages = {
    AUTHENTICATION_REQUIRED: "Máy chủ chưa xác thực phiên đăng nhập. Hãy đăng nhập tại host hoặc cấu hình cookie phiên.",
    AUTHENTICATION_FAILED: "Xác thực thất bại. Kiểm tra phiên đăng nhập.",
    ACTOR_MISMATCH: "ID người dùng trong cài đặt không khớp tài khoản đã xác thực.",
    GENERATIVE_CONVERSATION_UNAVAILABLE: "Runtime chưa có dịch vụ hội thoại hoặc model provider khả dụng.",
    AUDIT_UNAVAILABLE: "Dịch vụ audit chưa sẵn sàng; yêu cầu bị chặn an toàn.",
    AUDIO_SYNTHESIS_ADAPTER_REQUIRED: "Máy chủ chưa cấu hình Piper hoặc adapter tổng hợp giọng nói.",
    AUDIO_SYNTHESIS_FAILED: "Không thể tạo âm thanh từ câu trả lời.",
    MEDIA_ASSET_RETRIEVAL_UNAVAILABLE: "Máy chủ chưa cấu hình truy xuất âm thanh.",
    MEDIA_ASSET_INTEGRITY_FAILED: "Tệp âm thanh không vượt qua kiểm tra toàn vẹn.",
    INVALID_JSON: "Máy chủ không nhận được JSON hợp lệ.",
    REQUEST_TOO_LARGE: "Yêu cầu vượt giới hạn kích thước.",
    RATE_LIMITED: "Đã gửi quá nhiều yêu cầu. Hãy chờ một chút.",
    REQUEST_DISPATCH_FAILED: "Máy chủ không thể xử lý yêu cầu."
  };
  return messages[code] || ("Yêu cầu thất bại (" + status + " · " + code + "). Kiểm tra log phía máy chủ.");
}
async function sendMessage(rawText, inputParts = null, outputFormat = "text") {
  const message = String(rawText || "").trim();
  if (!message || busy) return;
  if (!settings.actorId) {
    elements.dialog.showModal();
    elements.feedback.textContent = "Nhập ID principal đã được máy chủ xác thực trước khi gửi.";
    elements.feedback.classList.add("error");
    return;
  }
  const requestSessionId = sessionId;
  busy = true;
  elements.send.disabled = true;
  if (elements.voice) elements.voice.disabled = true;
  if (elements.attach) elements.attach.disabled = true;
  elements.input.value = "";
  resizeInput();
  addMessage("user",message);
  const pending = addMessage("assistant","",{typing:true});
  abortController = new AbortController();
  const timeout = window.setTimeout(() => abortController?.abort(), 90000);
  const requestId = crypto.randomUUID();
  const payload = {
    schemaVersion:"1.0",
    requestId,
    idempotencyKey:requestId,
    source:"web",
    createdAt:new Date().toISOString(),
    deadlineAt:new Date(Date.now()+90000).toISOString(),
    actor:{type:"user",id:settings.actorId},
    session:{sessionId,conversationId:sessionId,appVersion:"assistant-web-v1"},
    task:{mode:"sync",description:message,intent:"generative.reply",priority:"normal"},
    input:{parts:inputParts || [{type:"text",text:message,language:"vi"}],language:"vi"},
    context:{locale:"vi-VN",timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,channel:"openmind-web-assistant"},
    output:{format:outputFormat,locale:"auto"}
  };
  try {
    const response = await fetch(endpoint("/v1/requests"),{
      method:"POST",credentials:"include",signal:abortController.signal,
      headers:{"content-type":"application/json","accept":"application/json"},
      body:JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    pending.remove();
    if (sessionId !== requestSessionId) return;
    if (!response.ok || data.ok === false) {
      addMessage("assistant",friendlyError(data,response.status));
    } else {
      const answer = extractAnswer(data);
      const assistantMessage = addMessage("assistant",answer || "Máy chủ đã nhận yêu cầu nhưng không trả về trường nội dung mà giao diện nhận diện được. Mã yêu cầu: "+requestId);
      if (outputFormat === "audio" && data.generatedAudio) attachAudioPlayer(assistantMessage, data.generatedAudio);
    }
  } catch (error) {
    pending.remove();
    if (sessionId === requestSessionId) addMessage("assistant",error?.name === "AbortError" ? "Yêu cầu đã hết thời gian chờ hoặc bị hủy." : "Không thể kết nối máy chủ. Kiểm tra API URL, CORS và trạng thái host.");
  } finally {
    window.clearTimeout(timeout);
    abortController = null;
    busy = false;
    if (elements.voice) elements.voice.disabled = false;
    if (elements.attach) elements.attach.disabled = false;
    elements.send.disabled = !elements.input.value.trim();
    persistHistory();
    elements.input.focus();
  }
}


async function uploadAttachment(file) {
  if (!file) return;
  if (!settings.actorId) {
    elements.dialog.showModal();
    elements.feedback.textContent = "Cấu hình API và phiên đăng nhập trước khi gửi tệp.";
    return;
  }
  const mediaType = file.type.startsWith("image/") ? "image" :
    ["text/plain","text/markdown","text/csv","application/json"].includes(file.type) ? "document" : null;
  if (!mediaType) {
    elements.voiceStatus.textContent = "Định dạng tệp chưa được hỗ trợ";
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    elements.voiceStatus.textContent = "Tệp vượt giới hạn 20 MB";
    return;
  }
  elements.voiceStatus.textContent = "Đang tải tệp lên…";
  try {
    const upload = await fetch(endpoint("/v1/assets?mediaType=" + mediaType), {
      method: "POST", credentials: "include",
      headers: {"content-type": file.type, "x-file-name": file.name, "accept": "application/json"},
      body: file
    });
    const stored = await upload.json().catch(() => ({}));
    if (!upload.ok || stored.ok !== true || !stored.asset) {
      elements.voiceStatus.textContent = friendlyError(stored, upload.status);
      return;
    }
    if (mediaType === "document" && stored.ingestion && stored.ingestion.ok !== true) {
      elements.voiceStatus.textContent = "Tệp đã tải lên nhưng chưa được lập chỉ mục: " + (stored.ingestion.code || "RAG_UNAVAILABLE");
    } else if (mediaType === "document" && stored.ingestion?.ok === true) {
      elements.voiceStatus.textContent = "Đã thêm tài liệu vào kho tri thức…";
    }
    const instruction = mediaType === "image"
      ? "Hãy phân tích hình ảnh người dùng gửi. Chỉ mô tả điều có thể quan sát và nêu rõ điểm không chắc chắn."
      : "Hãy đọc và phân tích tài liệu người dùng gửi. Trích dẫn tên tài liệu và các đoạn nội dung liên quan khi có thể.";
    await sendMessage("Phân tích tệp: " + file.name, [
      {type: "text", text: instruction, language: "vi"},
      stored.asset
    ], "audio");
    elements.voiceStatus.textContent = "Đã gửi tệp";
  } catch {
    elements.voiceStatus.textContent = "Không thể tải tệp lên máy chủ";
  } finally {
    elements.attachment.value = "";
  }
}

function preferredAudioMimeType() {
  if (!window.MediaRecorder) return "";
  return ["audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus","audio/ogg"]
    .find(type => MediaRecorder.isTypeSupported(type)) || "";
}
async function uploadVoiceRecording(blob, mimeType) {
  if (!blob || !blob.size) {
    elements.voiceStatus.textContent = "Không thu được âm thanh";
    return;
  }
  if (blob.size > 20 * 1024 * 1024) {
    elements.voiceStatus.textContent = "Bản ghi vượt giới hạn 20 MB";
    return;
  }
  elements.voiceStatus.textContent = "Đang gửi âm thanh…";
  try {
    const contentType = (mimeType || blob.type || "audio/webm").split(";")[0];
    const upload = await fetch(endpoint("/v1/assets?mediaType=audio"), {
      method: "POST", credentials: "include",
      headers: {"content-type": contentType, "x-file-name": "openmind-voice.webm", "accept": "application/json"},
      body: blob
    });
    const stored = await upload.json().catch(() => ({}));
    if (!upload.ok || stored.ok !== true || !stored.asset) {
      elements.voiceStatus.textContent = friendlyError(stored, upload.status);
      return;
    }
    elements.voiceStatus.textContent = "Đang xử lý giọng nói…";
    const instruction = "Hãy phiên âm chính xác nội dung bản ghi âm bằng ngôn ngữ người nói, sau đó trả lời yêu cầu trong bản ghi. Nếu không nghe rõ, hãy nêu rõ phần không chắc chắn.";
    await sendMessage("Tin nhắn thoại", [
      {type: "text", text: instruction, language: "vi"},
      stored.asset
    ]);
    elements.voiceStatus.textContent = "Đã gửi";
  } catch {
    elements.voiceStatus.textContent = "Không thể tải âm thanh lên máy chủ";
  }
}
async function toggleVoiceRecording() {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
    elements.voice?.setAttribute("aria-pressed", "false");
    elements.voiceLabel.textContent = "Nói với OpenMind";
    elements.voiceStatus.textContent = "Đang hoàn tất bản ghi…";
    return;
  }
  if (!settings.actorId) {
    elements.dialog.showModal();
    elements.feedback.textContent = "Cấu hình API và phiên đăng nhập trước khi ghi âm.";
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    elements.voiceStatus.textContent = "Trình duyệt không hỗ trợ ghi âm";
    return;
  }
  const mimeType = preferredAudioMimeType();
  if (!mimeType) {
    elements.voiceStatus.textContent = "Không có định dạng âm thanh được hỗ trợ";
    return;
  }
  try {
    recordingStream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}});
    recordingChunks = [];
    mediaRecorder = new MediaRecorder(recordingStream, {mimeType});
    mediaRecorder.addEventListener("dataavailable", event => {
      if (event.data?.size) recordingChunks.push(event.data);
    });
    mediaRecorder.addEventListener("stop", () => {
      const recording = new Blob(recordingChunks, {type: mimeType});
      recordingChunks = [];
      recordingStream?.getTracks().forEach(track => track.stop());
      recordingStream = null;
      void uploadVoiceRecording(recording, mimeType);
    }, {once: true});
    mediaRecorder.start();
    elements.voice.setAttribute("aria-pressed", "true");
    elements.voiceLabel.textContent = "Dừng ghi âm";
    elements.voiceStatus.textContent = "Đang ghi âm…";
  } catch {
    recordingStream?.getTracks().forEach(track => track.stop());
    recordingStream = null;
    elements.voiceStatus.textContent = "Không thể truy cập micro. Kiểm tra quyền trình duyệt.";
  }
}

function resizeInput() {
  elements.input.style.height = "auto";
  elements.input.style.height = Math.min(elements.input.scrollHeight,180) + "px";
  elements.send.disabled = busy || !elements.input.value.trim();
}
function newChat() {
  if (busy) abortController?.abort();
  sessionId = crypto.randomUUID();
  try { sessionStorage.setItem(SESSION_KEY,sessionId); sessionStorage.removeItem(HISTORY_KEY); } catch {}
  elements.messages.replaceChildren();
  showWelcome(true);
  elements.input.value = "";
  resizeInput();
  closeSidebar();
}
function openSettings() {
  elements.apiUrl.value = settings.apiBaseUrl;
  elements.actorId.value = settings.actorId;
  elements.feedback.textContent = "";
  elements.feedback.classList.remove("error");
  elements.dialog.showModal();
}
function closeSidebar() {
  elements.sidebar.classList.remove("open");
  elements.scrim.hidden = true;
}
$("#save-settings").addEventListener("click", event => {
  event.preventDefault();
  saveSettings();
});
$("#open-settings").addEventListener("click",openSettings);
$("#top-settings").addEventListener("click",openSettings);
$("#new-chat").addEventListener("click",newChat);
$("#send-button").addEventListener("click",() => sendMessage(elements.input.value));
elements.voice?.addEventListener("click",toggleVoiceRecording);
elements.attach?.addEventListener("click",() => elements.attachment?.click());
elements.attachment?.addEventListener("change",() => uploadAttachment(elements.attachment.files?.[0]));
window.addEventListener("pagehide",() => recordingStream?.getTracks().forEach(track => track.stop()));
elements.input.addEventListener("input",resizeInput);
elements.input.addEventListener("keydown",event => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    sendMessage(elements.input.value);
  }
});
document.querySelectorAll(".suggestion").forEach(button => button.addEventListener("click",() => {
  elements.input.value = button.dataset.prompt || "";
  resizeInput();
  elements.input.focus();
}));
$("#mobile-menu").addEventListener("click",() => {elements.sidebar.classList.add("open");elements.scrim.hidden=false;});
elements.scrim.addEventListener("click",closeSidebar);
document.addEventListener("click",event => {
  const copy = event.target.closest("[data-copy]");
  if (copy) navigator.clipboard?.writeText(copy.dataset.copy || "").then(() => {copy.textContent="Đã chép";});
});
restoreHistory();
checkHealth();
resizeInput();
