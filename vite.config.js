import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:1234",
        changeOrigin: true,
        // don't strip /v1, just remove the /api prefix
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
})
