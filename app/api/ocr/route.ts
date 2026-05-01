import { NextRequest, NextResponse } from "next/server";
import { Jimp } from "jimp";

type RoboflowPrediction = {
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
  class: string;
};

type OCRResult = {
  matricule: string;
  vin: string;
  rawMatricule?: string;
  rawVin?: string;
};

async function detectFields(base64: string): Promise<RoboflowPrediction[]> {
  const raw = base64.replace(/^data:image\/\w+;base64,/, "");

  const res = await fetch(
    `https://detect.roboflow.com/carte-grise-np4mb/3?api_key=${process.env.ROBOFLOW_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: raw,
    },
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Roboflow error: ${res.status} — ${errText}`);
  }

  const data = await res.json();
  return data.predictions ?? [];
}

async function cropRegion(
  base64: string,
  x: number,
  y: number,
  width: number,
  height: number,
  padding = 10,
  yOffset = 0,
): Promise<string> {
  const raw = base64.replace(/^data:image\/\w+;base64,/, "");
  const buffer = Buffer.from(raw, "base64");

  const image = await Jimp.read(buffer);
  const imgWidth = image.bitmap.width;
  const imgHeight = image.bitmap.height;

  const cropX = Math.max(0, Math.round(x - width / 2) - padding);
  const cropY = Math.max(0, Math.round(y - height / 2) - padding + yOffset);
  const cropW = Math.min(Math.round(width) + padding * 2, imgWidth - cropX);
  const cropH = Math.min(Math.round(height) + padding * 2, imgHeight - cropY);

  image
    .crop({ x: cropX, y: cropY, w: cropW, h: cropH })
    .scale(3)
    .contrast(0.3)
    .greyscale();

  const croppedBuffer = await image.getBuffer("image/jpeg");
  return croppedBuffer.toString("base64");
}

async function ocrWithGoogleVision(base64: string): Promise<string> {
  const apiKey = process.env.GOOGLE_VISION_API_KEY;
  if (!apiKey) throw new Error("GOOGLE_VISION_API_KEY not set");

  const res = await fetch(
    `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requests: [
          {
            image: { content: base64 },
            features: [{ type: "TEXT_DETECTION", maxResults: 1 }],
            imageContext: { languageHints: ["fr", "ar"] },
          },
        ],
      }),
    },
  );

  const responseText = await res.text();

  if (!res.ok)
    throw new Error(`Google Vision error: ${res.status} — ${responseText}`);

  const data = JSON.parse(responseText);
  return data.responses?.[0]?.fullTextAnnotation?.text ?? "";
}

function normalizeText(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/\u00A0/g, " ")
    .replace(/[\r\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractVIN(raw: string): string {
  const text = normalizeText(raw)
    .replace(/O/g, "0")
    .replace(/I/g, "1");

  const match = text.match(/[A-HJ-NPR-Z0-9]{17}/);
  return match ? match[0] : "";
}

function extractMatricule(raw: string): string {
  const text = normalizeText(raw);

  const PLATE_TYPES = "TUN|RS|ZI|PE|CD|RS";

  const patterns = [
    new RegExp(`(\\d{1,4})\\s*(${PLATE_TYPES})\\s*(\\d{1,5})`),
    new RegExp(`(${PLATE_TYPES})\\s*(\\d{1,4})\\s*(\\d{1,5})`),
    new RegExp(`(\\d{1,4})[^\\d\\n]{0,5}\\n[^\\d\\n]{0,5}(${PLATE_TYPES})[^\\d\\n]{0,5}\\n[^\\d\\n]{0,5}(\\d{1,5})`),
    new RegExp(`(${PLATE_TYPES})[^\\d\\n]{0,5}\\n[^\\d\\n]{0,5}(\\d{1,4})[^\\d\\n]{0,5}\\n[^\\d\\n]{0,5}(\\d{1,5})`),
  ];

  for (const pattern of patterns) {
    const m = text.match(pattern);
    if (!m) continue;

    const groups = m.slice(1).filter(Boolean);
    const typeIdx = groups.findIndex((g: string) => /^(TUN|RS|ZI|PE|CD)$/.test(g));

    if (typeIdx !== -1) {
      const nums = groups.filter((_: string, i: number) => i !== typeIdx);
      if (nums.length >= 2) {
        return `${groups[typeIdx]} ${nums[0]} ${nums[1]}`;
      }
    }
  }

  const type = text.match(/\b(TUN|RS|ZI|PE|CD)\b/)?.[1];

  const numbers = [...text.matchAll(/\b(\d+)\b/g)]
    .map(m => m[1])
    .filter(n => {
      if (n.length < 2 || n.length > 4) return false;
      if (/^(19|20)\d{2}$/.test(n)) return false;
      return true;
    })
    .slice(0, 2);

  if (type && numbers.length === 2) return `${type} ${numbers[0]} ${numbers[1]}`;
  if (type && numbers.length === 1) return `${type} ${numbers[0]}`;
  if (numbers.length >= 2) return numbers.join(" ");

  return "";
}

function getBestPrediction(
  predictions: RoboflowPrediction[],
  className: string,
): RoboflowPrediction | null {
  return (
    predictions
      .filter((p) => p.class === className && p.confidence > 0.5)
      .sort((a, b) => b.confidence - a.confidence)[0] ?? null
  );
}

async function cropEntireMatriculeColumn(
  base64: string,
  box: RoboflowPrediction,
): Promise<string> {
  const raw = base64.replace(/^data:image\/\w+;base64,/, "");
  const buffer = Buffer.from(raw, "base64");
  const image = await Jimp.read(buffer);

  const imgWidth = image.bitmap.width;
  const imgHeight = image.bitmap.height;

  const cropX = 0;
  const cropY = 0;
  const cropW = Math.min(
    Math.round(box.x + box.width / 2) + 20,
    imgWidth,
  );
  const cropH = imgHeight;

  image
    .crop({ x: cropX, y: cropY, w: cropW, h: cropH })
    .scale(3)
    .contrast(0.4)
    .greyscale();

  const croppedBuffer = await image.getBuffer("image/jpeg");
  return croppedBuffer.toString("base64");
}

export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json();

    if (!image || typeof image !== "string") {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    const predictions = await detectFields(image);

    if (predictions.length === 0) {
      return NextResponse.json(
        { error: "No carte grise fields detected. Try a clearer photo." },
        { status: 422 },
      );
    }

    const matriculeBox = getBestPrediction(predictions, "immatriculation");
    const vinBox = getBestPrediction(predictions, "numero_chassis");

    const [matriculeRaw, vinRaw] = await Promise.all([
      matriculeBox
        ? cropEntireMatriculeColumn(image, matriculeBox).then(
            ocrWithGoogleVision,
          )
        : Promise.resolve(""),
      vinBox
        ? cropRegion(
            image,
            vinBox.x,
            vinBox.y,
            vinBox.width,
            vinBox.height,
            10,
            0,
          ).then(ocrWithGoogleVision)
        : Promise.resolve(""),
    ]);

    const result: OCRResult = {
      matricule: extractMatricule(matriculeRaw),
      vin: extractVIN(vinRaw),
      rawMatricule: matriculeRaw,
      rawVin: vinRaw,
    };

    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("❌ OCR pipeline error:", message);
    return NextResponse.json(
      { error: "OCR processing failed", details: message },
      { status: 500 },
    );
  }
}
