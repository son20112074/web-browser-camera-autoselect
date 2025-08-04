import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': '/src'
    }
  },
  optimizeDeps: {
    include: ['vue']
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: [
      'f6bbb3bc2caa.ngrok-free.app', 
      '5e38952efb11.ngrok-free.app',
      'comforting-narwhal-5c819f.netlify.app',
      'localhost',          
      '::1',                
    ]
  }
}) 