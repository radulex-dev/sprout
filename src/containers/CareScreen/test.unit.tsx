import type React from 'react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

// Components
import CareScreen from './index';

// Mocks
import { makePlant } from '@test/vitest/data/plant.mock';

// Types
import { CareKind } from '@/types';

const { pushMock } = vi.hoisted(() => {
    return {
        pushMock: vi.fn()
    };
});

vi.mock('next/navigation', () => {
    return {
        useRouter: () => {
            return {
                push: pushMock,
                refresh: vi.fn()
            };
        }
    };
});

const props: React.ComponentProps<typeof CareScreen> = {
    plants: [makePlant()]
};

describe('<CareScreen />', () => {
    it('opens the plant page when a task row is activated', async () => {
        const user = userEvent.setup();

        render(<CareScreen {...props} />);
        await user.click(screen.getByRole('button', {
            name: /Water/
        }));

        expect(pushMock).toHaveBeenCalledWith(`/plants/${makePlant().id}`);
    });

    it('offers no done action inside a task row', () => {
        render(<CareScreen {...props} />);

        expect(screen.queryByRole('button', {
            name: 'Done'
        })).not.toBeInTheDocument();
    });

    it('renders a tab per care category and counts every due task', () => {
        render(<CareScreen {...props} />);

        expect(screen.getByRole('tab', {
            name: 'Water'
        })).toBeInTheDocument();
        expect(screen.getByRole('tab', {
            name: 'Fertilise'
        })).toBeInTheDocument();
        expect(screen.getByRole('tab', {
            name: 'Repot'
        })).toBeInTheDocument();
        expect(screen.getByText('3 tasks need attention')).toBeInTheDocument();
    });

    it('shows one category at a time', async () => {
        const user = userEvent.setup();

        render(<CareScreen {...props} />);

        expect(screen.getByRole('tabpanel', {
            name: 'Water'
        })).toHaveTextContent('Monstera deliciosa');
        expect(screen.queryByRole('tabpanel', {
            name: 'Fertilise'
        })).not.toBeInTheDocument();

        await user.click(screen.getByRole('tab', {
            name: 'Fertilise'
        }));

        expect(screen.getByRole('tabpanel', {
            name: 'Fertilise'
        })).toHaveTextContent('Monstera deliciosa');
        expect(screen.queryByRole('tabpanel', {
            name: 'Water'
        })).not.toBeInTheDocument();
    });

    it('names the next plant when a category has nothing due or upcoming', async () => {
        const user = userEvent.setup();

        const plant = makePlant({
            lastCare: {
                [CareKind.Water]: Date.now(),
                [CareKind.Fertilize]: Date.now(),
                [CareKind.Repot]: Date.now()
            }
        });

        render(<CareScreen plants={[plant]} />);

        await user.click(screen.getByRole('tab', {
            name: 'Fertilise'
        }));

        expect(screen.getByText('Nothing to fertilise')).toBeInTheDocument();
        expect(screen.getByText('Monstera deliciosa is next, in ~1 month.')).toBeInTheDocument();
    });
});
