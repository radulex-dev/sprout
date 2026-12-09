import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

// Hooks
import { useNotificationPreferences } from './index';

// Types
import type { UseNotificationPreferencesOptions } from './types';
import { CareKind, type NotificationPreferences } from '@/types';

const { fetchPreferencesMock, savePreferencesMock, setRemindersEnabledMock } = vi.hoisted(() => {
    return {
        fetchPreferencesMock: vi.fn(),
        savePreferencesMock: vi.fn(),
        setRemindersEnabledMock: vi.fn()
    };
});

vi.mock('@/services/notifications', () => {
    return {
        fetchNotificationPreferences: fetchPreferencesMock,
        saveNotificationPreferences: savePreferencesMock
    };
});

const props: UseNotificationPreferencesOptions = {
    isRemindersOn: true,
    isControlVisible: true,
    setRemindersEnabled: setRemindersEnabledMock
};

describe('useNotificationPreferences', () => {
    beforeEach(() => {
        vi.useFakeTimers({
            shouldAdvanceTime: true
        });
        fetchPreferencesMock.mockResolvedValue({
            water: true,
            fertilize: true,
            repot: true
        });
        savePreferencesMock.mockResolvedValue(true);
    });

    it('keeps the preferences unloaded until the record resolves, then exposes it', async () => {
        let resolvePreferences: (preferences: NotificationPreferences) => void = vi.fn();

        fetchPreferencesMock.mockReturnValue(new Promise<NotificationPreferences>((resolve) => {
            resolvePreferences = resolve;
        }));

        const { result } = renderHook((hookProps: UseNotificationPreferencesOptions) => {
            return useNotificationPreferences(hookProps);
        }, {
            initialProps: props
        });

        expect(result.current.hasLoadedPreferences).toBe(false);
        expect(result.current.isAllCareKindsOff).toBe(false);

        await act(async () => {
            resolvePreferences({
                water: true,
                fertilize: true,
                repot: true
            });

            await Promise.resolve();
        });

        expect(result.current.hasLoadedPreferences).toBe(true);
        expect(result.current.preferences[CareKind.Water]).toBe(true);
        expect(result.current.preferences[CareKind.Fertilize]).toBe(true);
        expect(result.current.preferences[CareKind.Repot]).toBe(true);
    });

    it('saves the full preference record and applies it when a care kind is switched off', async () => {
        const { result } = renderHook((hookProps: UseNotificationPreferencesOptions) => {
            return useNotificationPreferences(hookProps);
        }, {
            initialProps: props
        });

        await waitFor(() => {
            expect(result.current.hasLoadedPreferences).toBe(true);
        });

        await act(async () => {
            result.current.handleToggleWaterReminder(false);

            await Promise.resolve();
        });

        expect(savePreferencesMock).toHaveBeenCalledTimes(1);
        expect(savePreferencesMock).toHaveBeenCalledWith({
            water: false,
            fertilize: true,
            repot: true
        });
        expect(result.current.preferences[CareKind.Water]).toBe(false);
        expect(result.current.isSaving).toBe(false);
    });

    it('leaves isSaving true for the whole save so the switches stay disabled', async () => {
        let releaseSave: (isSaved: boolean) => void = vi.fn();

        savePreferencesMock.mockReturnValue(new Promise<boolean>((resolve) => {
            releaseSave = resolve;
        }));

        const { result } = renderHook((hookProps: UseNotificationPreferencesOptions) => {
            return useNotificationPreferences(hookProps);
        }, {
            initialProps: props
        });

        await waitFor(() => {
            expect(result.current.hasLoadedPreferences).toBe(true);
        });

        await act(async () => {
            result.current.handleToggleWaterReminder(false);

            await Promise.resolve();
        });

        expect(result.current.isSaving).toBe(true);

        await act(async () => {
            releaseSave(true);

            await Promise.resolve();
        });

        expect(result.current.isSaving).toBe(false);
    });

    it('resyncs to the server record instead of a snapshot when the save is rejected', async () => {
        fetchPreferencesMock
            .mockResolvedValueOnce({
                water: true,
                fertilize: true,
                repot: true
            })
            .mockResolvedValueOnce({
                water: true,
                fertilize: false,
                repot: true
            });
        savePreferencesMock.mockResolvedValue(false);

        const { result } = renderHook((hookProps: UseNotificationPreferencesOptions) => {
            return useNotificationPreferences(hookProps);
        }, {
            initialProps: props
        });

        await waitFor(() => {
            expect(result.current.hasLoadedPreferences).toBe(true);
        });

        await act(async () => {
            result.current.handleToggleWaterReminder(false);

            await Promise.resolve();
        });

        expect(result.current.preferences[CareKind.Fertilize]).toBe(false);
        expect(result.current.preferences[CareKind.Water]).toBe(true);
    });

    it('does not turn the device master off when the save is rejected', async () => {
        fetchPreferencesMock
            .mockResolvedValueOnce({
                water: true,
                fertilize: false,
                repot: false
            })
            .mockResolvedValueOnce({
                water: true,
                fertilize: false,
                repot: false
            });
        savePreferencesMock.mockResolvedValue(false);

        const { result } = renderHook((hookProps: UseNotificationPreferencesOptions) => {
            return useNotificationPreferences(hookProps);
        }, {
            initialProps: props
        });

        await waitFor(() => {
            expect(result.current.hasLoadedPreferences).toBe(true);
        });

        await act(async () => {
            result.current.handleToggleWaterReminder(false);

            await Promise.resolve();
        });

        expect(result.current.preferences[CareKind.Water]).toBe(true);
        expect(setRemindersEnabledMock).not.toHaveBeenCalled();
    });

    it('turns the device master off when the last enabled care kind is switched off', async () => {
        fetchPreferencesMock.mockResolvedValue({
            water: true,
            fertilize: false,
            repot: false
        });

        const { result } = renderHook((hookProps: UseNotificationPreferencesOptions) => {
            return useNotificationPreferences(hookProps);
        }, {
            initialProps: props
        });

        await waitFor(() => {
            expect(result.current.preferences[CareKind.Fertilize]).toBe(false);
        });

        await act(async () => {
            result.current.handleToggleWaterReminder(false);

            await Promise.resolve();
        });

        expect(setRemindersEnabledMock).toHaveBeenCalledWith(false);
        expect(result.current.isAllCareKindsOff).toBe(true);
    });

    it('saves the all-on record and reports success when enabling every care kind', async () => {
        fetchPreferencesMock.mockResolvedValue({
            water: false,
            fertilize: false,
            repot: false
        });

        const { result } = renderHook((hookProps: UseNotificationPreferencesOptions) => {
            return useNotificationPreferences(hookProps);
        }, {
            initialProps: props
        });

        await waitFor(() => {
            expect(result.current.isAllCareKindsOff).toBe(true);
        });

        let isSaved = false;

        await act(async () => {
            isSaved = await result.current.handleEnableAllCareKinds();

            await Promise.resolve();
        });

        expect(isSaved).toBe(true);
        expect(savePreferencesMock).toHaveBeenCalledWith({
            water: true,
            fertilize: true,
            repot: true
        });
        expect(result.current.isAllCareKindsOff).toBe(false);
    });

    it('reports failure and resyncs when saving the all-on record is rejected', async () => {
        fetchPreferencesMock.mockResolvedValue({
            water: false,
            fertilize: false,
            repot: false
        });
        savePreferencesMock.mockResolvedValue(false);

        const { result } = renderHook((hookProps: UseNotificationPreferencesOptions) => {
            return useNotificationPreferences(hookProps);
        }, {
            initialProps: props
        });

        await waitFor(() => {
            expect(result.current.isAllCareKindsOff).toBe(true);
        });

        let isSaved = true;

        await act(async () => {
            isSaved = await result.current.handleEnableAllCareKinds();

            await Promise.resolve();
        });

        expect(isSaved).toBe(false);
        expect(result.current.isAllCareKindsOff).toBe(true);
    });

    it('does not turn the device master off when the control is hidden', async () => {
        fetchPreferencesMock.mockResolvedValue({
            water: false,
            fertilize: false,
            repot: false
        });

        const { result } = renderHook((hookProps: UseNotificationPreferencesOptions) => {
            return useNotificationPreferences(hookProps);
        }, {
            initialProps: {
                ...props,
                isControlVisible: false
            }
        });

        await waitFor(() => {
            expect(result.current.hasLoadedPreferences).toBe(true);
        });

        expect(result.current.isAllCareKindsOff).toBe(true);
        expect(setRemindersEnabledMock).not.toHaveBeenCalled();
    });

    it('does not turn the device master off when reminders are already off', async () => {
        fetchPreferencesMock.mockResolvedValue({
            water: false,
            fertilize: false,
            repot: false
        });

        const { result } = renderHook((hookProps: UseNotificationPreferencesOptions) => {
            return useNotificationPreferences(hookProps);
        }, {
            initialProps: {
                ...props,
                isRemindersOn: false
            }
        });

        await waitFor(() => {
            expect(result.current.hasLoadedPreferences).toBe(true);
        });

        expect(result.current.isAllCareKindsOff).toBe(true);
        expect(setRemindersEnabledMock).not.toHaveBeenCalled();
    });
});
