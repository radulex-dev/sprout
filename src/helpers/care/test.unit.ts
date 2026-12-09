import { getLocalTimeZone, parseDate } from '@internationalized/date';
import { describe, expect, it, vi } from 'vitest';

// Constants
import { DAY_MS, DAYS_PER_MONTH } from './constants';

// Helpers
import { seasonForTimestamp } from './helpers';
import { allTasks, buildCareNotification, dueTasks, filterCareTasksByPreferences, formatDue, hasNotifiedToday, isNotificationHour, nextDue, resolveLastCare, startOfToday, tasksForKind, toDateValue, waterSeasonFor } from './index';

// Mocks
import { makePlant, NOW } from '@test/vitest/data/plant.mock';

// Types
import { CareKind, CareSeason } from '@/types';

const startOfLocalDay = (timestamp: number): number => {
    const date = new Date(timestamp);

    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
};

describe('nextDue', () => {
    it('returns undefined when a kind is never scheduled', () => {
        const plant = makePlant({
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 0,
                fertilizeEveryDays: undefined,
                repotEveryMonths: undefined
            },
            lastCare: {
                [CareKind.Water]: NOW,
                [CareKind.Fertilize]: NOW,
                [CareKind.Repot]: NOW
            }
        });

        expect(nextDue(plant, CareKind.Fertilize)).toBeUndefined();
        expect(nextDue(plant, CareKind.Repot)).toBeUndefined();
    });

    it('returns lastCare plus the day interval', () => {
        const last = NOW - 3 * DAY_MS;
        const plant = makePlant({
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 0,
                fertilizeEveryDays: undefined,
                repotEveryMonths: undefined
            },
            lastCare: {
                [CareKind.Water]: last,
                [CareKind.Fertilize]: last,
                [CareKind.Repot]: last
            }
        });

        expect(nextDue(plant, CareKind.Water)).toBe(last + 7 * DAY_MS);
    });

    it('returns lastCare plus the month interval', () => {
        const last = NOW - 40 * DAY_MS;
        const plant = makePlant({
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 0,
                fertilizeEveryDays: undefined,
                repotEveryMonths: 3
            },
            lastCare: {
                [CareKind.Water]: last,
                [CareKind.Fertilize]: last,
                [CareKind.Repot]: last
            }
        });

        expect(nextDue(plant, CareKind.Repot)).toBe(last + 3 * DAYS_PER_MONTH * DAY_MS);
    });

    it('bases a never-cared kind on the acquisition date', () => {
        const plant = {
            ...makePlant({
                care: {
                    waterEveryDaysSpring: 7,
                    waterEveryDaysSummer: 7,
                    waterEveryDaysAutumn: 7,
                    waterEveryDaysWinter: 7,
                    waterAmountMl: 0,
                    fertilizeEveryDays: undefined,
                    repotEveryMonths: undefined
                }
            }),
            lastCare: {}
        };

        expect(nextDue(plant, CareKind.Water)).toBe(plant.acquiredAt + 7 * DAY_MS);
    });

    it('takes the water interval from the season of the last watering', () => {
        const january = Date.UTC(2026, 0, 15, 12);
        const july = Date.UTC(2026, 6, 15, 12);

        const januaryWatered = makePlant({
            care: {
                waterEveryDaysSpring: 14,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 10,
                waterEveryDaysWinter: 21,
                waterAmountMl: 0
            },
            lastCare: {
                [CareKind.Water]: january
            }
        });
        const julyWatered = makePlant({
            care: {
                waterEveryDaysSpring: 14,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 10,
                waterEveryDaysWinter: 21,
                waterAmountMl: 0
            },
            lastCare: {
                [CareKind.Water]: july
            }
        });

        expect(nextDue(januaryWatered, CareKind.Water)).toBe(january + 21 * DAY_MS);
        expect(nextDue(julyWatered, CareKind.Water)).toBe(july + 7 * DAY_MS);
    });
});

