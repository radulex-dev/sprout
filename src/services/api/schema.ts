import * as z from 'zod';
import { createSchema } from '@better-fetch/fetch';

export const NotificationPreferencesSchema = z.object({
    water: z.boolean(),
    fertilize: z.boolean(),
    repot: z.boolean()
}).strict();

export const schema = createSchema({
    '/api/push/preferences': {
        output: NotificationPreferencesSchema
    },
    '@patch/api/push/preferences': {
        input: NotificationPreferencesSchema,
        output: z.object({
            ok: z.boolean()
        })
    }
});
