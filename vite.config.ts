import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command }) => ({
  // 部署在 GitHub Pages 的 /shizi/ 子路径下；开发时走根路径
  base: command === 'build' ? '/shizi/' : '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5178,
    host: '127.0.0.1',
    watch: { ignored: ['**/.*.tmpdir/**', '**/.*.tmp', '**/*.tsbuildinfo'] },
  },
}))
