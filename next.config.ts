import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    typedRoutes: true,
    transpilePackages: ["@react-pdf/renderer"],
    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "lh3.googleusercontent.com",
            },
            {
                protocol: "https",
                hostname: "media.licdn.com",
            },
        ],
    },
    experimental: {
        authInterrupts: true,
        typedEnv: true,
    },
};

export default nextConfig;