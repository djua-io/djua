import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, '.', '')
  const demo = mode === 'demo' || env.VITE_DJUA_MODE === 'demo'
  return {
    base: command === 'build' && demo ? '/djua/' : '/',
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: env.DJUA_API_PROXY || 'http://127.0.0.1:8080',
          changeOrigin: true,
          configure(proxy) {
            proxy.on('proxyReq', (upstream, request) => {
              // Spring sees the upstream origin. This browser request already matched Vite's origin.
              if (request.headers.origin === 'http://' + request.headers.host) upstream.removeHeader('Origin')
            })
          },
        },
      },
      watch: { ignored: ['**/tmp/**'] },
    },
  }
})
