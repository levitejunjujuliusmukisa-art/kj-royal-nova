alert("NOVA CHAT SCRIPT LOADED");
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
    loading.remove();

    if (!response.ok) {
      throw new Error(data.error || "AI connection failed");
    }

    addMessage(data.reply, "nova");

  } catch (error) {
    loading.textContent =
      "Sorry, NOVA encountered a connection problem. Please try again.";
  } finally {
    button.disabled = false;
    button.textContent = "SEND";
    userInput.focus();
  }
});
