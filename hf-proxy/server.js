// server.js - LOCAL MODEL INFERENCE
import express from "express";
import { pipeline, env } from "@xenova/transformers";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// Set the cache directory to current directory
env.cacheDir = __dirname;
env.localModelPath = __dirname;
env.allowRemoteModels = false;

let classifier = null;

async function loadModel() {
  console.log("Loading local ONNX model...");

  // Use just the folder name, not the full path
  classifier = await pipeline("text-classification", "onnx-model");
  console.log("✅ Model loaded successfully!");
}

app.post("/api/classify", async (req, res) => {
  const { text } = req.body;

  if (!text) return res.status(400).json({ error: "Missing text" });

  try {
    if (!classifier) {
      return res.status(503).json({
        error: "Model is still loading. Please wait and try again.",
      });
    }

    const result = await classifier(text);
    return res.status(200).json(result);
  } catch (err) {
    console.error("Classification Error:", err);
    return res.status(500).json({
      error: err.message || "Unknown error",
    });
  }
});

const PORT = 3000;
app.listen(PORT, async () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
  console.log(`📦 Loading model...`);
  await loadModel();
});
