
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Sparkles, Target, Calendar, TrendingUp, Loader2, RotateCcw, Check } from "lucide-react";
import { format, startOfWeek } from "date-fns";

const GOAL_TO_TARGETS = {
  // BASIC
  flat_belly: ["core", "posture"],
  posture_backcare: ["posture", "back", "core"],
  gentle_flex: ["flexibility", "back", "hips_glutes"],
  stress_relief: ["flexibility", "back"],
  energy_boost: ["core", "flexibility"],
  low_impact_rehab: ["flexibility", "back", "hips_glutes"],
  
  // SHAPING & TONING
  core_strength: ["core", "back", "arms"],
  total_body_tone: ["core", "legs", "arms"],
  glutes_hips: ["hips_glutes", "legs", "core"],
  balance_stability: ["core", "legs", "posture"],
  functional_strength: ["core", "legs", "arms"],
  tone_weight: ["core", "legs", "flexibility"],
  midday_mobility: ["flexibility", "hips_glutes", "back"],
  
  // ADVANCED
  adv_core_def: ["core", "back"],
  power_conditioning: ["core", "legs", "arms"],
  posture_spine_flow: ["posture", "back", "core"],
  flex_mastery: ["flexibility", "back", "hips_glutes"],
  core_cardio_fusion: ["core", "legs"],
  balance_control: ["core", "posture", "legs"],
  strength_transform: ["core", "legs", "arms"]
};

const GOALS = [
  // BASIC
  { key: "flat_belly", label: "Flat Belly / Core Activation", blurb: "Tone and strengthen your midsection", section: "basic" },
  { key: "posture_backcare", label: "Better Posture / Back Care", blurb: "Relieve pain and improve alignment", section: "basic" },
  { key: "gentle_flex", label: "Gentle Flexibility", blurb: "Soft stretches and mobility", section: "basic" },
  { key: "stress_relief", label: "Stress Relief & Relaxation", blurb: "Recover and reset your nervous system", section: "basic" },
  { key: "energy_boost", label: "Energy & Morning Boost", blurb: "Light flows to start your day", section: "basic" },
  { key: "low_impact_rehab", label: "Low-Impact Recovery / Rehab", blurb: "Joint-friendly, restorative movement", section: "basic" },
  
  // SHAPING & TONING
  { key: "core_strength", label: "Core Strength & Tone", blurb: "Build a powerful foundation", section: "shaping" },
  { key: "total_body_tone", label: "Total Body Toning", blurb: "Lean, sculpted physique", section: "shaping" },
  { key: "glutes_hips", label: "Glutes & Hips Sculpt", blurb: "Lift, shape, and stabilize", section: "shaping" },
  { key: "balance_stability", label: "Improve Balance & Stability", blurb: "Control and coordination", section: "shaping" },
  { key: "functional_strength", label: "Functional Strength & Endurance", blurb: "Everyday power you can use", section: "shaping" },
  { key: "tone_weight", label: "Tone & Weight Management", blurb: "Burn fat and refine shape", section: "shaping" },
  { key: "midday_mobility", label: "Midday Reset / Mobility", blurb: "Quick mobility to feel great", section: "shaping" },
  
  // ADVANCED
  { key: "adv_core_def", label: "Advanced Core Definition", blurb: "High skill core sequences", section: "advanced" },
  { key: "power_conditioning", label: "Power & Strength Conditioning", blurb: "Intense, athletic flow", section: "advanced" },
  { key: "posture_spine_flow", label: "Posture Perfection & Spine Flow", blurb: "Strong, aligned spine", section: "advanced" },
  { key: "flex_mastery", label: "Flexibility Mastery", blurb: "Deep, progressive mobility", section: "advanced" },
  { key: "core_cardio_fusion", label: "Core + Cardio Fusion", blurb: "Sweat + strong core", section: "advanced" },
  { key: "balance_control", label: "Balance & Control Mastery", blurb: "Precision, flow, control", section: "advanced" },
  { key: "strength_transform", label: "Strength Transformation (Full Body)", blurb: "Elite total-body challenge", section: "advanced" }
];

