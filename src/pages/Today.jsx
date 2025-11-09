
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Play, Check, Flame, Sparkles, Calendar, Lock, PlayCircle, Info, X, Award, Heart, Search, Clock } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format, startOfWeek, addDays, isToday, parseISO, subDays, isSameDay } from "date-fns";

// ✅ CANONICAL TITLES: Exact title for each (goal, series_index) pair
const CANONICAL_TITLES = {
  "Flat Belly / Core Activation": {
    1: "Morning Core Wake-Up",
    2: "Core Starter 101",
    3: "Ab Lines Express",
    4: "Flat-Belly Burner",
    5: "Core + Cardio Intervals",
    6: "Lower-Abs Focus",
    7: "Core Ring Basics",
    8: "Oblique Tighten",
    9: "Core Finishers Pack",
    10: "Evening Core Reset"
  },
  "Better Posture / Back Care": {
    1: "Back Care & Posture Reset",
    2: "Morning Posture Flow",
    3: "Lumbar Relief Session",
    4: "Upper Back & Shoulders",
    5: "Spinal Mobility Flow",
    6: "Posture Correction Basics",
    7: "Back Strengthening",
    8: "Desk Worker Relief",
    9: "Evening Back Reset",
    10: "Posture Mastery"
  },
  "Core Strength & Tone": {
    1: "Strength Ladder",
    2: "Core Builder 15",
    3: "Core Endurance 20",
    4: "Ring Power Core",
    5: "Band Core Control",
    6: "Anti-Rotation Core",
    7: "Core Stability + Hips",
    8: "Advanced Core Blocks",
    9: "Core Tempo Flow",
    10: "Strength + Balance Core"
  }
};

// ✅ ABSOLUTE GOAL GATE: Title allow-lists per goal (derived from canonical)
const GOAL_TITLES = Object.keys(CANONICAL_TITLES).reduce((acc, goal) => {
  acc[goal] = new Set(Object.values(CANONICAL_TITLES[goal]));
  return acc;
}, {});

