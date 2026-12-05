/** @type {import('next').NextConfig} */

// Baseline security headers for every page and API route.
// A full Content-Security-Policy is a later step: it needs an inventory of
// every script the site loads (analytics, Stripe, Google sign-in) first.
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  // Bloom records voice clips and takes photos, so the microphone and camera stay allowed for this site only.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(self)" },
];

// Child screening and admin data must never be cached by browsers or proxies.
const noStore = [{ key: "Cache-Control", value: "no-store, max-age=0" }];

const nextConfig = {
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/screening/:path*", headers: noStore },
      { source: "/api/admin/:path*", headers: noStore },
      { source: "/admin/:path*", headers: noStore },
    ];
  },
};

module.exports = nextConfig;
