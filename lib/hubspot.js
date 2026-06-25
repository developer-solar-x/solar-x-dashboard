import { Client } from "@hubspot/api-client";

function getClient() {
  const token = process.env.HUBSPOT_ACCESS_TOKEN;
  if (!token) return null;
  return new Client({ accessToken: token });
}

// HubSpot internal values → display labels for drip_status
const DRIP_STATUS_MAP = {
  early_drip: "Early Drip",
  late_drip: "Late Drip",
  re_engaged_rnt: "Re-Engaged RNT",
  re_engaged: "Re-Engaged",
  complete: "Complete",
  unsubscribed: "Unsubscribed",
};

// pipeline_status values (Title Case, matching HubSpot stored values)
const PIPELINE_STATUSES = [
  "Lead",
  "Qualified",
  "Proposal Booked",
  "Proposal Pitched",
  "Missed Proposal",
  "Application Booked",
  "Signed & Closed",
  "Disqualified",
  "Drip Campaign",
  "Late Drip Campaign",
];

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

async function countByPropertyValue(client, property, value) {
  const res = await client.crm.contacts.searchApi.doSearch({
    filterGroups: [
      {
        filters: [
          {
            propertyName: property,
            operator: "EQ",
            value,
          },
        ],
      },
    ],
    properties: [property],
    limit: 1,
  });
  return res.total ?? 0;
}

async function countTotalEnrolled(client) {
  const res = await client.crm.contacts.searchApi.doSearch({
    filterGroups: [
      {
        filters: [
          {
            propertyName: "drip_status",
            operator: "HAS_PROPERTY",
          },
        ],
      },
    ],
    properties: ["drip_status"],
    limit: 1,
  });
  return res.total ?? 0;
}

async function countRecentReengagements(client) {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const res = await client.crm.contacts.searchApi.doSearch({
    filterGroups: [
      {
        filters: [
          { propertyName: "drip_status", operator: "EQ", value: "re_engaged" },
          {
            propertyName: "lastmodifieddate",
            operator: "GTE",
            value: String(sevenDaysAgo),
          },
        ],
      },
      {
        filters: [
          {
            propertyName: "drip_status",
            operator: "EQ",
            value: "re_engaged_rnt",
          },
          {
            propertyName: "lastmodifieddate",
            operator: "GTE",
            value: String(sevenDaysAgo),
          },
        ],
      },
    ],
    properties: ["drip_status", "lastmodifieddate"],
    limit: 1,
  });
  return res.total ?? 0;
}

// Run queries sequentially to stay under HubSpot's per-second search rate limit
async function runSequential(items, fn) {
  const results = [];
  for (const item of items) {
    results.push(await fn(item));
    await delay(300);
  }
  return results;
}

export async function getDripCounts() {
  const client = getClient();
  if (!client) return null;
  try {
    const dripEntries = await runSequential(
      Object.entries(DRIP_STATUS_MAP),
      async ([value, label]) => [
        label,
        await countByPropertyValue(client, "drip_status", value),
      ],
    );
    const counts = Object.fromEntries(dripEntries);
    await delay(300);
    const totalEnrolled = await countTotalEnrolled(client);
    await delay(300);
    const recentReengagements = await countRecentReengagements(client);
    return { ...counts, totalEnrolled, recentReengagements };
  } catch (err) {
    console.error("hubspot.getDripCounts error", err?.message ?? err);
    return null;
  }
}

export async function getPipelineCounts() {
  const client = getClient();
  if (!client) return null;
  try {
    const entries = await runSequential(
      PIPELINE_STATUSES,
      async (status) => ({
        status,
        count: await countByPropertyValue(client, "pipeline_status", status),
      }),
    );
    return entries.sort((a, b) => b.count - a.count);
  } catch (err) {
    console.error("hubspot.getPipelineCounts error", err?.message ?? err);
    return null;
  }
}
