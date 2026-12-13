import {defineConfig} from 'vite';

export default defineConfig({
  assetsInclude:['**/*.glb'],
  base:'/',
  build:{target:'es2022',assetsInlineLimit:0},
});