export default function Today() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [planGenerationAttempted, setPlanGenerationAttempted] = useState(false);
  const [showStreakModal, setShowStreakModal] = useState(false);
  const [showRestDayModal, setShowRestDayModal] = useState(false);
  const [showSessionPickerModal, setShowSessionPickerModal] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [focusFilter, setFocusFilter] = useState("all");
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [seedingInProgress, setSeedingInProgress] = useState(false);
  const [seedMessage, setSeedMessage] = useState("");
  const [repairAttempted, setRepairAttempted] = useState(false);
  const [migrationAttempted, setMigrationAttempted] = useState(false);
  const [bootstrapAttempted, setBootstrapAttempted] = useState(false);

  // ✅ ENHANCED ERROR HANDLER: Catch CancelledError
  const handleAsyncError = (error, context = 'operation') => {
    if (error?.name === 'CancelledError' || error?.message?.includes('cancel')) {
      console.log(`ℹ️ ${context} was cancelled (likely due to navigation/unmount) - this is safe to ignore`);
      return true; // Indicate it was handled
    }
    console.error(`❌ Error in ${context}:`, error);
    return false;
  };

  // ✅ REDUCED REFETCHING: Only refetch when necessary
  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
        return userData;
      } catch (error) {
        if (!handleAsyncError(error, 'profile fetch')) {
          throw error;
        }
        return null;
      }
    },
    initialData: null,
    staleTime: 30000,
    refetchOnWindowFocus: false,
    retry: 1, // Reduced retries
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: async () => {
      try {
        return await base44.entities.Session.list();
      } catch (error) {
        if (!handleAsyncError(error, 'sessions fetch')) {
          throw error;
        }
        return [];
      }
    },
    initialData: [],
    staleTime: 60000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const { data: workouts = [] } = useQuery({
    queryKey: ['workouts'],
    queryFn: async () => {
      try {
        return await base44.entities.Workout.list('-date');
      } catch (error) {
        if (!handleAsyncError(error, 'workouts fetch')) {
          throw error;
        }
        return [];
      }
    },
    initialData: [],
    staleTime: 30000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const { data: weeklyPlans = [] } = useQuery({
    queryKey: ['weeklyPlans'],
    queryFn: async () => {
      try {
        console.log('🔍 TODAY: Fetching weekly plans...');
        const plans = await base44.entities.WeeklyPlan.list('-week_start_date');
        console.log('🔍 TODAY: Fetched', plans.length, 'plans');
        return plans;
      } catch (error) {
        if (!handleAsyncError(error, 'weekly plans fetch')) {
          throw error;
        }
        return [];
      }
    },
    initialData: [],
    staleTime: 30000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  // ✅ ENVIRONMENT DETECTION: Works in editor preview
  const isPreviewEnvironment = () => {
    try {
      const host = window.location.host.toLowerCase();
      return host.includes('modal.host') ||
             host.includes('base44.app') ||
             host.includes('localhost') ||
             host.includes('127.0.0.1');
    } catch {
      return true;
    }
  };

  // ✅ GOAL RESOLVER - Maps keys to canonical titles
  const resolveGoal = (input) => {
    const GOAL_MAP = {
      "flat_belly": "Flat Belly / Core Activation",
      "Flat Belly / Core Activation": "Flat Belly / Core Activation",
      "posture_backcare": "Better Posture / Back Care",
      "Better Posture / Back Care": "Better Posture / Back Care",
      "gentle_flex": "Gentle Flexibility",
      "Gentle Flexibility": "Gentle Flexibility",
      "stress_relief": "Stress Relief & Relaxation",
      "Stress Relief & Relaxation": "Stress Relief & Relaxation",
      "energy_boost": "Energy & Morning Boost",
      "Energy & Morning Boost": "Energy & Morning Boost",
      "low_impact_rehab": "Low-Impact Recovery / Rehab",
      "Low-Impact Recovery / Rehab": "Low-Impact Recovery / Rehab",
      "core_strength": "Core Strength & Tone",
      "Core Strength & Tone": "Core Strength & Tone",
      "total_body_tone": "Total Body Toning",
      "Total Body Toning": "Total Body Toning",
      "glutes_hips": "Glutes & Hips Sculpt",
      "Glutes & Hips Sculpt": "Glutes & Hips Sculpt",
      "balance_stability": "Improve Balance & Stability",
      "Improve Balance & Stability": "Improve Balance & Stability",
      "functional_strength": "Functional Strength & Endurance",
      "Functional Strength & Endurance": "Functional Strength & Endurance",
      "tone_weight": "Tone & Weight Management",
      "Tone & Weight Management": "Tone & Weight Management",
      "midday_mobility": "Midday Reset / Mobility",
      "Midday Reset / Mobility": "Midday Reset / Mobility",
      "adv_core_def": "Advanced Core Definition",
      "Advanced Core Definition": "Advanced Core Definition",
      "power_conditioning": "Power & Strength Conditioning",
      "Power & Strength Conditioning": "Power & Strength Conditioning",
      "posture_spine_flow": "Posture Perfection & Spine Flow",
      "Posture Perfection & Spine Flow": "Posture Perfection & Spine Flow",
      "flex_mastery": "Flexibility Mastery",
      "Flexibility Mastery": "Flexibility Mastery",
      "core_cardio_fusion": "Core + Cardio Fusion",
      "Core + Cardio Fusion": "Core + Cardio Fusion",
      "balance_control": "Balance & Control Mastery",
      "Balance & Control Mastery": "Balance & Control Mastery",
      "strength_transform": "Strength Transformation (Full Body)",
      "Strength Transformation (Full Body)": "Strength Transformation (Full Body)"
    };

    if (!input) return null;
    const str = String(input).trim();
    const slug = str.toLowerCase().replace(/[^\w]+/g, "_");
    return GOAL_MAP[str] || GOAL_MAP[slug] || str;
  };

  // ✅ CANONICAL VALIDATION: Check if session matches expected title for (goal, series_index)
  const isCanonicalMatch = (session, goalKey) => {
    if (!session || !goalKey || !session.series_index) return false;

    const canonicalMap = CANONICAL_TITLES[goalKey];
    if (!canonicalMap) return true; // No canonical map = allow any title

    const expectedTitle = canonicalMap[session.series_index];
    if (!expectedTitle) return true; // No expectation for this index

    const actualTitle = String(session.title || "").trim();
    return actualTitle === expectedTitle;
  };

  // ✅ GET GOAL-SPECIFIC SESSIONS: Strict canonical filtering
  const getGoalSessions = (goalKey) => {
    if (!CANONICAL_TITLES[goalKey]) {
      return [];
    }

    const canonicalMap = CANONICAL_TITLES[goalKey];

    const goalSessions = sessions.filter(s => {
      if (s.archived) return false;
      if (!s.steps || s.steps.length === 0) return false;
      if (!s.series_index) return false;

      // Check if title matches canonical expectation
      const expectedTitle = canonicalMap[s.series_index];
      if (!expectedTitle) return false; // If there's no canonical title for this index, exclude it

      const actualTitle = String(s.title || "").trim();
      return actualTitle === expectedTitle;
    });

    return [...goalSessions].sort((a, b) => {
      if (a.series_index && b.series_index) return a.series_index - b.series_index;
      return (a.title || '').localeCompare(b.title || '');
    });
  };

  // ✅ AUTO-MIGRATE: Fix goal_key and goal_idx - ONLY ONCE with error handling
  useEffect(() => {
    if (migrationAttempted || sessions.length === 0) return;
    
    let isMounted = true;
    
    const migrateSessionsOnce = async () => {
      try {
        setMigrationAttempted(true);
        
        const needsMigration = sessions.some(s => s.series_index && !s.goal_idx);
        if (!needsMigration) {
          console.log('✅ No migration needed');
          return;
        }

        console.log('🔧 MIGRATION: Fixing goal_key and goal_idx');

        const sessionsToUpdate = [];
        for (const session of sessions) {
          if (session.series_index) {
            const resolvedGoalKey = resolveGoal(session.program_series || session.goal_key);
            if (!resolvedGoalKey) continue;
            
            const newGoalIdx = `${resolvedGoalKey}#${session.series_index}`;
            if (session.goal_key !== resolvedGoalKey || session.goal_idx !== newGoalIdx) {
              sessionsToUpdate.push({
                id: session.id,
                goal_key: resolvedGoalKey,
                goal_idx: newGoalIdx
              });
            }
          }
        }

        if (sessionsToUpdate.length > 0 && isMounted) {
          console.log(`🔧 Migrating ${sessionsToUpdate.length} sessions (batched with delays)`);
          
          const batchSize = 3;
          for (let i = 0; i < sessionsToUpdate.length; i += batchSize) {
            if (!isMounted) break; // Stop if unmounted
            
            const batch = sessionsToUpdate.slice(i, i + batchSize);
            
            try {
              await Promise.all(batch.map(updateData =>
                base44.entities.Session.update(updateData.id, {
                  goal_key: updateData.goal_key,
                  goal_idx: updateData.goal_idx
                })
              ));
              
              console.log(`✅ Migrated batch ${Math.floor(i / batchSize) + 1}`);
            } catch (error) {
              if (handleAsyncError(error, `migration batch ${Math.floor(i / batchSize) + 1}`)) {
                break; // Stop on cancel
              }
            }
            
            if (i + batchSize < sessionsToUpdate.length && isMounted) {
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
          }

          if (isMounted) {
            console.log('✅ MIGRATION COMPLETE');
            await queryClient.invalidateQueries(['sessions']);
          }
        }
      } catch (error) {
        handleAsyncError(error, 'session migration');
      }
    };

    migrateSessionsOnce();
    
    return () => {
      isMounted = false;
    };
  }, [sessions.length, migrationAttempted, queryClient]);

  // ✅ ONE-TIME REPAIR: Fix mismatched titles - ONLY ONCE with error handling
  useEffect(() => {
    if (repairAttempted || sessions.length === 0) return;

    let isMounted = true;

    const repairCanonicalTitles = async () => {
      try {
        setRepairAttempted(true);
        console.log('🔧 === CANONICAL TITLE REPAIR START ===');

        const sessionsToFix = [];
        for (const session of sessions) {
          if (!session.series_index || !session.goal_key) continue;

          const goalKey = resolveGoal(session.goal_key);
          const canonicalMap = CANONICAL_TITLES[goalKey];
          if (!canonicalMap) continue;

          const expectedTitle = canonicalMap[session.series_index];
          if (!expectedTitle) continue;

          const actualTitle = String(session.title || "").trim();
          if (actualTitle !== expectedTitle) {
            sessionsToFix.push({
              id: session.id,
              newTitle: expectedTitle,
              goalKey: goalKey,
              seriesIndex: session.series_index
            });
          }
        }

        if (sessionsToFix.length > 0 && isMounted) {
          console.log(`🔧 Repairing ${sessionsToFix.length} titles (batched with delays)`);

          const batchSize = 3;
          for (let i = 0; i < sessionsToFix.length; i += batchSize) {
            if (!isMounted) break;
            
            const batch = sessionsToFix.slice(i, i + batchSize);
            
            try {
              await Promise.all(batch.map(fix =>
                base44.entities.Session.update(fix.id, { title: fix.newTitle })
              ));
              
              console.log(`✅ Repaired batch ${Math.floor(i / batchSize) + 1}`);
            } catch (error) {
              if (handleAsyncError(error, `repair batch ${Math.floor(i / batchSize) + 1}`)) {
                break;
              }
            }
            
            if (i + batchSize < sessionsToFix.length && isMounted) {
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
          }

          if (isMounted) {
            console.log('✅ REPAIR COMPLETE');
            await queryClient.invalidateQueries(['sessions']);
          }
        } else {
          console.log('✅ No repairs needed');
        }
      } catch (error) {
        handleAsyncError(error, 'title repair');
      }
    };

    repairCanonicalTitles();
    
    return () => {
      isMounted = false;
    };
  }, [sessions.length, repairAttempted, queryClient]);

  // CRITICAL: Check onboarding status FIRST with error handling
  useEffect(() => {
    let isMounted = true;
    
    const checkOnboarding = async () => {
      try {
        const userData = await base44.auth.me();
        if (!isMounted) return;
        
        if (!userData?.onboarding_completed) {
          console.log('⚠️ Onboarding not completed - redirecting');
          navigate(createPageUrl("Onboarding"));
          return;
        }
        setLoading(false);
      } catch (error) {
        if (!handleAsyncError(error, 'onboarding check')) {
          console.error('Error checking onboarding:', error);
        }
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    
    checkOnboarding();
    
    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const generateMissingPlan = async () => {
    try {
      console.log('🎯 === AUTO-GENERATING PLAN ===');
      const frequency = profile?.weekly_frequency;
      const userGoal = profile?.primary_goal;

      if (!frequency || frequency < 1 || frequency > 7) {
        console.error('❌ Invalid frequency');
        return;
      }

      if (!userGoal) {
        console.error('❌ No primary goal');
        return;
      }

      const goalKey = resolveGoal(userGoal);
      console.log('🔑 Goal:', goalKey);

      // Check if seeding needed
      let goalSessions = getGoalSessions(goalKey);
      
      if (goalSessions.length === 0) {
        console.log('🌱 Auto-seeding needed');
        const success = await autoSeedGoalSessions(userGoal, { silent: true });
        
        if (success) {
          await queryClient.invalidateQueries(['sessions']);
          await new Promise(resolve => setTimeout(resolve, 1000)); // Wait for cache
          goalSessions = getGoalSessions(goalKey);
        }
      }

      const isPremium = profile?.is_premium || false;
      goalSessions = goalSessions.filter(s => !s.is_premium || isPremium);

      if (goalSessions.length === 0) {
        console.error('❌ No sessions available');
        return;
      }

      // Order sessions
      const orderPreference = [1, 3, 5, 7, 9, 2, 4, 6, 8, 10];
      const orderedSessions = [];
      const usedIndices = new Set();

      for (const preferredIdx of orderPreference) {
        const session = goalSessions.find(s => s.series_index === preferredIdx && !usedIndices.has(s.series_index));
        if (session) {
          orderedSessions.push(session);
          usedIndices.add(session.series_index);
        }
      }

      const remainingSessions = goalSessions.filter(s => !usedIndices.has(s.series_index));
      orderedSessions.push(...remainingSessions);

      // Build plan
      const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      const processedPlan = {};
      
      let workoutDayIndices = [];
      if (frequency === 1) workoutDayIndices = [0];
      else if (frequency === 2) workoutDayIndices = [0, 3];
      else if (frequency === 3) workoutDayIndices = [0, 2, 5];
      else if (frequency === 4) workoutDayIndices = [0, 2, 4, 6];
      else if (frequency === 5) workoutDayIndices = [0, 1, 3, 4, 6];
      else if (frequency === 6) workoutDayIndices = [0, 1, 2, 4, 5, 6];
      else if (frequency === 7) workoutDayIndices = [0, 1, 2, 3, 4, 5, 6];

      let workoutIndex = 0;
      for (let i = 0; i < 7; i++) {
        const day = daysOfWeek[i];
        if (workoutDayIndices.includes(i)) {
          const session = orderedSessions[workoutIndex % orderedSessions.length];
          processedPlan[day] = session?.id;
          workoutIndex++;
        } else {
          processedPlan[day] = 'rest';
        }
      }

      const now = new Date();
      const dayOfWeek = now.getDay();
      const monday = new Date(now);
      monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      monday.setHours(0, 0, 0, 0);
      const weekStartDate = monday.toISOString().split('T')[0];

      await base44.entities.WeeklyPlan.create({
        week_start_date: weekStartDate,
        frequency: frequency,
        plan: processedPlan,
        generated_by_ai: true,
        reasoning: `${frequency} workouts from "${goalKey}" (canonical)`
      });

      console.log('✅ Plan generated');
      await queryClient.invalidateQueries(['weeklyPlans']);
    } catch (error) {
      if (!handleAsyncError(error, 'plan generation')) {
        console.error('❌ Error generating plan:', error);
      }
    }
  };

  // CRITICAL: Auto-generate plan if missing (ONCE per mount) with error handling
  useEffect(() => {
    let isMounted = true;
    
    const ensurePlanExists = async () => {
      if (loading || generatingPlan || planGenerationAttempted || seedingInProgress) {
        return;
      }
      if (!profile?.onboarding_completed) {
        return;
      }
      if (!profile?.weekly_frequency) {
        return;
      }

      const currentWeekPlan = getCurrentWeekPlan();
      if (currentWeekPlan) {
        console.log('✅ Plan exists, no generation needed');
        setPlanGenerationAttempted(true);
        return;
      }

      console.log('⚠️ TODAY: No plan found - auto-generating (ONCE)');
      setPlanGenerationAttempted(true);
      setGeneratingPlan(true);

      try {
        await generateMissingPlan();
      } catch (error) {
        handleAsyncError(error, 'auto plan generation');
      } finally {
        if (isMounted) {
          setGeneratingPlan(false);
        }
      }
    };

    // Only run if profile and sessions are loaded
    if (profile && sessions.length >= 0) { // Changed to >=0 to allow seeding when sessions is empty
      ensurePlanExists();
    }
    
    return () => {
      isMounted = false;
    };
  }, [loading, generatingPlan, planGenerationAttempted, seedingInProgress, profile, sessions.length, generateMissingPlan]);

  // ✅ ENHANCED AUTO-SEED: WITH RATE LIMIT PROTECTION and error handling
  const autoSeedGoalSessions = async (goalKey, options = {}) => {
    const { forceRebuild = false, silent = false } = options;

    if (!goalKey) return false;

    const resolvedGoalKey = resolveGoal(goalKey);
    if (!resolvedGoalKey) {
      console.warn('⚠️ Could not resolve goal key for auto-seeding:', goalKey);
      return false;
    }

    console.log('🌱 Checking if auto-seed needed for:', resolvedGoalKey);

    const existingSessions = getGoalSessions(resolvedGoalKey);

    if (existingSessions.length >= 10 && !forceRebuild) { // Changed to check for 10 sessions
      console.log('✅ Goal has', existingSessions.length, 'canonical sessions, no seed needed');
      return true;
    }

    if (!silent) {
      setSeedMessage(`Preparing sessions...`);
      setSeedingInProgress(true);
    }

    console.log('🌱 Auto-seeding canonical sessions for:', resolvedGoalKey);

    // ✅ COMPREHENSIVE SEED DATA: Exact structure with steps
    const SEED_DATA = {
      "Flat Belly / Core Activation": [
        { idx: 1, title: "Morning Core Wake-Up", duration: 12, focus: ["core", "posture"], equip: ["mat"],
          desc: "Activate your core to start the day strong", level: "beginner",
          steps: [{type: "exercise", exercise_name: "Pelvic Tilts", value: 15, unit: "reps"}] },
        { idx: 2, title: "Core Starter 101", duration: 10, focus: ["core"], equip: ["mat"],
          desc: "Beginner-friendly core basics", level: "beginner", steps: [] },
        { idx: 3, title: "Ab Lines Express", duration: 14, focus: ["core"], equip: ["mat"],
          desc: "Quick ab definition workout", level: "beginner", steps: [] },
        { idx: 4, title: "Flat-Belly Burner", duration: 16, focus: ["core"], equip: ["mat"],
          desc: "Intense core burner", level: "intermediate", steps: [] },
        { idx: 5, title: "Core + Cardio Intervals", duration: 18, focus: ["core", "cardio"], equip: ["mat"],
          desc: "Mix cardio and core", level: "intermediate", steps: [] },
        { idx: 6, title: "Lower-Abs Focus", duration: 12, focus: ["core"], equip: ["mat"],
          desc: "Target lower belly", level: "beginner", steps: [] },
        { idx: 7, title: "Core Ring Basics", duration: 15, focus: ["core"], equip: ["ring"],
          desc: "Add resistance with ring", level: "intermediate", steps: [] },
        { idx: 8, title: "Oblique Tighten", duration: 13, focus: ["obliques", "core"], equip: ["mat"],
          desc: "Sculpt your waistline", level: "intermediate", steps: [] },
        { idx: 9, title: "Core Finishers Pack", duration: 8, focus: ["core"], equip: ["mat"],
          desc: "Quick core burner", level: "intermediate", steps: [] },
        { idx: 10, title: "Evening Core Reset", duration: 10, focus: ["core", "breath"], equip: ["mat"],
          desc: "Gentle core with breathwork", level: "beginner", steps: [] }
      ],
      "Better Posture / Back Care": [
        { idx: 1, title: CANONICAL_TITLES["Better Posture / Back Care"][1], duration: 20, focus: ["back", "posture"], equip: ["mat"], desc: "Release tension and improve alignment", level: "beginner", steps: [] },
        { idx: 2, title: CANONICAL_TITLES["Better Posture / Back Care"][2], duration: 10, focus: ["posture"], equip: ["mat"], desc: "Quick posture corrections", level: "beginner", steps: [] },
        { idx: 3, title: CANONICAL_TITLES["Better Posture / Back Care"][3], duration: 12, focus: ["back"], equip: ["mat"], desc: "Target lower back pain", level: "beginner", steps: [] },
        { idx: 4, title: CANONICAL_TITLES["Better Posture / Back Care"][4], duration: 15, focus: ["back", "posture"], equip: ["mat"], desc: "Release desk tension", level: "beginner", steps: [] },
        { idx: 5, title: CANONICAL_TITLES["Better Posture / Back Care"][5], duration: 14, focus: ["back", "flexibility"], equip: ["mat"], desc: "Improve spine flexibility", level: "beginner", steps: [] },
        { idx: 6, title: CANONICAL_TITLES["Better Posture / Back Care"][6], duration: 10, focus: ["posture"], equip: ["mat"], desc: "Learn proper alignment", level: "beginner", steps: [] },
        { idx: 7, title: CANONICAL_TITLES["Better Posture / Back Care"][7], duration: 18, focus: ["back", "core"], equip: ["mat"], desc: "Build back muscles", level: "intermediate", steps: [] },
        { idx: 8, title: CANONICAL_TITLES["Better Posture / Back Care"][8], duration: 12, focus: ["back", "posture"], equip: ["mat"], desc: "Undo sitting damage", level: "beginner", steps: [] },
        { idx: 9, title: CANONICAL_TITLES["Better Posture / Back Care"][9], duration: 15, focus: ["back", "flexibility"], equip: ["mat"], desc: "Wind down with stretches", level: "beginner", steps: [] },
        { idx: 10, title: CANONICAL_TITLES["Better Posture / Back Care"][10], duration: 20, focus: ["posture", "core"], equip: ["mat"], desc: "Advanced alignment techniques", level: "intermediate", steps: [] }
      ],
      "Core Strength & Tone": [
        { idx: 1, title: CANONICAL_TITLES["Core Strength & Tone"][1], duration: 20, focus: ["core", "strength"], equip: ["mat"], desc: "Build foundational strength", level: "intermediate", steps: [] },
        { idx: 2, title: CANONICAL_TITLES["Core Strength & Tone"][2], duration: 15, focus: ["core", "strength"], equip: ["mat"], desc: "Quick intense core workout", level: "intermediate", steps: [] },
        { idx: 3, title: CANONICAL_TITLES["Core Strength & Tone"][3], duration: 20, focus: ["core", "endurance"], equip: ["mat"], desc: "Improve core endurance", level: "intermediate", steps: [] },
        { idx: 4, title: CANONICAL_TITLES["Core Strength & Tone"][4], duration: 25, focus: ["core", "strength"], equip: ["ring"], desc: "Engage deeper core muscles", level: "intermediate", steps: [] },
        { idx: 5, title: CANONICAL_TITLES["Core Strength & Tone"][5], duration: 20, focus: ["core", "stability"], equip: ["band"], desc: "Enhance core control", level: "intermediate", steps: [] },
        { idx: 6, title: CANONICAL_TITLES["Core Strength & Tone"][6], duration: 18, focus: ["core", "stability"], equip: ["mat"], desc: "Resist rotation", level: "intermediate", steps: [] },
        { idx: 7, title: CANONICAL_TITLES["Core Strength & Tone"][7], duration: 22, focus: ["core", "hips_glutes"], equip: ["mat"], desc: "Connect hip and core", level: "intermediate", steps: [] },
        { idx: 8, title: CANONICAL_TITLES["Core Strength & Tone"][8], duration: 20, focus: ["core", "strength"], equip: ["mat"], desc: "Advanced isometric holds", level: "advanced", steps: [] },
        { idx: 9, title: CANONICAL_TITLES["Core Strength & Tone"][9], duration: 25, focus: ["core"], equip: ["mat"], desc: "Slow and precise movements", level: "intermediate", steps: [] },
        { idx: 10, title: CANONICAL_TITLES["Core Strength & Tone"][10], duration: 20, focus: ["core", "balance"], equip: ["mat"], desc: "Balance challenges", level: "intermediate", steps: [] }
      ]
    };

    const seedSessions = SEED_DATA[resolvedGoalKey] || [];

    if (seedSessions.length === 0) {
      console.log('⚠️ No seed data available for goal:', resolvedGoalKey);
      setSeedingInProgress(false);
      setSeedMessage("");
      return false;
    }

    try {
      const existingIndices = new Set(existingSessions.map(s => s.series_index));
      const sessionsToCreate = seedSessions.filter(seed => !existingIndices.has(seed.idx));

      console.log('🌱 Creating', sessionsToCreate.length, 'sessions (with delays)');

      // ✅ RATE LIMIT FIX: Create in batches with delays
      const batchSize = 3;
      for (let i = 0; i < sessionsToCreate.length; i += batchSize) {
        const batch = sessionsToCreate.slice(i, i + batchSize);
        
        try {
          await Promise.all(batch.map(seed =>
            base44.entities.Session.create({
              title: seed.title,
              description: seed.desc,
              duration_minutes: seed.duration,
              focus_areas: seed.focus,
              equipment_needed: seed.equip,
              program_series: goalKey,
              series_index: seed.idx,
              goal_key: resolvedGoalKey,
              goal_idx: `${resolvedGoalKey}#${seed.idx}`,
              level: seed.level || "beginner",
              level_hint: seed.level === "intermediate" ? "Intermediate" : seed.level === "advanced" ? "Advanced" : "Beginner",
              steps: seed.steps || [],
              is_premium: false,
              archived: false,
              video_url: null,
              thumbnail_url: null
            })
          ));
          
          console.log(`✅ Created batch ${Math.floor(i / batchSize) + 1}`);
        } catch (error) {
          if (handleAsyncError(error, `seed batch ${Math.floor(i / batchSize) + 1}`)) {
            break;
          }
        }
        
        // Wait 1 second between batches
        if (i + batchSize < sessionsToCreate.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      console.log('✅ Auto-seed complete for', resolvedGoalKey);

      await queryClient.invalidateQueries(['sessions']);
      await new Promise(resolve => setTimeout(resolve, 500));

      setSeedingInProgress(false);
      setSeedMessage("");

      return true;

    } catch (error) {
      if (!handleAsyncError(error, 'auto-seed')) {
        console.error('❌ Error auto-seeding sessions:', error);
      }
      setSeedingInProgress(false);
      setSeedMessage("");
      return false;
    }
  };

  // ✅ BOOTSTRAP: ONLY ONCE with error handling
  useEffect(() => {
    if (bootstrapAttempted || !profile?.primary_goal || seedingInProgress) return;

    let isMounted = true;

    const bootstrapApp = async () => {
      try {
        setBootstrapAttempted(true);
        
        const goalKey = profile.primary_goal;
        const resolvedGoalKey = resolveGoal(goalKey);
        const existingSessions = getGoalSessions(resolvedGoalKey);

        if (isPreviewEnvironment() || existingSessions.length === 0) {
          console.log('🔧 Bootstrap: Auto-seeding');
          const success = await autoSeedGoalSessions(goalKey, { silent: true });

          if (isMounted && success && !getCurrentWeekPlan()) {
            console.log('🔧 Bootstrap: Generating plan');
            await generateMissingPlan();
          }
        }
      } catch (error) {
        handleAsyncError(error, 'bootstrap');
      }
    };

    bootstrapApp();
    
    return () => {
      isMounted = false;
    };
  }, [profile?.primary_goal, bootstrapAttempted, seedingInProgress, generateMissingPlan, autoSeedGoalSessions]);

  const hasPremium = () => profile?.is_premium === true;

  const guardPremium = (session) => {
    if (session?.is_premium && !hasPremium()) {
      setShowUpgradeModal(true);
      throw new Error("PAYWALL_BLOCKED");
    }
  };

  const completeWorkoutMutation = useMutation({
    mutationFn: async ({ sessionId, sessionTitle, dayIndex }) => {
      const session = sessions.find(s => s.id === sessionId);
      guardPremium(session);

      await base44.entities.Workout.create({
        session_id: sessionId,
        session_title: sessionTitle,
        date: format(new Date(), 'yyyy-MM-dd'),
        duration_minutes: session?.duration_minutes || 0,
        completed: true
      });

      const lastWorkout = workouts[0];
      const today = format(new Date(), 'yyyy-MM-dd');
      let newStreak = profile?.current_streak || 0;

      // Check if yesterday's workout existed to continue streak
      const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
      const isYesterdayWorkout = workouts.some(w => isSameDay(parseISO(w.date), subDays(new Date(), 1)) && w.completed);
      const isTodayWorkoutAlreadyDone = workouts.some(w => isSameDay(parseISO(w.date), new Date()) && w.completed); // Check if a workout for today was already logged

      if (isTodayWorkoutAlreadyDone) {
        // Do nothing to streak if workout for today was already logged
      } else if (isYesterdayWorkout) {
        newStreak = (profile?.current_streak || 0) + 1;
      } else {
        // If no workout yesterday, or if today is the first workout, start new streak of 1
        newStreak = 1;
      }

      // Update streak and last workout date only if a new workout for today is being completed
      if (!isTodayWorkoutAlreadyDone) {
        await base44.auth.updateMe({
          current_streak: newStreak,
          longest_streak: Math.max(newStreak, profile?.longest_streak || 0),
          last_workout_date: today
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['workouts']);
      queryClient.invalidateQueries(['profile']);
      setShowSessionPickerModal(false);
    },
  });

  const assignSessionMutation = useMutation({
    mutationFn: async ({ sessionId, dayIndex }) => {
      const session = sessions.find(s => s.id === sessionId);
      if (!session) return;

      guardPremium(session);

      const weekPlan = getCurrentWeekPlan();
      const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      const dayName = daysOfWeek[dayIndex];

      if (weekPlan) {
        const updatedPlan = { ...weekPlan.plan, [dayName]: sessionId };
        await base44.entities.WeeklyPlan.update(weekPlan.id, { plan: updatedPlan });
      } else {
        const monday = startOfWeek(new Date(), { weekStartsOn: 1 });
        const newPlan = {
          monday: 'rest',
          tuesday: 'rest',
          wednesday: 'rest',
          thursday: 'rest',
          friday: 'rest',
          saturday: 'rest',
          sunday: 'rest'
        };
        newPlan[dayName] = sessionId;

        await base44.entities.WeeklyPlan.create({
          week_start_date: format(monday, 'yyyy-MM-dd'),
          plan: newPlan,
          generated_by_ai: false,
          frequency: profile?.weekly_frequency || 0
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['weeklyPlans']);
      queryClient.refetchQueries(['weeklyPlans'], { force: true });
      setShowSessionPickerModal(false);
    },
  });

  const getCurrentWeekPlan = () => {
    const monday = startOfWeek(new Date(), { weekStartsOn: 1 });
    const mondayStr = format(monday, 'yyyy-MM-dd');
    return weeklyPlans.find(plan => plan.week_start_date === mondayStr);
  };

  const weekPlan = getCurrentWeekPlan();
  const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const monday = startOfWeek(new Date(), { weekStartsOn: 1 });

  console.log('🔍 Today page - Weekly Plans:', weeklyPlans);
  console.log('🔍 Today page - Current Week Plan:', weekPlan);

  const getTodaySession = () => {
    if (!weekPlan) return null;
    const todayDayName = format(new Date(), 'EEEE').toLowerCase();
    const sessionId = weekPlan.plan?.[todayDayName];

    console.log('🔍 Today session ID:', sessionId, 'Day:', todayDayName);

    if (!sessionId || sessionId === 'rest') return null;

    return sessions.find(s => s.id === sessionId);
  };

  const todaySession = getTodaySession();
  const todayWorkouts = workouts.filter(w => isSameDay(parseISO(w.date), new Date()) && w.completed);
  const todayCompleted = todayWorkouts.length > 0;
  const isRestDay = !todaySession;

  console.log('🔍 Today:', { todaySession, isRestDay, todayCompleted });

  const getRecommendedVideos = () => {
    const userLevel = profile?.experience_level || 'beginner';
    const goal = profile?.primary_goal;
    const targetAreas = profile?.target_areas || [];
    const equipment = profile?.equipment || [];

    let filteredSessions = sessions.filter(s => {
      if (!s.video_url) return false;
      if (s.is_premium && !hasPremium()) return false;

      if (isRestDay) {
        const isRecoveryFocused = (s.level === 'beginner' || s.level === 'intermediate') &&
                               (s.focus_areas?.includes('flexibility') ||
                                s.focus_areas?.includes('recovery') ||
                                s.title.toLowerCase().includes('gentle') ||
                                s.title.toLowerCase().includes('stretch') ||
                                s.title.toLowerCase().includes('mobility') ||
                                s.duration_minutes <= 20);
        return isRecoveryFocused;
      }

      const levelMatch =
        (userLevel === 'beginner' && s.level === 'beginner') ||
        (userLevel === 'intermediate' && (s.level === 'beginner' || s.level === 'intermediate')) ||
        (userLevel === 'advanced' && (s.level === 'beginner' || s.level === 'intermediate' || s.level === 'advanced'));

      if (!levelMatch) return false;

      const areaMatch = targetAreas.length === 0 || s.focus_areas?.some(area => targetAreas.includes(area));
      const goalMatch =
        (goal === 'core_strength' && s.focus_areas?.includes('core')) ||
        (goal === 'back_care' && s.focus_areas?.includes('back')) ||
        (goal === 'flexibility' && s.focus_areas?.includes('flexibility')) ||
        (goal === 'posture' && s.focus_areas?.includes('posture')) ||
        (goal === 'flat_belly' && s.focus_areas?.includes('core')) ||
        goal === 'overall_fitness';

      const hasRelevantFocus = (goal === 'overall_fitness' || targetAreas.length === 0) ? true : (areaMatch || goalMatch);

      const equipmentMatch = !s.equipment_needed ||
                            s.equipment_needed.length === 0 ||
                            s.equipment_needed.every(eq => equipment.includes(eq));

      return hasRelevantFocus && equipmentMatch;
    });

    filteredSessions = filteredSessions.sort((a, b) => {
      let scoreA = 0;
      let scoreB = 0;

      if (a.focus_areas?.some(area => targetAreas.includes(area))) scoreA += 2;
      if (b.focus_areas?.some(area => targetAreas.includes(area))) scoreB += 2;

      if (goal !== 'overall_fitness' && a.primary_goals?.includes(goal)) scoreA += 1;
      if (b.primary_goals?.includes(goal)) scoreB += 1;

      if (a.level === userLevel) scoreA += 1;
      if (b.level === userLevel) scoreB += 1;

      return scoreB - scoreA;
    });

    filteredSessions = filteredSessions.filter(session => !session.is_premium || hasPremium());

    return filteredSessions.slice(0, 5);
  };

  const recommendedVideos = getRecommendedVideos();

  const getLast7DaysActivity = () => {
    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const date = subDays(today, i);
      const dateStr = format(date, 'yyyy-MM-dd');
      const hasWorkout = workouts.some(w => isSameDay(parseISO(w.date), date) && w.completed);
      days.push({
        date: dateStr,
        label: format(date, 'EEE'),
        hasWorkout
      });
    }
    return days;
  };

  const last7Days = getLast7DaysActivity();

  const recoveryTips = [
    "Try a 10-minute guided breathing flow to calm your mind",
    "Do gentle spinal rotations to maintain flexibility",
    "Take a mindful walk outdoors for 15-20 minutes",
    "Practice foam rolling or self-massage for tight muscles",
    "Enjoy a warm bath with Epsom salts to ease tension",
    "Focus on hydration and nutrient-rich meals today"
  ];

  const handleDayClick = async (dayIndex) => {
    setSelectedDayIndex(dayIndex);

    // ✅ RESET FILTERS: Clear to "all" so users see sessions
    setLevelFilter("all");
    setFocusFilter("all");
    setSearchQuery("");

    // Auto-seed if goal has no sessions
    if (profile?.primary_goal) {
      const resolvedGoalKey = resolveGoal(profile.primary_goal);
      const existingSessions = getGoalSessions(resolvedGoalKey);

      if (existingSessions.length === 0) {
        const success = await autoSeedGoalSessions(profile.primary_goal);

        // If seeding succeeded, regenerate plan
        if (success) {
          await generateMissingPlan();
        }
      }
    }

    setShowSessionPickerModal(true);
  };

  const getFilteredSessions = () => {
    const userGoal = profile?.primary_goal;

    if (!userGoal) {
      console.warn('⚠️ No primary goal set - cannot filter sessions');
      return [];
    }

    const goalKey = resolveGoal(userGoal);
    if (!goalKey) {
      console.warn('⚠️ Could not resolve goal key from profile primary_goal:', userGoal);
      return [];
    }

    // ✅ USE CANONICAL FILTERING: Get only canonically-correct sessions
    let filtered = getGoalSessions(goalKey);

    console.log(`🔒 Canonical filtering for "${goalKey}":`, filtered.length, 'allowed sessions');

    // Apply premium filter
    const isPremium = profile?.is_premium || false;
    filtered = filtered.filter(session => {
      if (session.is_premium && !isPremium) return false;
      return true;
    });

    // Apply search and other filters (WITHIN the allowed sessions)
    filtered = filtered.filter(session => {
      const matchesSearch = session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        session.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesLevel = levelFilter === "all" || session.level_hint?.toLowerCase().includes(levelFilter);
      const matchesFocus = focusFilter === "all" || session.focus_areas?.includes(focusFilter);

      return matchesSearch && matchesLevel && matchesFocus;
    });

    return filtered;
  };

  const getActiveWorkoutDays = () => {
    if (!weekPlan || !weekPlan.plan) return 0;
    return weekPlan.frequency !== undefined ? weekPlan.frequency : daysOfWeek.filter(day => {
      const sessionId = weekPlan.plan?.[day];
      return sessionId && sessionId !== 'rest';
    }).length;
  };

  const handlePlaySession = (session) => {
    try {
      guardPremium(session);
      navigate(createPageUrl(`Play?session=${session.id}`));
    } catch (error) {
      if (error.message === "PAYWALL_BLOCKED") {
      } else {
        console.error("Error playing session:", error);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-slate-400">Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (generatingPlan) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center glow-effect mx-auto mb-6 animate-pulse">
            <Sparkles className="w-8 h-8" />
          </div>
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-white font-semibold mb-2">Setting up your personalized weekly plan...</p>
          <p className="text-slate-400 text-sm">Creating {profile?.weekly_frequency || 3} tailored workouts just for you.</p>
        </div>
      </div>
    );
  }

  // ✅ SEEDING INDICATOR: Show message while seeding
  if (seedingInProgress) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center glow-effect mx-auto mb-6 animate-pulse">
            <Sparkles className="w-8 h-8" />
          </div>
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-white font-semibold mb-2">{seedMessage}</p>
          <p className="text-slate-400 text-sm">Setting up your personalized sessions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto" style={{ paddingBottom: '120px' }}>
      {/* Header */}
      <div className="pt-4">
        <h1 className="text-3xl font-bold mb-2">
          <span className="gradient-text">Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 18 ? 'Afternoon' : 'Evening'}</span>
        </h1>
        <p className="text-slate-400">Ready to strengthen your body and mind?</p>
      </div>

      {/* Streak Card */}
      <Card
        className="bg-gradient-to-br from-orange-500/20 to-pink-500/20 border-orange-500/30 glow-effect cursor-pointer hover:scale-[1.02] transition-transform"
        onClick={() => setShowStreakModal(true)}
      >
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-pink-500 rounded-full flex items-center justify-center">
                <Flame className="w-8 h-8" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <div className="text-3xl font-bold">{profile?.current_streak || 0} Days</div>
                </div>
                <div className="text-slate-400 text-sm">Current Streak 🔥</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-slate-400 text-sm">Best</div>
              <div className="text-xl font-bold text-purple-400">{profile?.longest_streak || 0}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Streak Modal */}
      <Dialog open={showStreakModal} onOpenChange={setShowStreakModal}>
        <DialogContent className="max-w-md bg-slate-900 border-slate-800 text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl gradient-text flex items-center gap-2">
              <Flame className="w-6 h-6 text-orange-500" />
              Your Streak Progress
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gradient-to-br from-orange-500/20 to-pink-500/20 border border-orange-500/30 rounded-lg p-4 text-center">
                <div className="text-4xl mb-1">🔥</div>
                <div className="text-3xl font-bold">{profile?.current_streak || 0}</div>
                <div className="text-sm text-slate-400">Current Streak</div>
              </div>
              <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-lg p-4
               text-center">
                <div className="text-4xl mb-1">🏆</div>
                <div className="text-3xl font-bold text-purple-400">{profile?.longest_streak || 0}</div>
                <div className="text-sm text-slate-400">Best Record</div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-3 text-sm text-slate-400">Last 7 Days Activity</h4>
              <div className="flex items-end justify-between gap-2 h-24">
                {last7Days.map((day, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className={`w-full rounded-t transition-all ${
                        day.hasWorkout
                          ? 'bg-gradient-to-t from-purple-500 to-pink-500 h-full'
                          : 'bg-slate-700 h-4'
                      }`}
                    />
                    <div className="text-xs text-slate-400">{day.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium mb-2">
                    {profile?.current_streak > 0
                      ? `You're on a ${profile.current_streak}-day streak — keep it going! 💪`
                      : "Start your streak today! Complete a workout to begin. 🚀"}
                  </p>
                  <p className="text-xs text-slate-400">
                    Every day counts! Keep your streak alive and stay consistent with your AI Pilates Coach.
                  </p>
                </div>
              </div>
            </div>

            <Button
              onClick={() => setShowStreakModal(false)}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              Got it! 💜
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Today's Workout */}
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-purple-400" />
              Today's Workout
            </CardTitle>
            {todayCompleted && (
              <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                <Check className="w-3 h-3 mr-1" /> Done
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isRestDay ? (
            <div
              className="text-center py-8 cursor-pointer hover:bg-slate-800/30 rounded-lg transition-colors"
              onClick={() => setShowRestDayModal(true)}
            >
              <Heart className="w-12 h-12 mx-auto mb-3 text-pink-400" />
              <div className="flex items-center justify-center gap-2 mb-2">
                <h3 className="text-xl font-semibold">Rest Day</h3>
                <Info className="w-4 h-4 text-purple-400" />
              </div>
              <p className="text-slate-400">Recovery helps your muscles rebuild stronger</p>
              <p className="text-sm text-slate-500 mt-2">Tap to learn more</p>
            </div>
          ) : todaySession ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <h3 className="text-xl font-semibold mb-2">{todaySession.title}</h3>
                  <p className="text-slate-400 text-sm mb-3">{todaySession.description}</p>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="border-purple-500/50 text-purple-400">
                      <Clock className="w-3 h-3 mr-1" />
                      {todaySession.duration_minutes} min
                    </Badge>
                    <Badge variant="outline" className="border-pink-500/50 text-pink-400 capitalize">
                      {todaySession.level}
                    </Badge>
                    {todaySession.focus_areas?.map((area) => (
                      <Badge key={area} variant="outline" className="border-slate-600 text-slate-300 capitalize">
                        {area}
                      </Badge>
                    ))}
                  </div>
                </div>
                {todaySession.thumbnail_url && (
                  <img src={todaySession.thumbnail_url} alt={todaySession.title} className="w-24 h-24 rounded-lg object-cover" />
                )}
              </div>

              {!todayCompleted ? (
                <div className="flex gap-3">
                  <Button
                    onClick={() => handlePlaySession(todaySession)}
                    className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-lg py-6"
                  >
                    <Play className="w-5 h-5 mr-2" /> Start Workout
                  </Button>
                  <Button
                    onClick={() => completeWorkoutMutation.mutate({
                      sessionId: todaySession.id,
                      sessionTitle: todaySession.title,
                      dayIndex: new Date().getDay()
                    })}
                    variant="outline"
                    className="border-green-500 text-green-400 hover:bg-green-500/10"
                  >
                    <Check className="w-5 h-5 mr-2" /> Done
                  </Button>
                </div>
              ) : (
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 text-center">
                  <Check className="w-8 h-8 mx-auto mb-2 text-green-400" />
                  <p className="font-medium text-green-400">Great job! You completed today's workout</p>
                  <p className="text-sm text-slate-400 mt-1">Keep up the amazing work!</p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-slate-600" />
              <p className="text-slate-400 mb-4">No workout scheduled for today</p>
              <Button
                onClick={() => navigate(createPageUrl("Goals"))}
                variant="outline"
                className="border-purple-500 text-purple-400 hover:bg-purple-500/10"
              >
                Generate Weekly Plan
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rest Day Modal */}
      <Dialog open={showRestDayModal} onOpenChange={setShowRestDayModal}>
        <DialogContent className="max-w-lg bg-slate-900 border-slate-800 text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl gradient-text flex items-center gap-2">
              <Heart className="w-6 h-6 text-pink-500" />
              Why Rest Days Matter
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-lg p-5 text-center">
              <p className="text-slate-200 leading-relaxed">
                Today is a rest day. Your muscles are adapting and rebuilding — that's when real progress happens!
                💪
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-purple-400 mb-3">Benefits of Rest Days:</h4>
              <div className="space-y-3">
                <div className="flex items-start gap-3 bg-slate-800/50 rounded-lg p-3">
                  <div className="text-2xl">🧘‍♀️</div>
                  <div>
                    <p className="text-sm text-slate-300">
                      <strong>Recovery & Growth:</strong> Muscles grow during recovery, not during training.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 bg-slate-800/50 rounded-lg p-3">
                  <div className="text-2xl">🌟</div>
                  <div>
                    <p className="text-sm text-slate-300">
                      <strong>Improved Performance:</strong> Adequate rest improves flexibility, focus, and prevents injury.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 bg-slate-800/50 rounded-lg p-3">
                  <div className="text-2xl">💆</div>
                  <div>
                    <p className="text-sm text-slate-300">
                      <strong>Mental Reset:</strong> Rest days help reduce stress and restore motivation.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-purple-400 mb-3">Suggested Recovery Activities:</h4>
              <div className="space-y-2">
                {recoveryTips.slice(0, 3).map((tip, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-sm text-slate-300">
                    <span className="text-purple-400 mt-0.5">•</span>
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
              <p className="text-sm text-slate-400 text-center">
                💡 Light activities like walking, stretching, or mindful breathing are encouraged!
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => {
                  setShowRestDayModal(false);
                  navigate(createPageUrl("Videos"));
                }}
                variant="outline"
                className="flex-1 border-purple-500 text-purple-400 hover:bg-purple-500/10"
              >
                View Recovery Videos
              </Button>
              <Button
                onClick={() => setShowRestDayModal(false)}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                Got it! 💜
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Recommended For You */}
      {recommendedVideos.length > 0 && (
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" />
                {isRestDay ? 'Gentle Recovery Options' : 'Recommended For You'}
              </CardTitle>
              {!isRestDay && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button className="text-slate-400 hover:text-purple-400 transition-colors">
                        <Info className="w-4 h-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs bg-slate-800 border-slate-700">
                      <p className="text-sm text-slate-300">
                        Personalized based on your experience level, goals, and target areas
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recommendedVideos.map((video) => (
                <TooltipProvider key={video.id}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div
                        className="group relative cursor-pointer"
                        onClick={() => handlePlaySession(video)}
                      >
                        <div className="relative rounded-lg overflow-hidden bg-slate-800 aspect-[4/3]">
                          {video.thumbnail_url ? (
                            <img
                              src={video.thumbnail_url}
                              alt={video.title}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <PlayCircle className="w-12 h-12 text-slate-600" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-full p-4">
                              <Play className="w-8 h-8 text-white" fill="white" />
                            </div>
                          </div>
                          <div className="absolute top-2 right-2 flex gap-2">
                            <Badge className={`${
                              video.level === 'beginner' ? 'bg-green-500/80' :
                              video.level === 'intermediate' ? 'bg-yellow-500/80' :
                              'bg-red-500/80'
                            } text-white border-none capitalize`}>
                              {video.level}
                            </Badge>
                            {video.is_premium && (
                              <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs">PRO</Badge>
                            )}
                          </div>
                        </div>
                        <div className="mt-3 space-y-1">
                          <h4 className="font-semibold text-sm line-clamp-1 group-hover:text-purple-400 transition-colors">
                            {video.title}
                          </h4>
                          <div className="flex items-center gap-3 text-xs text-slate-400">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {video.duration_minutes} min
                            </span>
                            {video.focus_areas && video.focus_areas.length > 0 && (
                              <span className="capitalize">
                                {video.focus_areas[0]}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs bg-slate-800 border-slate-700">
                      <div className="space-y-2">
                        <p className="font-semibold text-purple-400">{video.title}</p>
                        <p className="text-sm text-slate-300">
                          {video.description || `A ${video.level} ${video.duration_minutes}-minute session focused on ${video.focus_areas?.join(', ') || 'full body'}.`}
                        </p>
                        {video.equipment_needed && video.equipment_needed.length > 0 && (
                          <div className="text-xs text-slate-400 border-t border-slate-700 pt-2">
                            Equipment: {video.equipment_needed.join(', ')}
                          </div>
                        )}
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ))}
            </div>

            {isRestDay && (
              <div className="mt-4 text-center">
                <p className="text-sm text-slate-400">
                  💡 These gentle sessions are perfect for active recovery on rest days
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Weekly Plan - ENHANCED DESIGN */}
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-5 h-5 text-purple-400" />
                <CardTitle>Weekly Plan</CardTitle>
              </div>
              <p className="text-sm text-slate-400 capitalize">
                {profile?.experience_level || 'Beginner'} • {getActiveWorkoutDays()}/Wk
              </p>
            </div>
            {weekPlan?.generated_by_ai && (
              <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                AI Generated
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {weekPlan ? (
            <div className="space-y-2">
              {daysOfWeek.map((day, index) => {
                const date = addDays(monday, index);
                const sessionId = weekPlan?.plan?.[day];
                const session = sessionId && sessionId !== 'rest' ? sessions.find(s => s.id === sessionId) : null;
                const dayWorkouts = workouts.filter(w => isSameDay(parseISO(w.date), date) && w.completed);
                const completed = dayWorkouts.length > 0;
                const isCurrentDay = isSameDay(date, new Date());
                const isRest = !session || sessionId === 'rest';

                return (
                  <div
                    key={day}
                    className={`flex items-center justify-between p-4 rounded-lg border transition-all cursor-pointer ${
                      isCurrentDay
                        ? 'bg-purple-500/10 border-purple-500/50'
                        : completed
                        ? 'bg-green-500/5 border-green-500/30'
                        : 'bg-slate-800/30 border-slate-800 hover:border-slate-700 hover:bg-slate-800/50'
                    }`}
                    onClick={() => handleDayClick(index)}
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div className="text-center min-w-[50px]">
                        <div className="text-sm text-slate-400 capitalize font-medium">{day.slice(0, 3)}</div>
                        <div className="text-xs text-slate-500">{format(date, 'd')}</div>
                      </div>
                      <div className="flex-1">
                        {isRest ? (
                          <div>
                            <div className="font-medium text-slate-400 flex items-center gap-2">
                              <Heart className="w-4 h-4 text-pink-400" />
                              Rest Day
                            </div>
                            <div className="text-sm text-slate-500">Recovery & restoration</div>
                          </div>
                        ) : session ? (
                          <div>
                            <div className="font-medium text-white flex items-center gap-2">
                              {session.title}
                              {session.is_premium && (
                                <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs">PRO</Badge>
                              )}
                            </div>
                            <div className="text-sm text-slate-400">
                              <Clock className="w-3 h-3 inline mr-1" />
                              {session.duration_minutes} min
                            </div>
                          </div>
                        ) : (
                          <div className="text-slate-500">No session</div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {completed ? (
                        <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                          Done
                        </Badge>
                      ) : !isRest && session ? (
                        <>
                          <Button
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePlaySession(session);
                            }}
                            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 h-9 px-4"
                          >
                            Play
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              completeWorkoutMutation.mutate({
                                sessionId: session.id,
                                sessionTitle: session.title,
                                dayIndex: index
                              });
                            }}
                            className="border-green-500 text-green-400 hover:bg-green-500/10"
                          >
                            Done
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <Sparkles className="w-12 h-12 mx-auto mb-3 text-slate-600" />
              <p className="text-slate-400 mb-4">No plan for this week yet</p>
              <Button
                onClick={() => navigate(createPageUrl("Goals"))}
                variant="outline"
                className="border-purple-500 text-purple-400 hover:bg-purple-500/10"
              >
                Generate Plan from Goals
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Session Picker Modal - STRICT GOAL FILTERING */}
      <Dialog open={showSessionPickerModal} onOpenChange={setShowSessionPickerModal}>
        <DialogContent className="max-w-7xl h-[90vh] bg-slate-900 border-slate-800 text-white overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0 pb-4 border-b border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-2xl">
                  Choose a session — {daysOfWeek[selectedDayIndex]?.charAt(0).toUpperCase() + daysOfWeek[selectedDayIndex]?.slice(1)}
                </DialogTitle>
                {profile?.primary_goal && (
                  <p className="text-sm text-slate-400 mt-1">
                    Showing only sessions from: <span className="text-purple-400 font-medium">
                      {GOALS.find(g => g.key === profile.primary_goal)?.label || profile.primary_goal}
                    </span>
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSessionPickerModal(false)}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          </DialogHeader>

          <div className="flex-shrink-0 space-y-4 py-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sessions..."
                className="pl-10 bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <Tabs value={levelFilter} onValueChange={setLevelFilter}>
                <TabsList className="bg-slate-800">
                  <TabsTrigger value="all">All Levels</TabsTrigger>
                  <TabsTrigger value="beginner">Beginner</TabsTrigger>
                  <TabsTrigger value="intermediate">Intermediate</TabsTrigger>
                  <TabsTrigger value="advanced">Advanced</TabsTrigger>
                </TabsList>
              </Tabs>

              <Tabs value={focusFilter} onValueChange={setFocusFilter}>
                <TabsList className="bg-slate-800">
                  <TabsTrigger value="all">All Focus</TabsTrigger>
                  <TabsTrigger value="core">Core</TabsTrigger>
                  <TabsTrigger value="back">Back</TabsTrigger>
                  <TabsTrigger value="posture">Posture</TabsTrigger>
                  <TabsTrigger value="flexibility">Flexibility</TabsTrigger>
                  <TabsTrigger value="hips_glutes">Glutes</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-lg p-3">
              <p className="text-sm text-purple-300">
                🔒 <strong>Goal-Locked:</strong> Only showing sessions from <strong>{GOALS.find(g => g.key === profile?.primary_goal)?.label || 'your program'}</strong>.
                {getFilteredSessions().length === 0 && ' No sessions found - try changing your goal in the Goals page.'}
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="mb-4">
              <h3 className="text-center text-sm font-semibold text-slate-400 mb-4 tracking-wider">
                {GOALS.find(g => g.key === profile?.primary_goal)?.label?.toUpperCase() || 'YOUR PROGRAM'}
              </h3>

              {getFilteredSessions().length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {getFilteredSessions().map((session) => {
                    const isPlaceholder = !session.video_url && (!session.steps || session.steps.length === 0);

                    return (
                      <Card key={session.id} className={`bg-slate-800/50 border-slate-700 transition-all ${
                        isPlaceholder ? 'opacity-75' : 'hover:border-purple-500/50'
                      }`}>
                        <CardHeader className="p-0">
                          {session.thumbnail_url ? (
                            <div className="relative">
                              <img
                                src={session.thumbnail_url}
                                alt={session.title}
                                className="w-full h-32 object-cover rounded-t-lg"
                              />
                              {isPlaceholder && (
                                <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center">
                                  <Badge className="bg-amber-500/80 text-white">
                                    ⚠️ Video Upload Pending
                                  </Badge>
                                </div>
                              )}
                              <div className="absolute top-2 left-2">
                                <Badge className="bg-slate-900/80 text-white border-none text-xs">
                                  {session.series_index || '?'}/10
                                </Badge>
                              </div>
                              <div className="absolute top-2 right-2 flex gap-2">
                                <Badge className={`${
                                  session.level_hint?.toLowerCase().includes('beginner') ? 'bg-green-500/80' :
                                  session.level_hint?.toLowerCase().includes('intermediate') ? 'bg-yellow-500/80' :
                                  session.level_hint?.toLowerCase().includes('advanced') ? 'bg-red-500/80' :
                                  'bg-blue-500/80'
                                } text-white capitalize`}>
                                  {session.level_hint || session.level}
                                </Badge>
                                {session.is_premium && (
                                  <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs">PRO</Badge>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="relative h-32 bg-slate-800 flex items-center justify-center rounded-t-lg">
                              <div className="text-center">
                                <PlayCircle className="w-12 h-12 text-slate-600 mx-auto mb-2" />
                                {isPlaceholder && (
                                  <Badge className="bg-amber-500/80 text-white text-xs">
                                    ⚠️ Upload Pending
                                  </Badge>
                                )}
                              </div>
                              <div className="absolute top-2 left-2">
                                <Badge className="bg-slate-900/80 text-white border-none text-xs">
                                  {session.series_index || '?'}/10
                                </Badge>
                              </div>
                            </div>
                          )}
                        </CardHeader>
                        <CardContent className="p-4">
                          <h3 className="font-semibold mb-2">{session.title}</h3>
                          {session.description && (
                            <p className="text-xs text-slate-400 mb-3 line-clamp-2">{session.description}</p>
                          )}
                          <div className="flex flex-wrap gap-2 mb-4">
                            <Badge variant="outline" className="border-slate-600 text-slate-300 text-xs">
                              <Clock className="w-3 h-3 mr-1" />
                              {session.duration_minutes} min
                            </Badge>
                            {session.focus_areas?.slice(0, 2).map(area => (
                              <Badge key={area} variant="outline" className="border-slate-600 text-slate-300 text-xs capitalize">
                                {area}
                              </Badge>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            {isPlaceholder ? (
                              <>
                                <Button
                                  disabled
                                  className="flex-1 bg-slate-700 cursor-not-allowed"
                                  size="sm"
                                >
                                  Video Coming Soon
                                </Button>
                                <Button
                                  onClick={() => {
                                    assignSessionMutation.mutate({
                                      sessionId: session.id,
                                      dayIndex: selectedDayIndex
                                    });
                                  }}
                                  variant="outline"
                                  className="flex-1 border-green-500 text-green-400 hover:bg-green-500/10"
                                  size="sm"
                                >
                                  Assign
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  onClick={() => handlePlaySession(session)}
                                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                                  size="sm"
                                >
                                  Play
                                </Button>
                                <Button
                                  onClick={() => {
                                    assignSessionMutation.mutate({
                                      sessionId: session.id,
                                      dayIndex: selectedDayIndex
                                    });
                                  }}
                                  variant="outline"
                                  className="flex-1 border-green-500 text-green-400 hover:bg-green-500/10"
                                  size="sm"
                                >
                                  Assign
                                </Button>
                              </>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-16">
                  <Search className="w-16 h-16 mx-auto mb-4 text-slate-600" />
                  <h3 className="text-xl font-semibold mb-2">No sessions found for this goal</h3>
                  <p className="text-slate-400 mb-4">
                    {profile?.primary_goal
                      ? `There are no sessions available for "${GOALS.find(g => g.key === profile.primary_goal)?.label}"`
                      : 'Please select a goal first'}
                  </p>
                  <div className="flex gap-3 justify-center">
                    <Button
                      onClick={() => {
                        setShowSessionPickerModal(false);
                        navigate(createPageUrl("Goals"));
                      }}
                      variant="outline"
                      className="border-purple-500 text-purple-400 hover:bg-purple-500/10"
                    >
                      Change Your Goal
                    </Button>
                    {profile?.role === 'admin' && (
                      <Button
                        onClick={() => {
                          setShowSessionPickerModal(false);
                          navigate(createPageUrl("AdminLibrary"));
                        }}
                        className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                      >
                        Create Sessions (Admin)
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Upgrade Modal */}
      <Dialog open={showUpgradeModal} onOpenChange={setShowUpgradeModal}>
        <DialogContent className="max-w-md bg-slate-900 border-slate-800 text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl gradient-text flex items-center gap-2">
              <Award className="w-6 h-6 text-yellow-400" />
              Unlock Premium Features
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/30 rounded-lg p-5 text-center">
              <p className="text-slate-200 leading-relaxed">
                This session is exclusive to Premium members! Upgrade to unlock unlimited access to all advanced workouts and features.
              </p>
            </div>
            <ul className="space-y-2 text-sm text-slate-300">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-400" /> Access to all premium sessions
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-400" /> Advanced workout plans & personalized recommendations
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-400" /> Ad-free experience
              </li>
            </ul>
            <Button
              onClick={() => {
                setShowUpgradeModal(false);
                navigate(createPageUrl("Upgrade"));
              }}
              className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600"
            >
              Go Premium Now!
            </Button>
            <Button
              onClick={() => setShowUpgradeModal(false)}
              variant="ghost"
              className="w-full text-slate-400 hover:bg-slate-800"
            >
              Maybe Later
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const GOALS = [
  { key: "flat_belly", label: "Flat Belly / Core Activation" },
  { key: "posture_backcare", label: "Better Posture / Back Care" },
  { key: "gentle_flex", label: "Gentle Flexibility" },
  { key: "stress_relief", label: "Stress Relief & Relaxation" },
  { key: "energy_boost", label: "Energy & Morning Boost" },
  { key: "low_impact_rehab", label: "Low-Impact Recovery / Rehab" },
  { key: "core_strength", label: "Core Strength & Tone" },
  { key: "total_body_tone", label: "Total Body Toning" },
  { key: "glutes_hips", label: "Glutes & Hips Sculpt" },
  { key: "balance_stability", label: "Improve Balance & Stability" },
  { key: "functional_strength", label: "Functional Strength & Endurance" },
  { key: "tone_weight", label: "Tone & Weight Management" },
  { key: "midday_mobility", label: "Midday Reset / Mobility" },
  { key: "adv_core_def", label: "Advanced Core Definition" },
  { key: "power_conditioning", label: "Power & Strength Conditioning" },
  { key: "posture_spine_flow", label: "Posture Perfection & Spine Flow" },
  { key: "flex_mastery", label: "Flexibility Mastery" },
  { key: "core_cardio_fusion", label: "Core + Cardio Fusion" },
  { key: "balance_control", label: "Balance & Control Mastery" },
  { key: "strength_transform", label: "Strength Transformation (Full Body)" }
];
