'use client';

import classNames from 'classnames';
import React, { useCallback } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Switch as BaseSwitch } from '@base-ui/react/switch';

// Styles
import styles from './styles.module.css';

export interface Props extends Omit<React.ComponentPropsWithoutRef<'span'>, 'children'> {
    isChecked: boolean;
    onCheckedChange: (isChecked: boolean) => void;
    label?: string;
    icon?: LucideIcon;
    disabled?: boolean;
}

const Switch: React.FunctionComponent<Props> = ({ isChecked, onCheckedChange, label, icon: Icon, disabled = false, className, ...props }) => {
    const classes = classNames(styles.root, className);
    const hasLabel = label !== undefined || Icon !== undefined;
    const iconElement = Icon ? <Icon size="1rem" aria-hidden /> : undefined;

    const handleCheckedChange = useCallback((isNextChecked: boolean) => {
        onCheckedChange(isNextChecked);
    }, [onCheckedChange]);

    return (
        <BaseSwitch.Root className={classes} {...props} checked={isChecked} onCheckedChange={handleCheckedChange} disabled={disabled}>
            {hasLabel ? (
                <span className={styles.label}>
                    {iconElement}
                    {label}
                </span>
            ) : undefined}
            <span className={styles.track}>
                <BaseSwitch.Thumb className={styles.thumb} />
            </span>
        </BaseSwitch.Root>
    );
};

export default Switch;
