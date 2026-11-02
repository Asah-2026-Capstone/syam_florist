import { defineConfig } from 'tsup'

// Bundel server menjadi satu file; kode /shared ikut dibundel, dependensi npm tetap eksternal.
export default defineConfig({
  entry: ['src/server.ts'],
  format: ['esm'],
  target: 'node20',
  platform: 'node',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
})
