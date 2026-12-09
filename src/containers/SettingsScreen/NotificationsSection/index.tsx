import classNames from 'classnames';
import React, { useCallback, useEffect, useState } from 'react';
import { Info } from 'lucide-react';

// Constants
import { CARE_KINDS_CAPTION, CARE_KINDS_CAPTION_ID, NOTIFICATIONS_DESCRIPTION, NOTIFICATIONS_LABEL, REMINDERS_INSTALL_HINT_ID, TEST_PUSH_COOLDOWN_SECONDS } from '../constants';
import { CARE_META } from '@/helpers/care/constants';
import { ToastVariant } from '@/design-system/Toast/constants';

// Components
import NotificationsFooter from './NotificationsFooter';
import Popover from '@/design-system/Popover';
import Switch from '@/design-system/Switch';

// Hooks
import { useInstall } from '@/hooks';
import { useNotificationPreferences } from '@/hooks/useNotificationPreferences';
import { useNotifications } from '@/hooks/useNotifications';
import { useToast } from '@/design-system/hooks/useToast';

// Services
import { InstallPlatform } from '@/services/install';
import { checkAndNotify } from '@/services/notifications';

// Styles
import styles from './styles.module.css';

// Types
import { CareKind } from '@/types';

export type Props = React.ComponentProps<'div'>;

const NotificationsSection: React.FunctionComponent<Props> = ({ className, ...props }) => {
    const classes = classNames(styles.root, className);

    const showToast = useToast();
    const { isStandalone, platform } = useInstall();
    const { isSupported, permission, isSubscribed, isOptedOut, setRemindersEnabled } = useNotifications();
    const [testCooldown, setTestCooldown] = useState(0);

    const isRemindersGated = platform === InstallPlatform.Ios && isStandalone === false;
    const isOn = permission === 'granted' && isSubscribed && !isOptedOut;
    const isMasterSwitchVisible = !isRemindersGated && isSupported === true && permission !== 'denied';
    const isCareKindsControlVisible = !isRemindersGated && isSupported === true && permission !== 'denied';
    const hasFooter = isRemindersGated || isSupported === false || permission === 'denied' || isOn;
    const { preferences, isSaving, hasLoadedPreferences, isAllCareKindsOff, handleEnableAllCareKinds, handleToggleWaterReminder, handleToggleFertilizeReminder, handleToggleRepotReminder } = useNotificationPreferences({
        isRemindersOn: isOn,
        isControlVisible: isCareKindsControlVisible,
        setRemindersEnabled
    });

    useEffect(() => {
        if (testCooldown <= 0) {
            return;
        }

        const timeout = setTimeout(() => {
            setTestCooldown((remaining) => {
                return remaining - 1;
            });
        }, 1000);

        return () => {
            clearTimeout(timeout);
        };
    }, [testCooldown]);

    const handleToggleReminders = useCallback(async (isEnabled: boolean) => {
        if (isEnabled && isAllCareKindsOff) {
            const didEnableAllCareKinds = await handleEnableAllCareKinds();

            if (!didEnableAllCareKinds) {
                return;
            }
        }

        await setRemindersEnabled(isEnabled);

        if (isEnabled) {
            await checkAndNotify();
        }
    }, [isAllCareKindsOff, handleEnableAllCareKinds, setRemindersEnabled]);

    const handleTestNotification = useCallback(async () => {
        setTestCooldown(TEST_PUSH_COOLDOWN_SECONDS);

        try {
            const response = await fetch('/api/push/test', {
                method: 'POST'
            });

            if (response.status === 409) {
                showToast({
                    timeout: 5000,
                    variant: ToastVariant.Warning,
                    title: 'No push subscription is registered for this device, so reminders cannot reach it.'
                });

                return;
            }

            if (!response.ok) {
                showToast({
                    timeout: 5000,
                    variant: ToastVariant.Error,
                    title: 'The test push could not be sent.'
                });

                return;
            }

            const { sent } = await response.json() as { sent: number; };

            showToast({
                timeout: 5000,
                variant: ToastVariant.Success,
                title: `Test push sent to ${sent} device${sent === 1 ? '' : 's'}.`
            });
        } catch (error) {
            showToast({
                timeout: 5000,
                variant: ToastVariant.Error,
                title: error instanceof Error ? error.message : 'The test push could not be sent.'
            });
        }
    }, [showToast]);

    return (
        <div className={classes} {...props}>
            <div className={styles.row}>
                <span className={styles.rowLabel}>
                    {NOTIFICATIONS_LABEL}
                    <Popover trigger={<Info size="0.875rem" aria-hidden />} aria-label={`About ${NOTIFICATIONS_LABEL}`} openOnHover className={styles.info}>
                        <p className={styles.description}>
                            {NOTIFICATIONS_DESCRIPTION}
                        </p>
                    </Popover>
                </span>
                <div className={styles.controls}>
                    {isRemindersGated ? (
                        <Switch isChecked={isOn} disabled onCheckedChange={handleToggleReminders} aria-label={NOTIFICATIONS_LABEL} aria-describedby={REMINDERS_INSTALL_HINT_ID} />
                    ) : undefined}
                    {isMasterSwitchVisible ? (
                        <Switch isChecked={isOn} onCheckedChange={handleToggleReminders} aria-label={NOTIFICATIONS_LABEL} />
                    ) : undefined}
                </div>
            </div>
            {isCareKindsControlVisible && hasLoadedPreferences && isOn ? (
                <div className={styles.kinds}>
                    <span className={styles.kindsCaption} id={CARE_KINDS_CAPTION_ID}>
                        {CARE_KINDS_CAPTION}
                    </span>
                    <div className={styles.kindRows} role="group" aria-labelledby={CARE_KINDS_CAPTION_ID}>
                        <Switch className={styles.kindSwitch} label={CARE_META[CareKind.Water].label} icon={CARE_META[CareKind.Water].icon} disabled={isSaving} isChecked={preferences[CareKind.Water]} onCheckedChange={handleToggleWaterReminder} />
                        <Switch className={styles.kindSwitch} label={CARE_META[CareKind.Fertilize].label} icon={CARE_META[CareKind.Fertilize].icon} disabled={isSaving} isChecked={preferences[CareKind.Fertilize]} onCheckedChange={handleToggleFertilizeReminder} />
                        <Switch className={styles.kindSwitch} label={CARE_META[CareKind.Repot].label} icon={CARE_META[CareKind.Repot].icon} disabled={isSaving} isChecked={preferences[CareKind.Repot]} onCheckedChange={handleToggleRepotReminder} />
                    </div>
                </div>
            ) : undefined}
            {hasFooter ? (
                <div className={styles.footer}>
                    <NotificationsFooter isRemindersGated={isRemindersGated} isSupported={isSupported} permission={permission} isOn={isOn} testCooldown={testCooldown} onSend={handleTestNotification} />
                </div>
            ) : undefined}
        </div>
    );
};

export default NotificationsSection;
