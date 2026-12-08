import classNames from 'classnames';
import React from 'react';

// Components
import TaskRow from '@/components/TaskRow';

// Helpers
import type { CareTask } from '@/helpers/care/types';

// Styles
import styles from './styles.module.css';

export interface Props extends React.ComponentProps<'div'> {
    title: string;
    tasks: CareTask[];
    onSelectPlant: (id: string) => void;
}

const CareTaskSection: React.FunctionComponent<Props> = ({ title, tasks, onSelectPlant, className, ...props }) => {
    if (tasks.length === 0) {
        return;
    }

    const classes = classNames(styles.root, className);

    const renderTitle = () => {
        return (
            <h2 className={styles.sectionTitle}>
                {title}
            </h2>
        );
    };

    const renderTaskList = () => {
        return (
            <ul className={styles.taskList}>
                {tasks.map((task) => {
                    return (
                        <li key={`${task.plant.id}-${task.kind}`}>
                            <TaskRow task={task} onSelect={onSelectPlant} />
                        </li>
                    );
                })}
            </ul>
        );
    };

    return (
        <div className={classes} {...props}>
            {renderTitle()}
            {renderTaskList()}
        </div>
    );
};

export default CareTaskSection;
