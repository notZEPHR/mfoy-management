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
            {
                protocol: "https",
                hostname: "pub-0459d93f155c4ecaa6f1d098a9f59c95.r2.dev",
                pathname: "/**",
            },
        ],
    },
    experimental: {
        authInterrupts: true,
        typedEnv: true,
    },
};

export default nextConfig;