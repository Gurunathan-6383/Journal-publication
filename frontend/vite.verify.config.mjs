import { defineConfig, mergeConfig } from 'vite';
import baseConfig from './vite.config.js';

export default defineConfig((env) => {
  const base = typeof baseConfig === 'function' ? baseConfig(env) : baseConfig;
  return mergeConfig(base, {
    server: {
      port: 5175,
      strictPort: true,
      proxy: {
        '/api': { target: 'http://localhost:5055', changeOrigin: true },
        '/uploads': { target: 'http://localhost:5055', changeOrigin: true },
      },
    },
  });
});
