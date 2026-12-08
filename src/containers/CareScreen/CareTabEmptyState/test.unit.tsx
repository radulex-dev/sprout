import type React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

// Components
import CareTabEmptyState from './index';

// Mocks
import { makePlant } from '@test/vitest/data/plant.mock';

// Types
import { CareKind } from '@/types';

const props: React.ComponentProps<typeof CareTabEmptyState> = {
    kind: CareKind.Fertilize
};

describe('<CareTabEmptyState />', () => {
    it('names the next plant when something is scheduled beyond the window', () => {
        const nextTask = {
            plant: makePlant(),
            kind: CareKind.Fertilize,
            dueAt: 0,
            daysUntil: 45
        };

        render(<CareTabEmptyState {...props} nextTask={nextTask} />);

        expect(screen.getByText('Nothing to fertilise')).toBeInTheDocument();
        expect(screen.getByText('Monstera deliciosa is next, in ~2 months.')).toBeInTheDocument();
    });

    it('asks for a schedule when the plant has none for the category', () => {
        render(<CareTabEmptyState {...props} kind={CareKind.Repot} />);

        expect(screen.getByText('No repotting scheduled')).toBeInTheDocument();
        expect(screen.getByText('Set a repotting schedule on a plant and it will show up here.')).toBeInTheDocument();
    });
});
