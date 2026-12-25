const STORAGE_KEY = "kj_royal_nova_conversations_v1";
const listEl = document.getElementById("conversationList");
const searchEl = document.getElementById("historySearch");
const statThreads = document.getElementById("statThreads");
const statMessages = document.getElementById("statMessages");
const statNetwork = document.getElementById("statNetwork");
const serverStatusText = document.getElementById("serverStatusText");

function loadConversations() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveConversations(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function render(query = "") {
  const all = loadConversations();
  const totalMessages = all.reduce((sum, c) => sum + (c.messages ? c.messages.length : 0), 0);
  statThreads.textContent = String(all.length);
  statMessages.textContent = String(totalMessages);
  statNetwork.textContent = navigator.onLine ? "Online" : "Offline";

  const q = query.trim().toLowerCase();
  const filtered = q
    ? all.filter(
        (c) =>
          (c.title || "").toLowerCase().includes(q) ||
          (c.preview || "").toLowerCase().includes(q)
      )
    : all;

  listEl.innerHTML = "";
  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent =
      all.length === 0
        ? "No saved conversations yet. Start your first chat with NOVA."
        : "No conversations match your search.";
    listEl.appendChild(empty);
    return;
  }

  for (const conv of filtered) {
    const row = document.createElement("div");
    row.className = "conv-row";

    const link = document.createElement("a");
    link.className = "conv-open";
    link.href = `/chat.html?id=${encodeURIComponent(conv.id)}`;

    const title = document.createElement("h3");
    title.textContent = conv.title || "Conversation";
    const meta = document.createElement("p");
    const count = conv.messages ? conv.messages.length : 0;
    meta.textContent = `${conv.mode === "research" ? "Research" : "Assistant"} · ${count} messages · ${conv.preview || ""}`;
    link.appendChild(title);
    link.appendChild(meta);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "conv-delete";
    del.textContent = "Delete";
    del.addEventListener("click", () => {
      saveConversations(loadConversations().filter((item) => item.id !== conv.id));
      render(searchEl.value);
    });

    row.appendChild(link);
    row.appendChild(del);
    listEl.appendChild(row);
  }
}

searchEl.addEventListener("input", () => render(searchEl.value));
window.addEventListener("online", () => render(searchEl.value));
window.addEventListener("offline", () => render(searchEl.value));

fetch("/api/status")
  .then((r) => (r.ok ? r.json() : null))
  .then((data) => {
    serverStatusText.textContent = data
      ? `${data.project} is online and ready.`
      : "Showing cached dashboard data.";
  })
  .catch(() => {
    serverStatusText.textContent = "Offline mode — showing saved conversations.";
  });

render();
