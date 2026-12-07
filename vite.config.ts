import path from 'node:path'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { handleGenerateRequest } from './server/aiHandler.ts'

function aiArchitectureEndpointPlugin(): Plugin {
  const attachMiddleware = (
    middlewares: {
      use: (
        route: string,
        fn: (
          req: import('node:http').IncomingMessage,
          res: import('node:http').ServerResponse,
        ) => void,
      ) => void
    },
    mode: string,
  ) => {
    middlewares.use('/api/generate', (req, res) => {
      const fileEnv = loadEnv(mode, process.cwd(), '')
      const mergedEnv = { ...process.env, ...fileEnv }
      void handleGenerateRequest(req, res, mergedEnv)
    })
  }

  return {
    name: 'ai-architecture-endpoint',
    configureServer(server) {
      attachMiddleware(server.middlewares, server.config.mode)
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares, 'production')
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    aiArchitectureEndpointPlugin(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
