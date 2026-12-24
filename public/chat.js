
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const messages = document.getElementById("messages");

function addMessage(text, sender) {
  const message = document.createElement("div");
  message.className = `message ${sender}`;
  message.textContent = text;
  messages.appendChild(message);
  messages.scrollTop = messages.scrollHeight;
}

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = userInput.value.trim();
  if (!text) return;

  addMessage(text, "user");
  userInput.value = "";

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
      body: JSON.stringify({ message: text })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Server error ${response.status}`);
    }

    if (!data.reply) {
      throw new Error("NOVA returned an empty response.");
    }

    loading.textContent = data.reply;

  } catch (error) {
    loading.textContent = "NOVA error: " + error.message;
  } finally {
    button.disabled = false;
    button.textContent = "SEND";
    userInput.focus();
  }
});
