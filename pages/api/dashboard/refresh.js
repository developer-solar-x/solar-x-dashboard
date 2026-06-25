import { fetchDashboardData } from "./data";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).end();
    return;
  }
  const expected = process.env.DASHBOARD_REFRESH_TOKEN;
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!expected || token !== expected) {
    res.status(401).json({ ok: false, error: "Unauthorized" });
    return;
  }
  try {
    const data = await fetchDashboardData();
    res.status(200).json({ ok: true, generatedAt: data.generatedAt });
  } catch (err) {
    console.error("dashboard.refresh error", err?.message ?? err);
    res.status(500).json({ ok: false, error: "Failed to refresh" });
  }
}
