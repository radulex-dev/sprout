import 'server-only';
import { eq } from 'drizzle-orm';

// Constants
import { DEFAULT_NOTIFICATION_PREFERENCES } from '@/helpers/care/constants';

// Database
import { database } from '@/lib/db';
import { notificationPreferences } from '@/lib/db/schema';

// Types
import { CareKind, type NotificationPreferences } from '@/types';

export const getNotificationPreferences = async (userId: string): Promise<NotificationPreferences> => {
    const rows = await database
        .select()
        .from(notificationPreferences)
        .where(eq(notificationPreferences.userId, userId));
    const row = rows.at(0);

    if (!row) {
        return {
            ...DEFAULT_NOTIFICATION_PREFERENCES
        };
    }

    return {
        [CareKind.Water]: row.water,
        [CareKind.Fertilize]: row.fertilize,
        [CareKind.Repot]: row.repot
    };
};

export const saveNotificationPreferences = async (userId: string, preferences: NotificationPreferences): Promise<void> => {
    const columns = {
        water: preferences[CareKind.Water],
        fertilize: preferences[CareKind.Fertilize],
        repot: preferences[CareKind.Repot]
    };

    await database
        .insert(notificationPreferences)
        .values({
            userId,
            ...columns
        })
        .onConflictDoUpdate({
            target: notificationPreferences.userId,
            set: columns
        });
};
