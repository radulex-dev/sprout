'use client';

import classNames from 'classnames';
import React from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import type { LucideIcon } from 'lucide-react';

// Constants
import { TabBadgeTone } from '../constants';

// Styles
import styles from './styles.module.css';

export interface Props extends Omit<React.ComponentPropsWithoutRef<typeof BaseTabs.Tab>, 'value' | 'className' | 'children'> {
    value: string;
    label: string;
    icon?: LucideIcon;
    badge?: number;
    badgeTone?: TabBadgeTone;
    className?: string;
}

const TabsTab: React.FunctionComponent<Props> = ({ value, label, icon, badge, badgeTone = TabBadgeTone.Neutral, className, ...props }) => {
    const Icon = icon;
    const classes = classNames(styles.root, className);
    const badgeClasses = classNames(styles.badge, {
        [styles.badgeNeutral]: badgeTone === TabBadgeTone.Neutral,
        [styles.badgeDue]: badgeTone === TabBadgeTone.Due,
        [styles.badgeOverdue]: badgeTone === TabBadgeTone.Overdue
    });
    const shouldShowBadge = badge !== undefined && badge > 0;

    const renderIcon = () => {
        if (Icon === undefined) {
            return;
        }

        return <Icon className={styles.icon} size="1rem" aria-hidden />;
    };

    const renderBadge = () => {
        if (!shouldShowBadge) {
            return;
        }

        return (
            <span className={badgeClasses} aria-hidden>
                {badge}
            </span>
        );
    };

    return (
        <BaseTabs.Tab className={classes} value={value} {...props}>
            {renderIcon()}
            <span className={styles.label}>
                {label}
            </span>
            {renderBadge()}
        </BaseTabs.Tab>
    );
};

export default TabsTab;
