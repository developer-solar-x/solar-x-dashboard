const EC_ID = "ecfg_qcpa2ipyh5ljixyctym4ukc47xbw";
const READ_TOKEN = "d1ce0af0-3203-447e-83e2-f99140601e25";

export default async function handler(req, res) {
  try {
    const r = await fetch(
      `https://edge-config.vercel.com/${EC_ID}/item/cowork?token=${READ_TOKEN}`,
      { next: { revalidate: 60 } }
    );
    if (!r.ok) return res.status(200).json(null);
    const data = await r.json();
    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=30");
    return res.status(200).json(data);
  } catch (err) {
    console.error("cowork/data error", err?.message ?? err);
    return res.status(200).json(null);
  }
}
