'use client';

import React, { useCallback } from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';

// Components
import TabsList from './List';
import TabsPanel from './Panel';
import TabsTab from './Tab';

export interface Props extends Omit<React.ComponentPropsWithoutRef<typeof BaseTabs.Root>, 'value' | 'defaultValue' | 'onValueChange'> {
    value: string;
    onValueChange: (value: string) => void;
}

const TabsComponent: React.FunctionComponent<Props> = ({ value, onValueChange, ...props }) => {
    const handleValueChange = useCallback((nextValue: string) => {
        onValueChange(nextValue);
    }, [onValueChange]);

    return (
        <BaseTabs.Root value={value} onValueChange={handleValueChange} {...props} />
    );
};

const Tabs = Object.assign(TabsComponent, {
    List: TabsList,
    Tab: TabsTab,
    Panel: TabsPanel
});

export default Tabs;
