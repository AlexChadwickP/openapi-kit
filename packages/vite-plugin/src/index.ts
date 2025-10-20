// packages/vite-plugin/src/index.ts
import type { Plugin, ViteDevServer } from 'vite';
import { parseOpenApiSchema, generateTypes } from '@openapi-kit/generator';
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'fs';
import { dirname, resolve, isAbsolute } from 'path';
import type { OpenAPIV3 } from 'openapi-types';

export interface OpenApiPluginOptions {
		schema: string | OpenAPIV3.Document;
		output?: string;
		watch?: boolean;
}

let cachedSchema: OpenAPIV3.Document | null = null;
let lastFetchTime: number = 0;
const CACHE_DURATION = 60 * 1000; // 1 minute cache for URLs

export function openapiPlugin(options: OpenApiPluginOptions): Plugin {
		const {
				schema,
				output = './src/generated/api.d.ts',
				watch = true,
		} = options;

		let root: string;
		let schemaPath: string | null = null;
		let isUrl = false;
		let server: ViteDevServer | undefined;

		async function fetchSchema(): Promise<OpenAPIV3.Document> {
				if (typeof schema === 'string') {
						if (schema.startsWith('http://') || schema.startsWith('https://')) {
								isUrl = true;

								// Cache URL fetches for a short time to avoid hammering APIs
								const now = Date.now();
								if (cachedSchema && (now - lastFetchTime) < CACHE_DURATION) {
										console.log('📦 Using cached schema');
										return cachedSchema; // TypeScript knows it's not null here
								}

								console.log(`📡 Fetching schema from ${schema}...`);
								const response = await fetch(schema);
								if (!response.ok) {
										throw new Error(`Failed to fetch schema: ${response.statusText}`);
								}
								cachedSchema = await response.json();
								lastFetchTime = now;
								return cachedSchema!;
						} else {
								// Load from file
								schemaPath = isAbsolute(schema) ? schema : resolve(root, schema);
								console.log(`📂 Loading schema from ${schemaPath}...`);

								if (!existsSync(schemaPath)) {
										throw new Error(`Schema file not found: ${schemaPath}`);
								}

								const content = readFileSync(schemaPath, 'utf-8');
								return JSON.parse(content);
						}
				} else {
						return schema;
				}
		}

		async function generateTypesFile() {
				console.log('🔧 OpenAPI Kit: Generating types...');

				try {
						const schemaDoc = await fetchSchema();
						const parsed = parseOpenApiSchema(schemaDoc);
						const types = generateTypes(parsed);

						const outputPath = isAbsolute(output) ? output : resolve(root, output);
						mkdirSync(dirname(outputPath), { recursive: true });
						writeFileSync(outputPath, types);

						console.log(`✅ Types generated at ${outputPath}`);
				} catch (error: any) {
						console.error('❌ OpenAPI Kit: Failed to generate types');
						console.error(error.message);
						throw error;
				}
		}

		return {
				name: 'vite-plugin-openapi-kit',

				configResolved(config) {
						root = config.root;
				},

				async buildStart() {
						await generateTypesFile();

						// Watch the schema file if it's local
						if (schemaPath && watch) {
								this.addWatchFile(schemaPath);
						}
				},

				configureServer(devServer) {
						server = devServer;

						// Add command to manually refetch
						server.watcher.on('change', async (file) => {
								if (schemaPath && file === schemaPath) {
										console.log('🔄 Schema file changed, regenerating types...');
										await generateTypesFile();
								}
						});

						// Refetch URL schemas when server restarts
						if (isUrl) {
								console.log('💡 Tip: To refetch the schema, restart the dev server or change a watched file');
						}
				},

				async handleHotUpdate({ file, server }) {
						// Regenerate types if schema file changed
						if (schemaPath && file === schemaPath) {
								console.log('🔄 Schema file changed, regenerating types...');

								try {
										await generateTypesFile();

										// Trigger full reload since types changed
										server.ws.send({
												type: 'full-reload',
										});
								} catch (error: any) {
										console.error('❌ Failed to regenerate types:', error.message);
								}
						}
				},
		};
}

export default openapiPlugin;