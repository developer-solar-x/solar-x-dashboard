import twilio from "twilio";

function getClient() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) return null;
  return twilio(sid, token);
}

export async function getSmsStats() {
  const client = getClient();
  if (!client) return null;
  try {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const messages = await client.messages.list({
      dateSentAfter: sevenDaysAgo,
      limit: 1000,
    });

    const today = messages.filter(
      (m) => m.dateSent && new Date(m.dateSent) >= startOfToday,
    ).length;
    const sevenDays = messages.length;
    const delivered = messages.filter(
      (m) => m.status === "delivered" || m.status === "received",
    ).length;
    const considered = messages.filter(
      (m) => m.status !== "queued" && m.status !== "sending",
    ).length;
    const deliveryRate =
      considered > 0 ? Math.round((delivered / considered) * 100) : 0;

    return { today, sevenDays, deliveryRate };
  } catch (err) {
    console.error("twilio.getSmsStats error", err?.message ?? err);
    return null;
  }
}
