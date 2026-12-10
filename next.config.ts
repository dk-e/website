import type { NextConfig } from "next";

const config: NextConfig = {
  // Lets the dev server be opened over the tailnet (`tailscale serve`).
  allowedDevOrigins: ["**.ts.net"],
};

export default config;
