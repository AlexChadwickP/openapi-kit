// examples/basic/simple-test.ts
import { createClient } from '@openapi-kit/core';

// JSONPlaceholder doesn't have OpenAPI types, but we can test the runtime
const api = createClient({
		baseUrl: 'https://jsonplaceholder.typicode.com'
});

async function test() {
		try {
				console.log('📝 Fetching posts...\n');

				const posts = await api.posts.get();
				console.log(`Found ${posts.length} posts`);
				console.log('First post:', posts[0]);

				console.log('\n🔍 Fetching specific post...\n');
				const post = await api.posts.byId(1).get();
				console.log('Post 1:', post);

				console.log('\n✅ Client is working perfectly!');
		} catch (error: any) {
				console.error('❌ Error:', error.message);
		}
}

test();