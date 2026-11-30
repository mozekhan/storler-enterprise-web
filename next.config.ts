/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // devIndicators: false,
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  },
  async rewrites() {
    // Optional proxy so the browser can hit /api/* without CORS issues in dev
    return [];
  },
};

module.exports = nextConfig;