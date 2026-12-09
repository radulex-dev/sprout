import classNames from 'classnames';
import React from 'react';
import { BadgeCheck, CircleAlert } from 'lucide-react';

// Constants
import { NOTIFICATIONS_BLOCKED_HINT, NOTIFICATIONS_UNSUPPORTED_HINT } from './constants';
import { REMINDERS_INSTALL_HINT, REMINDERS_INSTALL_HINT_ID, REMINDERS_ON_LABEL, TEST_PUSH_COOLDOWN_SECONDS } from '../../constants';

// Components
import TestPushButton from '../../TestPushButton';

// Styles
import styles from './styles.module.css';

export interface Props extends React.ComponentProps<'div'> {
    isRemindersGated: boolean;
    isSupported: boolean | undefined;
    permission: NotificationPermission;
    isOn: boolean;
    testCooldown: number;
    onSend: () => void;
}

const NotificationsFooter: React.FunctionComponent<Props> = ({ isRemindersGated, isSupported, permission, isOn, testCooldown, onSend, className, ...props }) => {
    const isBlocked = permission === 'denied';
    const isUnsupported = isSupported === false;
    const classes = classNames(styles.root, {
        [styles.gate]: isRemindersGated,
        [styles.notice]: isUnsupported || isBlocked,
        [styles.active]: isOn
    }, className);

    const renderContent = () => {
        if (isRemindersGated) {
            return (
                <React.Fragment>
                    <CircleAlert size="0.8125rem" aria-hidden />
                    {REMINDERS_INSTALL_HINT}
                </React.Fragment>
            );
        }

        if (isUnsupported) {
            return NOTIFICATIONS_UNSUPPORTED_HINT;
        }

        if (isBlocked) {
            return NOTIFICATIONS_BLOCKED_HINT;
        }

        return (
            <React.Fragment>
                <span className={styles.activeLabel}>
                    <BadgeCheck size="1rem" aria-hidden />
                    {REMINDERS_ON_LABEL}
                </span>
                <TestPushButton cooldown={testCooldown} total={TEST_PUSH_COOLDOWN_SECONDS} onSend={onSend} />
            </React.Fragment>
        );
    };

    return (
        <div className={classes} id={isRemindersGated ? REMINDERS_INSTALL_HINT_ID : undefined} {...props}>
            {renderContent()}
        </div>
    );
};

export default NotificationsFooter;
