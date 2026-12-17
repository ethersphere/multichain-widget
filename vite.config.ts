import react from '@vitejs/plugin-react'
import path from 'path'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
    // Empty prefix: RELAY_API_KEY is read here in Node only. It has no VITE_ prefix,
    // so it is never exposed to client code or written into the build output.
    const env = loadEnv(mode, process.cwd(), '')

    return {
        plugins: [react()],
        server: {
            // Local stand-in for the production Relay proxy: `vite` dev server only, not used by `vite build`
            proxy: {
                '/relay-api': {
                    target: 'https://api.relay.link',
                    changeOrigin: true,
                    rewrite: path => path.replace(/^\/relay-api/, ''),
                    headers: env.RELAY_API_KEY ? { 'x-api-key': env.RELAY_API_KEY } : {}
                }
            }
        },
        build: {
            lib: {
                entry: path.resolve(__dirname, 'src/index.tsx'),
                name: 'MultichainWidget',
                formats: ['es', 'umd'],
                fileName: format => `multichain-widget.${format}.js`
            },
            rollupOptions: {
                external: ['react', 'react-dom'],
                output: {
                    globals: {
                        react: 'React',
                        'react-dom': 'ReactDOM'
                    }
                }
            }
        }
    }
})
