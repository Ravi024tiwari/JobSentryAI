const defaultBackendUrl =
  process.env.NODE_ENV === 'production'
    ? 'https://jobsentryai-1.onrender.com'
    : 'http://localhost:5000';

const rawBackendUrl =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  defaultBackendUrl;

// Strip trailing /api/v1, /api, or slash so rewrites never double-prefix /api/v1/api/v1
const BACKEND_URL = rawBackendUrl
  .trim()
  .replace(/\/api\/v1\/?$/i, '')
  .replace(/\/api\/?$/i, '')
  .replace(/\/+$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@shared'],
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