export default function Goals() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);
  const [autoBindTargets, setAutoBindTargets] = useState(true);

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
    // Attempt to match exact string first, then slugified, then return original
    const slug = str.toLowerCase().replace(/[^\w]+/g, "_");
    return GOAL_MAP[str] || GOAL_MAP[slug] || str;
  };

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => base44.auth.me(),
    initialData: null,
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.Session.list(),
    initialData: [],
  });

  const { data: weeklyPlans = [] } = useQuery({
    queryKey: ['weeklyPlans'],
    queryFn: () => base44.entities.WeeklyPlan.list('-week_start_date', 10),
    initialData: [],
  });

  // Auto-generate plan on page load if user has completed onboarding but no plan exists
  useEffect(() => {
    const checkAndGeneratePlan = async () => {
      if (!profile?.onboarding_completed) return;
      if (!profile?.weekly_frequency) return;
      if (weeklyPlans.length > 0) return; // Plan already exists
      if (generating) return; // Already generating
      
      console.log('🎯 No plan found - auto-generating from profile settings');
      console.log('📊 Profile frequency:', profile.weekly_frequency);
      await regenerateWeeklyPlan();
    };
    
    checkAndGeneratePlan();
  }, [profile?.onboarding_completed, profile?.weekly_frequency, weeklyPlans.length, generating]);

  const updateGoalsMutation = useMutation({
    mutationFn: (updates) => base44.auth.updateMe(updates),
    onSuccess: () => {
      queryClient.invalidateQueries(['profile']);
    },
  });

  const targetAreas = [
    { value: "core", label: "Core", emoji: "💪" },
    { value: "posture", label: "Posture", emoji: "🧍" },
    { value: "hips_glutes", label: "Hips & Glutes", emoji: "🍑" },
    { value: "flexibility", label: "Flexibility", emoji: "🤸" },
    { value: "back", label: "Back", emoji: "🦴" },
    { value: "arms", label: "Arms", emoji: "💪" },
    { value: "legs", label: "Legs", emoji: "🦵" }
  ];

  const handleGoalChange = async (goal) => {
    await updateGoalsMutation.mutateAsync({ primary_goal: goal });
    
    if (autoBindTargets) {
      const suggestedTargets = GOAL_TO_TARGETS[goal] || [];
      await updateGoalsMutation.mutateAsync({ target_areas: suggestedTargets });
    }
    
    // ✅ PURGE AND REBUILD on goal change
    console.log('🔄 Goal changed to:', goal, '- purging old plans and regenerating');
    
    // Delete ALL existing plans
    const allPlans = await base44.entities.WeeklyPlan.list('-week_start_date', 100);
    for (const plan of allPlans) {
      await base44.entities.WeeklyPlan.delete(plan.id);
    }
    console.log('🗑️ Purged', allPlans.length, 'old plans');
    
    // Invalidate cache
    await queryClient.invalidateQueries(['weeklyPlans']);
    
    // Regenerate with new goal
    if (profile?.weekly_frequency) {
      await regenerateWeeklyPlan();
    }
  };

  const toggleTargetArea = async (area) => {
    const currentAreas = profile?.target_areas || [];
    const newAreas = currentAreas.includes(area)
      ? currentAreas.filter(a => a !== area)
      : [...currentAreas, area];
    
    setAutoBindTargets(false);
    
    await updateGoalsMutation.mutateAsync({ target_areas: newAreas });
    
    if (profile?.weekly_frequency) {
      await regenerateWeeklyPlan();
    }
  };

  const handleAutoBindToggle = async (enabled) => {
    setAutoBindTargets(enabled);
    
    if (enabled && profile?.primary_goal) {
      const suggestedTargets = GOAL_TO_TARGETS[profile.primary_goal] || [];
      await updateGoalsMutation.mutateAsync({ target_areas: suggestedTargets });
      
      if (profile?.weekly_frequency) {
        await regenerateWeeklyPlan();
      }
    }
  };

  const resetToSuggested = async () => {
    if (!profile?.primary_goal) return;
    
    setAutoBindTargets(true);
    const suggestedTargets = GOAL_TO_TARGETS[profile.primary_goal] || [];
    await updateGoalsMutation.mutateAsync({ target_areas: suggestedTargets });
    
    if (profile?.weekly_frequency) {
      await regenerateWeeklyPlan();
    }
  };

  const handleFrequencyChange = async (num) => {
    const clampedFrequency = Math.max(1, Math.min(7, num));
    console.log('🔄 Frequency changed to:', clampedFrequency);
    await updateGoalsMutation.mutateAsync({ weekly_frequency: clampedFrequency });
    await regenerateWeeklyPlan();
  };

  const regenerateWeeklyPlan = async () => {
    setGenerating(true);
    
    await new Promise(resolve => setTimeout(resolve, 200));
    
    await queryClient.invalidateQueries(['profile']);
    const freshProfile = await queryClient.fetchQuery({
      queryKey: ['profile'],
      queryFn: () => base44.auth.me(),
    });
    
    try {
      const frequency = freshProfile?.weekly_frequency;
      const userGoal = freshProfile?.primary_goal;
      const userLevel = freshProfile?.experience_level || 'beginner';
      const isPremium = freshProfile?.is_premium || false;
      
      console.log('🎯 === NAMESPACED GOAL-SCOPED PLAN GENERATION ===');
      console.log('📊 Frequency:', frequency);
      console.log('📊 Goal key:', userGoal);
      console.log('📊 Level:', userLevel);
      console.log('📊 Premium:', isPremium);
      
      if (!frequency || frequency < 1 || frequency > 7) {
        console.error('❌ Invalid frequency:', frequency);
        setGenerating(false);
        return;
      }
      
      if (!userGoal) {
        console.error('❌ No primary goal set');
        alert('Please select a primary goal first');
        setGenerating(false);
        return;
      }
      
      const goalKey = resolveGoal(userGoal);
      const expectedPrefix = `${goalKey}#`;
      
      console.log('🔑 Resolved goal key:', goalKey);
      console.log('🔑 Expected goal_idx prefix:', expectedPrefix);
      
      // ✅ NAMESPACED FILTERING: Use goal_idx for strict matching
      const goalSessions = sessions.filter(s => {
        if (!s.steps || s.steps.length === 0) return false;
        if (s.archived) return false;
        if (!isPremium && s.is_premium) return false;
        
        // Primary: Check goal_idx matches namespace
        if (s.goal_idx && s.goal_idx.startsWith(expectedPrefix)) {
          return true;
        }
        
        // Fallback: Check program_series (legacy support)
        if (s.program_series === userGoal || resolveGoal(s.program_series) === goalKey) {
          return true;
        }
        
        return false;
      });
      
      console.log(`🔒 Namespaced filtering for "${goalKey}":`, goalSessions.length, 'sessions found');
      
      if (goalSessions.length === 0) {
        console.error('❌ No sessions found for goal:', goalKey);
        alert(`No sessions available for "${GOALS.find(g => g.key === userGoal)?.label}". Please select a different goal or contact support.`);
        setGenerating(false);
        return;
      }
      
      // ✅ VALIDATION: Ensure NO cross-goal contamination via goal_idx
      const contaminated = goalSessions.filter(s => {
        if (!s.goal_idx) return false; // Skip legacy sessions without goal_idx
        return !s.goal_idx.startsWith(expectedPrefix);
      });
      
      if (contaminated.length > 0) {
        console.error('❌ CROSS-GOAL CONTAMINATION DETECTED:');
        contaminated.forEach(s => {
          console.error(`  - ${s.title}: goal_idx="${s.goal_idx}", expected prefix="${expectedPrefix}"`);
        });
        alert('Data integrity error: Cross-goal sessions detected. Please contact support.');
        setGenerating(false);
        return;
      }
      
      // Sort by series_index
      const sortedSessions = [...goalSessions].sort((a, b) => {
        if (a.series_index !== undefined && b.series_index !== undefined) {
          return a.series_index - b.series_index;
        }
        return (a.title || '').localeCompare(b.title || '');
      });
      
      console.log('📋 Using sessions (first 5 of', sortedSessions.length, 'total):');
      sortedSessions.slice(0, Math.min(5, sortedSessions.length)).forEach(s => {
        console.log(`  ✅ ${s.goal_idx || `${goalKey}#${s.series_index}`}: ${s.title} (${s.duration_minutes}min)`);
      });

      const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      const processedPlan = {};
      
      // Define workout day distribution
      let workoutDayIndices = [];
      if (frequency === 1) workoutDayIndices = [0];
      else if (frequency === 2) workoutDayIndices = [0, 3];
      else if (frequency === 3) workoutDayIndices = [0, 2, 5];
      else if (frequency === 4) workoutDayIndices = [0, 2, 4, 6];
      else if (frequency === 5) workoutDayIndices = [0, 1, 3, 4, 6];
      else if (frequency === 6) workoutDayIndices = [0, 1, 2, 4, 5, 6];
      else if (frequency === 7) workoutDayIndices = [0, 1, 2, 3, 4, 5, 6];

      console.log('📅 Workout Days:', workoutDayIndices.map(i => daysOfWeek[i]));

      let workoutIndex = 0;
      for (let i = 0; i < 7; i++) {
        const day = daysOfWeek[i];
        if (workoutDayIndices.includes(i)) {
          const session = sortedSessions[workoutIndex % sortedSessions.length];
          processedPlan[day] = session?.id;
          console.log(`  ✅ ${day}: ${session?.title} (${session?.goal_idx || 'legacy'})`);
          
          // ✅ FINAL VALIDATION: Verify goal_idx
          if (session && session.goal_idx && !session.goal_idx.startsWith(expectedPrefix)) {
            console.error(`❌ INTEGRITY VIOLATION: ${session.title} has goal_idx="${session.goal_idx}", expected prefix="${expectedPrefix}"`);
            throw new Error('Goal integrity violation during plan generation');
          }
          
          workoutIndex++;
        } else {
          processedPlan[day] = 'rest';
          console.log(`  💤 ${day}: REST`);
        }
      }

      const actualWorkouts = Object.values(processedPlan).filter(v => v !== 'rest').length;
      const actualRest = Object.values(processedPlan).filter(v => v === 'rest').length;
      
      console.log('📊 FINAL COUNT:');
      console.log('  Expected:', frequency, 'workouts,', 7 - frequency, 'rest');
      console.log('  Actual:', actualWorkouts, 'workouts,', actualRest, 'rest');
      console.log('  MATCH:', actualWorkouts === frequency ? '✅ YES' : '❌ NO');

      if (actualWorkouts !== frequency) {
        console.error('❌ FREQUENCY MISMATCH!');
        throw new Error(`Count mismatch! Expected ${frequency} workouts, got ${actualWorkouts}`);
      }

      console.log('✅ Plan validated - namespaced goal integrity confirmed');
      console.log('💾 Saving to database...');

      const now = new Date();
      const dayOfWeek = now.getDay();
      const monday = new Date(now);
      monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      monday.setHours(0, 0, 0, 0);
      const weekStartDate = monday.toISOString().split('T')[0];
      
      // Delete ALL existing plans
      const existingPlans = await base44.entities.WeeklyPlan.list('-week_start_date', 100);
      console.log('🗑️ Deleting', existingPlans.length, 'existing plans');
      for (const plan of existingPlans) {
        await base44.entities.WeeklyPlan.delete(plan.id);
      }
      
      const newPlan = await base44.entities.WeeklyPlan.create({
        week_start_date: weekStartDate,
        frequency: frequency,
        plan: processedPlan,
        generated_by_ai: true,
        reasoning: `${frequency} workouts from "${goalKey}" + ${7 - frequency} rest days`
      });

      console.log('✅ Plan saved:', newPlan.id);
      console.log('🔄 Refreshing data...');

      await queryClient.invalidateQueries(['weeklyPlans']);
      await queryClient.refetchQueries(['weeklyPlans'], { force: true });
      
      await new Promise(resolve => setTimeout(resolve, 300));
      
      console.log('🎯 === NAMESPACED GOAL-SCOPED PLAN GENERATION COMPLETE ===');
      
      setGenerating(false);
      
    } catch (error) {
      console.error("❌ ERROR:", error);
      alert(error.message || 'Error generating plan');
      setGenerating(false);
    }
  };

  const suggestedTargets = profile?.primary_goal ? GOAL_TO_TARGETS[profile.primary_goal] || [] : [];

  const basicGoals = GOALS.filter(g => g.section === "basic");
  const shapingGoals = GOALS.filter(g => g.section === "shaping");
  const advancedGoals = GOALS.filter(g => g.section === "advanced");

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto" style={{ paddingBottom: '120px' }}>
      <div className="pt-4">
        <h1 className="text-3xl font-bold mb-2">
          <span className="gradient-text">Your Goals</span>
        </h1>
        <p className="text-slate-400">Customize your Pilates journey</p>
      </div>

      {/* Primary Goal */}
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Target className="w-5 h-5 text-purple-400" />
            Primary Goal
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wider">Basic</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {basicGoals.map((goal) => (
                <div
                  key={goal.key}
                  onClick={() => handleGoalChange(goal.key)}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    profile?.primary_goal === goal.key
                      ? 'border-purple-500 bg-purple-500/20'
                      : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
                  }`}
                >
                  <div className="font-semibold text-base text-white mb-1">{goal.label}</div>
                  <div className="text-xs text-slate-400">{goal.blurb}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wider">Shaping & Toning</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {shapingGoals.map((goal) => (
                <div
                  key={goal.key}
                  onClick={() => handleGoalChange(goal.key)}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    profile?.primary_goal === goal.key
                      ? 'border-purple-500 bg-purple-500/20'
                      : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
                  }`}
                >
                  <div className="font-semibold text-base text-white mb-1">{goal.label}</div>
                  <div className="text-xs text-slate-400">{goal.blurb}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wider">Advanced</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {advancedGoals.map((goal) => (
                <div
                  key={goal.key}
                  onClick={() => handleGoalChange(goal.key)}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    profile?.primary_goal === goal.key
                      ? 'border-purple-500 bg-purple-500/20'
                      : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
                  }`}
                >
                  <div className="font-semibold text-base text-white mb-1">{goal.label}</div>
                  <div className="text-xs text-slate-400">{goal.blurb}</div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Target Areas */}
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <div className="flex items-center justify-between mb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-white">
                <TrendingUp className="w-5 h-5 text-pink-400" />
                Target Areas
              </CardTitle>
              <p className="text-sm text-slate-400 mt-1">
                {autoBindTargets ? "Auto-selected from your goal" : "Select all that apply"}
              </p>
            </div>
            {!autoBindTargets && (
              <Button
                size="sm"
                variant="ghost"
                onClick={resetToSuggested}
                className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/10"
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                Reset
              </Button>
            )}
          </div>
          
          <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg border border-slate-700">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <Label className="text-sm text-white cursor-pointer">Auto-select from goal</Label>
            </div>
            <Switch
              checked={autoBindTargets}
              onCheckedChange={handleAutoBindToggle}
            />
          </div>

          {autoBindTargets && profile?.primary_goal && (
            <div className="mt-3 p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
              <div className="flex items-center gap-2 text-sm text-purple-300">
                <Check className="w-4 h-4" />
                <span>
                  Suggested for {GOALS.find(g => g.key === profile.primary_goal)?.label}: 
                  <strong className="ml-1">
                    {suggestedTargets.map(t => targetAreas.find(ta => ta.value === t)?.label).join(', ')}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {targetAreas.map((area) => {
              const isSelected = profile?.target_areas?.includes(area.value);
              const isSuggested = autoBindTargets && suggestedTargets.includes(area.value);
              
              return (
                <div
                  key={area.value}
                  onClick={() => !autoBindTargets && toggleTargetArea(area.value)}
                  className={`p-4 rounded-lg border-2 transition-all text-center ${
                    autoBindTargets 
                      ? isSuggested
                        ? 'border-purple-500 bg-purple-500/20 cursor-not-allowed'
                        : 'border-slate-700 bg-slate-800/30 cursor-not-allowed opacity-50'
                      : isSelected
                        ? 'border-pink-500 bg-pink-500/20 cursor-pointer hover:bg-pink-500/30'
                        : 'border-slate-700 bg-slate-800/50 hover:border-slate-600 cursor-pointer'
                  }`}
                >
                  <div className="text-3xl mb-2">{area.emoji}</div>
                  <div className="text-sm font-semibold text-white">{area.label}</div>
                  {autoBindTargets && isSuggested && (
                    <Badge className="mt-2 bg-purple-500/30 text-purple-300 text-xs">Auto</Badge>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Weekly Frequency */}
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Calendar className="w-5 h-5 text-purple-400" />
            Weekly Frequency
          </CardTitle>
          <p className="text-sm text-slate-400 mt-1">
            How many workout days per week?
          </p>
        </CardHeader>
        <CardContent>
          <Label className="mb-3 block text-white">Sessions per week</Label>
          <div className="grid grid-cols-7 gap-2">
            {[1, 2, 3, 4, 5, 6, 7].map((num) => (
              <div
                key={num}
                onClick={() => handleFrequencyChange(num)}
                className={`aspect-square rounded-lg flex items-center justify-center font-bold text-xl cursor-pointer transition-all ${
                  profile?.weekly_frequency === num
                    ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white glow-effect scale-110'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white hover:scale-105'
                }`}
              >
                {num}
              </div>
            ))}
          </div>
          {profile?.weekly_frequency && (
            <div className="mt-4 text-center p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
              <p className="text-sm text-purple-300">
                ✅ Selected: <strong>{profile.weekly_frequency} workouts/week</strong> + {7 - profile.weekly_frequency} rest days
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Loading Indicator */}
      {generating && (
        <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-purple-500/30">
          <CardContent className="p-6">
            <div className="flex items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
              <span className="text-white font-medium">Regenerating your weekly plan...</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
