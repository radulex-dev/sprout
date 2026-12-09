import { fromAbsolute, fromDate, getLocalTimeZone, parseDate, toCalendarDate } from '@internationalized/date';

// Constants
import { CARE_META, CARE_NOTIFICATION_TAG, DAY_MS, DAYS_PER_MONTH, MAX_LISTED_PLANTS, NOTIFICATION_HOUR, NOTIFICATION_TIME_ZONE, POT_SIZE_NUDGE_SENTENCE, POT_SIZE_NUDGE_SLOT, WATER_SEASON_FIELDS } from './constants';

// Helpers
import { seasonForTimestamp } from './helpers';
import { formatWaterAmount, hasContainerSize } from '@/helpers/pot';

// Types
import { CareKind, type CareSeason, type LastCareDates, type NotificationPreferences, type Plant } from '@/types';
import type { CareKindTasks, CareNotification, CareTask } from './types';

const intervalForSeason = (plant: Plant, season: CareSeason): number => {
    return plant.care[WATER_SEASON_FIELDS[season]] * DAY_MS;
};

export const waterSeasonFor = (plant: Plant): CareSeason => {
    const lastWatered = plant.lastCare[CareKind.Water] ?? plant.acquiredAt;
    let season = seasonForTimestamp(lastWatered);

    for (let step = 0; step < 4; step += 1) {
        const interval = intervalForSeason(plant, season);

        if (!Number.isFinite(interval) || interval <= 0) {
            return season;
        }

        const dueSeason = seasonForTimestamp(lastWatered + interval);

        if (dueSeason === season) {
            return season;
        }

        season = dueSeason;
    }

    return season;
};

const intervalMs = (plant: Plant, kind: CareKind): number => {
    if (kind === CareKind.Water) {
        const interval = intervalForSeason(plant, waterSeasonFor(plant));

        return Number.isFinite(interval) ? interval : 0;
    }

    if (kind === CareKind.Fertilize) {
        return (plant.care.fertilizeEveryDays ?? 0) * DAY_MS;
    }

    return (plant.care.repotEveryMonths ?? 0) * DAYS_PER_MONTH * DAY_MS;
};

export const nextDue = (plant: Plant, kind: CareKind): number | undefined => {
    const interval = intervalMs(plant, kind);

    if (interval <= 0) {
        return;
    }

    return (plant.lastCare[kind] ?? plant.acquiredAt) + interval;
};

const tasksForPlant = (plant: Plant, now: number): CareTask[] => {
    const kinds = [CareKind.Water, CareKind.Fertilize, CareKind.Repot];

    return kinds.reduce<CareTask[]>((tasks, kind) => {
        const dueAt = nextDue(plant, kind);

        if (dueAt === undefined) {
            return tasks;
        }

        return [
            ...tasks,
            {
                plant,
                kind,
                dueAt,
                daysUntil: Math.ceil((dueAt - now) / DAY_MS)
            }];
    }, []);
};

export const allTasks = (plants: Plant[], now = Date.now()): CareTask[] => {
    const tasks = plants.flatMap((plant) => {
        return tasksForPlant(plant, now);
    });

    return tasks.toSorted((left, right) => {
        return left.dueAt - right.dueAt;
    });
};

export const tasksForKind = (tasks: CareTask[], kind: CareKind): CareKindTasks => {
    const ofKind = tasks.filter((task) => {
        return task.kind === kind;
    });

    return {
        due: ofKind.filter((task) => {
            return task.daysUntil <= 0;
        }),
        upcoming: ofKind.filter((task) => {
            return task.daysUntil > 0 && task.daysUntil <= 14;
        }),
        next: ofKind.find((task) => {
            return task.daysUntil > 14;
        })
    };
};

export const dueTasks = (plants: Plant[], now = Date.now()): CareTask[] => {
    return allTasks(plants, now).filter((task) => {
        return task.dueAt <= now;
    });
};

export const filterCareTasksByPreferences = (tasks: CareTask[], preferences: NotificationPreferences): CareTask[] => {
    return tasks.filter((task) => {
        return preferences[task.kind];
    });
};

const utcDayIndex = (timestamp: number): number => {
    return Math.floor(timestamp / DAY_MS);
};

export const hasNotifiedToday = (plants: Plant[], now = Date.now()): boolean => {
    const today = utcDayIndex(now);

    return plants.some((plant) => {
        return Object.values(plant.lastNotified).some((timestamp) => {
            return utcDayIndex(timestamp) === today;
        });
    });
};

export const isNotificationHour = (now = Date.now()): boolean => {
    return fromAbsolute(now, NOTIFICATION_TIME_ZONE).hour === NOTIFICATION_HOUR;
};

const startOfLocalDay = (timestamp: number, timeZone: string): number => {
    return toCalendarDate(fromDate(new Date(timestamp), timeZone)).toDate(timeZone).getTime();
};

export const startOfToday = (now = Date.now()): number => {
    return startOfLocalDay(now, getLocalTimeZone());
};

