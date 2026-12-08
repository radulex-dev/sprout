'use client';

import classNames from 'classnames';
import React, { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PartyPopper } from 'lucide-react';

// Constants
import { TabBadgeTone } from '@/design-system/Tabs/constants';
import { CARE_KINDS } from './constants';
import { CARE_META } from '@/helpers/care/constants';

// Components
import Tabs from '@/design-system/Tabs';
import CareEmptyState from './CareEmptyState';
import CareTabEmptyState from './CareTabEmptyState';
import CareTaskSection from './CareTaskSection';

// Helpers
import { allTasks, tasksForKind } from '@/helpers/care';

// Hooks
import { useClock } from '@/hooks';

// Styles
import styles from './styles.module.css';

// Types
import { CareKind, type Plant } from '@/types';
import type { CareKindTasks } from '@/helpers/care/types';

export interface Props extends React.ComponentProps<'div'> {
    plants: Plant[];
}

const CareScreen: React.FunctionComponent<Props> = ({ plants, className, ...props }) => {
    const classes = classNames(styles.root, className);
    const router = useRouter();
    const [kind, setKind] = useState<CareKind>(CareKind.Water);

    const now = useClock(); // re-render tick; tasks computed against fresh Date.now()

    const tasks = useMemo(() => {
        return allTasks(plants, now);
    }, [plants, now]);

    const tasksByKind = useMemo<Record<CareKind, CareKindTasks>>(() => {
        return {
            [CareKind.Water]: tasksForKind(tasks, CareKind.Water),
            [CareKind.Fertilize]: tasksForKind(tasks, CareKind.Fertilize),
            [CareKind.Repot]: tasksForKind(tasks, CareKind.Repot)
        };
    }, [tasks]);

    const dueCount = CARE_KINDS.reduce((total, careKind) => {
        return total + tasksByKind[careKind].due.length;
    }, 0);
    const taskSuffix = dueCount === 1 ? ' needs' : 's need';

    const handleSelect = useCallback((id: string) => {
        router.push(`/plants/${id}`);
    }, [router]);

    const handleKindChange = useCallback((nextKind: string) => {
        setKind(nextKind as CareKind);
    }, []);

    const renderBadgeTone = (careKind: CareKind) => {
        const due = tasksByKind[careKind].due;
        const isOverdue = due.some((task) => {
            return task.daysUntil < 0;
        });

        return isOverdue ? TabBadgeTone.Overdue : TabBadgeTone.Due;
    };

    const renderPanel = (careKind: CareKind) => {
        const kindTasks = tasksByKind[careKind];

        if (kindTasks.due.length === 0 && kindTasks.upcoming.length === 0) {
            return <CareTabEmptyState kind={careKind} nextTask={kindTasks.next} />;
        }

        return (
            <div className={styles.sections}>
                <CareTaskSection title="Needs attention" tasks={kindTasks.due} onSelectPlant={handleSelect} />
                <CareTaskSection title="Coming up" tasks={kindTasks.upcoming} onSelectPlant={handleSelect} />
            </div>
        );
    };

    return (
        <div className={classes} {...props}>
            <header className={styles.appHeader}>
                <div>
                    <h1>
                        Care
                    </h1>
                    <div className={styles.sub}>
                        {dueCount === 0 ? (
                            <React.Fragment>
                                All plants are happy
                                <PartyPopper size="0.875rem" aria-hidden />
                            </React.Fragment>
                        ) : `${dueCount} task${taskSuffix} attention`}
                    </div>
                </div>
            </header>

            {plants.length === 0 ? (
                <CareEmptyState />
            ) : (
                <Tabs value={kind} onValueChange={handleKindChange}>
                    <div className={styles.rail}>
                        <Tabs.List label="Care category" className={styles.railInner}>
                            {CARE_KINDS.map((careKind) => {
                                return (
                                    <Tabs.Tab key={careKind} value={careKind} label={CARE_META[careKind].label} badge={tasksByKind[careKind].due.length} badgeTone={renderBadgeTone(careKind)} />
                                );
                            })}
                        </Tabs.List>
                    </div>
                    {CARE_KINDS.map((careKind) => {
                        return (
                            <Tabs.Panel key={careKind} value={careKind}>
                                {renderPanel(careKind)}
                            </Tabs.Panel>
                        );
                    })}
                </Tabs>
            )}
        </div>
    );
};

export default CareScreen;
