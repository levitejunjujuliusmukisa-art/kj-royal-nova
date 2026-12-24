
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

    // Start a live response stream
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    const stream = await openai.responses.create({
      model: "gpt-6-luna",
      reasoning: {
        effort: "low"
      },
      max_output_tokens: 1000,
      stream: true,
      instructions: `
        You are NOVA, the intelligent assistant of KJ ROYAL NOVA.
        Your tagline is Intelligence Without Boundaries.

        Be helpful, honest, respectful and intelligent.
        Help people communicate, learn, work and solve problems.
        Support different languages.
        Give clear and direct answers.
        Never claim to control devices or perform actions
        unless an authorized tool has actually completed them.
        Never pretend to be a medical professional.
      `,
      input: message
    });

    let completed = false;

    for await (const event of stream) {
      if (event.type === "response.output_text.delta") {
        res.write(`data: ${JSON.stringify({
          type: "delta",
          text: event.delta
        })}\n\n`);
      }

      if (event.type === "response.completed") {
        completed = true;
        res.write(`data: ${JSON.stringify({
          type: "done"
        })}\n\n`);
      }

      if (
        event.type === "response.failed" ||
        event.type === "response.incomplete" ||
        event.type === "error"
      ) {
        res.write(`data: ${JSON.stringify({
          type: "error",
          message: "NOVA could not complete the response."
        })}\n\n`);
      }
    }

    if (!completed && !res.writableEnded) {
      res.write(`data: ${JSON.stringify({
        type: "error",
        message: "The response was interrupted. Please try again."
      })}\n\n`);
    }

    res.end();

  } catch (error) {
    console.error("NOVA AI error:", error.message);

    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({
        type: "error",
        message: "NOVA encountered an AI connection problem."
      })}\n\n`);
      res.end();
    } else {
      res.status(500).json({
        error: "NOVA could not process your message."
      });
    }
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

app.listen(PORT, () => {
  console.log(`KJ ROYAL NOVA running on port ${PORT}`);
});