export const resolveLastCare = (dates: LastCareDates): Partial<Record<CareKind, number>> => {
    const timeZone = getLocalTimeZone();

    return [CareKind.Water, CareKind.Fertilize, CareKind.Repot].reduce<Partial<Record<CareKind, number>>>((resolved, kind) => {
        const value = dates[kind];

        if (!value) {
            return resolved;
        }

        return {
            ...resolved,
            [kind]: parseDate(value).toDate(timeZone).getTime()
        };
    }, {});
};

export const toDateValue = (timestamp: number | undefined): string | undefined => {
    if (timestamp === undefined) {
        return;
    }

    return toCalendarDate(fromAbsolute(timestamp, getLocalTimeZone())).toString();
};

export const formatDue = (daysUntil: number): string => {
    if (daysUntil < -1) {
        return `${-daysUntil} days overdue`;
    }

    if (daysUntil === -1) {
        return '1 day overdue';
    }

    if (daysUntil <= 0) {
        return 'due today';
    }

    if (daysUntil === 1) {
        return 'tomorrow';
    }

    if (daysUntil < 30) {
        return `in ${daysUntil} days`;
    }

    const months = Math.round(daysUntil / 30);

    return months === 1 ? 'in ~1 month' : `in ~${months} months`;
};

export const plantDisplayName = (plant: Plant): string => {
    return plant.nickname || plant.commonName || plant.species;
};

const formatWaterSlot = (plant: Plant): string | undefined => {
    const amount = plant.care.waterAmountMl;

    if (!hasContainerSize(plant)) {
        return POT_SIZE_NUDGE_SLOT;
    }

    if (amount === undefined || amount === 0) {
        return;
    }

    return `about ${formatWaterAmount(amount)}`;
};

const formatWaterFollowUp = (plant: Plant): string | undefined => {
    const amount = plant.care.waterAmountMl;

    if (!hasContainerSize(plant)) {
        return POT_SIZE_NUDGE_SENTENCE;
    }

    if (amount === undefined || amount === 0) {
        return;
    }

    return `Give it about ${formatWaterAmount(amount)}.`;
};

const buildOneTaskCareNotification = (task: CareTask): CareNotification => {
    const meta = CARE_META[task.kind];
    const name = plantDisplayName(task.plant);
    const dueSentence = task.daysUntil < 0
        ? `${name} is ${formatDue(task.daysUntil)} for ${meta.gerund}.`
        : `${name} is due for ${meta.gerund} today.`;
    const followUp = task.kind === CareKind.Water ? formatWaterFollowUp(task.plant) : undefined;
    const body = followUp === undefined ? dueSentence : `${dueSentence} ${followUp}`;

    return {
        title: `Time to ${meta.label.toLowerCase()} ${name}`,
        body,
        tag: CARE_NOTIFICATION_TAG
    };
};

const buildLessThanMaxTasksCareNotification = (tasks: CareTask[], title: string): CareNotification => {
    const kindsByPlantId = tasks.reduce<Map<string, string[]>>((accumulator, task) => {
        const kinds = accumulator.get(task.plant.id) ?? [];
        const label = CARE_META[task.kind].label.toLowerCase();
        const slot = task.kind === CareKind.Water ? formatWaterSlot(task.plant) : undefined;

        kinds.push(slot === undefined ? label : `${label} (${slot})`);
        accumulator.set(task.plant.id, kinds);

        return accumulator;
    }, new Map());

    const parts = [...kindsByPlantId].reduce<string[]>((accumulator, [plantId, kinds]) => {
        const plantTask = tasks.find((task) => {
            return task.plant.id === plantId;
        });

        return [...accumulator, `${plantTask ? plantDisplayName(plantTask.plant) : ''}: ${kinds.join(', ')}`];
    }, []);

    return {
        title,
        body: parts.join(' · '),
        tag: CARE_NOTIFICATION_TAG
    };
};

const buildMoreThanMaxTasksCareNotification = (tasks: CareTask[], title: string): CareNotification => {
    const countParts = [CareKind.Water, CareKind.Fertilize, CareKind.Repot].reduce<string[]>((accumulator, kind) => {
        const count = tasks.filter((task) => {
            return task.kind === kind;
        }).length;

        if (count === 0) {
            return accumulator;
        }

        return [...accumulator, `${CARE_META[kind].label}: ${count}`];
    }, []);

    return {
        title,
        body: countParts.join(' · '),
        tag: CARE_NOTIFICATION_TAG
    };
};

export const buildCareNotification = (tasks: CareTask[]): CareNotification => {
    const [first] = tasks;

    if (tasks.length === 1) {
        return buildOneTaskCareNotification(first);
    }

    const plantCount = new Set(tasks.map((task) => {
        return task.plant.id;
    })).size;
    const title = plantCount === 1
        ? `${plantDisplayName(first.plant)} needs care today`
        : `${plantCount} plants need care today`;

    return plantCount > MAX_LISTED_PLANTS
        ? buildMoreThanMaxTasksCareNotification(tasks, title)
        : buildLessThanMaxTasksCareNotification(tasks, title);
};
