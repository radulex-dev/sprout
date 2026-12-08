import classNames from 'classnames';
import React from 'react';

// Constants
import { CARE_META } from '@/helpers/care/constants';

// Helpers
import { formatDue } from '@/helpers/care';
import { displayName } from '@/helpers/plant';

// Styles
import styles from './styles.module.css';

// Types
import type { CareKind } from '@/types';
import type { CareTask } from '@/helpers/care/types';

export interface Props extends React.ComponentProps<'div'> {
    kind: CareKind;
    nextTask?: CareTask;
}

const CareTabEmptyState: React.FunctionComponent<Props> = ({ kind, nextTask, className, ...props }) => {
    const classes = classNames(styles.root, className);
    const meta = CARE_META[kind];
    const Icon = meta.icon;

    return (
        <div className={classes} {...props}>
            <div className={styles.big}>
                <Icon size="3rem" aria-hidden />
            </div>
            <h2>
                {nextTask === undefined ? `No ${meta.gerund} scheduled` : `Nothing to ${meta.label.toLowerCase()}`}
            </h2>
            <p>
                {nextTask === undefined ? `Set a ${meta.gerund} schedule on a plant and it will show up here.` : `${displayName(nextTask.plant)} is next, ${formatDue(nextTask.daysUntil)}.`}
            </p>
        </div>
    );
};

export default CareTabEmptyState;
