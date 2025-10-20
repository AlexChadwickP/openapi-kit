// examples/basic/test.ts
import { createClient } from '@openapi-kit/core';
const api = createClient({
    baseUrl: 'https://petstore3.swagger.io/api/v3'
});
async function demo() {
    try {
        // Fully typed!
        const pets = await api.pet.findByStatus.get({
            query: { status: 'available' }
        });
        console.log('Available pets:', pets);
        // Get specific pet
        if (pets.length > 0) {
            const pet = await api.pet.byPetId(pets[0].id).get();
            console.log('Pet details:', pet);
        }
    }
    catch (error) {
        console.error('Error:', error);
    }
}
demo();
