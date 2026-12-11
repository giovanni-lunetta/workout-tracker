import { formatDateKey } from './analytics';
import type { BodyMetricEntry, WorkoutSession, WorkoutSplit } from './types';

export const STABILITY_BLUEPRINT_SPLIT_ID = 'split_stability_6d';

export const DEMO_WORKOUT_ID_PREFIX = 'demo_';
const DEMO_BODY_METRIC_ID_PREFIX = 'demo_bm_';

export function isDemoWorkoutId(id: string): boolean {
  return id.startsWith(DEMO_WORKOUT_ID_PREFIX);
}

/**
 * Sample body metrics use `demo_bm_N`. Older builds used `bm_N`, which is also matched here.
 * Real entries are `bm_<base36 time>_<random>`, so they never match either pattern.
 */
export function isDemoBodyMetricId(id: string): boolean {
  return id.startsWith(DEMO_BODY_METRIC_ID_PREFIX) || /^bm_\d+$/.test(id);
}

export function createStabilityBlueprintSplit(): WorkoutSplit {
  return {
    id: STABILITY_BLUEPRINT_SPLIT_ID,
    name: '6-Day Stability-First Blueprint',
    description:
      'Rotating Upper A / Lower A / Upper B / Lower B (6d/wk or 4d fallback). Joint-friendly hypertrophy paired with rotator cuff, hip, and McGill core prep.',
    daysPerWeek: 6,
    createdAt: Date.now(),
    isActive: true,
    nextRoutineIndex: 0,
    routines: [
      {
        id: 'stab_upper_a',
        name: 'Upper A',
        subtitle: '~34 min · Chest · Mid-Back · Delts · Arms + Cuff Prep',
        exercises: [
          {
            id: 'sua_p1',
            exerciseId: 'cable_external_rotation',
            defaultSets: 2,
            targetRepMin: 12,
            targetRepMax: 15,
            targetRir: 3,
            restSeconds: 30,
            notes: 'Prep 1 (12-15/arm · Easy): Elbow pinned to ribs at 90°; slow control',
          },
          {
            id: 'sua_p2',
            exerciseId: 'serratus_wall_slides',
            defaultSets: 1,
            targetRepMin: 10,
            targetRepMax: 10,
            targetRir: 3,
            restSeconds: 30,
            notes: 'Prep 2 (Easy): Forearms flat on wall; smooth upward glide',
          },
          {
            id: 'sua_1a',
            exerciseId: 'smith_chest_press',
            defaultSets: 3,
            targetRepMin: 8,
            targetRepMax: 10,
            targetRir: 2,
            restSeconds: 90,
            supersetGroupId: 'ss_sua_1',
            notes: '1A: Safety catches 1-2 in above chest; elbows tucked 30–45°; stop at torso line',
          },
          {
            id: 'sua_1b',
            exerciseId: 'chest_supported_row',
            defaultSets: 3,
            targetRepMin: 8,
            targetRepMax: 12,
            targetRir: 2,
            restSeconds: 90,
            supersetGroupId: 'ss_sua_1',
            notes: '1B (90s after pair): Chest glued to pad; stop elbows at torso line',
          },
          {
            id: 'sua_2a',
            exerciseId: 'converging_shoulder_press',
            defaultSets: 2,
            targetRepMin: 8,
            targetRepMax: 12,
            targetRir: 2,
            restSeconds: 90,
            supersetGroupId: 'ss_sua_2',
            notes: '2A: Back flat on pad; no low-back arch',
          },
          {
            id: 'sua_2b',
            exerciseId: 'close_grip_pulldown',
            defaultSets: 2,
            targetRepMin: 8,
            targetRepMax: 12,
            targetRir: 2,
            restSeconds: 90,
            supersetGroupId: 'ss_sua_2',
            notes: '2B (90s after pair): Slight 10° lean; stop shy of slack dead hang',
          },
          {
            id: 'sua_3a',
            exerciseId: 'cable_lateral_raise',
            defaultSets: 2,
            targetRepMin: 12,
            targetRepMax: 15,
            targetRir: 1,
            restSeconds: 75,
            supersetGroupId: 'ss_sua_3',
            notes: '3A: Depress shoulder down; scoop outward in scapular plane',
          },
          {
            id: 'sua_3b',
            exerciseId: 'preacher_curl',
            defaultSets: 2,
            targetRepMin: 8,
            targetRepMax: 12,
            targetRir: 1,
            restSeconds: 75,
            supersetGroupId: 'ss_sua_3',
            notes: '3B (75s after pair): Arms braced forward on pad; 2-sec lowering',
          },
          {
            id: 'sua_4a',
            exerciseId: 'side_facing_pec_deck_rear_delt',
            defaultSets: 2,
            targetRepMin: 12,
            targetRepMax: 15,
            targetRir: 1,
            restSeconds: 60,
            supersetGroupId: 'ss_sua_4',
            notes: '4A: Sit sideways; sweep elbow wide; stay pain-free',
          },
          {
            id: 'sua_4b',
            exerciseId: 'smith_jm_press',
            defaultSets: 2,
            targetRepMin: 10,
            targetRepMax: 12,
            targetRir: 2,
            restSeconds: 60,
            supersetGroupId: 'ss_sua_4',
            notes: '4B (60s after pair): Elbows tucked 30–45°; stop before elbows drop past torso',
          },
        ],
      },
      {
        id: 'stab_lower_a',
        name: 'Lower A',
        subtitle: '~34 min · Quads · Hamstrings · Upper Glutes · Calves + McGill Big 3',
        exercises: [
          {
            id: 'sla_p1',
            exerciseId: 'mcgill_big_3',
            defaultSets: 3,
            targetRepMin: 8,
            targetRepMax: 10,
            targetRir: 3,
            restSeconds: 30,
            notes: 'Prep 1 (3-2-1 · 8-10s holds): 360° brace; neutral spine; breathe behind brace',
          },
          {
            id: 'sla_1',
            exerciseId: 'belt_squat',
            defaultSets: 3,
            targetRepMin: 8,
            targetRepMax: 12,
            targetRir: 2,
            restSeconds: 120,
            notes: 'Straight sets (2 min rest): Cap depth at ~90° hip flexion; sacrum pinned',
          },
          {
            id: 'sla_2a',
            exerciseId: 'seated_leg_curl',
            defaultSets: 3,
            targetRepMin: 10,
            targetRepMax: 12,
            targetRir: 1,
            restSeconds: 90,
            supersetGroupId: 'ss_sla_2',
            notes: '2A: Lumbar spine neutral against pad; swap to Lying if nerve pull',
          },
          {
            id: 'sla_2b',
            exerciseId: 'leg_extension',
            defaultSets: 3,
            targetRepMin: 10,
            targetRepMax: 14,
            targetRir: 1,
            restSeconds: 90,
            supersetGroupId: 'ss_sla_2',
            notes: '2B (90s after pair): Seat slightly back; smooth 2-sec eccentric; no knee snap',
          },
          {
            id: 'sla_3a',
            exerciseId: 'machine_hip_abduction',
            defaultSets: 2,
            targetRepMin: 15,
            targetRepMax: 20,
            targetRir: 1,
            restSeconds: 75,
            supersetGroupId: 'ss_sla_3',
            notes: '3A: 20–30° flat-back lean; controlled mid-range',
          },
          {
            id: 'sla_3b',
            exerciseId: 'cable_pallof_press',
            defaultSets: 2,
            targetRepMin: 10,
            targetRepMax: 12,
            targetRir: 2,
            restSeconds: 75,
            supersetGroupId: 'ss_sla_3',
            notes: '3B (10-12/side · 75s after pair): Brace 360°; press straight out; hold 2 sec',
          },
          {
            id: 'sla_4',
            exerciseId: 'standing_calf_raise',
            defaultSets: 2,
            targetRepMin: 10,
            targetRepMax: 15,
            targetRir: 1,
            restSeconds: 60,
            notes: 'Straight sets (60s): Straight legs; 1-sec pause in bottom stretch',
          },
        ],
      },
      {
        id: 'stab_upper_b',
        name: 'Upper B',
        subtitle: '~35 min · Lats · Chest · Mid-Back · Delts · Arms + Prone T/Y Prep',
        exercises: [
          {
            id: 'sub_p1',
            exerciseId: 'cable_external_rotation',
            defaultSets: 2,
            targetRepMin: 12,
            targetRepMax: 15,
            targetRir: 3,
            restSeconds: 30,
            notes: 'Prep 1 (12-15/arm · Easy): Elbow pinned to ribs at 90°; slow control',
          },
          {
            id: 'sub_p2',
            exerciseId: 'prone_t_y_raises',
            defaultSets: 1,
            targetRepMin: 8,
            targetRepMax: 8,
            targetRir: 3,
            restSeconds: 30,
            notes: 'Prep 2 (8 each · Easy): Bodyweight or 2-5 lb DBs; 1-2 sec hold at top',
          },
          {
            id: 'sub_1a',
            exerciseId: 'plate_loaded_high_row',
            defaultSets: 3,
            targetRepMin: 8,
            targetRepMax: 12,
            targetRir: 2,
            restSeconds: 90,
            supersetGroupId: 'ss_sub_1',
            notes: '1A: Chest glued to pad (spares disc); drive elbows down toward hips',
          },
          {
            id: 'sub_1b',
            exerciseId: 'pec_deck_fly',
            defaultSets: 3,
            targetRepMin: 10,
            targetRepMax: 12,
            targetRir: 2,
            restSeconds: 90,
            supersetGroupId: 'ss_sub_1',
            notes: '1B (90s after pair): Back flat on pad; stop hands at torso plane',
          },
          {
            id: 'sub_2a',
            exerciseId: 'half_kneeling_cable_row',
            defaultSets: 2,
            targetRepMin: 10,
            targetRepMax: 12,
            targetRir: 2,
            restSeconds: 90,
            supersetGroupId: 'ss_sub_2',
            notes: '2A (10-12/arm): Brace free hand; zero lumbar twist; stop elbow at torso line',
          },
          {
            id: 'sub_2b',
            exerciseId: 'converging_shoulder_press',
            defaultSets: 2,
            targetRepMin: 8,
            targetRepMax: 12,
            targetRir: 2,
            restSeconds: 90,
            supersetGroupId: 'ss_sub_2',
            notes: '2B (90s after pair): 2-sec eccentric; stop before shrugging or arching back',
          },
          {
            id: 'sub_3a',
            exerciseId: 'cable_lateral_raise',
            defaultSets: 3,
            targetRepMin: 12,
            targetRepMax: 15,
            targetRir: 1,
            restSeconds: 75,
            supersetGroupId: 'ss_sub_3',
            notes: '3A: Pair first 2 sets with 3B; perform 3rd set standalone (60s rest)',
          },
          {
            id: 'sub_3b',
            exerciseId: 'preacher_hammer_curl',
            defaultSets: 2,
            targetRepMin: 10,
            targetRepMax: 12,
            targetRir: 1,
            restSeconds: 75,
            supersetGroupId: 'ss_sub_3',
            notes: '3B (75s after pair): Neutral thumb-up grip on preacher pad; zero SLAP pull',
          },
          {
            id: 'sub_4a',
            exerciseId: 'single_arm_reverse_cable_fly',
            defaultSets: 2,
            targetRepMin: 12,
            targetRepMax: 15,
            targetRir: 1,
            restSeconds: 60,
            supersetGroupId: 'ss_sub_4',
            notes: '4A: Shoulder-height pulley; smooth scapular-plane sweep',
          },
          {
            id: 'sub_4b',
            exerciseId: 'ez_bar_skullcrusher',
            defaultSets: 2,
            targetRepMin: 10,
            targetRepMax: 12,
            targetRir: 2,
            restSeconds: 60,
            supersetGroupId: 'ss_sub_4',
            notes: '4B (60s after pair): Lower strictly to forehead/hairline; swap to Kickback if click',
          },
        ],
      },
      {
        id: 'stab_lower_b',
        name: 'Lower B',
        subtitle: '~33 min · Quads · Glute Max · Hamstrings · Adductors + Stir the Pot',
        exercises: [
          {
            id: 'slb_p1',
            exerciseId: 'mcgill_big_3',
            defaultSets: 3,
            targetRepMin: 8,
            targetRepMax: 10,
            targetRir: 3,
            restSeconds: 30,
            notes: 'Prep 1 (3-2-1 · 8-10s holds): 360° brace; neutral spine; breathe behind brace',
          },
          {
            id: 'slb_1',
            exerciseId: 'hand_supported_split_squat',
            defaultSets: 3,
            targetRepMin: 8,
            targetRepMax: 10,
            targetRir: 2,
            restSeconds: 95,
            notes: 'Straight sets (8-10/leg · 90-105s): Hand on rack for balance; cap depth at ~90°',
          },
          {
            id: 'slb_2a',
            exerciseId: 'machine_glute_drive',
            defaultSets: 3,
            targetRepMin: 10,
            targetRepMax: 12,
            targetRir: 2,
            restSeconds: 90,
            supersetGroupId: 'ss_slb_2',
            notes: '2A: Brace abs; stop at flat tabletop (zero lumbar/hip hyperextension)',
          },
          {
            id: 'slb_2b',
            exerciseId: 'seated_leg_curl',
            defaultSets: 3,
            targetRepMin: 10,
            targetRepMax: 12,
            targetRir: 1,
            restSeconds: 90,
            supersetGroupId: 'ss_slb_2',
            notes: '2B (90s after pair): 2-sec controlled eccentric; neutral pelvis throughout',
          },
          {
            id: 'slb_3a',
            exerciseId: 'leg_extension',
            defaultSets: 2,
            targetRepMin: 10,
            targetRepMax: 14,
            targetRir: 1,
            restSeconds: 75,
            supersetGroupId: 'ss_slb_3',
            notes: '3A: Smooth contraction; avoid snapping knees into lockout',
          },
          {
            id: 'slb_3b',
            exerciseId: 'copenhagen_plank',
            defaultSets: 2,
            targetRepMin: 15,
            targetRepMax: 25,
            targetRir: 2,
            restSeconds: 75,
            supersetGroupId: 'ss_slb_3',
            notes: '3B (15-25s/side · 75s after pair): Knee on low bench; if Machine Add., stay mid-range',
          },
          {
            id: 'slb_4',
            exerciseId: 'stir_the_pot',
            defaultSets: 2,
            targetRepMin: 6,
            targetRepMax: 8,
            targetRir: 2,
            restSeconds: 60,
            notes: 'Straight sets (6-8 circles/dir · 60s): Forearms on ball; tiny circles; stop if back sags',
          },
        ],
      },
    ],
  };
}

