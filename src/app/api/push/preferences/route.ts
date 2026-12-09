import { NextResponse } from 'next/server';

// Constants
import { HttpStatus } from '@/lib/http/constants';

// Services
import { getNotificationPreferences, saveNotificationPreferences } from '@/services/server/push/preferences';
import { NotificationPreferencesSchema } from '@/services/server/push/schema';

// Auth
import { requireUser } from '@/lib/auth/session';

export const GET = async () => {
    const session = await requireUser();
    const preferences = await getNotificationPreferences(session.user.id);

    return NextResponse.json(preferences);
};

export const PATCH = async (request: Request) => {
    const session = await requireUser();
    const body = await request.json() as unknown;
    const parsed = NotificationPreferencesSchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json({
            error: 'Invalid notification preferences.'
        }, {
            status: HttpStatus.BadRequest
        });
    }

    await saveNotificationPreferences(session.user.id, {
        water: parsed.data.water,
        fertilize: parsed.data.fertilize,
        repot: parsed.data.repot
    });

    return NextResponse.json({
        ok: true
    });
};
