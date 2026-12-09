// Constants
import { SERVICE_WORKER_TIMEOUT_MS } from './constants';

// Types
import type { NotificationPreferences } from '@/types';

export const subscribeToPush = (pushManager: PushManager, applicationServerKey: Uint8Array<ArrayBuffer>): Promise<PushSubscription> => {
    return pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey
    });
};

export const getServiceWorkerRegistration = async (): Promise<ServiceWorkerRegistration | undefined> => {
    if (!('serviceWorker' in navigator)) {
        return;
    }

    let timeout: ReturnType<typeof setTimeout> | undefined;

    const expiration = new Promise<undefined>((resolve) => {
        timeout = setTimeout(() => {
            resolve(undefined);
        }, SERVICE_WORKER_TIMEOUT_MS);
    });

    try {
        return await Promise.race([navigator.serviceWorker.ready, expiration]);
    } catch {
        return;
    } finally {
        clearTimeout(timeout);
    }
};

export const hasNoEnabledCareKinds = (preferences: NotificationPreferences): boolean => {
    return Object.values(preferences).every((isEnabled) => {
        return !isEnabled;
    });
};
