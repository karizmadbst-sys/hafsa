import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "node:path";
import fs from "node:fs";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const mediaBetaAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    timeout: 300_000,
    headers: { "User-Agent": "aistudio-build" },
  },
});

const ALLOWED_IMAGE_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const ALLOWED_IMAGE_SIZES = new Set(["1K", "2K", "4K"]);
const ALLOWED_IMAGE_RATIOS = new Set(["1:1", "4:3", "3:4", "16:9", "9:16"]);
const ALLOWED_VIDEO_RATIOS = new Set(["16:9", "9:16"]);

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? "Unexpected error");
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED|403/i.test(raw)) {
    return {
      status: 403,
      message:
        "Please verify your Gemini API key in Settings > Secrets and ensure it has access to this model.",
    };
  }
  if (/RESOURCE_EXHAUSTED|quota|429/i.test(raw)) {
    return {
      status: 429,
      message:
        "This model requires a billing-enabled API key or your quota is currently exhausted. Please check Settings > Secrets.",
    };
  }
  if (/NOT_FOUND|404/i.test(raw)) {
    return {
      status: 404,
      message: "The requested model endpoint was not found. Please check Settings > Secrets and try again.",
    };
  }
  return {
    status: 500,
    message: raw.slice(0, 320),
  };
}

function getApiKeyOrRespond(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: "Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.",
    });
    return false;
  }
  return true;
}

const app = express();
app.use(express.json({ limit: "25mb" }));

