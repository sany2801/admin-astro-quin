import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { catalogApi } from './server/catalog-api.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), catalogApi(env.ASTA_STOREFRONT_DIR || process.env.ASTA_STOREFRONT_DIR)],
  }
})
