/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      { source: "/dashboards/:slug", destination: "/api/serve-dashboard/:slug" },
    ];
  },
};

export default nextConfig;
