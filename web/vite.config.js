import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    host: true, // necessário para acessar o Vite de fora do container
    proxy: {
      // No Docker, API_URL=http://api:3000 (nome do serviço no compose)
      '/api': process.env.API_URL || 'http://localhost:3000',
    },
  },
})
