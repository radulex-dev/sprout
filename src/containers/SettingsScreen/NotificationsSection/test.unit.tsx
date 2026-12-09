import type React from 'react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';

// Constants
import { NOTIFICATIONS_LABEL, REMINDERS_INSTALL_HINT_ID } from '../constants';
import { TEST_PUSH_LABEL } from '../TestPushButton/constants';

// Components
import NotificationsSection from './index';
import ToastProvider from '@/design-system/ToastProvider';

// Services
import { InstallPlatform } from '@/services/install';

// Types
import type { NotificationPreferences } from '@/types';

const { checkNotifyMock, fetchMock, fetchPreferencesMock, installMock, notificationsMock, permissionMock, savePreferencesMock, setRemindersEnabledMock } = vi.hoisted(() => {
    return {
        checkNotifyMock: vi.fn(),
        fetchMock: vi.fn(),
        fetchPreferencesMock: vi.fn(),
        installMock: {
            isStandalone: true,
            platform: undefined as InstallPlatform | undefined
        },
        notificationsMock: {
            isOptedOut: false,
            isSubscribed: true,
            isSupported: true
        },
        permissionMock: vi.fn((): NotificationPermission => {
            return 'granted';
        }),
        savePreferencesMock: vi.fn(),
        setRemindersEnabledMock: vi.fn()
    };
});

vi.mock('@/hooks', () => {
    return {
        useInstall: () => {
            return {
                isStandalone: installMock.isStandalone,
                isPhone: false,
                platform: installMock.platform,
                canPrompt: false,
                promptInstall: vi.fn()
            };
        }
    };
});

vi.mock('@/hooks/useNotifications', () => {
    return {
        useNotifications: () => {
            return {
                isSupported: notificationsMock.isSupported,
                permission: permissionMock(),
                isSubscribed: notificationsMock.isSubscribed,
                isOptedOut: notificationsMock.isOptedOut,
                requestPermission: vi.fn(),
                setRemindersEnabled: setRemindersEnabledMock
            };
        }
    };
});

vi.mock('@/services/notifications', () => {
    return {
        checkAndNotify: checkNotifyMock,
        fetchNotificationPreferences: fetchPreferencesMock,
        saveNotificationPreferences: savePreferencesMock
    };
});

const props: React.ComponentProps<typeof NotificationsSection> = {};

const advanceCooldown = async (seconds: number): Promise<void> => {
    for (let remaining = seconds; remaining > 0; remaining -= 1) {
        await act(async () => {
            await vi.advanceTimersByTimeAsync(1000);
        });
    }
};

