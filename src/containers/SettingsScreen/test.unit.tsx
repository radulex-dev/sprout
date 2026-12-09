import type React from 'react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';

// Components
import SettingsScreen from './index';
import ToastProvider from '@/design-system/ToastProvider';

// Mocks
import { makePlant } from '@test/vitest/data/plant.mock';

// Services
import { InstallPlatform } from '@/services/install';

const { fetchMock, installMock, promptInstallMock, pushMock, signOutMock } = vi.hoisted(() => {
    return {
        fetchMock: vi.fn(),
        installMock: {
            canPrompt: false,
            isStandalone: true,
            platform: undefined as InstallPlatform | undefined
        },
        promptInstallMock: vi.fn(),
        pushMock: vi.fn(),
        signOutMock: vi.fn(() => {
            return Promise.resolve();
        })
    };
});

vi.mock('next/navigation', () => {
    return {
        useRouter: () => {
            return {
                push: pushMock,
                refresh: vi.fn()
            };
        }
    };
});

vi.mock('@/hooks', () => {
    return {
        useInstall: () => {
            return {
                isStandalone: installMock.isStandalone,
                isPhone: false,
                platform: installMock.platform,
                canPrompt: installMock.canPrompt,
                promptInstall: promptInstallMock
            };
        }
    };
});

vi.mock('./NotificationsSection', () => {
    return {
        default: () => {
            return 'notifications';
        }
    };
});

vi.mock('@/lib/auth/auth-client', () => {
    return {
        authClient: {
            signOut: signOutMock
        }
    };
});

const props: React.ComponentProps<typeof SettingsScreen> = {
    plants: [makePlant()],
    user: {
        name: 'Ada Lovelace',
        email: 'ada@example.test',
        emailVerified: false
    }
};

const advanceCooldown = async (seconds: number): Promise<void> => {
    for (let remaining = seconds; remaining > 0; remaining -= 1) {
        await act(async () => {
            await vi.advanceTimersByTimeAsync(1000);
        });
    }
};

describe('<SettingsScreen />', () => {
    beforeEach(() => {
        vi.useFakeTimers({
            shouldAdvanceTime: true
        });
        vi.stubGlobal('fetch', fetchMock);
        fetchMock.mockResolvedValue({
            ok: true,
            status: 200
        });

        installMock.canPrompt = false;
        installMock.isStandalone = true;
        installMock.platform = undefined;
    });

    it('requests one verification email and blocks a resend while the cooldown runs', async () => {
        render(
            <ToastProvider>
                <SettingsScreen {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('button', {
            name: 'Verify account'
        }));

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith('/api/email/resend-verification', {
            method: 'POST'
        });
        expect(screen.getByText('Verification email requested. Check your inbox.')).toBeInTheDocument();
        expect(screen.getByRole('button', {
            name: 'Try again in 60s'
        })).toBeDisabled();

        await user.click(screen.getByRole('button', {
            name: 'Try again in 60s'
        }));

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('counts the cooldown down and re-enables the verify control after 60 seconds', async () => {
        render(
            <ToastProvider>
                <SettingsScreen {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('button', {
            name: 'Verify account'
        }));

        expect(screen.getByRole('button', {
            name: 'Try again in 60s'
        })).toBeDisabled();

        await advanceCooldown(1);

        expect(screen.getByRole('button', {
            name: 'Try again in 59s'
        })).toBeDisabled();

        await advanceCooldown(59);

        expect(screen.getByRole('button', {
            name: 'Verify account'
        })).toBeEnabled();
    });

    it.each([{
        status: 503,
        expectedCopy: 'Email delivery is not configured on this server.'
    }, {
        status: 409,
        expectedCopy: 'This address is already verified.'
    }])('shows the server message when the route answers $status', async ({ status, expectedCopy }) => {
        fetchMock.mockResolvedValue({
            ok: false,
            status
        });

        render(
            <ToastProvider>
                <SettingsScreen {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('button', {
            name: 'Verify account'
        }));

        expect(screen.getByText(expectedCopy)).toBeInTheDocument();
    });

    it('shows the failure copy when the route answers an unexpected status', async () => {
        fetchMock.mockResolvedValue({
            ok: false,
            status: 500
        });

        render(
            <ToastProvider>
                <SettingsScreen {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('button', {
            name: 'Verify account'
        }));

        expect(screen.getByText('The verification email could not be sent.')).toBeInTheDocument();
    });

    it('shows the failure copy when the request rejects', async () => {
        fetchMock.mockRejectedValue(new Error('Failed to fetch'));

        render(
            <ToastProvider>
                <SettingsScreen {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('button', {
            name: 'Verify account'
        }));

        expect(screen.getByText('Failed to fetch')).toBeInTheDocument();
    });

    it('shows the fallback failure copy when the verification request rejects with a non-Error', async () => {
        fetchMock.mockRejectedValue('offline');

        render(
            <ToastProvider>
                <SettingsScreen {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('button', {
            name: 'Verify account'
        }));

        expect(screen.getByText('The verification email could not be sent.')).toBeInTheDocument();
    });

    it('signs out and sends the user to the login screen', async () => {
        render(
            <ToastProvider>
                <SettingsScreen {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('button', {
            name: 'Log out'
        }));

        expect(signOutMock).toHaveBeenCalledTimes(1);
        expect(pushMock).toHaveBeenCalledWith('/login');
    });

    it('prompts the install flow when the browser can prompt', async () => {
        installMock.canPrompt = true;
        installMock.isStandalone = false;

        render(
            <ToastProvider>
                <SettingsScreen {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('button', {
            name: 'Install'
        }));

        expect(promptInstallMock).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    it('opens the install guide and closes it when dismissed', async () => {
        installMock.isStandalone = false;

        render(
            <ToastProvider>
                <SettingsScreen {...props} />
            </ToastProvider>
        );

        const user = userEvent.setup({
            advanceTimers: (delay) => {
                vi.advanceTimersByTime(delay);
            }
        });

        await user.click(screen.getByRole('button', {
            name: 'Show steps'
        }));

        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
        expect(screen.getByText('Install Sprout to get the full-screen app experience on your device.')).toBeInTheDocument();

        await user.click(screen.getByRole('button', {
            name: 'Got it'
        }));

        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    it('shows the installed status instead of install actions when the app is already installed', () => {
        render(
            <ToastProvider>
                <SettingsScreen {...props} />
            </ToastProvider>
        );

        expect(screen.getByText('Installed on this device')).toBeInTheDocument();
        expect(screen.queryByRole('button', {
            name: 'Show steps'
        })).not.toBeInTheDocument();
    });
});
