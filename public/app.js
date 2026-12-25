const startButton = document.getElementById("startButton");
const statusText = document.getElementById("status");
let novaReady = false;

async function initializeNova() {
  if (novaReady) {
    window.location.href = "/chat.html";
    return;
  }

  statusText.textContent = "Connecting to NOVA...";
  startButton.disabled = true;

  try {
    const response = await fetch("/api/status");
    if (!response.ok) {
      throw new Error("Server connection failed");
    }

    const data = await response.json();
    novaReady = true;
    statusText.textContent = data.project + " is online. Opening NOVA...";
    startButton.textContent = "NOVA ONLINE";
    startButton.disabled = false;

    window.location.href = "/chat.html";
  } catch (error) {
    statusText.textContent = "NOVA is waiting for its server connection.";
    startButton.disabled = false;
  }
}

startButton.addEventListener("click", initializeNova);
