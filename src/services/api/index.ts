import { createFetch } from '@better-fetch/fetch';

// Services
import { schema } from '@/services/api/schema';

export const apiFetch = createFetch({
    schema
});
