const EC_ID = "ecfg_qcpa2ipyh5ljixyctym4ukc47xbw";
const OWNER_ID = "team_einA92CzXonxfsINZ3osJQzP";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const auth = req.headers.authorization;
  if (!auth || auth !== `Bearer ${process.env.DASHBOARD_REFRESH_TOKEN}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  let payload;
  try {
    payload = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ error: "Invalid JSON" });
  }

  const data = { ...payload, updatedAt: new Date().toISOString() };

  try {
    const r = await fetch(
      `https://api.vercel.com/v1/edge-config/${EC_ID}/items?teamId=${OWNER_ID}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${process.env.VERCEL_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: [{ operation: "upsert", key: "cowork", value: data }],
        }),
      }
    );
    const result = await r.json();
    if (result.status !== "ok") throw new Error(JSON.stringify(result));
    return res.status(200).json({ ok: true, updatedAt: data.updatedAt });
  } catch (err) {
    console.error("cowork/update error", err?.message ?? err);
    return res.status(500).json({ error: "Failed to update cowork data" });
  }
}
