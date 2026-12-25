const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const messages = document.getElementById("messages");

function addMessage(text, sender) {
  const message = document.createElement("div");
  message.className = `message ${sender}`;
  message.textContent = text;
  messages.appendChild(message);
  messages.scrollTop = messages.scrollHeight;
  return message;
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

  const replyBox = addMessage("", "nova");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message: text })
    });

    if (!response.ok || !response.body) {
      throw new Error("NOVA connection failed.");
    }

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
        const line = event
          .split("\n")
          .find((item) => item.startsWith("data: "));

        if (!line) continue;

        const data = JSON.parse(line.slice(6));

        if (data.type === "delta") {
          replyBox.textContent += data.text;
          messages.scrollTop = messages.scrollHeight;
        }

        if (data.type === "error") {
          throw new Error(data.message);
        }
      }
    }

    if (!replyBox.textContent.trim()) {
      replyBox.textContent = "NOVA did not return a response. Please try again.";
    }

  } catch (error) {
    replyBox.textContent =
      "Sorry, NOVA encountered a connection problem. Please try again.";

    console.error(error);

  } finally {
    button.disabled = false;
    button.textContent = "SEND";
    userInput.focus();
  }
});