describe('waterSeasonFor', () => {
    it('moves to the next season when the due date crosses into it', () => {
        const plant = makePlant({
            care: {
                waterEveryDaysSpring: 14,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 10,
                waterEveryDaysWinter: 21,
                waterAmountMl: 0
            },
            lastCare: {
                [CareKind.Water]: Date.UTC(2026, 10, 25, 12)
            }
        });

        expect(waterSeasonFor(plant)).toBe(CareSeason.Winter);
        expect(nextDue(plant, CareKind.Water)).toBe(Date.UTC(2026, 10, 25, 12) + 21 * DAY_MS);
    });

    it('stays in the last season when the due date does', () => {
        const plant = makePlant({
            care: {
                waterEveryDaysSpring: 14,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 10,
                waterEveryDaysWinter: 21,
                waterAmountMl: 0
            },
            lastCare: {
                [CareKind.Water]: Date.UTC(2026, 10, 5, 12)
            }
        });

        expect(waterSeasonFor(plant)).toBe(CareSeason.Autumn);
        expect(nextDue(plant, CareKind.Water)).toBe(Date.UTC(2026, 10, 5, 12) + 10 * DAY_MS);
    });
});

describe('seasonForTimestamp', () => {
    it.each([{
        expected: CareSeason.Winter,
        iso: '2026-01-01T12:00:00Z'
    }, {
        expected: CareSeason.Winter,
        iso: '2026-02-01T12:00:00Z'
    }, {
        expected: CareSeason.Spring,
        iso: '2026-03-01T12:00:00Z'
    }, {
        expected: CareSeason.Spring,
        iso: '2026-04-01T12:00:00Z'
    }, {
        expected: CareSeason.Spring,
        iso: '2026-05-01T12:00:00Z'
    }, {
        expected: CareSeason.Summer,
        iso: '2026-06-01T12:00:00Z'
    }, {
        expected: CareSeason.Summer,
        iso: '2026-07-01T12:00:00Z'
    }, {
        expected: CareSeason.Summer,
        iso: '2026-08-01T12:00:00Z'
    }, {
        expected: CareSeason.Autumn,
        iso: '2026-09-01T12:00:00Z'
    }, {
        expected: CareSeason.Autumn,
        iso: '2026-10-01T12:00:00Z'
    }, {
        expected: CareSeason.Autumn,
        iso: '2026-11-01T12:00:00Z'
    }, {
        expected: CareSeason.Winter,
        iso: '2026-12-01T12:00:00Z'
    }])('reads $iso as $expected', ({ expected, iso }) => {
        expect(seasonForTimestamp(Date.parse(iso))).toBe(expected);
    });

    describe('at a UTC month boundary', () => {
        it.each([{
            expected: CareSeason.Spring,
            iso: '2026-03-31T23:30:00Z'
        }, {
            expected: CareSeason.Summer,
            iso: '2026-06-30T23:30:00Z'
        }, {
            expected: CareSeason.Autumn,
            iso: '2026-09-30T23:30:00Z'
        }, {
            expected: CareSeason.Winter,
            iso: '2026-12-31T23:30:00Z'
        }])('reads $iso as $expected without a local month lookup', ({ expected, iso }) => {
            const getMonth = vi.spyOn(Date.prototype, 'getMonth');

            expect(seasonForTimestamp(Date.parse(iso))).toBe(expected);
            expect(getMonth).not.toHaveBeenCalled();
        });
    });
});

describe('formatDue', () => {
    it.each([
        [-2, '2 days overdue'],
        [-1, '1 day overdue'],
        [0, 'due today'],
        [1, 'tomorrow'],
        [5, 'in 5 days'],
        [30, 'in ~1 month'],
        [45, 'in ~2 months']
    ])('formats %i as "%s"', (daysUntil, expected) => {
        expect(formatDue(daysUntil)).toBe(expected);
    });
});

describe('dueTasks', () => {
    it('includes an overdue task and excludes a future one', () => {
        const overdue = makePlant({
            id: 'plant-overdue',
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 0,
                fertilizeEveryDays: undefined,
                repotEveryMonths: undefined
            },
            lastCare: {
                [CareKind.Water]: NOW - 10 * DAY_MS,
                [CareKind.Fertilize]: NOW - 10 * DAY_MS,
                [CareKind.Repot]: NOW - 10 * DAY_MS
            }
        });
        const future = makePlant({
            id: 'plant-future',
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 0,
                fertilizeEveryDays: undefined,
                repotEveryMonths: undefined
            },
            lastCare: {
                [CareKind.Water]: NOW - DAY_MS,
                [CareKind.Fertilize]: NOW - DAY_MS,
                [CareKind.Repot]: NOW - DAY_MS
            }
        });

        const tasks = dueTasks([overdue, future], NOW);
        const [overdueTask] = tasks;

        expect(tasks).toHaveLength(1);
        expect(overdueTask.plant.id).toBe('plant-overdue');
        expect(overdueTask.kind).toBe(CareKind.Water);
    });

    it('is unaffected by the pot size', () => {
        const unsized = makePlant({
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 0
            },
            lastCare: {
                [CareKind.Water]: NOW - 10 * DAY_MS
            }
        });
        const sized = makePlant({
            potDiameter: 10.5,
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 0
            },
            lastCare: {
                [CareKind.Water]: NOW - 10 * DAY_MS
            }
        });

        expect(dueTasks([unsized], NOW)).toHaveLength(1);
        expect(dueTasks([sized], NOW)).toHaveLength(1);
    });
});

