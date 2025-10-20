"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseOpenApiSchema = parseOpenApiSchema;
function parseOpenApiSchema(schema) {
    const paths = [];
    for (const [pathString, pathItem] of Object.entries(schema.paths)) {
        if (!pathItem)
            continue;
        const segments = parsePathSegments(pathString);
        // Define HTTP methods explicitly
        const httpMethods = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'];
        for (const method of httpMethods) {
            const operation = pathItem[method];
            if (!operation)
                continue;
            paths.push({
                path: pathString,
                method: method.toUpperCase(),
                operationId: operation.operationId,
                parameters: resolveParameters(operation.parameters, pathItem.parameters),
                requestBody: operation.requestBody,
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
function parsePathSegments(path) {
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
function resolveParameters(operationParams, pathParams) {
    const params = [...(pathParams || []), ...(operationParams || [])];
    // Filter out $ref objects for now (we'll handle them later)
    return params.filter((p) => !('$ref' in p));
}
