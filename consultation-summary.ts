import type { NextApiRequest, NextApiResponse } from "next";
import { getAuth } from "@clerk/nextjs/server";
import OpenAI from "openai";

type VisitPayload = {
  patient_name: string;
  date_of_visit: string;
  notes: string;
};

const SYSTEM_PROMPT = `
You are provided with notes written by a doctor from a patient's visit.
Your job is to create a professional clinical summary for the doctor and provide an email draft.
Reply with exactly three sections with the headings:
### Summary of visit for the doctor's records
### Next steps for the doctor
### Draft of email to patient in patient-friendly language
Use concise, clinically appropriate language. Do not invent facts that are not present in the notes.
`.trim();

function normalizePayload(body: unknown): VisitPayload | null {
  if (!body || typeof body !== "object") return null;

  const candidate = body as Record<string, unknown>;
  const patientName = typeof candidate.patient_name === "string" ? candidate.patient_name.trim() : "";
  const dateOfVisit =
    typeof candidate.date_of_visit === "string" ? candidate.date_of_visit.trim() : "";
  const notes = typeof candidate.notes === "string" ? candidate.notes.trim() : "";

  if (patientName.length < 2) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfVisit)) return null;
  if (notes.length < 20) return null;

  return {
    patient_name: patientName,
    date_of_visit: dateOfVisit,
    notes,
  };
}

async function readUpstreamError(response: Response): Promise<string> {
  try {
    const json = (await response.json()) as { detail?: unknown };
    if (typeof json?.detail === "string" && json.detail.trim()) {
      return json.detail;
    }
  } catch {
    // Fall through to text fallback.
  }

  try {
    const text = await response.text();
    if (text.trim()) return text.trim();
  } catch {
    // Ignore and use fallback message.
  }

  return `Request failed (${response.status})`;
}

function sendSseHeaders(res: NextApiResponse) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders?.();
}

function writeSseText(res: NextApiResponse, text: string) {
  const lines = text.split("\n");
  for (const line of lines.slice(0, -1)) {
    res.write(`data: ${line}\n\n`);
    res.write("data:  \n\n");
  }
  res.write(`data: ${lines[lines.length - 1]}\n\n`);
}

async function proxyToBackend(
  req: NextApiRequest,
  res: NextApiResponse,
  payload: VisitPayload,
  sessionToken: string,
  backendUrl: string,
) {
  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(backendUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    return res.status(502).json({
      detail:
        "Could not reach the configured backend API service. Remove CONSULTATION_BACKEND_URL to use built-in Vercel OpenAI mode.",
    });
  }

  if (!upstreamResponse.ok) {
    const detail = await readUpstreamError(upstreamResponse);
    return res.status(upstreamResponse.status).json({ detail });
  }

  if (!upstreamResponse.body) {
    return res.status(502).json({ detail: "Backend returned an empty stream response." });
  }

  sendSseHeaders(res);

  const reader = upstreamResponse.body.getReader();
  const cancelReader = () => {
    void reader.cancel().catch(() => {
      // Ignore cancel errors.
    });
  };
  req.on("close", cancelReader);

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.length > 0) {
        res.write(Buffer.from(value));
      }
    }
  } catch {
    if (!res.writableEnded) {
      writeSseText(res, "Stream interrupted. Please retry.");
    }
  } finally {
    req.off("close", cancelReader);
    if (!res.writableEnded) {
      res.end();
    }
  }
}

async function runBuiltInOpenAI(
  res: NextApiResponse,
  payload: VisitPayload,
) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      detail: "Missing OPENAI_API_KEY for Vercel built-in mode.",
    });
  }

  const client = new OpenAI({ apiKey });
  const model = process.env.OPENAI_MODEL || "gpt-5-nano";

  const userPrompt = `Create the summary, next steps and draft email for:
Patient Name: ${payload.patient_name}
Date of Visit: ${payload.date_of_visit}
Notes:
${payload.notes}`;

  sendSseHeaders(res);

  try {
    const stream = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const choices = chunk.choices || [];
      if (choices.length === 0) continue;
      const text = choices[0]?.delta?.content;
      if (typeof text === "string" && text.length > 0) {
        writeSseText(res, text);
      }
    }
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "OpenAI request failed.";
    writeSseText(res, message);
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ detail: "Method Not Allowed" });
  }

  const auth = getAuth(req);
  if (!auth.isAuthenticated || !auth.userId) {
    return res.status(401).json({ detail: "Authentication required. Please sign in again." });
  }

  const payload = normalizePayload(req.body);
  if (!payload) {
    return res.status(400).json({ detail: "Invalid consultation payload." });
  }

  const configuredBackendUrl = (process.env.CONSULTATION_BACKEND_URL || "").trim();
  if (!configuredBackendUrl) {
    return runBuiltInOpenAI(res, payload);
  }

  const sessionToken = await auth.getToken();
  if (!sessionToken) {
    return res.status(401).json({ detail: "Could not resolve a valid session token." });
  }

  return proxyToBackend(req, res, payload, sessionToken, configuredBackendUrl);
}
