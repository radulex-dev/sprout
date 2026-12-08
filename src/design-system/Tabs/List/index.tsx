'use client';

import classNames from 'classnames';
import React from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';

// Constants
import { TabsVariant } from '../constants';

// Styles
import styles from './styles.module.css';

export interface Props extends Omit<React.ComponentPropsWithoutRef<typeof BaseTabs.List>, 'className'> {
    label: string;
    variant?: TabsVariant;
    isScrollable?: boolean;
    className?: string;
}

const TabsList: React.FunctionComponent<Props> = ({ label, variant = TabsVariant.Segmented, isScrollable = false, activateOnFocus = true, className, ...props }) => {
    const classes = classNames(styles.root, {
        [styles.segmented]: variant === TabsVariant.Segmented,
        [styles.underline]: variant === TabsVariant.Underline,
        [styles.scrollable]: isScrollable
    }, className);

    return (
        <BaseTabs.List className={classes} aria-label={label} activateOnFocus={activateOnFocus} {...props} />
    );
};

export default TabsList;
