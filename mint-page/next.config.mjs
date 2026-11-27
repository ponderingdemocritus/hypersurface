/** @type {import('next').NextConfig} */
// Images render via a plain <img> from data:/http(s) URIs, so the built-in optimizer is off
// (no per-domain allowlist to maintain). Customize freely.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
const nextConfig = {output: 'export', trailingSlash: true, images: {unoptimized: true}, basePath};
export default nextConfig;
