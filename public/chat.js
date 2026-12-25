
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const messages = document.getElementById("messages");
const voiceButton = document.getElementById("voiceButton");
const voiceStatus = document.getElementById("voiceStatus");

let recognition;
let recognizedText = "";

function addMessage(text, sender) {
  const message = document.createElement("div");
  message.className = `message ${sender}`;
  message.textContent = text;
  messages.appendChild(message);
  messages.scrollTop = messages.scrollHeight;
  return message;
}

// Make NOVA speak its answers
function speakText(text) {
  if (!("speechSynthesis" in window)) {
    voiceStatus.textContent = "Spoken responses are not supported by this browser.";
    return;
  }

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "en-US";
  speech.rate = 1;
  speech.pitch = 1;

  speech.onstart = () => {
    voiceStatus.textContent = "NOVA is speaking...";
  };

  speech.onend = () => {
    voiceStatus.textContent = "Tap the microphone to speak again.";
  };

  speech.onerror = () => {
    voiceStatus.textContent = "NOVA could not play the spoken response.";
  };

  window.speechSynthesis.speak(speech);
}

// Send a message to NOVA
async function sendMessage(text) {
  if (!text.trim()) return;

  addMessage(text, "user");

  const button = chatForm.querySelector('button[type="submit"]');
  button.disabled = true;
  voiceButton.disabled = true;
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
          .find(item => item.startsWith("data: "));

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

    if (replyBox.textContent.trim()) {
      speakText(replyBox.textContent);
    } else {
      replyBox.textContent = "NOVA did not return a response. Please try again.";
    }

  } catch (error) {
    replyBox.textContent =
      "Sorry, NOVA encountered a connection problem. Please try again.";
    console.error(error);

  } finally {
    button.disabled = false;
    voiceButton.disabled = false;
    button.textContent = "SEND";
    userInput.focus();
  }
}

// Typed messages
chatForm.addEventListener("submit", event => {
  event.preventDefault();

  const text = userInput.value.trim();
  if (!text) return;

  userInput.value = "";
  sendMessage(text);
});

// Microphone and speech recognition
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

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

  recognition.onresult = event => {
    recognizedText = event.results[0][0].transcript.trim();
    userInput.value = recognizedText;
  };

  recognition.onerror = event => {
    voiceStatus.textContent =
      event.error === "not-allowed"
        ? "Microphone permission was denied. Allow microphone access."
        : "Voice recognition problem. Please try again.";

    console.error("Voice error:", event.error);
  };

  recognition.onend = () => {
  voiceButton.textContent = "🎤";

  if (recognizedText) {
    const message = recognizedText;
    recognizedText = "";

    userInput.value = "";

    voiceStatus.textContent = "Sending your voice message to NOVA...";
    sendMessage(message);
  }
};

  voiceButton.addEventListener("click", () => {
    try {
      recognition.start();
    } catch (error) {
      voiceStatus.textContent =
        "Please wait a moment and try the microphone again.";
    }
  });

} else {
  voiceButton.disabled = true;
  voiceStatus.textContent =
    "Voice recognition is not supported in this browser. Try Chrome.";
}
// Independent NOVA voice test
const testVoiceButton = document.getElementById("testVoiceButton");

if (testVoiceButton) {
  testVoiceButton.addEventListener("click", () => {
    if (!("speechSynthesis" in window)) {
      voiceStatus.textContent = "Speech is not supported on this browser.";
      return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(
      "Hello! I am NOVA, your intelligent assistant. Welcome to KJ Royal Nova. Intelligence Without Boundaries."
    );

    speech.lang = "en-US";
    speech.rate = 0.9;
    speech.pitch = 1;

    speech.onstart = () => {
      voiceStatus.textContent = "NOVA is speaking...";
    };

    speech.onend = () => {
      voiceStatus.textContent = "NOVA voice test completed.";
    };

    speech.onerror = (event) => {
      voiceStatus.textContent = "Voice test failed: " + event.error;
    };

    window.speechSynthesis.speak(speech);
  });
}
