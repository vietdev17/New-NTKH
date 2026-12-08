/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    // Cho phep anh SVG tu CDN ben ngoai (vd. placehold.co trong du lieu seed).
    // Next.js mac dinh tu choi SVG vi ly do XSS, nen bat kem CSP sandbox.
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: '**' },
    ],
  },
  transpilePackages: ['@furniture-vn/shared-types'],
};

module.exports = nextConfig;
