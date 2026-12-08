import React, { useCallback, useState } from 'react';
import { noop } from 'lodash-es';
import { Droplets, Flower2, Leaf } from 'lucide-react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

// Constants
import { TabBadgeTone, TabsVariant } from './constants';

// Components
import Tabs from './index';

const TabsDemo: React.FunctionComponent<React.ComponentProps<typeof Tabs>> = ({ value, onValueChange, ...props }) => {
    const [current, setCurrent] = useState(value);

    const handleValueChange = useCallback((next: string) => {
        onValueChange(next);
        setCurrent(next);
    }, [onValueChange]);

    return (
        <Tabs {...props} value={current} onValueChange={handleValueChange} />
    );
};

const meta = {
    title: 'Components/Tabs',
    component: Tabs,
    tags: ['autodocs'],
    args: {
        value: 'water',
        onValueChange: noop
    },
    argTypes: {
        value: {
            description: 'Initial value. The demo keeps its own state so switching sticks.'
        },
        onValueChange: {
            action: 'changed'
        }
    },
    render: (args) => {
        return (
            <TabsDemo {...args} />
        );
    }
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Segmented: Story = {
    render: (args) => {
        return (
            <TabsDemo {...args}>
                <Tabs.List label="Care category">
                    <Tabs.Tab value="water" label="Water" badge={3} />
                    <Tabs.Tab value="fertilise" label="Fertilise" badge={1} />
                    <Tabs.Tab value="repot" label="Repot" />
                </Tabs.List>
                <Tabs.Panel value="water">
                    Water tasks
                </Tabs.Panel>
                <Tabs.Panel value="fertilise">
                    Fertilise tasks
                </Tabs.Panel>
                <Tabs.Panel value="repot">
                    Repot tasks
                </Tabs.Panel>
            </TabsDemo>
        );
    }
};

export const Underline: Story = {
    args: {
        value: 'all'
    },
    render: (args) => {
        return (
            <TabsDemo {...args}>
                <Tabs.List label="Plant filter" variant={TabsVariant.Underline} isScrollable>
                    <Tabs.Tab value="all" label="All" />
                    <Tabs.Tab value="water" label="Water" />
                    <Tabs.Tab value="fertilise" label="Fertilise" />
                    <Tabs.Tab value="repot" label="Repot" />
                    <Tabs.Tab value="archived" label="Archived" />
                </Tabs.List>
                <Tabs.Panel value="all">
                    All plants
                </Tabs.Panel>
                <Tabs.Panel value="water">
                    Water tasks
                </Tabs.Panel>
                <Tabs.Panel value="fertilise">
                    Fertilise tasks
                </Tabs.Panel>
                <Tabs.Panel value="repot">
                    Repot tasks
                </Tabs.Panel>
                <Tabs.Panel value="archived">
                    Archived plants
                </Tabs.Panel>
            </TabsDemo>
        );
    }
};

export const WithIcons: Story = {
    render: (args) => {
        return (
            <TabsDemo {...args}>
                <Tabs.List label="Care category">
                    <Tabs.Tab value="water" label="Water" icon={Droplets} />
                    <Tabs.Tab value="fertilise" label="Fertilise" icon={Leaf} />
                    <Tabs.Tab value="repot" label="Repot" icon={Flower2} />
                </Tabs.List>
                <Tabs.Panel value="water">
                    Water tasks
                </Tabs.Panel>
                <Tabs.Panel value="fertilise">
                    Fertilise tasks
                </Tabs.Panel>
                <Tabs.Panel value="repot">
                    Repot tasks
                </Tabs.Panel>
            </TabsDemo>
        );
    }
};

export const WithBadges: Story = {
    render: (args) => {
        return (
            <TabsDemo {...args}>
                <Tabs.List label="Care category">
                    <Tabs.Tab value="water" label="Water" badge={2} badgeTone={TabBadgeTone.Neutral} />
                    <Tabs.Tab value="fertilise" label="Fertilise" badge={3} badgeTone={TabBadgeTone.Due} />
                    <Tabs.Tab value="repot" label="Repot" badge={1} badgeTone={TabBadgeTone.Overdue} />
                </Tabs.List>
                <Tabs.Panel value="water">
                    Water tasks
                </Tabs.Panel>
                <Tabs.Panel value="fertilise">
                    Fertilise tasks
                </Tabs.Panel>
                <Tabs.Panel value="repot">
                    Repot tasks
                </Tabs.Panel>
            </TabsDemo>
        );
    }
};
