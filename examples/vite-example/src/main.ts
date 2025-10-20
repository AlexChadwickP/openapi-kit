// src/main.ts
import { createClient } from '@openapi-kit/core';
import type { ApiClient } from './generated/api';

const api = createClient<ApiClient>({
		baseUrl: 'https://api.github.com',
		headers: {
				'Accept': 'application/vnd.github+json',
		}
});

async function main() {
		console.log('🐙 Testing GitHub API...\n');

		try {
				// Public endpoint - no auth needed
				const user = await api.users.byUsername('torvalds').get();
				console.log('Linus Torvalds:', user);

				const repos = await api.users.byUsername('torvalds').repos.get();
				console.log(`\nRepos: ${repos.length}`);

				console.log('\n✅ Success!');
		} catch (error: any) {
				console.error('❌ Error:', error.message);
		}
}

main();