describe('filterCareTasksByPreferences', () => {
    it('drops the tasks of a disabled kind and keeps the enabled ones', () => {
        const tasks = dueTasks([makePlant({
            lastCare: {
                [CareKind.Water]: NOW - 40 * DAY_MS,
                [CareKind.Fertilize]: NOW - 40 * DAY_MS,
                [CareKind.Repot]: NOW - 400 * DAY_MS
            }
        })], NOW);

        const filtered = filterCareTasksByPreferences(tasks, {
            [CareKind.Water]: false,
            [CareKind.Fertilize]: true,
            [CareKind.Repot]: true
        });

        expect(filtered.map((task) => {
            return task.kind;
        })).toEqual([CareKind.Repot, CareKind.Fertilize]);
    });

    it('keeps every task when all three kinds are on', () => {
        const tasks = dueTasks([makePlant({
            lastCare: {
                [CareKind.Water]: NOW - 40 * DAY_MS,
                [CareKind.Fertilize]: NOW - 40 * DAY_MS,
                [CareKind.Repot]: NOW - 400 * DAY_MS
            }
        })], NOW);

        const filtered = filterCareTasksByPreferences(tasks, {
            [CareKind.Water]: true,
            [CareKind.Fertilize]: true,
            [CareKind.Repot]: true
        });

        expect(filtered.map((task) => {
            return task.kind;
        })).toEqual([CareKind.Repot, CareKind.Water, CareKind.Fertilize]);
    });

    it('drops every task when all three kinds are off', () => {
        const tasks = dueTasks([makePlant({
            lastCare: {
                [CareKind.Water]: NOW - 40 * DAY_MS,
                [CareKind.Fertilize]: NOW - 40 * DAY_MS,
                [CareKind.Repot]: NOW - 400 * DAY_MS
            }
        })], NOW);

        const filtered = filterCareTasksByPreferences(tasks, {
            [CareKind.Water]: false,
            [CareKind.Fertilize]: false,
            [CareKind.Repot]: false
        });

        expect(filtered).toEqual([]);
    });
});

describe('hasNotifiedToday', () => {
    it('is true when one kind of one plant is stamped today', () => {
        const plant = makePlant({
            lastNotified: {
                [CareKind.Water]: NOW
            }
        });

        expect(hasNotifiedToday([plant], NOW)).toBe(true);
    });

    it('is true when several plants carry a stamp today', () => {
        const first = makePlant({
            id: 'plant-first',
            lastNotified: {
                [CareKind.Fertilize]: NOW
            }
        });
        const second = makePlant({
            id: 'plant-second',
            lastNotified: {
                [CareKind.Repot]: NOW
            }
        });

        expect(hasNotifiedToday([first, second], NOW)).toBe(true);
    });

    it('is false when the only stamp is yesterday', () => {
        const plant = makePlant({
            lastNotified: {
                [CareKind.Water]: NOW - DAY_MS
            }
        });

        expect(hasNotifiedToday([plant], NOW)).toBe(false);
    });

    it('is false when no kind is stamped', () => {
        const plant = makePlant();

        expect(hasNotifiedToday([plant], NOW)).toBe(false);
    });

    it('is false for an empty plant list', () => {
        expect(hasNotifiedToday([], NOW)).toBe(false);
    });
});

