/** @type {import('next').NextConfig} */
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const nextConfig = {
  experimental: {
    // صور الأجهزة والأوراق بتتصغّر في المتصفح قبل الرفع، لكن نسيب هامش أمان
    serverActions: { bodySizeLimit: '6mb' },
  },
  images: {
    remotePatterns: supabaseHost ? [{ protocol: 'https', hostname: supabaseHost }] : [],
  },
};

export default nextConfig;
