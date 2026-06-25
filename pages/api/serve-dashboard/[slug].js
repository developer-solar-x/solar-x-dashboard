import fs from "fs";
import path from "path";

const EC_ID = "ecfg_qcpa2ipyh5ljixyctym4ukc47xbw";
const READ_TOKEN = "d1ce0af0-3203-447e-83e2-f99140601e25";

const BRIEF_NAMES = {
  "morning-brief": "Morning Brief",
  "sales-brief": "Sales Brief",
  "ops-brief": "Ops Brief",
  "accounting-brief": "Accounting Brief",
  "marketing-brief": "Marketing Brief",
  "cio-nightly": "CIO Nightly",
  "eow-digest": "End-of-Week Digest",
  "ops-fieldwork": "Ops Fieldwork",
};

function pendingPage(slug) {
  const name = BRIEF_NAMES[slug] ?? slug;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Solar X — ${name}</title><style>*{box-sizing:border-box}body{margin:0;background:#f9f9f9;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;color:#6b7280}.card{background:#fff;border:1px solid rgba(0,0,0,0.08);border-radius:12px;padding:40px 48px;text-align:center;max-width:420px}.icon{font-size:32px;margin-bottom:16px}.title{font-size:18px;font-weight:600;color:#1a1a1a;margin-bottom:8px}.sub{font-size:14px;line-height:1.5}</style></head><body><div class="card"><div class="icon">⏳</div><div class="title">${name}</div><div class="sub">This report hasn't been generated yet today. It will appear here automatically when ready.</div></div></body></html>`;
}

async function getBriefFromEdgeConfig(slug) {
  try {
    const key = "brief-" + slug;
    const r = await fetch(
      `https://edge-config.vercel.com/${EC_ID}/item/${encodeURIComponent(key)}?token=${READ_TOKEN}`
    );
    if (!r.ok) return null;
    const data = await r.json();
    return data?.html ?? null;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  const { slug } = req.query;
  if (!slug || typeof slug !== "string" || slug.includes("..") || slug.includes("/")) {
    return res.status(400).end("Bad request");
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  // Try Edge Config first
  const liveHtml = await getBriefFromEdgeConfig(slug);
  if (liveHtml) return res.status(200).send(liveHtml);

  // Return pending page — no static fallback needed anymore
  return res.status(200).send(pendingPage(slug));
}
