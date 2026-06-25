export async function getWorkflows() {
  const baseUrl = process.env.N8N_BASE_URL;
  const apiKey = process.env.N8N_API_KEY;
  if (!baseUrl || !apiKey) return null;
  try {
    const res = await fetch(`${baseUrl}/api/v1/workflows`, {
      headers: {
        "X-N8N-API-KEY": apiKey,
        Accept: "application/json",
      },
    });
    if (!res.ok) {
      console.error("n8n.getWorkflows non-ok", res.status);
      return null;
    }
    const data = await res.json();
    const list = Array.isArray(data) ? data : data?.data ?? [];
    return list
      .filter((w) => w.active)
      .map((w) => ({
        id: w.id,
        name: w.name,
        active: true,
      }));
  } catch (err) {
    console.error("n8n.getWorkflows error", err?.message ?? err);
    return null;
  }
}

export async function getRecentExecutions() {
  const baseUrl = process.env.N8N_BASE_URL;
  const apiKey = process.env.N8N_API_KEY;
  if (!baseUrl || !apiKey) return null;
  try {
    const res = await fetch(`${baseUrl}/api/v1/executions?limit=50`, {
      headers: {
        "X-N8N-API-KEY": apiKey,
        Accept: "application/json",
      },
    });
    if (!res.ok) {
      console.error("n8n.getRecentExecutions non-ok", res.status);
      return null;
    }
    const data = await res.json();
    const list = Array.isArray(data) ? data : data?.data ?? [];
    return list.map((e) => ({
      workflowId: e.workflowId,
      status: e.status ?? (e.finished ? "success" : "running"),
      startedAt: e.startedAt ?? e.startedDate ?? null,
    }));
  } catch (err) {
    console.error("n8n.getRecentExecutions error", err?.message ?? err);
    return null;
  }
}
