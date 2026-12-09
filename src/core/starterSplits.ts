import type { BodyMetricEntry, WorkoutSession, WorkoutSplit } from './types';

export function createStarterSplits(): WorkoutSplit[] {
  const now = Date.now();
  return [
    {
      id: 'split_ppl_6',
      name: 'Push / Pull / Legs',
      description: 'Classic 6-day hypertrophy split hitting every muscle group twice per week with balanced compound & isolation work.',
      daysPerWeek: 6,
      createdAt: now,
      isActive: true,
      nextRoutineIndex: 0,
      routines: [
        {
          id: 'ppl_push',
          name: 'Push Day',
          subtitle: 'Chest · Shoulders · Triceps',
          exercises: [
            { id: 'r1', exerciseId: 'barbell_bench_press', defaultSets: 3, targetRepMin: 6, targetRepMax: 8, targetRir: 2, restSeconds: 180 },
            { id: 'r2', exerciseId: 'incline_dumbbell_press', defaultSets: 3, targetRepMin: 8, targetRepMax: 12, targetRir: 2, restSeconds: 120 },
            { id: 'r3', exerciseId: 'seated_db_shoulder_press', defaultSets: 3, targetRepMin: 8, targetRepMax: 12, targetRir: 2, restSeconds: 120 },
            { id: 'r4', exerciseId: 'cable_lateral_raise', defaultSets: 4, targetRepMin: 12, targetRepMax: 15, targetRir: 1, restSeconds: 60 },
            { id: 'r5', exerciseId: 'cable_chest_fly', defaultSets: 3, targetRepMin: 10, targetRepMax: 15, targetRir: 1, restSeconds: 90, supersetGroupId: 'ss_push_1' },
            { id: 'r6', exerciseId: 'overhead_cable_tricep_ext', defaultSets: 3, targetRepMin: 10, targetRepMax: 14, targetRir: 1, restSeconds: 90, supersetGroupId: 'ss_push_1' },
          ],
        },
        {
          id: 'ppl_pull',
          name: 'Pull Day',
          subtitle: 'Lats · Upper Back · Rear Delts · Biceps',
          exercises: [
            { id: 'p1', exerciseId: 'pull_ups', defaultSets: 3, targetRepMin: 6, targetRepMax: 10, targetRir: 2, restSeconds: 150 },
            { id: 'p2', exerciseId: 'chest_supported_row', defaultSets: 3, targetRepMin: 8, targetRepMax: 12, targetRir: 2, restSeconds: 120 },
            { id: 'p3', exerciseId: 'lat_pulldown', defaultSets: 3, targetRepMin: 10, targetRepMax: 12, targetRir: 1, restSeconds: 90 },
            { id: 'p4', exerciseId: 'cable_face_pull', defaultSets: 3, targetRepMin: 12, targetRepMax: 16, targetRir: 1, restSeconds: 60 },
            { id: 'p5', exerciseId: 'incline_dumbbell_curl', defaultSets: 3, targetRepMin: 10, targetRepMax: 14, targetRir: 1, restSeconds: 75 },
            { id: 'p6', exerciseId: 'hammer_curl', defaultSets: 3, targetRepMin: 10, targetRepMax: 14, targetRir: 1, restSeconds: 75 },
          ],
        },
        {
          id: 'ppl_legs',
          name: 'Leg Day',
          subtitle: 'Quads · Hamstrings · Glutes · Calves',
          exercises: [
            { id: 'l1', exerciseId: 'barbell_back_squat', defaultSets: 3, targetRepMin: 5, targetRepMax: 8, targetRir: 2, restSeconds: 180 },
            { id: 'l2', exerciseId: 'romanian_deadlift', defaultSets: 3, targetRepMin: 8, targetRepMax: 10, targetRir: 2, restSeconds: 150 },
            { id: 'l3', exerciseId: 'leg_press', defaultSets: 3, targetRepMin: 10, targetRepMax: 12, targetRir: 1, restSeconds: 120 },
            { id: 'l4', exerciseId: 'seated_leg_curl', defaultSets: 3, targetRepMin: 10, targetRepMax: 14, targetRir: 1, restSeconds: 90 },
            { id: 'l5', exerciseId: 'standing_calf_raise', defaultSets: 4, targetRepMin: 10, targetRepMax: 15, targetRir: 1, restSeconds: 60 },
            { id: 'l6', exerciseId: 'cable_crunch', defaultSets: 3, targetRepMin: 12, targetRepMax: 15, targetRir: 1, restSeconds: 60 },
          ],
        },
      ],
    },
    {
      id: 'split_ul_4',
      name: 'Upper / Lower',
      description: 'High-efficiency 4-day split balancing heavy strength compounds and hypertrophy volume.',
      daysPerWeek: 4,
      createdAt: now - 1000,
      isActive: false,
      nextRoutineIndex: 0,
      routines: [
        {
          id: 'ul_upper_a',
          name: 'Upper A (Strength Focus)',
          subtitle: 'Bench · Row · OHP · Arms',
          exercises: [
            { id: 'ua1', exerciseId: 'barbell_bench_press', defaultSets: 4, targetRepMin: 5, targetRepMax: 8, targetRir: 2, restSeconds: 180 },
            { id: 'ua2', exerciseId: 'barbell_bent_over_row', defaultSets: 4, targetRepMin: 6, targetRepMax: 10, targetRir: 2, restSeconds: 150 },
            { id: 'ua3', exerciseId: 'overhead_barbell_press', defaultSets: 3, targetRepMin: 6, targetRepMax: 10, targetRir: 2, restSeconds: 150 },
            { id: 'ua4', exerciseId: 'lat_pulldown', defaultSets: 3, targetRepMin: 8, targetRepMax: 12, targetRir: 1, restSeconds: 90 },
            { id: 'ua5', exerciseId: 'barbell_curl', defaultSets: 3, targetRepMin: 8, targetRepMax: 12, targetRir: 1, restSeconds: 75, supersetGroupId: 'ss_ua_1' },
            { id: 'ua6', exerciseId: 'cable_tricep_pushdown', defaultSets: 3, targetRepMin: 10, targetRepMax: 14, targetRir: 1, restSeconds: 75, supersetGroupId: 'ss_ua_1' },
          ],
        },
        {
          id: 'ul_lower_a',
          name: 'Lower A (Quad Bias)',
          subtitle: 'Squat · RDL · Split Squat · Calves',
          exercises: [
            { id: 'la1', exerciseId: 'barbell_back_squat', defaultSets: 4, targetRepMin: 5, targetRepMax: 8, targetRir: 2, restSeconds: 180 },
            { id: 'la2', exerciseId: 'romanian_deadlift', defaultSets: 3, targetRepMin: 8, targetRepMax: 10, targetRir: 2, restSeconds: 150 },
            { id: 'la3', exerciseId: 'bulgarian_split_squat', defaultSets: 3, targetRepMin: 8, targetRepMax: 12, targetRir: 2, restSeconds: 120 },
            { id: 'la4', exerciseId: 'leg_extension', defaultSets: 3, targetRepMin: 12, targetRepMax: 15, targetRir: 1, restSeconds: 75 },
            { id: 'la5', exerciseId: 'standing_calf_raise', defaultSets: 4, targetRepMin: 10, targetRepMax: 15, targetRir: 1, restSeconds: 60 },
          ],
        },
        {
          id: 'ul_upper_b',
          name: 'Upper B (Hypertrophy)',
          subtitle: 'Incline DB · Pull-Ups · Delts · Arms',
          exercises: [
            { id: 'ub1', exerciseId: 'incline_dumbbell_press', defaultSets: 3, targetRepMin: 8, targetRepMax: 12, targetRir: 2, restSeconds: 120 },
            { id: 'ub2', exerciseId: 'pull_ups', defaultSets: 3, targetRepMin: 6, targetRepMax: 10, targetRir: 2, restSeconds: 120 },
            { id: 'ub3', exerciseId: 'seated_cable_row', defaultSets: 3, targetRepMin: 10, targetRepMax: 12, targetRir: 1, restSeconds: 90 },
            { id: 'ub4', exerciseId: 'dumbbell_lateral_raise', defaultSets: 4, targetRepMin: 12, targetRepMax: 16, targetRir: 1, restSeconds: 60 },
            { id: 'ub5', exerciseId: 'reverse_pec_deck', defaultSets: 3, targetRepMin: 12, targetRepMax: 16, targetRir: 1, restSeconds: 60 },
            { id: 'ub6', exerciseId: 'overhead_cable_tricep_ext', defaultSets: 3, targetRepMin: 10, targetRepMax: 14, targetRir: 1, restSeconds: 75 },
          ],
        },
        {
          id: 'ul_lower_b',
          name: 'Lower B (Posterior Chain)',
          subtitle: 'Deadlift · Hack Squat · Hamstrings · Core',
          exercises: [
            { id: 'lb1', exerciseId: 'conventional_deadlift', defaultSets: 3, targetRepMin: 4, targetRepMax: 6, targetRir: 2, restSeconds: 210 },
            { id: 'lb2', exerciseId: 'hack_squat', defaultSets: 3, targetRepMin: 8, targetRepMax: 12, targetRir: 2, restSeconds: 150 },
            { id: 'lb3', exerciseId: 'seated_leg_curl', defaultSets: 3, targetRepMin: 10, targetRepMax: 14, targetRir: 1, restSeconds: 90 },
            { id: 'lb4', exerciseId: 'barbell_hip_thrust', defaultSets: 3, targetRepMin: 8, targetRepMax: 12, targetRir: 2, restSeconds: 120 },
            { id: 'lb5', exerciseId: 'hanging_leg_raise', defaultSets: 3, targetRepMin: 10, targetRepMax: 15, targetRir: 1, restSeconds: 60 },
          ],
        },
      ],
    },
    {
      id: 'split_fb_3',
      name: 'Full Body 3×',
      description: 'Time-efficient 3-day full-body foundation for busy weeks with big compounds every session.',
      daysPerWeek: 3,
      createdAt: now - 2000,
      isActive: false,
      nextRoutineIndex: 0,
      routines: [
        {
          id: 'fb_a',
          name: 'Full Body A',
          subtitle: 'Squat · Bench · Row · Accessories',
          exercises: [
            { id: 'fba1', exerciseId: 'barbell_back_squat', defaultSets: 3, targetRepMin: 6, targetRepMax: 8, targetRir: 2, restSeconds: 180 },
            { id: 'fba2', exerciseId: 'barbell_bench_press', defaultSets: 3, targetRepMin: 6, targetRepMax: 8, targetRir: 2, restSeconds: 150 },
            { id: 'fba3', exerciseId: 'chest_supported_row', defaultSets: 3, targetRepMin: 8, targetRepMax: 12, targetRir: 2, restSeconds: 120 },
            { id: 'fba4', exerciseId: 'dumbbell_lateral_raise', defaultSets: 3, targetRepMin: 12, targetRepMax: 15, targetRir: 1, restSeconds: 60 },
            { id: 'fba5', exerciseId: 'cable_crunch', defaultSets: 3, targetRepMin: 12, targetRepMax: 15, targetRir: 1, restSeconds: 60 },
          ],
        },
        {
          id: 'fb_b',
          name: 'Full Body B',
          subtitle: 'RDL · OHP · Pull-Ups · Arms',
          exercises: [
            { id: 'fbb1', exerciseId: 'romanian_deadlift', defaultSets: 3, targetRepMin: 6, targetRepMax: 10, targetRir: 2, restSeconds: 150 },
            { id: 'fbb2', exerciseId: 'overhead_barbell_press', defaultSets: 3, targetRepMin: 6, targetRepMax: 10, targetRir: 2, restSeconds: 150 },
            { id: 'fbb3', exerciseId: 'lat_pulldown', defaultSets: 3, targetRepMin: 8, targetRepMax: 12, targetRir: 2, restSeconds: 90 },
            { id: 'fbb4', exerciseId: 'leg_press', defaultSets: 3, targetRepMin: 10, targetRepMax: 12, targetRir: 1, restSeconds: 120 },
            { id: 'fbb5', exerciseId: 'incline_dumbbell_curl', defaultSets: 3, targetRepMin: 10, targetRepMax: 14, targetRir: 1, restSeconds: 75 },
          ],
        },
      ],
    },
  ];
}