describe('isNotificationHour', () => {
    it.each([{
        expected: true,
        iso: '2026-01-15T09:00:00Z'
    }, {
        expected: false,
        iso: '2026-01-15T08:00:00Z'
    }, {
        expected: true,
        iso: '2026-07-15T08:00:00Z'
    }, {
        expected: false,
        iso: '2026-07-15T09:00:00Z'
    }, {
        expected: false,
        iso: '2026-06-10T12:00:00Z'
    }])('reads $iso as the notification hour: $expected', ({ expected, iso }) => {
        expect(isNotificationHour(Date.parse(iso))).toBe(expected);
    });
});

describe('allTasks', () => {
    it('sorts tasks soonest first across plants', () => {
        const soon = makePlant({
            id: 'plant-soon',
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 0,
                fertilizeEveryDays: undefined,
                repotEveryMonths: undefined
            },
            lastCare: {
                [CareKind.Water]: NOW - 6 * DAY_MS,
                [CareKind.Fertilize]: NOW - 6 * DAY_MS,
                [CareKind.Repot]: NOW - 6 * DAY_MS
            }
        });
        const later = makePlant({
            id: 'plant-later',
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 0,
                fertilizeEveryDays: undefined,
                repotEveryMonths: undefined
            },
            lastCare: {
                [CareKind.Water]: NOW - DAY_MS,
                [CareKind.Fertilize]: NOW - DAY_MS,
                [CareKind.Repot]: NOW - DAY_MS
            }
        });

        const tasks = allTasks([later, soon], NOW);
        const [first, second] = tasks;

        expect(tasks.map((task) => {
            return task.plant.id;
        })).toEqual(['plant-soon', 'plant-later']);
        expect(first.daysUntil).toBeLessThan(second.daysUntil);
    });
});

describe('resolveLastCare', () => {
    it('resolves no kinds when every date is missing', () => {
        expect(resolveLastCare({})).toEqual({});
    });

    it('resolves no kinds when every date is an empty string', () => {
        expect(resolveLastCare({
            [CareKind.Water]: '',
            [CareKind.Fertilize]: '',
            [CareKind.Repot]: ''
        })).toEqual({});
    });

    it('resolves a supplied date to local midnight and leaves the other kinds absent', () => {
        const resolved = resolveLastCare({
            [CareKind.Water]: '2023-08-15'
        });

        expect(resolved[CareKind.Water]).toBe(new Date(2023, 7, 15).getTime());
        expect(resolved).not.toHaveProperty(CareKind.Fertilize);
        expect(resolved).not.toHaveProperty(CareKind.Repot);
    });
});

describe('toDateValue', () => {
    it('renders the local day of a local-midnight instant', () => {
        expect(toDateValue(new Date(2026, 8, 6).getTime())).toBe('2026-09-06');
    });

    it('renders the same local day for a late-evening instant', () => {
        expect(toDateValue(new Date(2026, 8, 6, 21, 34).getTime())).toBe('2026-09-06');
    });

    it('round-trips a resolved last-care date', () => {
        const resolved = resolveLastCare({
            [CareKind.Water]: '2026-09-06'
        });
        const water = resolved[CareKind.Water];

        expect(water).toBeDefined();

        if (water !== undefined) {
            expect(toDateValue(water)).toBe('2026-09-06');
        }
    });
});

describe('parseDate', () => {
    it('returns the local midnight of a padded ISO date', () => {
        expect(parseDate('2026-09-01').toDate(getLocalTimeZone()).getTime()).toBe(new Date(2026, 8, 1).getTime());
    });

    it.each(['2026-9-1', '2026-02-30', '2026-13-45', ''])('throws for %j', (value) => {
        expect(() => {
            return parseDate(value);
        }).toThrow();
    });
});

describe('startOfToday', () => {
    it('returns the local midnight of the given instant', () => {
        expect(startOfToday(NOW)).toBe(startOfLocalDay(NOW));
    });

    it('resolves a late-evening instant to the same local day', () => {
        const evening = new Date(2026, 8, 6, 21, 34).getTime();

        expect(toDateValue(startOfToday(evening))).toBe('2026-09-06');
    });
});