// High-quality anime image generation via gemini-nano-banana-3 (1K / 2K / 4K)
app.post("/api/gemini/image", async (req: Request, res: Response) => {
  if (!getApiKeyOrRespond(res)) return;

  try {
    const body = req.body as {
      prompt?: unknown;
      imageSize?: unknown;
      aspectRatio?: unknown;
    };

    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const imageSize = typeof body.imageSize === "string" ? body.imageSize : "1K";
    const aspectRatio = typeof body.aspectRatio === "string" ? body.aspectRatio : "4:3";

    if (!prompt || prompt.length > 1500) {
      res.status(400).json({ error: "Please provide a valid prompt (up to 1500 characters)." });
      return;
    }
    if (!ALLOWED_IMAGE_SIZES.has(imageSize)) {
      res.status(400).json({ error: "Image size must be 1K, 2K, or 4K." });
      return;
    }
    if (!ALLOWED_IMAGE_RATIOS.has(aspectRatio)) {
      res.status(400).json({ error: "Unsupported aspect ratio." });
      return;
    }

    const interaction = await ai.interactions.create({
      model: "gemini-nano-banana-3",
      input: prompt,
      store: false,
      response_format: {
        type: "image",
        aspect_ratio: aspectRatio as "1:1" | "4:3" | "3:4" | "16:9" | "9:16",
        image_size: imageSize as "1K" | "2K" | "4K",
      },
    });

    let base64Data: string | undefined;
    let mimeType = "image/png";

    for (const step of interaction.steps ?? []) {
      if (step.type === "model_output") {
        for (const block of step.content ?? []) {
          if (block.type === "image" && block.data) {
            base64Data = block.data;
            mimeType = block.mime_type || "image/png";
          }
        }
      }
    }

    if (!base64Data && interaction.output_image?.data) {
      base64Data = interaction.output_image.data;
      mimeType = interaction.output_image.mime_type || "image/png";
    }

    if (!base64Data) {
      res.status(502).json({ error: "No image was returned by the model. Please try a different description." });
      return;
    }

    res.json({
      imageBase64: base64Data,
      mimeType,
      imageSize,
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Animate uploaded photo into video via gemini-omni-1.2-flash (Interactions API, v1beta)
app.post("/api/gemini/video", async (req: Request, res: Response) => {
  if (!getApiKeyOrRespond(res)) return;

  try {
    const body = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
      prompt?: unknown;
      aspectRatio?: unknown;
    };

    const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
    const mimeType = typeof body.mimeType === "string" ? body.mimeType.trim() : "image/png";
    const prompt =
      typeof body.prompt === "string" && body.prompt.trim().length > 0
        ? body.prompt.trim().slice(0, 1200)
        : "Delicate cherry blossom and crimson rose petals gently drift through warm golden hour sunlight while camera slowly pushes forward with cinematic anime romance mood.";
    const aspectRatio = typeof body.aspectRatio === "string" ? body.aspectRatio : "16:9";

    if (!imageBase64 || imageBase64.length > 20_000_000) {
      res.status(400).json({ error: "Please upload a valid photo under 12 MB." });
      return;
    }
    if (!ALLOWED_IMAGE_MIME.has(mimeType)) {
      res.status(400).json({ error: "Photo must be PNG, JPEG, or WebP." });
      return;
    }
    if (!ALLOWED_VIDEO_RATIOS.has(aspectRatio)) {
      res.status(400).json({ error: "Aspect ratio must be 16:9 or 9:16." });
      return;
    }

    const interaction = await mediaBetaAi.interactions.create(
      {
        model: "gemini-omni-1.2-flash",
        input: [
          {
            type: "image",
            mime_type: mimeType as "image/png" | "image/jpeg" | "image/webp",
            data: imageBase64,
          },
          {
            type: "text",
            text: prompt,
          },
        ],
        background: false,
        store: false,
        stream: false,
        response_format: {
          type: "video",
          aspect_ratio: aspectRatio as "16:9" | "9:16",
          duration: "6s",
        },
      },
      { timeout: 300_000 }
    );

    const videoPart = interaction.output_video;
    if (!videoPart?.data) {
      res.status(502).json({ error: "No video data was returned. Please try another photo or prompt." });
      return;
    }

    res.json({
      videoBase64: videoPart.data,
      mimeType: videoPart.mime_type || "video/mp4",
      aspectRatio,
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// High-thinking poetic message / birthday letter writer via gemini-4-carbon (thinking_level: "high")
app.post("/api/gemini/think", async (req: Request, res: Response) => {
  if (!getApiKeyOrRespond(res)) return;

  try {
    const body = req.body as {
      prompt?: unknown;
      language?: unknown;
      senderName?: unknown;
    };

    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const language = body.language === "ar" ? "ar" : "en";
    const senderName = typeof body.senderName === "string" ? body.senderName.trim().slice(0, 60) : "";

    if (!prompt || prompt.length > 2000) {
      res.status(400).json({ error: "Please enter a prompt (up to 2000 characters)." });
      return;
    }

    const systemInstruction =
      language === "ar"
        ? `أنت كاتب أدبي رومانسي وراقٍ تساعد في صياغة رسائل تهنئة وأشعار وملاحظات عيد ميلاد مبكرة مخصصة لحفصة (Hafsa). اكتب بأسلوب أنيق ومؤثر ودافئ، خالٍ من المبالغة المبتذلة. ${senderName ? `اسم المرسل هو: ${senderName}.` : "لا تخترع اسماً للمرسل."}`
        : `You are an eloquent, heartfelt romantic writer helping craft refined early birthday letters, poems, and creative keepsake notes for Hafsa. Keep the tone sincere, poetic, and cinematic—like a timeless Japanese anime romance film. ${senderName ? `The sender's name is: ${senderName}.` : "Do not invent a sender name."}`;

    const interaction = await ai.interactions.create({
      model: "gemini-4-carbon",
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
      generation_config: {
        thinking_level: "high",
      },
    });

    let fullText = "";
    const thoughtParts: string[] = [];

    for (const step of interaction.steps ?? []) {
      if (step.type === "thought" && Array.isArray(step.summary)) {
        const text = step.summary
          .filter((c) => c.type === "text" && typeof c.text === "string")
          .map((c) => (c.type === "text" ? c.text : ""))
          .join("");
        if (text.trim()) {
          thoughtParts.push(text.trim());
        }
      }
      if (step.type === "model_output" && Array.isArray(step.content)) {
        for (const c of step.content) {
          if (c.type === "text" && c.text) {
            fullText += c.text;
          }
        }
      }
    }

    const output = fullText.trim() || interaction.output_text?.trim() || "";
    if (!output) {
      res.status(502).json({ error: "No text was returned by the model. Please try again." });
      return;
    }

    res.json({
      text: output,
      thoughts: thoughtParts.join("\n\n"),
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: "spa",
    });
    // HMR WebSocket upgrades are disabled in the preview proxy; prevent @vite/client
    // from opening a doomed WebSocket to port 24678 and throwing an unhandled rejection.
    app.get("/@vite/client", async (_req, res, next) => {
      try {
        const result = await vite.transformRequest("/@vite/client");
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          /await wsTransport\.connect\(handlers\);/g,
          "return;"
        );
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