/**
 * Generates realistic demo training history (last 3 weeks) so users can immediately inspect
 * progressive overload nudges, 1RM charts, PR trophies, and the muscle volume heatmap.
 */
export function createDemoHistory(): { workouts: WorkoutSession[]; bodyMetrics: BodyMetricEntry[] } {
  const dayMs = 24 * 60 * 60 * 1000;
  const now = Date.now();

  const makeSession = (
    id: string,
    daysAgo: number,
    name: string,
    routineId: string,
    durationMin: number,
    exercises: {
      exerciseId: string;
      sets: [number, number, number][]; // [weight, reps, rir]
    }[]
  ): WorkoutSession => {
    const startedAt = now - daysAgo * dayMs - durationMin * 60 * 1000;
    const finishedAt = startedAt + durationMin * 60 * 1000;
    let totalVolume = 0;
    let completedSets = 0;

    const mapped = exercises.map((ex, idx) => ({
      id: `${id}_ex_${idx}`,
      exerciseId: ex.exerciseId,
      restSeconds: 120,
      targetRepMin: 6,
      targetRepMax: 10,
      targetRir: 2,
      sets: ex.sets.map(([w, r, rir], sIdx) => {
        totalVolume += w * r;
        completedSets += 1;
        return {
          id: `${id}_ex_${idx}_s_${sIdx}`,
          type: 'normal' as const,
          weight: w,
          reps: r,
          rir,
          completed: true,
          completedAt: finishedAt,
        };
      }),
    }));

    return {
      id,
      name,
      splitId: 'split_ppl_6',
      routineId,
      startedAt,
      finishedAt,
      durationSec: durationMin * 60,
      unit: 'lbs',
      exercises: mapped,
      totalVolume,
      completedSets,
      prCount: 0,
    };
  };

  const workouts: WorkoutSession[] = [
    makeSession('demo_1', 16, 'Push Day', 'ppl_push', 56, [
      { exerciseId: 'barbell_bench_press', sets: [[175, 8, 2], [175, 7, 2], [175, 7, 1]] },
      { exerciseId: 'incline_dumbbell_press', sets: [[60, 10, 2], [60, 10, 2], [60, 9, 1]] },
      { exerciseId: 'seated_db_shoulder_press', sets: [[45, 10, 2], [45, 9, 1], [45, 9, 1]] },
      { exerciseId: 'cable_lateral_raise', sets: [[15, 14, 1], [15, 13, 1], [15, 12, 1]] },
      { exerciseId: 'overhead_cable_tricep_ext', sets: [[40, 12, 2], [40, 11, 1], [40, 11, 1]] },
    ]),
    makeSession('demo_2', 14, 'Pull Day', 'ppl_pull', 54, [
      { exerciseId: 'pull_ups', sets: [[0, 8, 2], [0, 8, 1], [0, 7, 1]] },
      { exerciseId: 'chest_supported_row', sets: [[115, 10, 2], [115, 10, 2], [115, 9, 1]] },
      { exerciseId: 'lat_pulldown', sets: [[130, 11, 2], [130, 10, 1], [130, 10, 1]] },
      { exerciseId: 'cable_face_pull', sets: [[35, 15, 2], [35, 15, 1], [35, 14, 1]] },
      { exerciseId: 'incline_dumbbell_curl', sets: [[25, 12, 2], [25, 11, 1], [25, 10, 1]] },
    ]),
    makeSession('demo_3', 12, 'Leg Day', 'ppl_legs', 61, [
      { exerciseId: 'barbell_back_squat', sets: [[215, 6, 2], [215, 6, 2], [215, 6, 1]] },
      { exerciseId: 'romanian_deadlift', sets: [[185, 9, 2], [185, 9, 2], [185, 8, 1]] },
      { exerciseId: 'leg_press', sets: [[320, 12, 2], [320, 11, 1], [320, 11, 1]] },
      { exerciseId: 'seated_leg_curl', sets: [[110, 12, 2], [110, 12, 1], [110, 11, 1]] },
      { exerciseId: 'standing_calf_raise', sets: [[135, 14, 1], [135, 13, 1], [135, 12, 1]] },
    ]),
    makeSession('demo_4', 9, 'Push Day', 'ppl_push', 58, [
      { exerciseId: 'barbell_bench_press', sets: [[180, 8, 2], [180, 8, 2], [180, 8, 1]] },
      { exerciseId: 'incline_dumbbell_press', sets: [[65, 10, 2], [65, 10, 1], [65, 9, 1]] },
      { exerciseId: 'seated_db_shoulder_press', sets: [[50, 9, 2], [50, 9, 1], [50, 8, 1]] },
      { exerciseId: 'cable_lateral_raise', sets: [[17.5, 14, 1], [17.5, 13, 1], [17.5, 13, 1]] },
      { exerciseId: 'overhead_cable_tricep_ext', sets: [[45, 12, 2], [45, 12, 1], [45, 11, 1]] },
    ]),
    makeSession('demo_5', 5, 'Pull Day', 'ppl_pull', 52, [
      { exerciseId: 'pull_ups', sets: [[0, 9, 2], [0, 9, 1], [0, 8, 1]] },
      { exerciseId: 'chest_supported_row', sets: [[125, 11, 2], [125, 10, 1], [125, 10, 1]] },
      { exerciseId: 'lat_pulldown', sets: [[140, 12, 2], [140, 12, 1], [140, 12, 1]] },
      { exerciseId: 'cable_face_pull', sets: [[40, 15, 2], [40, 15, 1], [40, 15, 1]] },
      { exerciseId: 'incline_dumbbell_curl', sets: [[27.5, 12, 1], [27.5, 11, 1], [27.5, 10, 1]] },
      { exerciseId: 'hammer_curl', sets: [[30, 12, 1], [30, 12, 1], [30, 11, 1]] },
    ]),
    makeSession('demo_6', 3, 'Leg Day', 'ppl_legs', 63, [
      { exerciseId: 'barbell_back_squat', sets: [[225, 7, 2], [225, 7, 2], [225, 6, 1]] },
      { exerciseId: 'romanian_deadlift', sets: [[195, 10, 2], [195, 10, 2], [195, 10, 1]] },
      { exerciseId: 'leg_press', sets: [[340, 12, 2], [340, 12, 1], [340, 12, 1]] },
      { exerciseId: 'seated_leg_curl', sets: [[120, 13, 1], [120, 12, 1], [120, 12, 1]] },
      { exerciseId: 'standing_calf_raise', sets: [[145, 15, 1], [145, 14, 1], [145, 14, 1]] },
      { exerciseId: 'cable_crunch', sets: [[65, 15, 2], [65, 14, 1], [65, 14, 1]] },
    ]),
    makeSession('demo_7', 1, 'Push Day', 'ppl_push', 55, [
      { exerciseId: 'barbell_bench_press', sets: [[185, 8, 2], [185, 8, 2], [185, 8, 1]] },
      { exerciseId: 'incline_dumbbell_press', sets: [[65, 12, 2], [65, 12, 1], [65, 12, 1]] },
      { exerciseId: 'seated_db_shoulder_press', sets: [[50, 11, 2], [50, 10, 1], [50, 10, 1]] },
      { exerciseId: 'cable_lateral_raise', sets: [[17.5, 15, 1], [17.5, 15, 1], [17.5, 15, 1], [17.5, 14, 1]] },
      { exerciseId: 'cable_chest_fly', sets: [[30, 14, 1], [30, 13, 1], [30, 12, 1]] },
      { exerciseId: 'overhead_cable_tricep_ext', sets: [[45, 14, 1], [45, 14, 1], [45, 13, 1]] },
    ]),
  ];

  const bodyMetrics: BodyMetricEntry[] = [
    { id: 'bm_1', date: new Date(now - 21 * dayMs).toISOString().slice(0, 10), timestamp: now - 21 * dayMs, bodyweight: 179.4, waistIn: 32.8 },
    { id: 'bm_2', date: new Date(now - 14 * dayMs).toISOString().slice(0, 10), timestamp: now - 14 * dayMs, bodyweight: 178.6, waistIn: 32.6 },
    { id: 'bm_3', date: new Date(now - 7 * dayMs).toISOString().slice(0, 10), timestamp: now - 7 * dayMs, bodyweight: 177.9, waistIn: 32.4 },
    { id: 'bm_4', date: new Date(now - 1 * dayMs).toISOString().slice(0, 10), timestamp: now - 1 * dayMs, bodyweight: 177.2, waistIn: 32.2 },
  ];

  return { workouts, bodyMetrics };
}
