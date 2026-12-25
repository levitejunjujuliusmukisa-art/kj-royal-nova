const STORAGE_KEY = "kj_royal_nova_conversations_v1";
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const messagesEl = document.getElementById("messages");
const voiceButton = document.getElementById("voiceButton");
const voiceStatus = document.getElementById("voiceStatus");
const testVoiceButton = document.getElementById("testVoiceButton");
const modeAssistantBtn = document.getElementById("modeAssistant");
const modeResearchBtn = document.getElementById("modeResearch");
const newChatButton = document.getElementById("newChatButton");

const params = new URLSearchParams(window.location.search);
let activeMode = params.get("mode") === "research" ? "research" : "assistant";
let activeId = params.get("new") === "1" ? null : params.get("id");
let activeMessages = [];
let recognition;
let recognizedText = "";

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderMarkdownSafe(raw) {
  let html = escapeHtml(raw);
  html = html.replace(/```([\s\S]*?)```/g, "<pre><code>$1</code></pre>");
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  html = html.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  html = html.replace(/\n/g, "<br>");
  return html;
}

function setMode(mode) {
  activeMode = mode;
  modeAssistantBtn.classList.toggle("active", mode === "assistant");
  modeResearchBtn.classList.toggle("active", mode === "research");
  userInput.placeholder =
    mode === "research" ? "Ask NOVA to research a topic..." : "Message NOVA...";
}

function loadAll() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
}

function persistConversation(titleFallback) {
  if (activeMessages.length === 0) return;
  if (!activeId) activeId = "conv_" + Date.now();
  const list = loadAll().filter((c) => c.id !== activeId);
  const firstUser = activeMessages.find((m) => m.role === "user");
  const lastMsg = activeMessages[activeMessages.length - 1];
  list.unshift({
    id: activeId,
    title: (firstUser ? firstUser.text : titleFallback || "Conversation").slice(0, 60),
    preview: (lastMsg ? lastMsg.text : "").replace(/\s+/g, " ").slice(0, 120),
    mode: activeMode,
    updatedAt: Date.now(),
    messages: activeMessages.slice(-60)
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 30)));
}

