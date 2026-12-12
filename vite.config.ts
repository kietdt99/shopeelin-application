import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { resolveViteBasePath, validatePreviewBuildEnvironment } from './scripts/qa/preview-build-config.mjs'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const basePath = process.env.VITE_BASE_PATH ?? env.VITE_BASE_PATH
  const localDesignPreviewStubId = '\0shopeelin-local-design-preview-stub'
  if (mode === 'preview') {
    validatePreviewBuildEnvironment({ ...env, ...process.env })
  }

  return {
    plugins: [
      {
        name: 'local-design-preview-dev-only',
        enforce: 'pre',
        resolveId(source, importer) {
          if (command === 'build' && source === './LocalDesignPreview' && importer?.endsWith('/src/main.tsx')) {
            return localDesignPreviewStubId
          }
          return null
        },
        load(id) {
          if (id === localDesignPreviewStubId) return 'export function LocalDesignPreview() { return null }'
          return null
        },
      },
      react(),
    ],
    base: resolveViteBasePath(command, basePath),
    build: { manifest: true },
  }
})

