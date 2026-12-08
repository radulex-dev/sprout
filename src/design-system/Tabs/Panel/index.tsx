'use client';

import classNames from 'classnames';
import React from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';

// Styles
import styles from './styles.module.css';

export interface Props extends Omit<React.ComponentPropsWithoutRef<typeof BaseTabs.Panel>, 'value' | 'className'> {
    value: string;
    className?: string;
}

const TabsPanel: React.FunctionComponent<Props> = ({ value, className, ...props }) => {
    const classes = classNames(styles.root, className);

    return (
        <BaseTabs.Panel className={classes} value={value} {...props} />
    );
};

export default TabsPanel;
