
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const messages = document.getElementById("messages");

// Keep the conversation in memory while this page is open.
const conversationHistory = [];

function formatInline(element, text) {
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);

  parts.forEach(part => {
    if (part.startsWith("**") && part.endsWith("**")) {
      const strong = document.createElement("strong");
      strong.textContent = part.slice(2, -2);
      element.appendChild(strong);
    } else if (part.startsWith("`") && part.endsWith("`")) {
      const code = document.createElement("code");
      code.textContent = part.slice(1, -1);
      element.appendChild(code);
    } else {
      element.appendChild(document.createTextNode(part));
    }
  });
}

function renderMarkdown(container, text) {
  const lines = text.split("\n");
  let list = null;
  let listType = null;

  lines.forEach(line => {
    const trimmed = line.trim();

    if (!trimmed) {
      list = null;
      listType = null;
      return;
    }

    const heading = trimmed.match(/^#{1,3}\s+(.+)/);
    const bullet = trimmed.match(/^[-*]\s+(.+)/);
    const numbered = trimmed.match(/^\d+\.\s+(.+)/);

    if (heading) {
      list = null;
      listType = null;

      const h = document.createElement(
        trimmed.startsWith("### ") ? "h4" :
        trimmed.startsWith("## ") ? "h3" : "h2"
      );

      formatInline(h, heading[1]);
      container.appendChild(h);
      return;
    }

    if (bullet || numbered) {
      const type = bullet ? "ul" : "ol";

      if (!list || listType !== type) {
        list = document.createElement(type);
        container.appendChild(list);
        listType = type;
      }

      const item = document.createElement("li");
      formatInline(item, (bullet || numbered)[1]);
      list.appendChild(item);
      return;
    }

    list = null;
    listType = null;

    const paragraph = document.createElement("p");
    formatInline(paragraph, trimmed);
    container.appendChild(paragraph);
  });
}

function addMessage(text, sender) {
  const message = document.createElement("div");
  message.className = `message ${sender}`;

  if (sender === "nova") {
    renderMarkdown(message, text);
  } else {
    message.textContent = text;
  }

  messages.appendChild(message);
  messages.scrollTop = messages.scrollHeight;
}

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = userInput.value.trim();
  if (!text) return;

  addMessage(text, "user");
  userInput.value = "";

  conversationHistory.push({
    role: "user",
    content: text
  });

  const button = chatForm.querySelector("button");
  button.disabled = true;
  button.textContent = "THINKING...";

  const loading = document.createElement("div");
  loading.className = "message nova";
  loading.textContent = "NOVA is thinking...";
  messages.appendChild(loading);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messages: conversationHistory.slice(-30)
      })
    });

    const data = await response.json();
    loading.remove();

    if (!response.ok) {
      throw new Error(data.error || "AI connection failed");
    }

    addMessage(data.reply, "nova");

    conversationHistory.push({
      role: "assistant",
      content: data.reply
    });

    // Keep only the latest 30 messages.
    if (conversationHistory.length > 30) {
      conversationHistory.splice(
        0,
        conversationHistory.length - 30
      );
    }

  } catch (error) {
    loading.textContent =
      "Sorry, NOVA encountered a connection problem. Please try again.";

    // Remove the failed message from conversation history.
    conversationHistory.pop();

  } finally {
    button.disabled = false;
    button.textContent = "SEND";
    userInput.focus();
  }
});
