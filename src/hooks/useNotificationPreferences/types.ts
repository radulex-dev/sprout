// Types
import type { NotificationPreferences } from '@/types';

export interface UseNotificationPreferencesOptions {
    isRemindersOn: boolean;
    isControlVisible: boolean;
    setRemindersEnabled: (isEnabled: boolean) => Promise<void>;
}

export interface NotificationPreferencesState {
    preferences: NotificationPreferences;
    isSaving: boolean;
    hasLoadedPreferences: boolean;
    isAllCareKindsOff: boolean;
    handleEnableAllCareKinds: () => Promise<boolean>;
    handleToggleWaterReminder: (isEnabled: boolean) => void;
    handleToggleFertilizeReminder: (isEnabled: boolean) => void;
    handleToggleRepotReminder: (isEnabled: boolean) => void;
}