function speakText(text, rate = 1) {
  if (!("speechSynthesis" in window)) {
    voiceStatus.textContent = "Spoken responses are not supported by this browser.";
    return;
  }
  window.speechSynthesis.cancel();
  const clean = text.replace(/```[\s\S]*?```/g, " code block omitted. ").replace(/[*_`#]/g, " ");
  const speech = new SpeechSynthesisUtterance(clean);
  speech.lang = "en-US";
  speech.rate = rate;
  speech.onstart = () => { voiceStatus.textContent = "NOVA is speaking..."; };
  speech.onend = () => { voiceStatus.textContent = "Tap the microphone to speak again."; };
  speech.onerror = () => { voiceStatus.textContent = "NOVA could not play the spoken response."; };
  window.speechSynthesis.speak(speech);
}

function addMessageElement(text, sender) {
  const wrap = document.createElement("div");
  wrap.className = `msg-wrap ${sender}`;
  const bubble = document.createElement("div");
  bubble.className = `message ${sender}`;
  if (sender === "nova") {
    bubble.innerHTML = renderMarkdownSafe(text);
  } else {
    bubble.textContent = text;
  }
  wrap.appendChild(bubble);

  if (sender === "nova") {
    const actions = document.createElement("div");
    actions.className = "msg-actions";
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.textContent = "Copy";
    copyBtn.addEventListener("click", () => {
      navigator.clipboard?.writeText(bubble.textContent || "").then(() => {
        copyBtn.textContent = "Copied";
        setTimeout(() => { copyBtn.textContent = "Copy"; }, 1500);
      });
    });

    const speakBtn = document.createElement("button");
    speakBtn.type = "button";
    speakBtn.textContent = "Speak";
    speakBtn.addEventListener("click", () => speakText(bubble.textContent || ""));

    actions.appendChild(copyBtn);
    actions.appendChild(speakBtn);
    wrap.appendChild(actions);
  }

  messagesEl.appendChild(wrap);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return bubble;
}

function initThread() {
  messagesEl.innerHTML = "";
  if (activeId) {
    const existing = loadAll().find((c) => c.id === activeId);
    if (existing && Array.isArray(existing.messages)) {
      activeMessages = existing.messages;
      setMode(existing.mode === "research" ? "research" : "assistant");
      for (const m of activeMessages) addMessageElement(m.text, m.role === "user" ? "user" : "nova");
      return;
    }
  }
  activeMessages = [];
  addMessageElement(
    "Hello! I'm NOVA, your intelligent assistant from KJ ROYAL NOVA. I'm here to help you learn, create, communicate, and solve problems. What shall we accomplish today?",
    "nova"
  );
}

async function sendMessage(text) {
  const trimmed = text.trim();
  if (!trimmed) return;
  if (!navigator.onLine) {
    voiceStatus.textContent = "Offline mode — reconnect to send new messages.";
    return;
  }

  addMessageElement(trimmed, "user");
  activeMessages.push({ role: "user", text: trimmed });
  persistConversation(trimmed);

  const submitBtn = chatForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  voiceButton.disabled = true;
  submitBtn.textContent = "THINKING...";

  const replyBubble = addMessageElement("", "nova");
  let fullReply = "";
  const promptForServer =
    activeMode === "research"
      ? `Provide a structured, well-organized research summary distinguishing verified facts from estimates for:\n\n${trimmed}`
      : trimmed;

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: promptForServer.slice(0, 4000) })
    });
    if (!response.ok || !response.body) throw new Error("NOVA connection failed.");

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split("\n\n");
      buffer = events.pop();
      for (const event of events) {
        const line = event.split("\n").find((i) => i.startsWith("data: "));
        if (!line) continue;
        const data = JSON.parse(line.slice(6));
        if (data.type === "delta") {
          fullReply += data.text;
          replyBubble.innerHTML = renderMarkdownSafe(fullReply);
          messagesEl.scrollTop = messagesEl.scrollHeight;
        } else if (data.type === "error") {
          throw new Error(data.message);
        }
      }
    }

    if (fullReply.trim()) {
      activeMessages.push({ role: "nova", text: fullReply });
      persistConversation(trimmed);
      speakText(fullReply);
    } else {
      replyBubble.textContent = "NOVA did not return a response. Please try again.";
    }
  } catch (err) {
    replyBubble.textContent = "Sorry, NOVA encountered a connection problem. Please try again.";
    console.error(err);
  } finally {
    submitBtn.disabled = false;
    voiceButton.disabled = false;
    submitBtn.textContent = "SEND";
    userInput.focus();
  }
}

modeAssistantBtn.addEventListener("click", () => setMode("assistant"));
modeResearchBtn.addEventListener("click", () => setMode("research"));
newChatButton.addEventListener("click", () => {
  activeId = null;
  window.history.replaceState({}, "", "/chat.html");
  initThread();
});
chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = userInput.value.trim();
  if (!text) return;
  userInput.value = "";
  sendMessage(text);
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.onstart = () => {
    recognizedText = "";
    voiceButton.textContent = "🔴";
    voiceStatus.textContent = "NOVA is listening. Speak now...";
  };
  recognition.onresult = (e) => {
    recognizedText = e.results[0][0].transcript.trim();
    userInput.value = recognizedText;
  };
  recognition.onerror = (e) => {
    voiceStatus.textContent =
      e.error === "not-allowed"
        ? "Microphone permission was denied. Allow microphone access."
        : "Voice recognition problem. Please try again.";
  };
  recognition.onend = () => {
    voiceButton.textContent = "🎤";
    if (recognizedText) {
      const msg = recognizedText;
      recognizedText = "";
      userInput.value = "";
      voiceStatus.textContent = "Sending your voice message to NOVA...";
      sendMessage(msg);
    }
  };
  voiceButton.addEventListener("click", () => {
    try { recognition.start(); }
    catch { voiceStatus.textContent = "Please wait a moment and try the microphone again."; }
  });
} else {
  voiceButton.disabled = true;
  voiceStatus.textContent = "Voice recognition is not supported in this browser. Try Chrome.";
}

if (testVoiceButton) {
  testVoiceButton.addEventListener("click", () => {
    speakText(
      "Hello! I am NOVA, your intelligent assistant. Welcome to KJ Royal Nova. Intelligence Without Boundaries.",
      0.9
    );
  });
}

setMode(activeMode);
initThread();
