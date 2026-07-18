import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    host: "127.0.0.1",
    port: 43180,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
})
