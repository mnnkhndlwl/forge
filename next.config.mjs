/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // DECISION: keep server-only packages (anthropic sdk, e2b, postgres) out of the
  // client bundle. The eval harness + reference solution must never reach the browser.
  serverExternalPackages: ["postgres", "@anthropic-ai/sdk"],
};

export default nextConfig;
