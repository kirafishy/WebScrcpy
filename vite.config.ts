import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { createAiProviderProxyMiddleware } from './src/ai/ai-provider-proxy'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'ai-provider-proxy',
      configureServer(server) {
        server.middlewares.use('/api/ai-provider', createAiProviderProxyMiddleware())
      },
    },
  ],
})
