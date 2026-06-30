import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Leaflet initialises an imperative map instance; React StrictMode's
  // double-mount in dev can trigger "Map container is already initialized".
  reactStrictMode: false,
  // Hide the floating dev-tools / build-activity indicator.
  devIndicators: false,
};

export default nextConfig;
