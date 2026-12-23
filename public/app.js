
const startButton = document.getElementById("startButton");
const statusText = document.getElementById("status");

async function initializeNova() {
  statusText.textContent = "Connecting to NOVA...";
  startButton.disabled = true;

  try {
    const response = await fetch("/api/status");

    if (!response.ok) {
      throw new Error("Server connection failed");
    }

    const data = await response.json();

    statusText.textContent =
      data.project + " is online. Welcome to NOVA.";

    startButton.textContent = "NOVA ONLINE";
  } catch (error) {
    statusText.textContent =
      "NOVA is waiting for its server connection.";
    startButton.disabled = false;
  }
}

startButton.addEventListener("click", initializeNova);
