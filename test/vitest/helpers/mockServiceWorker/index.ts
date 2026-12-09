import { vi } from 'vitest';

// Types
import type { NotificationStub, ServiceWorkerRegistrationStub, ServiceWorkerStub } from './types';

export const stubServiceWorker = (pushManager: PushManager, ready: Promise<ServiceWorkerRegistrationStub> = Promise.resolve({
    pushManager
})): void => {
    const notificationStub: NotificationStub = {
        permission: 'granted'
    };
    const serviceWorkerStub: ServiceWorkerStub = {
        ready
    };

    vi.stubGlobal('Notification', notificationStub);

    Object.defineProperty(globalThis.navigator, 'serviceWorker', {
        configurable: true,
        value: serviceWorkerStub
    });
};

export const unstubServiceWorker = (): void => {
    Reflect.deleteProperty(globalThis.navigator, 'serviceWorker');
};
