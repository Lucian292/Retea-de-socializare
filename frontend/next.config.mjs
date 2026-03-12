/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  images: {
    // In Docker/dev, Next optimizer runs server-side and cannot always resolve backend localhost URLs.
    // Serving remote images directly avoids _next/image 500 errors for uploaded media.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "5000",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "5000",
      },
    ],
  },
};

export default nextConfig;
