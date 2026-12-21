import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue';
const path = relative => fileURLToPath(new URL(relative,import.meta.url));
export default defineConfig({
  root:path('../../../'),
  plugins:[vue()],
  build:{target:'es2022',rollupOptions:{input:{app:path('../../../index.html'),ui01:path('./index.html')}}}
});
