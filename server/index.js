
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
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
    ai: "Gemini"
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const message = req.body.message;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Please enter a message."
      });
    }

    if (message.length > 4000) {
      return res.status(400).json({
        error: "Your message is too long."
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: "NOVA AI is not configured yet."
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: message,
      config: {
        systemInstruction: `
          You are NOVA, the intelligent assistant of KJ ROYAL NOVA.
          Your tagline is Intelligence Without Boundaries.

          Be helpful, honest, respectful and intelligent.
          Help people communicate, learn, work and solve problems.
          Support different languages.
          Never claim to control devices or perform actions
          unless an authorized tool has actually completed them.
          Do not pretend to be a medical professional.
        `
      }
    });

    res.json({
      reply: response.text || "NOVA could not generate a response. Please try again."
    });

  } catch (error) {
    console.error("NOVA Gemini error:", error.message);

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