describe('<NotificationsSection />', () => {
    beforeEach(() => {
        vi.useFakeTimers({
            shouldAdvanceTime: true
        });
        vi.stubGlobal('fetch', fetchMock);
        fetchMock.mockResolvedValue({
            ok: true,
            status: 200
        });
        fetchPreferencesMock.mockResolvedValue({
            water: true,
            fertilize: true,
            repot: true
        });
        savePreferencesMock.mockResolvedValue(true);

        installMock.isStandalone = true;
        installMock.platform = undefined;
        notificationsMock.isOptedOut = false;
        notificationsMock.isSubscribed = true;
        notificationsMock.isSupported = true;
        permissionMock.mockReturnValue('granted');
    });

    it('renders the Notifications row with the preferences switch', () => {
        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        expect(screen.getByText('Notifications')).toBeInTheDocument();
        expect(screen.getByRole('switch', {
            name: NOTIFICATIONS_LABEL
        })).toBeInTheDocument();
    });

    it('locks the reminders toggle and offers the install guide on iPhone until the app is installed', () => {
        installMock.platform = InstallPlatform.Ios;
        installMock.isStandalone = false;

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        expect(screen.getByText('Reminders need Sprout on your Home Screen')).toBeInTheDocument();
        expect(screen.getByRole('switch', {
            name: NOTIFICATIONS_LABEL
        })).toHaveAttribute('aria-disabled', 'true');
        expect(screen.getByRole('switch', {
            name: NOTIFICATIONS_LABEL
        })).toHaveAttribute('aria-describedby', REMINDERS_INSTALL_HINT_ID);
    });

    it('enables the reminders toggle and confirms reminders are on once installed on iPhone', () => {
        installMock.platform = InstallPlatform.Ios;

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        expect(screen.getByRole('switch', {
            name: NOTIFICATIONS_LABEL
        })).not.toHaveAttribute('aria-disabled', 'true');
        expect(screen.getByText('Reminders are on')).toBeInTheDocument();
        expect(screen.queryByText('Reminders need Sprout on your Home Screen')).not.toBeInTheDocument();
    });

    it('explains that notifications are unsupported when installed but the browser lacks support', () => {
        notificationsMock.isSupported = false;

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        expect(screen.getByText('Notifications aren\'t supported in this browser.')).toBeInTheDocument();
        expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    });

    it('explains that notifications are blocked when permission is denied', () => {
        permissionMock.mockReturnValue('denied');

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        expect(screen.getByText('Notifications are blocked. Enable them for this site in your browser settings.')).toBeInTheDocument();
        expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    });

    it('turns reminders off without running a care check', async () => {
        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('switch', {
            name: NOTIFICATIONS_LABEL
        }));

        expect(setRemindersEnabledMock).toHaveBeenCalledTimes(1);
        expect(setRemindersEnabledMock).toHaveBeenCalledWith(false);
        expect(checkNotifyMock).not.toHaveBeenCalled();
    });

    it('turns reminders on and runs a care check', async () => {
        notificationsMock.isOptedOut = true;

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        expect(screen.queryByRole('button', {
            name: TEST_PUSH_LABEL
        })).not.toBeInTheDocument();

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('switch', {
            name: NOTIFICATIONS_LABEL
        }));

        expect(setRemindersEnabledMock).toHaveBeenCalledTimes(1);
        expect(setRemindersEnabledMock).toHaveBeenCalledWith(true);
        expect(checkNotifyMock).toHaveBeenCalledTimes(1);
    });

    it.each([{
        sent: 1,
        expectedCopy: 'Test push sent to 1 device.'
    }, {
        sent: 2,
        expectedCopy: 'Test push sent to 2 devices.'
    }])('shows the success copy when the test push reports sent=$sent', async ({ sent, expectedCopy }) => {
        fetchMock.mockResolvedValue({
            ok: true,
            status: 200,
            json: vi.fn().mockResolvedValue({
                sent
            })
        });

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('button', {
            name: TEST_PUSH_LABEL
        }));

        expect(screen.getByText(expectedCopy)).toBeInTheDocument();

        await advanceCooldown(15);

        expect(screen.getByRole('button', {
            name: TEST_PUSH_LABEL
        })).toBeEnabled();
    });

    it.each([{
        status: 409,
        expectedCopy: 'No push subscription is registered for this device, so reminders cannot reach it.'
    }, {
        status: 502,
        expectedCopy: 'The test push could not be sent.'
    }])('shows the test push failure copy when the route answers $status', async ({ status, expectedCopy }) => {
        fetchMock.mockResolvedValue({
            ok: false,
            status
        });

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('button', {
            name: TEST_PUSH_LABEL
        }));

        expect(screen.getByText(expectedCopy)).toBeInTheDocument();
    });

    it.each([{
        rejection: new Error('Push service unavailable'),
        expectedCopy: 'Push service unavailable'
    }, {
        rejection: 'offline',
        expectedCopy: 'The test push could not be sent.'
    }])('shows the test push failure copy when the request rejects with $rejection', async ({ rejection, expectedCopy }) => {
        fetchMock.mockRejectedValue(rejection);

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('button', {
            name: TEST_PUSH_LABEL
        }));

        expect(screen.getByText(expectedCopy)).toBeInTheDocument();
    });

    it('renders a labelled switch per care kind once the preferences load resolves', async () => {
        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        expect(await screen.findByRole('switch', {
            name: 'Water'
        })).toBeChecked();
        expect(screen.getByRole('switch', {
            name: 'Fertilise'
        })).toBeChecked();
        expect(screen.getByRole('switch', {
            name: 'Repot'
        })).toBeChecked();
    });

    it('disables the care kind switches while a save is in flight, so a second tap sends nothing', async () => {
        let releaseSave: (isSaved: boolean) => void = vi.fn();

        savePreferencesMock.mockReturnValue(new Promise<boolean>((resolve) => {
            releaseSave = resolve;
        }));

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        expect(await screen.findByRole('switch', {
            name: 'Water'
        })).toBeEnabled();

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('switch', {
            name: 'Water'
        }));

        expect(screen.getByRole('switch', {
            name: 'Fertilise'
        })).toHaveAttribute('aria-disabled', 'true');

        await user.click(screen.getByRole('switch', {
            name: 'Fertilise'
        }));

        expect(savePreferencesMock).toHaveBeenCalledTimes(1);

        await act(async () => {
            releaseSave(true);

            await Promise.resolve();
        });
    });

    it('leaves the device master on while at least one care kind stays enabled', async () => {
        fetchPreferencesMock.mockResolvedValue({
            water: true,
            fertilize: true,
            repot: false
        });

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        await waitFor(() => {
            expect(screen.getByRole('switch', {
                name: 'Repot'
            })).not.toBeChecked();
        });

        expect(setRemindersEnabledMock).not.toHaveBeenCalled();
    });

    it('turns the device master off when every care kind is off', async () => {
        fetchPreferencesMock.mockResolvedValue({
            water: false,
            fertilize: false,
            repot: false
        });

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        await waitFor(() => {
            expect(setRemindersEnabledMock).toHaveBeenCalledTimes(1);
        });

        expect(setRemindersEnabledMock).toHaveBeenCalledWith(false);
    });

    it('hides the care kind switches while the device master is off and shows them when it is on', async () => {
        notificationsMock.isOptedOut = true;

        let resolvePreferences: (preferences: NotificationPreferences) => void = vi.fn();

        fetchPreferencesMock.mockReturnValue(new Promise<NotificationPreferences>((resolve) => {
            resolvePreferences = resolve;
        }));

        const { rerender } = render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        await act(async () => {
            resolvePreferences({
                water: true,
                fertilize: true,
                repot: true
            });

            await Promise.resolve();
        });

        expect(screen.queryByRole('switch', {
            name: 'Water'
        })).not.toBeInTheDocument();

        notificationsMock.isOptedOut = false;

        rerender(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        expect(await screen.findByRole('switch', {
            name: 'Water'
        })).toBeInTheDocument();
    });

    it('saves all three care kinds on before enabling reminders when the master is switched on with every kind off', async () => {
        notificationsMock.isOptedOut = true;
        fetchPreferencesMock.mockResolvedValue({
            water: false,
            fertilize: false,
            repot: false
        });

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        const master = await screen.findByRole('switch', {
            name: NOTIFICATIONS_LABEL
        });

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(master);

        await waitFor(() => {
            expect(setRemindersEnabledMock).toHaveBeenCalledWith(true);
        });

        expect(savePreferencesMock).toHaveBeenCalledWith({
            water: true,
            fertilize: true,
            repot: true
        });
        expect(savePreferencesMock.mock.invocationCallOrder.at(0) ?? 0).toBeLessThan(setRemindersEnabledMock.mock.invocationCallOrder.at(0) ?? 0);
    });

    it('does not enable reminders when saving all three care kinds on fails', async () => {
        notificationsMock.isOptedOut = true;
        fetchPreferencesMock.mockResolvedValue({
            water: false,
            fertilize: false,
            repot: false
        });
        savePreferencesMock.mockResolvedValue(false);

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(await screen.findByRole('switch', {
            name: NOTIFICATIONS_LABEL
        }));

        await waitFor(() => {
            expect(savePreferencesMock).toHaveBeenCalledTimes(1);
        });

        expect(setRemindersEnabledMock).not.toHaveBeenCalled();
    });

    it('does not turn the device master off when every care kind is off but the switches are hidden on an uninstalled iPhone', async () => {
        installMock.platform = InstallPlatform.Ios;
        installMock.isStandalone = false;

        let resolvePreferences: (preferences: NotificationPreferences) => void = vi.fn();

        fetchPreferencesMock.mockReturnValue(new Promise<NotificationPreferences>((resolve) => {
            resolvePreferences = resolve;
        }));

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        await act(async () => {
            resolvePreferences({
                water: false,
                fertilize: false,
                repot: false
            });

            await Promise.resolve();
        });

        expect(screen.queryByRole('switch', {
            name: 'Water'
        })).not.toBeInTheDocument();
        expect(setRemindersEnabledMock).not.toHaveBeenCalled();
    });

    it('does not turn the device master off when every care kind is off but the browser lacks notification support', async () => {
        notificationsMock.isSupported = false;

        let resolvePreferences: (preferences: NotificationPreferences) => void = vi.fn();

        fetchPreferencesMock.mockReturnValue(new Promise<NotificationPreferences>((resolve) => {
            resolvePreferences = resolve;
        }));

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        await act(async () => {
            resolvePreferences({
                water: false,
                fertilize: false,
                repot: false
            });

            await Promise.resolve();
        });

        expect(screen.queryByRole('switch')).not.toBeInTheDocument();
        expect(setRemindersEnabledMock).not.toHaveBeenCalled();
    });

    it('does not turn the device master off when every care kind is off but notification permission is denied', async () => {
        permissionMock.mockReturnValue('denied');

        let resolvePreferences: (preferences: NotificationPreferences) => void = vi.fn();

        fetchPreferencesMock.mockReturnValue(new Promise<NotificationPreferences>((resolve) => {
            resolvePreferences = resolve;
        }));

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        await act(async () => {
            resolvePreferences({
                water: false,
                fertilize: false,
                repot: false
            });

            await Promise.resolve();
        });

        expect(screen.queryByRole('switch')).not.toBeInTheDocument();
        expect(setRemindersEnabledMock).not.toHaveBeenCalled();
    });

    it('hides the care kind switches on iPhone until the app is installed', () => {
        installMock.platform = InstallPlatform.Ios;
        installMock.isStandalone = false;

        render(
            <ToastProvider>
                <NotificationsSection {...props} />
            </ToastProvider>
        );

        expect(screen.getByRole('switch', {
            name: NOTIFICATIONS_LABEL
        })).toBeInTheDocument();
        expect(screen.queryByRole('switch', {
            name: 'Water'
        })).not.toBeInTheDocument();
    });
});
