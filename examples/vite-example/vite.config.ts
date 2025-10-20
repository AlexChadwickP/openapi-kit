// vite.config.ts
import { defineConfig } from 'vite';
import { openapiPlugin } from '@openapi-kit/vite-plugin';

export default defineConfig({
		plugins: [
				openapiPlugin({
						schema: 'https://raw.githubusercontent.com/github/rest-api-description/main/descriptions/api.github.com/api.github.com.json',
						output: './src/generated/api.d.ts',
				}),
		],
});