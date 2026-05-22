import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@student-voice/style", "@student-voice/metrics"],
};

export default nextConfig;
