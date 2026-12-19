/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  experimental: {
    serverActions: {
      // Server actions carry file uploads (product images, sound files) that
      // exceed the 1 MB default
      bodySizeLimit: '5mb',
    },
  },
}

export default nextConfig
