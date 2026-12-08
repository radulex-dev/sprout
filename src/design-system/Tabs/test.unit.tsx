import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

// Components
import Tabs from './index';

describe('<Tabs />', () => {
    it('names the rail and renders one tab per category', () => {
        render(
            <Tabs value="water" onValueChange={vi.fn()}>
                <Tabs.List label="Care category">
                    <Tabs.Tab value="water" label="Water" />
                    <Tabs.Tab value="fertilise" label="Fertilise" />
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
            </Tabs>
        );

        expect(screen.getByRole('tablist', {
            name: 'Care category'
        })).toBeInTheDocument();
        expect(screen.getAllByRole('tab')).toHaveLength(3);
        expect(screen.getByRole('tab', {
            name: 'Water'
        })).toHaveAttribute('aria-selected', 'true');
    });

    it('shows only the panel of the selected tab', () => {
        render(
            <Tabs value="water" onValueChange={vi.fn()}>
                <Tabs.List label="Care category">
                    <Tabs.Tab value="water" label="Water" />
                    <Tabs.Tab value="fertilise" label="Fertilise" />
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
            </Tabs>
        );

        expect(screen.getByText('Water tasks')).toBeInTheDocument();
        expect(screen.queryByText('Fertilise tasks')).not.toBeInTheDocument();
        expect(screen.queryByText('Repot tasks')).not.toBeInTheDocument();
    });

    it('switches to the clicked tab', async () => {
        const user = userEvent.setup();
        const handleValueChange = vi.fn();
        const { rerender } = render(
            <Tabs value="water" onValueChange={handleValueChange}>
                <Tabs.List label="Care category">
                    <Tabs.Tab value="water" label="Water" />
                    <Tabs.Tab value="fertilise" label="Fertilise" />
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
            </Tabs>
        );

        await user.click(screen.getByRole('tab', {
            name: 'Fertilise'
        }));

        expect(handleValueChange).toHaveBeenCalledWith('fertilise');

        rerender(
            <Tabs value="fertilise" onValueChange={handleValueChange}>
                <Tabs.List label="Care category">
                    <Tabs.Tab value="water" label="Water" />
                    <Tabs.Tab value="fertilise" label="Fertilise" />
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
            </Tabs>
        );

        expect(screen.getByText('Fertilise tasks')).toBeInTheDocument();
        expect(screen.queryByText('Water tasks')).not.toBeInTheDocument();
    });

    it('selects the next tab on ArrowRight', async () => {
        const user = userEvent.setup();
        const handleValueChange = vi.fn();

        render(
            <Tabs value="water" onValueChange={handleValueChange}>
                <Tabs.List label="Care category">
                    <Tabs.Tab value="water" label="Water" />
                    <Tabs.Tab value="fertilise" label="Fertilise" />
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
            </Tabs>
        );

        await user.click(screen.getByRole('tab', {
            name: 'Water'
        }));
        await user.keyboard('{ArrowRight}');

        expect(handleValueChange).toHaveBeenCalledWith('fertilise');
    });

    it('renders a badge only when one is given', () => {
        render(
            <Tabs value="water" onValueChange={vi.fn()}>
                <Tabs.List label="Care category">
                    <Tabs.Tab value="water" label="Water" badge={3} />
                    <Tabs.Tab value="fertilise" label="Fertilise" />
                </Tabs.List>
                <Tabs.Panel value="water">
                    Water tasks
                </Tabs.Panel>
                <Tabs.Panel value="fertilise">
                    Fertilise tasks
                </Tabs.Panel>
            </Tabs>
        );

        expect(screen.getByRole('tab', {
            name: 'Water'
        })).toHaveTextContent('3');
        expect(screen.getByRole('tab', {
            name: 'Fertilise'
        })).not.toHaveTextContent('3');
    });
});
