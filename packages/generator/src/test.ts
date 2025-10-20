// packages/generator/src/test.ts
import { parseOpenApiSchema } from './parser.js';
import { generateTypes } from './generator.js';
import { writeFileSync, mkdirSync } from 'fs';
import { dirname } from 'path';

async function test() {
		// Fetch Petstore schema
		const schema = await fetch(
				'https://petstore3.swagger.io/api/v3/openapi.json'
		).then(r => r.json());

		const parsed = parseOpenApiSchema(schema);
		const types = generateTypes(parsed);

		// Write to file
		const outputPath = './dist/petstore.d.ts';
		mkdirSync(dirname(outputPath), { recursive: true });
		writeFileSync(outputPath, types);

		console.log('✅ Types generated at:', outputPath);
		console.log('\nPreview:');
		console.log(types.slice(0, 500) + '...\n');
}

test();