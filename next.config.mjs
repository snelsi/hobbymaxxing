import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

export default withNextIntl({
  // Keep the original host on locale rewrites when Next is bound to a loopback IP.
  skipProxyUrlNormalize: true,
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/og/*": ["./public/hobby-media/**/*.{avif,jpg,jpeg,png,webp}"],
  },
  turbopack: {
    rules: {
      "*.css": {
        condition: { not: "foreign" },
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
});
