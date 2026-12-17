import path from "node:path";

const isProd = process.env.NODE_ENV === "production";

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"} https://www.googletagmanager.com https://www.google-analytics.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com https://images.unsplash.com https://www.google-analytics.com",
  "font-src 'self' data:",
  "connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com https://api.cloudinary.com",
  "media-src 'self'",
  "worker-src 'self' blob:",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  webpack(config) {
    config.resolve.alias["@"] = path.resolve(process.cwd(), "src");
    return config;
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
    deviceSizes: [360, 480, 640, 828, 1080, 1200, 1600, 1920],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/api/media/:path*",
        headers: [
          // Revalidated (see the route's ETag) so a replaced image is not pinned in caches for a year.
          { key: "Cache-Control", value: "public, max-age=300, stale-while-revalidate=86400" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/products/iphone-15-premuim-magnetic-back-cover-black",
        destination: "/products/iphone-13-premium-magnetic-back-cover-black",
        permanent: true,
      },
      {
        source: "/products/premuim-apple-iphone-15-cover",
        destination: "/products/iphone-15-premium-silicone-cover",
        permanent: true,
      },
      {
        source: "/products/apple-iphone-14-cover",
        destination: "/products/iphone-14-matte-back-cover",
        permanent: true,
      },
      {
        source: "/products/apple-iphone-13-cover-iphone-13-premium-black-matte-back-cover",
        destination: "/products/iphone-13-premium-matte-black-back-cover",
        permanent: true,
      },
      { source: "/admin/login", destination: "/studio-x7k9/login", permanent: true },
      { source: "/admin/ip/login", destination: "/studio-x7k9/login", permanent: true },
      { source: "/admin/dashboard", destination: "/studio-x7k9/dashboard", permanent: true },
      { source: "/admin/products", destination: "/studio-x7k9/products", permanent: true },
      { source: "/admin/categories", destination: "/studio-x7k9/collections", permanent: true },
      { source: "/admin/pages", destination: "/studio-x7k9/pages", permanent: true },
      { source: "/admin/media", destination: "/studio-x7k9/media", permanent: true },
      { source: "/admin/seo", destination: "/studio-x7k9/seo", permanent: true },
      { source: "/admin/settings", destination: "/studio-x7k9/settings", permanent: true },
      { source: "/admin/inquiries", destination: "/studio-x7k9/inquiries", permanent: true },
      { source: "/studio-x7k9/pages", destination: "/studio-x7k9/homepage", permanent: true },
      { source: "/studio-x7k9/navigation", destination: "/studio-x7k9/settings", permanent: true },
      { source: "/studio-x7k9/footer", destination: "/studio-x7k9/settings", permanent: true },
      { source: "/studio-x7k9/security", destination: "/studio-x7k9/dashboard", permanent: true },
      { source: "/admin", destination: "/studio-x7k9/dashboard", permanent: true },
      { source: "/admin/:path*", destination: "/studio-x7k9/:path*", permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: "/studio-x7k9/dashboard", destination: "/admin" },
      { source: "/studio-x7k9/products/:path*", destination: "/admin/products/:path*" },
      { source: "/studio-x7k9/collections/:path*", destination: "/admin/categories/:path*" },
      { source: "/studio-x7k9/homepage", destination: "/admin/pages" },
      { source: "/studio-x7k9/inquiries", destination: "/admin/inquiries" },
      { source: "/studio-x7k9/media", destination: "/admin/media" },
      { source: "/studio-x7k9/seo", destination: "/admin/seo" },
      { source: "/studio-x7k9/settings", destination: "/admin/settings" },
      { source: "/studio-x7k9/story", destination: "/admin/story" },
    ];
  },
};

export default nextConfig;
