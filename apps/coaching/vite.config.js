import process from 'node:process'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { siteBuild } from './site-build.js'

export default defineConfig(({ mode }) => ({
  define: {
    'import.meta.env.VERCEL': JSON.stringify(process.env.VERCEL ?? ''),
  },
  plugins: [react(), tailwindcss(), siteBuild(loadEnv(mode, '.', 'VITE_').VITE_SITE_URL)],
}))
