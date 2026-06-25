import { getDripCounts, getPipelineCounts } from "@/lib/hubspot";
import { getWorkflows, getRecentExecutions } from "@/lib/n8n";
import { getSmsStats } from "@/lib/twilio";

function unwrap(result) {
  if (result.status === "fulfilled") return result.value ?? null;
  return null;
}

export async function fetchDashboardData() {
  // HubSpot must run sequentially to avoid hitting their 4 req/s search limit.
  // n8n and Twilio run in parallel with each other (different APIs, no shared limit).
  let drip = null;
  let pipeline = null;
  try { drip = await getDripCounts(); } catch { drip = null; }
  try { pipeline = await getPipelineCounts(); } catch { pipeline = null; }

  const [workflows, executions, sms] = await Promise.allSettled([
    getWorkflows(),
    getRecentExecutions(),
    getSmsStats(),
  ]);

  return {
    drip,
    pipeline,
    workflows: unwrap(workflows),
    executions: unwrap(executions),
    sms: unwrap(sms),
    generatedAt: new Date().toISOString(),
  };
}

export default async function handler(req, res) {
  try {
    const data = await fetchDashboardData();
    res.setHeader(
      "Cache-Control",
      "s-maxage=1800, stale-while-revalidate=60",
    );
    res.status(200).json(data);
  } catch (err) {
    console.error("dashboard.data error", err?.message ?? err);
    res.status(500).json({ error: "Failed to fetch dashboard data" });
  }
}
