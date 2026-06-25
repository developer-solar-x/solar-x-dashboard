import { serialize } from "cookie";

export default function handler(req, res) {
  const cookie = serialize("dashboard_auth", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  res.setHeader("Set-Cookie", cookie);
  res.writeHead(302, { Location: "/login" });
  res.end();
}