describe('buildCareNotification', () => {
    it('keeps the personal copy for a single task', () => {
        const plant = makePlant({
            id: 'plant-fern',
            nickname: 'Fern'
        });

        const notification = buildCareNotification([{
            plant,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification).toEqual({
            title: 'Time to water Fern',
            body: 'Fern is due for watering today. Set a pot size for the amount.',
            tag: 'sprout-care-today'
        });
    });

    it('uses the fertilising gerund rather than a naive label suffix', () => {
        const plant = makePlant({
            id: 'plant-fern',
            nickname: 'Fern'
        });

        const notification = buildCareNotification([{
            plant,
            kind: CareKind.Fertilize,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification.body).toBe('Fern is due for fertilising today.');
    });

    it('reports an overdue single task', () => {
        const plant = makePlant({
            id: 'plant-fern',
            nickname: 'Fern'
        });

        const notification = buildCareNotification([{
            plant,
            kind: CareKind.Repot,
            dueAt: NOW,
            daysUntil: -2
        }]);

        expect(notification.body).toBe('Fern is 2 days overdue for repotting.');
    });

    it('combines several tasks on one plant into a single notification', () => {
        const plant = makePlant({
            id: 'plant-fern',
            nickname: 'Fern'
        });

        const notification = buildCareNotification([{
            plant,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }, {
            plant,
            kind: CareKind.Fertilize,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification).toEqual({
            title: 'Fern needs care today',
            body: 'Fern: water (set a pot size), fertilise',
            tag: 'sprout-care-today'
        });
    });

    it('combines tasks across plants into a single notification', () => {
        const fern = makePlant({
            id: 'plant-fern',
            nickname: 'Fern'
        });
        const monstera = makePlant({
            id: 'plant-monstera',
            nickname: 'Monstera'
        });

        const notification = buildCareNotification([{
            plant: fern,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }, {
            plant: monstera,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification).toEqual({
            title: '2 plants need care today',
            body: 'Fern: water (set a pot size) · Monstera: water (set a pot size)',
            tag: 'sprout-care-today'
        });
    });

    it('collapses to per-kind counts once more than three plants are due', () => {
        const fern = makePlant({
            id: 'plant-fern',
            nickname: 'Fern'
        });
        const monstera = makePlant({
            id: 'plant-monstera',
            nickname: 'Monstera'
        });
        const aloe = makePlant({
            id: 'plant-aloe',
            nickname: 'Aloe'
        });
        const ficus = makePlant({
            id: 'plant-ficus',
            nickname: 'Ficus'
        });

        const notification = buildCareNotification([{
            plant: fern,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }, {
            plant: monstera,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }, {
            plant: aloe,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }, {
            plant: ficus,
            kind: CareKind.Fertilize,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification).toEqual({
            title: '4 plants need care today',
            body: 'Water: 3 · Fertilise: 1',
            tag: 'sprout-care-today'
        });
    });

    it('appends the watering amount to a sized single water task', () => {
        const plant = makePlant({
            id: 'plant-fern',
            nickname: 'Fern',
            potDiameter: 12,
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 80,
                fertilizeEveryDays: 30,
                repotEveryMonths: 12
            }
        });

        const notification = buildCareNotification([{
            plant,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification).toEqual({
            title: 'Time to water Fern',
            body: 'Fern is due for watering today. Give it about 80 ml.',
            tag: 'sprout-care-today'
        });
    });

    it('keeps the overdue sentence and appends the watering amount', () => {
        const plant = makePlant({
            id: 'plant-fern',
            nickname: 'Fern',
            potDiameter: 12,
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 80,
                fertilizeEveryDays: 30,
                repotEveryMonths: 12
            }
        });

        const notification = buildCareNotification([{
            plant,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: -2
        }]);

        expect(notification.body).toBe('Fern is 2 days overdue for watering. Give it about 80 ml.');
    });

    it('adds the watering amount to a sized water row in a plant listing', () => {
        const plant = makePlant({
            id: 'plant-fern',
            nickname: 'Fern',
            potDiameter: 12,
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 80,
                fertilizeEveryDays: 30,
                repotEveryMonths: 12
            }
        });

        const notification = buildCareNotification([{
            plant,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }, {
            plant,
            kind: CareKind.Fertilize,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification.body).toBe('Fern: water (about 80 ml), fertilise');
    });

    it('keeps the pot size nudge in an unsized water row of a plant listing', () => {
        const fern = makePlant({
            id: 'plant-fern',
            nickname: 'Fern'
        });
        const monstera = makePlant({
            id: 'plant-monstera',
            nickname: 'Monstera'
        });

        const notification = buildCareNotification([{
            plant: fern,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }, {
            plant: monstera,
            kind: CareKind.Fertilize,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification.body).toBe('Fern: water (set a pot size) · Monstera: fertilise');
    });

    it('adds no pot size text to a listing whose plants have no water row', () => {
        const fern = makePlant({
            id: 'plant-fern',
            nickname: 'Fern'
        });
        const monstera = makePlant({
            id: 'plant-monstera',
            nickname: 'Monstera'
        });

        const notification = buildCareNotification([{
            plant: fern,
            kind: CareKind.Fertilize,
            dueAt: NOW,
            daysUntil: 0
        }, {
            plant: monstera,
            kind: CareKind.Repot,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification.body).toBe('Fern: fertilise · Monstera: repot');
    });

    it('appends the litre-derived amount to a litre-sized single water task', () => {
        const plant = makePlant({
            id: 'plant-fern',
            nickname: 'Fern',
            soilVolumeLitres: 12,
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 1200,
                fertilizeEveryDays: 30,
                repotEveryMonths: 12
            }
        });

        const notification = buildCareNotification([{
            plant,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification).toEqual({
            title: 'Time to water Fern',
            body: 'Fern is due for watering today. Give it about 1.2 L.',
            tag: 'sprout-care-today'
        });
    });

    it('adds the litre-derived amount to a litre-sized water row in a plant listing', () => {
        const plant = makePlant({
            id: 'plant-fern',
            nickname: 'Fern',
            soilVolumeLitres: 12,
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 1200,
                fertilizeEveryDays: 30,
                repotEveryMonths: 12
            }
        });

        const notification = buildCareNotification([{
            plant,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }, {
            plant,
            kind: CareKind.Fertilize,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification.body).toBe('Fern: water (about 1.2 L), fertilise');
    });

    it('omits the amount sentence on a sized plant whose amount has not been filled in', () => {
        const plant = makePlant({
            id: 'plant-fern',
            nickname: 'Fern',
            potDiameter: 12,
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 0,
                fertilizeEveryDays: 30,
                repotEveryMonths: 12
            }
        });

        const notification = buildCareNotification([{
            plant,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification.body).toBe('Fern is due for watering today.');
        expect(notification.body).not.toContain('set a pot size');
    });

    it('omits the amount slot on a sized plant whose amount has not been filled in', () => {
        const plant = makePlant({
            id: 'plant-fern',
            nickname: 'Fern',
            potDiameter: 12,
            care: {
                waterEveryDaysSpring: 7,
                waterEveryDaysSummer: 7,
                waterEveryDaysAutumn: 7,
                waterEveryDaysWinter: 7,
                waterAmountMl: 0,
                fertilizeEveryDays: 30,
                repotEveryMonths: 12
            }
        });

        const notification = buildCareNotification([{
            plant,
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }, {
            plant,
            kind: CareKind.Fertilize,
            dueAt: NOW,
            daysUntil: 0
        }]);

        expect(notification.body).toBe('Fern: water, fertilise');
        expect(notification.body).not.toContain('()');
    });
});

describe('tasksForKind', () => {
    it('splits the boundaries into due, upcoming and next', () => {
        const result = tasksForKind([{
            plant: makePlant(),
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: -2
        }, {
            plant: makePlant(),
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 0
        }, {
            plant: makePlant(),
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 1
        }, {
            plant: makePlant(),
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 14
        }, {
            plant: makePlant(),
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 15
        }], CareKind.Water);

        expect(result.due.map((task) => {
            return task.daysUntil;
        })).toEqual([-2, 0]);
        expect(result.upcoming.map((task) => {
            return task.daysUntil;
        })).toEqual([1, 14]);
        expect(result.next?.daysUntil).toBe(15);
    });

    it('ignores tasks of other kinds', () => {
        const result = tasksForKind([{
            plant: makePlant(),
            kind: CareKind.Water,
            dueAt: NOW,
            daysUntil: 2
        }, {
            plant: makePlant(),
            kind: CareKind.Repot,
            dueAt: NOW,
            daysUntil: 2
        }], CareKind.Water);

        expect(result.upcoming).toHaveLength(1);
        expect(result.upcoming.at(0)?.kind).toBe(CareKind.Water);
    });

    it('returns no next task when nothing falls beyond the window', () => {
        const result = tasksForKind([{
            plant: makePlant(),
            kind: CareKind.Fertilize,
            dueAt: NOW,
            daysUntil: 14
        }], CareKind.Fertilize);

        expect(result.next).toBeUndefined();
    });
});
