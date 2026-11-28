import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, '.', '')
  const demo = mode === 'demo' || env.VITE_DJUA_MODE === 'demo'
  const base = command === 'build' ? env.VITE_DJUA_BASE_PATH || (demo ? '/djua/' : '/') : '/'
  return {
    base,
    plugins: [react(), {
      name: 'pages-route-fallback',
      apply: 'build',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: '404.html',
          source: '<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><script>' +
            'const base=' + JSON.stringify(base) + ';' +
            'const route=location.pathname.slice(base.length-1)+location.search;' +
            'location.replace(base+"?__djua_route="+encodeURIComponent(route)+location.hash);</script>',
        })
      },
    }],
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
