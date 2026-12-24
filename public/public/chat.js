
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

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = userInput.value.trim();

  if (!text) return;

  addMessage(text, "user");

  userInput.value = "";

  addMessage(
    "Thank you for your message. NOVA's real AI intelligence engine is being connected. I will be able to answer you once that connection is ready.",
    "nova"
  );
});
