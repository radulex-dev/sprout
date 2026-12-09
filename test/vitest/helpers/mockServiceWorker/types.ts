export interface NotificationStub {
    permission: NotificationPermission;
}

export interface ServiceWorkerRegistrationStub {
    pushManager: PushManager;
}

export interface ServiceWorkerStub {
    ready: Promise<ServiceWorkerRegistrationStub>;
}
