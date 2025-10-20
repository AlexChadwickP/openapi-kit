"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// packages/generator/src/test.ts
const parser_js_1 = require("./parser.js");
const generator_js_1 = require("./generator.js");
const fs_1 = require("fs");
const path_1 = require("path");
async function test() {
    // Fetch Petstore schema
    const schema = await fetch('https://petstore3.swagger.io/api/v3/openapi.json').then(r => r.json());
    const parsed = (0, parser_js_1.parseOpenApiSchema)(schema);
    const types = (0, generator_js_1.generateTypes)(parsed);
    // Write to file
    const outputPath = './dist/petstore.d.ts';
    (0, fs_1.mkdirSync)((0, path_1.dirname)(outputPath), { recursive: true });
    (0, fs_1.writeFileSync)(outputPath, types);
    console.log('✅ Types generated at:', outputPath);
    console.log('\nPreview:');
    console.log(types.slice(0, 500) + '...\n');
}
test();
