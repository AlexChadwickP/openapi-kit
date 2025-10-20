// packages/core/src/index.ts
export interface ClientConfig {
		baseUrl: string;
		headers?: Record<string, string>;
		fetch?: typeof fetch;
}

export interface RequestOptions {
		params?: Record<string, any>;
		query?: Record<string, any>;
		body?: any;
		headers?: Record<string, string>;
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export class ApiClient {
		private pathSegments: string[] = [];

		constructor(private config: ClientConfig) {}

		private createProxy(segments: string[] = []): any {
				const self = this;

				return new Proxy(function() {}, {
						get(_, prop: string | symbol) {
								if (typeof prop === 'symbol') return undefined;

								const propStr = prop.toString();

								// HTTP method handlers
								const httpMethods = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'];
								if (httpMethods.includes(propStr)) {
										return (options?: RequestOptions) =>
												self.request(propStr.toUpperCase() as HttpMethod, segments, options);
								}

								// Handle byId, bySlug, etc. for path parameters
								if (propStr.startsWith('by')) {
										return (value: string | number) => {
												return self.createProxy([...segments, String(value)]);
										};
								}

								// Nested resource
								return self.createProxy([...segments, propStr]);
						},

						// Handle direct calls like api.users(123)
						apply(_, __, args: any[]) {
								if (args.length === 1) {
										return self.createProxy([...segments, String(args[0])]);
								}
								throw new Error('Invalid usage');
						}
				});
		}

		private async request(
				method: HttpMethod,
				pathSegments: string[],
				options: RequestOptions = {}
		): Promise<any> {
				// Build URL
				let url = `${this.config.baseUrl}/${pathSegments.join('/')}`;

				// Add query parameters
				if (options.query) {
						const searchParams = new URLSearchParams();
						Object.entries(options.query).forEach(([key, value]) => {
								if (value !== undefined && value !== null) {
										searchParams.append(key, String(value));
								}
						});
						const queryString = searchParams.toString();
						if (queryString) {
								url += `?${queryString}`;
						}
				}

				// Merge headers
				const headers = {
						'Content-Type': 'application/json',
						...this.config.headers,
						...options.headers,
				};

				// Make request
				const fetchFn = this.config.fetch || fetch;
				const response = await fetchFn(url, {
						method,
						headers,
						body: options.body ? JSON.stringify(options.body) : undefined,
				});

				// Handle response
				if (!response.ok) {
						throw new ApiError(response.status, response.statusText, await response.text());
				}

				// Parse JSON if content-type indicates JSON
				const contentType = response.headers.get('content-type');
				if (contentType?.includes('application/json')) {
						return response.json();
				}

				return response.text();
		}

		// Factory method
		static create(config: ClientConfig): any {
				const client = new ApiClient(config);
				return client.createProxy();
		}
}

export class ApiError extends Error {
		constructor(
				public status: number,
				public statusText: string,
				public body: string
		) {
				super(`API Error ${status}: ${statusText}`);
				this.name = 'ApiError';
		}
}

// Export factory function
export function createClient<TApi = any>(config: ClientConfig): TApi {
		return ApiClient.create(config) as TApi;
}