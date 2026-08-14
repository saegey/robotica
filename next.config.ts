import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  serverExternalPackages: ["@openai/codex-sdk"],
  // Allows the development server to serve the UI and its internal assets over Tailnet hostnames.
  allowedDevOrigins: ["*.ts.net"]
};
export default nextConfig;
