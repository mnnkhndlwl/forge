/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // DECISION: keep server-only packages (anthropic sdk, e2b, postgres) out of the
  // client bundle. The eval harness + reference solution must never reach the browser.
  // (Next 14 nests this under `experimental`.)
  experimental: {
    serverComponentsExternalPackages: [
      "postgres",
      "@anthropic-ai/sdk",
      "esbuild",
      "e2b",
    ],
  },
};

export default nextConfig;
