import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const app = express();
app.use(express.static(fileURLToPath(new URL("./public", import.meta.url))));
app.set("view engine", "ejs");
app.set("views", fileURLToPath(new URL("./views", import.meta.url)));
app.use(express.urlencoded({ extended: false }));

const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
const Chat = mongoose.model("Painting", new mongoose.Schema({
  conversation: { type: String, required: true, index: true },
  user_prompt: { type: String, required: true },
  ai_response: { type: String, required: true },
  model: String
}, { timestamps: true }));

// Keep each browser's messages separate.
app.use((req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  const id = req.headers.cookie?.match(/(?:^|; *)studio_id=([a-f0-9-]{36})(?:;|$)/)?.[1];
  req.conversation = id || randomUUID();
  if (!id) res.cookie("studio_id", req.conversation, {
    httpOnly: true, sameSite: "lax", secure: !!process.env.VERCEL, maxAge: 30 * 86400000
  });
  next();
});

async function history(conversation) {
  if (!process.env.MONGO_URI) { console.error("Save MONGO_URI in .env and restart."); throw new Error("Missing database configuration"); }
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
  const chats = await Chat.find({ conversation }).sort({ createdAt: -1, _id: -1 }).limit(20).lean();
  return chats.reverse();
}

app.get("/", async (req, res) => {
  const chats = await history(req.conversation);
  res.render("home", { chats, models, selected: chats.at(-1)?.model || models[0] });
});

app.post("/reset", (req, res) => {
  res.clearCookie("studio_id");
  res.redirect(303, "/");
});

app.post("/new", async (req, res) => {
  const { prompt, model } = req.body || {};
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 2000 || !models.includes(model)) {
    return res.status(400).send("Enter a art question and select a listed model.");
  }
  const chats = await history(req.conversation);

  // Conversation memory in chronological order
  const messages = [];
  for (const chat of chats) {
    messages.push({ role: "user", content: chat.user_prompt });
    messages.push({ role: "assistant", content: chat.ai_response });
  }
  messages.push({ role: "user", content: prompt.trim() });

  let text;
  try {
    const result = await generateText({
      model: google(model),
      system: `You are Painting Guide, a practical and patient painting teacher.
Answer in the student's language. Remember their medium, skill level, available tools and progress.
For new projects, suggest simple materials, a limited palette and short numbered steps.
Include one specific brush movement, a visual checkpoint and how to correct a common mistake.
For a specific problem, give the next useful action first. Keep answers concise and in plain text.
Adapt technique to watercolor, oil, gouache or acrylic as appropriate. Explain jargon briefly.
When discussing the site banner, it depicts a golden sky, distant violet cliffs, deep blue sea,
white hillside houses, dark cypresses and red poppies in the foreground. Never claim to see a
student's own painting. Ask for a description when necessary.`,
      messages,
      maxOutputTokens: 2048
    });
    text = result.text.trim();
    if (!text) throw new Error("Empty reply");
  } catch (error) {
    console.error("Generation failed", error.name, error.statusCode);
    return res.status(502).send("Gemini could not respond. Check your API key, model access and quota. Go back and retry.");
  }
  await Chat.create({ conversation: req.conversation, user_prompt: prompt.trim(), ai_response: text, model });
  res.redirect(303, "/");
});

app.use((error, req, res, next) => {
  console.error("Request failed", error.name, error.code || error.cause?.code || "");
  res.status(500).send("Could not load or save chats. Check MONGO_URI, database credentials and Atlas network access.");
});

if (!process.env.VERCEL && process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3002);
  app.listen(port, (error) => {
    if (error) { console.error("Server could not start:", error.code); process.exitCode = 1; return; }
    console.log("Open http://localhost:" + port);
  });
}
export default app;
