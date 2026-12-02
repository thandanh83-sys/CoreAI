/**
 * Browser microphone capture for the existing OpenMind audio-asset pipeline.
 *
 * This module records only after an explicit user gesture. It does not perform
 * transcription in the browser; the authenticated API and a configured host
 * audio adapter remain responsible for processing the uploaded asset.
 */
export function getSupportedAudioMimeType(Recorder = globalThis.MediaRecorder) {
  if (!Recorder) return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/ogg;codecs=opus",
    "audio/mp4"
  ];
  return candidates.find(type => Recorder.isTypeSupported?.(type)) || "";
}

function extensionForMime(mimeType) {
  const mime = String(mimeType || "").split(";")[0].toLowerCase();
  if (mime === "audio/ogg") return "ogg";
  if (mime === "audio/mp4") return "m4a";
  return "webm";
}

function setupVoiceCapture() {
  const button = document.querySelector("#record-audio");
  const fileInput = document.querySelector("#file-input");
  const messageInput = document.querySelector("#message-input");
  const feedback = document.querySelector("#voice-feedback");
  if (!button || !fileInput || !messageInput || !feedback) return;

  let recorder = null;
  let stream = null;
  let chunks = [];
  let recording = false;

  const setState = (active, message) => {
    recording = active;
    button.textContent = active ? "■" : "🎙";
    button.setAttribute("aria-label", active ? "Dừng ghi âm" : "Ghi âm giọng nói");
    button.setAttribute("aria-pressed", String(active));
    button.classList.toggle("is-recording", active);
    feedback.textContent = message;
  };

  const releaseMicrophone = () => {
    for (const track of stream?.getTracks?.() || []) track.stop();
    stream = null;
    recorder = null;
  };

  button.addEventListener("click", async () => {
    if (recording) {
      recorder?.stop();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder) {
      feedback.textContent = "Trình duyệt chưa hỗ trợ ghi âm. Bạn có thể đính kèm tệp âm thanh.";
      return;
    }

    const mimeType = getSupportedAudioMimeType();
    if (!mimeType) {
      feedback.textContent = "Không tìm thấy định dạng ghi âm tương thích trên trình duyệt này.";
      return;
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({audio: true});
      chunks = [];
      recorder = new MediaRecorder(stream, {mimeType});
      recorder.addEventListener("dataavailable", event => {
        if (event.data?.size) chunks.push(event.data);
      });
      recorder.addEventListener("stop", () => {
        const actualType = recorder?.mimeType || mimeType;
        const blob = new Blob(chunks, {type: actualType});
        releaseMicrophone();
        setState(false, blob.size ? "Đã ghi âm. Tệp được thêm vào danh sách đính kèm." : "Không thu được âm thanh.");
        if (!blob.size) return;

        const file = new File(
          [blob],
          "openmind-voice-" + new Date().toISOString().replace(/[:.]/g, "-") + "." + extensionForMime(actualType),
          {type: String(actualType).split(";")[0]}
        );
        const transfer = new DataTransfer();
        for (const existing of fileInput.files || []) transfer.items.add(existing);
        transfer.items.add(file);
        fileInput.files = transfer.files;
        fileInput.dispatchEvent(new Event("change", {bubbles: true}));
        if (!messageInput.value.trim()) {
          messageInput.value = "Hãy chuyển lời nói trong tệp âm thanh thành văn bản và trả lời nội dung tôi vừa nói.";
          messageInput.dispatchEvent(new Event("input", {bubbles: true}));
        }
      });
      recorder.addEventListener("error", () => {
        releaseMicrophone();
        setState(false, "Ghi âm gặp lỗi. Hãy thử lại hoặc đính kèm tệp âm thanh.");
      });
      recorder.start();
      setState(true, "Đang ghi âm… Nhấn nút vuông để kết thúc.");
    } catch (error) {
      releaseMicrophone();
      setState(false, error?.name === "NotAllowedError"
        ? "Bạn chưa cấp quyền sử dụng micro."
        : "Không thể khởi động micro trên thiết bị này.");
    }
  });

  window.addEventListener("pagehide", () => {
    if (recorder?.state === "recording") recorder.stop();
    releaseMicrophone();
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupVoiceCapture, {once: true});
  } else {
    setupVoiceCapture();
  }
}
