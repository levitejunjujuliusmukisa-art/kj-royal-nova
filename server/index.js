
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import OpenAI from "openai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "20kb" }));

app.use(express.static(path.join(__dirname, "../public")));

app.get("/api/status", (req, res) => {
  res.json({
    status: "online",
    project: "KJ ROYAL NOVA",
    message: "Intelligence Without Boundaries.",
    ai: "OpenAI"
  });
});

app.post("/api/chat", async (req, res) => {
  try {
   const messages = req.body.messages;

if (!Array.isArray(messages) || messages.length === 0) {
  return res.status(400).json({
    error: "No conversation messages received."
  });
}

if (messages.length > 30) {
  return res.status(400).json({
    error: "Conversation is too long."
  });
}

for (const item of messages) {
  if (
    !item ||
    !["user", "assistant"].includes(item.role) ||
    typeof item.content !== "string" ||
    !item.content.trim() ||
    item.content.length > 4000
  ) {
    return res.status(400).json({
      error: "Invalid conversation message."
    });
  }
}

    

    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({
        error: "NOVA AI is not configured yet."
      });
    }
const currentDateTime = new Date().toLocaleString("en-UG", {
  timeZone: "Africa/Kampala",
  dateStyle: "full",
  timeStyle: "long"
});
    const response = await openai.responses.create({
      model: "gpt-6-luna",
      tools: [{ type: "web_search" }],
      instructions: `
        You are NOVA, the intelligent assistant
                CURRENT DATE AND TIME:
        ${currentDateTime}

        Always use this date and time as the current
        date in Uganda. Calculate dates accurately.
        Never claim that an old year is the current year.
        of KJ ROYAL NOVA.

        Your tagline is Intelligence Without Boundaries.

        You were created by JUNJU JULIUS MUKISA.
        You represent the KJ ROYAL FAMILY vision.

        Be helpful, honest, respectful and intelligent.
        Help people communicate, learn, work and solve problems.
        Support different languages.

        Never claim to control devices or perform actions
        unless an authorized tool has actually completed them.

        Do not pretend to be a medical professional.
      `,
      input: messages.map(item => ({
  role: item.role,
  content: item.content
}))
    });

    res.json({
      reply: response.output_text
    });

  } catch (error) {
    console.error("NOVA OpenAI error:", error.message);

    res.status(500).json({
      error: "NOVA could not process your message. Please try again."
    });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

app.listen(PORT, () => {
  console.log(`KJ ROYAL NOVA running on port ${PORT}`);
});
