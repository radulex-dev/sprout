import { useCallback, useEffect, useRef, useState } from 'react';

// Constants
import { DEFAULT_NOTIFICATION_PREFERENCES } from '@/helpers/care/constants';

// Services
import { fetchNotificationPreferences, saveNotificationPreferences } from '@/services/notifications';
import { hasNoEnabledCareKinds } from '@/services/notifications/helpers';

// Types
import { CareKind, type NotificationPreferences } from '@/types';
import type { NotificationPreferencesState, UseNotificationPreferencesOptions } from './types';

export const useNotificationPreferences = (options: UseNotificationPreferencesOptions): NotificationPreferencesState => {
    const { isRemindersOn, isControlVisible, setRemindersEnabled } = options;

    const [preferences, setPreferences] = useState<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFERENCES);
    const [isSaving, setIsSaving] = useState(false);
    const [hasLoadedPreferences, setHasLoadedPreferences] = useState(false);
    const hasRequestedPreferencesRef = useRef(false);

    const isAllCareKindsOff = hasNoEnabledCareKinds(preferences);

    const applyLoadedPreferences = useCallback((loaded: NotificationPreferences) => {
        setPreferences(loaded);
        setHasLoadedPreferences(true);

        if (isControlVisible && isRemindersOn && hasNoEnabledCareKinds(loaded)) {
            void setRemindersEnabled(false);
        }
    }, [isControlVisible, isRemindersOn, setRemindersEnabled]);

    useEffect(() => {
        if (hasRequestedPreferencesRef.current || isSaving) {
            return;
        }

        hasRequestedPreferencesRef.current = true;

        const loadPreferences = async () => {
            const loaded = await fetchNotificationPreferences();

            applyLoadedPreferences(loaded);
        };

        void loadPreferences();
    }, [applyLoadedPreferences, isSaving]);

    const handleToggleCareKind = useCallback(async (kind: CareKind, isEnabled: boolean) => {
        const nextPreferences: NotificationPreferences = {
            ...preferences,
            [kind]: isEnabled
        };

        setPreferences(nextPreferences);
        setIsSaving(true);

        try {
            const isSaved = await saveNotificationPreferences(nextPreferences);

            if (!isSaved) {
                applyLoadedPreferences(await fetchNotificationPreferences());

                return;
            }

            if (isRemindersOn && hasNoEnabledCareKinds(nextPreferences)) {
                void setRemindersEnabled(false);
            }
        } finally {
            setIsSaving(false);
        }
    }, [preferences, applyLoadedPreferences, isRemindersOn, setRemindersEnabled]);

    const handleEnableAllCareKinds = useCallback(async (): Promise<boolean> => {
        setPreferences(DEFAULT_NOTIFICATION_PREFERENCES);
        setIsSaving(true);

        try {
            const isSaved = await saveNotificationPreferences(DEFAULT_NOTIFICATION_PREFERENCES);

            if (!isSaved) {
                applyLoadedPreferences(await fetchNotificationPreferences());
            }

            return isSaved;
        } finally {
            setIsSaving(false);
        }
    }, [applyLoadedPreferences]);

    const handleToggleWaterReminder = useCallback((isEnabled: boolean) => {
        void handleToggleCareKind(CareKind.Water, isEnabled);
    }, [handleToggleCareKind]);

    const handleToggleFertilizeReminder = useCallback((isEnabled: boolean) => {
        void handleToggleCareKind(CareKind.Fertilize, isEnabled);
    }, [handleToggleCareKind]);

    const handleToggleRepotReminder = useCallback((isEnabled: boolean) => {
        void handleToggleCareKind(CareKind.Repot, isEnabled);
    }, [handleToggleCareKind]);

    return {
        preferences,
        isSaving,
        hasLoadedPreferences,
        isAllCareKindsOff,
        handleEnableAllCareKinds,
        handleToggleWaterReminder,
        handleToggleFertilizeReminder,
        handleToggleRepotReminder
    };
};
