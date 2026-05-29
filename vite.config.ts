import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'vite-plugin-electron/simple';
import path from 'path';
import { fileURLToPath } from 'url';
import { leadflowApiPlugin } from './vite-plugins/leadflowApiPlugin';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ command }) => {
  const isDev = command === 'serve';
  const enableElectron =
    process.env.ELECTRON === 'true' ||
    process.env.npm_lifecycle_event === 'electron:dev' ||
    command === 'build';

  return {
  server: {
    port: 3000,
    strictPort: false,
    host: 'localhost',
    open: true,
  },
  preview: {
    port: 3000,
    strictPort: false,
    host: 'localhost',
  },
  plugins: [
    react(),
    ...(isDev ? [leadflowApiPlugin()] : []),
    ...(enableElectron
      ? [
          electron({
            main: {
              entry: 'electron/main.ts',
              vite: {
                build: {
                  outDir: 'dist-electron',
                  rollupOptions: {
                    external: ['electron'],
                  },
                },
              },
            },
            preload: {
              input: 'electron/preload.ts',
              vite: {
                build: {
                  outDir: 'dist-electron',
                  rollupOptions: {
                    output: {
                      entryFileNames: 'preload.js',
                      format: 'cjs',
                    },
                  },
                },
              },
            },
            onstart(args) {
              args.startup();
            },
          }),
        ]
      : []),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  };
});
