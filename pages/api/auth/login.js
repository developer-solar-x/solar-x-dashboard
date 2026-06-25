import { serialize } from "cookie";

function parseBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      const params = new URLSearchParams(body);
      resolve(Object.fromEntries(params.entries()));
    });
  });
}

export const config = {
  api: { bodyParser: false },
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).end();
    return;
  }

  let password = "";
  const contentType = req.headers["content-type"] || "";
  if (contentType.includes("application/json")) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    try {
      const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
      password = parsed.password ?? "";
    } catch {
      password = "";
    }
  } else {
    const body = await parseBody(req);
    password = body.password ?? "";
  }

  const expected = process.env.DASHBOARD_PASSWORD;
  if (!expected || password !== expected) {
    res.writeHead(302, { Location: "/login?error=1" });
    res.end();
    return;
  }

  const cookie = serialize("dashboard_auth", expected, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 604800,
  });
  res.setHeader("Set-Cookie", cookie);
  res.writeHead(302, { Location: "/" });
  res.end();
}
