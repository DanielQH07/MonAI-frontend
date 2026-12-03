import { readFileSync } from 'node:fs';

const vercelConfig = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const apiRewrite = vercelConfig.rewrites.find(({ source }) => source === '/api/:path*');
const proxy = {
  '/api': {
    target: process.env.API_TARGET || new URL(apiRewrite.destination).origin,
    changeOrigin: true,
  },
};

export default {
  server: { port: 3000, proxy },
  preview: { proxy },
  build: { outDir: 'dist', emptyOutDir: true },
};
