// packages/generator/src/parser.ts
import type { OpenAPIV3 } from 'openapi-types';

export interface ParsedPath {
		path: string;
		method: string;
		operationId?: string;
		parameters?: OpenAPIV3.ParameterObject[];
		requestBody?: OpenAPIV3.RequestBodyObject;
		responses: OpenAPIV3.ResponsesObject;
		segments: PathSegment[];
}

export interface PathSegment {
		name: string;
		isParameter: boolean;
		parameterName?: string;
}

export interface ParsedSchema {
		paths: ParsedPath[];
		components?: OpenAPIV3.ComponentsObject;
}

export function parseOpenApiSchema(schema: OpenAPIV3.Document): ParsedSchema {
		const paths: ParsedPath[] = [];

		for (const [pathString, pathItem] of Object.entries(schema.paths)) {
				if (!pathItem) continue;

				const segments = parsePathSegments(pathString);

				// Define HTTP methods explicitly
				const httpMethods = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'] as const;
				type HttpMethod = typeof httpMethods[number];

				for (const method of httpMethods) {
						const operation = pathItem[method];
						if (!operation) continue;

						paths.push({
								path: pathString,
								method: method.toUpperCase(),
								operationId: operation.operationId,
								parameters: resolveParameters(operation.parameters, pathItem.parameters),
								requestBody: operation.requestBody as OpenAPIV3.RequestBodyObject,
								responses: operation.responses,
								segments,
						});
				}
		}

		return {
				paths,
				components: schema.components,
		};
}

function parsePathSegments(path: string): PathSegment[] {
		// Remove leading slash and split
		const segments = path.replace(/^\//, '').split('/');

		return segments.map(segment => {
				const isParameter = segment.startsWith('{') && segment.endsWith('}');
				return {
						name: isParameter ? segment.slice(1, -1) : segment,
						isParameter,
						parameterName: isParameter ? segment.slice(1, -1) : undefined,
				};
		});
}

function resolveParameters(
		operationParams?: (OpenAPIV3.ReferenceObject | OpenAPIV3.ParameterObject)[],
		pathParams?: (OpenAPIV3.ReferenceObject | OpenAPIV3.ParameterObject)[]
): OpenAPIV3.ParameterObject[] {
		const params = [...(pathParams || []), ...(operationParams || [])];

		// Filter out $ref objects for now (we'll handle them later)
		return params.filter(
				(p): p is OpenAPIV3.ParameterObject => !('$ref' in p)
		);
}