export function createStarterSplits(): WorkoutSplit[] {
  const now = Date.now();
  return [
    createStabilityBlueprintSplit(),
    {
      id: 'split_ppl_6',
      name: 'Push / Pull / Legs',
      description: 'Classic 6-day hypertrophy split hitting every muscle group twice per week with balanced compound & isolation work.',
      daysPerWeek: 6,
      createdAt: now - 500,
      isActive: false,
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
            { id: 'ub5', exerciseId: 'side_facing_pec_deck_rear_delt', defaultSets: 3, targetRepMin: 12, targetRepMax: 16, targetRir: 1, restSeconds: 60 },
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
 * Generates realistic demo training history aligned with the 6-Day Stability-First Blueprint.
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
      restSeconds: 90,
      targetRepMin: 8,
      targetRepMax: 12,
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
      splitId: STABILITY_BLUEPRINT_SPLIT_ID,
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
    makeSession('demo_1', 12, 'Upper A', 'stab_upper_a', 34, [
      { exerciseId: 'smith_chest_press', sets: [[155, 9, 2], [155, 9, 2], [155, 8, 1]] },
      { exerciseId: 'chest_supported_row', sets: [[115, 10, 2], [115, 10, 2], [115, 9, 1]] },
      { exerciseId: 'converging_shoulder_press', sets: [[90, 10, 2], [90, 9, 1]] },
      { exerciseId: 'close_grip_pulldown', sets: [[130, 10, 2], [130, 10, 1]] },
      { exerciseId: 'cable_lateral_raise', sets: [[15, 14, 1], [15, 13, 1]] },
      { exerciseId: 'preacher_curl', sets: [[65, 11, 1], [65, 10, 1]] },
    ]),
    makeSession('demo_2', 10, 'Lower A', 'stab_lower_a', 35, [
      { exerciseId: 'belt_squat', sets: [[180, 10, 2], [180, 10, 2], [180, 9, 2]] },
      { exerciseId: 'seated_leg_curl', sets: [[110, 11, 1], [110, 11, 1], [110, 10, 1]] },
      { exerciseId: 'leg_extension', sets: [[130, 12, 1], [130, 12, 1], [130, 11, 1]] },
      { exerciseId: 'machine_hip_abduction', sets: [[115, 18, 1], [115, 17, 1]] },
      { exerciseId: 'standing_calf_raise', sets: [[135, 13, 1], [135, 12, 1]] },
    ]),
    makeSession('demo_3', 8, 'Upper B', 'stab_upper_b', 36, [
      { exerciseId: 'plate_loaded_high_row', sets: [[135, 10, 2], [135, 10, 2], [135, 9, 1]] },
      { exerciseId: 'pec_deck_fly', sets: [[120, 11, 2], [120, 11, 1], [120, 10, 1]] },
      { exerciseId: 'half_kneeling_cable_row', sets: [[50, 11, 2], [50, 10, 1]] },
      { exerciseId: 'converging_shoulder_press', sets: [[95, 10, 2], [95, 10, 1]] },
      { exerciseId: 'cable_lateral_raise', sets: [[15, 15, 1], [15, 15, 1], [15, 14, 1]] },
      { exerciseId: 'preacher_hammer_curl', sets: [[25, 12, 1], [25, 11, 1]] },
    ]),
    makeSession('demo_4', 5, 'Lower B', 'stab_lower_b', 33, [
      { exerciseId: 'hand_supported_split_squat', sets: [[35, 9, 2], [35, 9, 2], [35, 8, 2]] },
      { exerciseId: 'machine_glute_drive', sets: [[180, 11, 2], [180, 11, 1], [180, 10, 1]] },
      { exerciseId: 'seated_leg_curl', sets: [[115, 12, 1], [115, 11, 1], [115, 11, 1]] },
      { exerciseId: 'leg_extension', sets: [[135, 13, 1], [135, 12, 1]] },
    ]),
    makeSession('demo_5', 2, 'Upper A', 'stab_upper_a', 34, [
      { exerciseId: 'smith_chest_press', sets: [[160, 10, 2], [160, 10, 2], [160, 10, 1]] },
      { exerciseId: 'chest_supported_row', sets: [[120, 11, 2], [120, 11, 1], [120, 10, 1]] },
      { exerciseId: 'converging_shoulder_press', sets: [[95, 11, 2], [95, 10, 1]] },
      { exerciseId: 'close_grip_pulldown', sets: [[135, 11, 2], [135, 11, 1]] },
      { exerciseId: 'cable_lateral_raise', sets: [[17.5, 14, 1], [17.5, 13, 1]] },
      { exerciseId: 'preacher_curl', sets: [[70, 11, 1], [70, 10, 1]] },
    ]),
  ];

  const demoMetric = (n: number, daysAgo: number, bodyweight: number, waistIn: number): BodyMetricEntry => ({
    id: `${DEMO_BODY_METRIC_ID_PREFIX}${n}`,
    date: formatDateKey(now - daysAgo * dayMs),
    timestamp: now - daysAgo * dayMs,
    unit: 'lbs',
    bodyweight,
    waistIn,
  });

  const bodyMetrics: BodyMetricEntry[] = [
    demoMetric(1, 21, 179.4, 32.8),
    demoMetric(2, 14, 178.6, 32.6),
    demoMetric(3, 7, 177.9, 32.4),
    demoMetric(4, 1, 177.2, 32.2),
  ];

  return { workouts, bodyMetrics };
}
