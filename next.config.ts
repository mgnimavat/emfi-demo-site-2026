import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  transpilePackages: ["three"],
  async redirects() {
    return [
      {
        source: "/capabilities",
        destination: "/services",
        permanent: true,
      },
      {
        source: "/intelligence",
        destination: "/services/research-execution",
        permanent: true,
      },
      {
        source: "/services/execution",
        destination: "/services/research-execution",
        permanent: true,
      },
      {
        source: "/services/wealth-managers",
        destination: "/services/wealth-asset-management",
        permanent: true,
      },
      {
        source: "/why-emfi/direct-access-v1",
        destination: "/en/why-emfi/direct-access-v1",
        permanent: false,
      },
      {
        source: "/why-emfi/responsive-technology-v1",
        destination: "/en/why-emfi/responsive-technology-v1",
        permanent: false,
      },
      {
        source: "/why-emfi/dependable-operations-v1",
        destination: "/en/why-emfi/dependable-operations-v1",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
