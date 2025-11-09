
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Sparkles, ArrowRight, Heart, Upload, X, Loader2, ArrowLeft, Check, Target } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query"; // Added import

const GOALS = [
  // BASIC
  { key: "flat_belly", label: "Flat Belly / Core Activation", blurb: "Tone and strengthen your midsection", section: "basic", difficulty: "beginner" },
  { key: "posture_backcare", label: "Better Posture / Back Care", blurb: "Relieve pain and improve alignment", section: "basic", difficulty: "beginner" },
  { key: "gentle_flex", label: "Gentle Flexibility", blurb: "Soft stretches and mobility", section: "basic", difficulty: "beginner" },
  { key: "stress_relief", label: "Stress Relief & Relaxation", blurb: "Recover and reset your nervous system", section: "basic", difficulty: "beginner" },
  { key: "energy_boost", label: "Energy & Morning Boost", blurb: "Light flows to start your day", section: "basic", difficulty: "beginner" },
  { key: "low_impact_rehab", label: "Low-Impact Recovery / Rehab", blurb: "Joint-friendly, restorative movement", section: "basic", difficulty: "beginner" },
  
  // SHAPING & TONING
  { key: "core_strength", label: "Core Strength & Tone", blurb: "Build a powerful foundation", section: "shaping", difficulty: "intermediate" },
  { key: "total_body_tone", label: "Total Body Toning", blurb: "Lean, sculpted physique", section: "shaping", difficulty: "intermediate" },
  { key: "glutes_hips", label: "Glutes & Hips Sculpt", blurb: "Lift, shape, and stabilize", section: "shaping", difficulty: "intermediate" },
  { key: "balance_stability", label: "Improve Balance & Stability", blurb: "Control and coordination", section: "shaping", difficulty: "intermediate" },
  { key: "functional_strength", label: "Functional Strength & Endurance", blurb: "Everyday power you can use", section: "shaping", difficulty: "intermediate" },
  { key: "tone_weight", label: "Tone & Weight Management", blurb: "Burn fat and refine shape", section: "shaping", difficulty: "intermediate" },
  { key: "midday_mobility", label: "Midday Reset / Mobility", blurb: "Quick mobility to feel great", section: "shaping", difficulty: "intermediate" },
  
  // ADVANCED
  { key: "adv_core_def", label: "Advanced Core Definition", blurb: "High skill core sequences", section: "advanced", difficulty: "advanced" },
  { key: "power_conditioning", label: "Power & Strength Conditioning", blurb: "Intense, athletic flow", section: "advanced", difficulty: "advanced" },
  { key: "posture_spine_flow", label: "Posture Perfection & Spine Flow", blurb: "Strong, aligned spine", section: "advanced", difficulty: "advanced" },
  { key: "flex_mastery", label: "Flexibility Mastery", blurb: "Deep, progressive mobility", section: "advanced", difficulty: "advanced" },
  { key: "core_cardio_fusion", label: "Core + Cardio Fusion", blurb: "Sweat + strong core", section: "advanced", difficulty: "advanced" },
  { key: "balance_control", label: "Balance & Control Mastery", blurb: "Precision, flow, control", section: "advanced", difficulty: "advanced" },
  { key: "strength_transform", label: "Strength Transformation (Full Body)", blurb: "Elite total-body challenge", section: "advanced", difficulty: "advanced" }
];

const GOAL_TO_TARGETS = {
  flat_belly: ["core", "posture"],
  posture_backcare: ["posture", "back", "core"],
  gentle_flex: ["flexibility", "back", "hips_glutes"],
  stress_relief: ["flexibility", "back"],
  energy_boost: ["core", "flexibility"],
  low_impact_rehab: ["flexibility", "back", "hips_glutes"],
  core_strength: ["core", "back", "arms"],
  total_body_tone: ["core", "legs", "arms"],
  glutes_hips: ["hips_glutes", "legs", "core"],
  balance_stability: ["core", "legs", "posture"],
  functional_strength: ["core", "legs", "arms"],
  tone_weight: ["core", "legs", "flexibility"],
  midday_mobility: ["flexibility", "hips_glutes", "back"],
  adv_core_def: ["core", "back"],
  power_conditioning: ["core", "legs", "arms"],
  posture_spine_flow: ["posture", "back", "core"],
  flex_mastery: ["flexibility", "back", "hips_glutes"],
  core_cardio_fusion: ["core", "legs"],
  balance_control: ["core", "posture", "legs"],
  strength_transform: ["core", "legs", "arms"]
};

export default function Onboarding() {
  const navigate = useNavigate();
  const queryClient = useQueryClient(); // Initialized queryClient
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [uploadingFront, setUploadingFront] = useState(false);
  const [uploadingSide, setUploadingSide] = useState(false);
  const [formData, setFormData] = useState({
    height_cm: "",
    initial_weight_kg: "",
    initial_waist_cm: "",
    initial_hips_cm: "",
    initial_belly_cm: "",
    initial_chest_cm: "",
    initial_thigh_cm: "",
    initial_body_fat_percent: "",
    initial_photo_front_url: "",
    initial_photo_side_url: "",
    experience_level: "beginner",
    injuries: "",
    equipment: [],
    target_areas: [],
    weekly_frequency: 3,
    primary_goal: null,
    units: "metric",
    onboarding_completed: true,
    current_streak: 0,
    longest_streak: 0
  });

  const handleChange = (field, value) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      
      if (field === 'primary_goal' && value) {
        updated.target_areas = GOAL_TO_TARGETS[value] || [];
        const selectedGoal = GOALS.find(g => g.key === value);
        if (selectedGoal) {
          updated.experience_level = selectedGoal.difficulty;
        }
      }
      
      return updated;
    });
  };

  const toggleArrayItem = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter(item => item !== value)
        : [...prev[field], value]
    }));
  };

  const handlePhotoUpload = async (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === 'front') setUploadingFront(true);
    else setUploadingSide(true);
    
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      handleChange(type === 'front' ? "initial_photo_front_url" : "initial_photo_side_url", file_url);
    } catch (error) {
      console.error("Error uploading photo:", error);
    }
    
    if (type === 'front') setUploadingFront(false);
    else setUploadingSide(false);
  };

  const generateInitialPlan = async (profile) => {
    try {
      console.log('🎯 === GENERATING INITIAL PLAN (ONBOARDING) ===');
      setLoadingMessage('Creating your personalized weekly plan...');
      
      const frequency = profile.weekly_frequency;
      const userGoal = profile.primary_goal;
      
      if (!frequency || frequency < 1 || frequency > 7) {
        console.error('❌ Invalid frequency:', frequency);
        throw new Error('Invalid weekly frequency');
      }
      
      if (!userGoal) {
        console.error('❌ No primary goal set');
        throw new Error('Primary goal is required');
      }

      console.log('📥 Fetching sessions...');
      const sessions = await base44.entities.Session.list();
      console.log('✅ Fetching all sessions...');
      
      const userLevel = profile.experience_level || 'beginner';
      const isPremium = profile.is_premium || false; // Assuming profile might have is_premium
      const userTargets = profile.target_areas || [];
      
      // ✅ SMART GOAL-SCOPED FILTERING with fallback
      // Try 1: Match program_series
      let goalSessions = sessions.filter(s => {
        if (!s.steps || s.steps.length === 0) return false;
        if (s.archived) return false;
        if (!isPremium && s.is_premium) return false; // Filter out premium for non-premium users
        return s.program_series === userGoal;
      });
      
      console.log('🎯 Program-series match for', userGoal, ':', goalSessions.length);
      
      // Try 2: If not enough program_series matches, use focus_areas + primary_goals
      if (goalSessions.length < frequency) {
        console.log('⚠️ Not enough program_series matches, falling back to focus/goal matching...');
        goalSessions = sessions.filter(s => {
          if (!s.steps || s.steps.length === 0) return false;
          if (s.archived) return false;
          if (!isPremium && s.is_premium) return false;
          
          // Match by focus areas or primary goals
          const focusMatch = s.focus_areas?.some(f => userTargets.includes(f));
          const goalMatch = s.primary_goals?.includes(userGoal);
          
          return focusMatch || goalMatch;
        });
        console.log('🎯 Focus/goal match:', goalSessions.length);
      }
      
      // Try 3: If still not enough, use level-appropriate sessions
      if (goalSessions.length < frequency) {
        console.log('⚠️ Still not enough, using level-appropriate sessions...');
        goalSessions = sessions.filter(s => {
          if (!s.steps || s.steps.length === 0) return false;
          if (s.archived) return false;
          if (!isPremium && s.is_premium) return false;
          
          // Level matching
          if (userLevel === 'beginner' && s.level !== 'beginner') return false;
          if (userLevel === 'intermediate' && s.level === 'advanced') return false; // Intermediate can do beginner/intermediate
          
          return s.duration_minutes >= 8; // Ensure it's a reasonable session
        });
        console.log('🎯 Level-appropriate sessions:', goalSessions.length);
      }
      
      // Try 4: Last resort - any available sessions (that are not premium for non-premium users)
      if (goalSessions.length < frequency) {
        console.log('⚠️ Using any available sessions as last resort...');
        goalSessions = sessions.filter(s => {
          if (!s.steps || s.steps.length === 0) return false;
          if (s.archived) return false;
          if (!isPremium && s.is_premium) return false;
          return true;
        });
        console.log('🎯 Any sessions:', goalSessions.length);
      }
      
      if (goalSessions.length === 0) {
        console.error('❌ No sessions found at all!');
        throw new Error('No workout sessions available. Please contact support.');
      }
      
      // Sort by series_index (if available) or title for consistent assignment
      const sortedSessions = [...goalSessions].sort((a, b) => {
        if (a.series_index && b.series_index) return a.series_index - b.series_index;
        return (a.title || '').localeCompare(b.title || ''); // Fallback to title sort
      });
      
      console.log('📋 Using sessions:', sortedSessions.slice(0, Math.min(frequency, sortedSessions.length)).map(s => `${s.series_index || '?'}. ${s.title}`));

      const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      const processedPlan = {};
      
      // Distribution logic
      let workoutDayIndices = [];
      if (frequency === 1) workoutDayIndices = [0];
      else if (frequency === 2) workoutDayIndices = [0, 3];
      else if (frequency === 3) workoutDayIndices = [0, 2, 5];
      else if (frequency === 4) workoutDayIndices = [0, 2, 4, 6];
      else if (frequency === 5) workoutDayIndices = [0, 1, 3, 4, 6];
      else if (frequency === 6) workoutDayIndices = [0, 1, 2, 4, 5, 6];
      else if (frequency === 7) workoutDayIndices = [0, 1, 2, 3, 4, 5, 6];

      // Assign sessions in order
      let workoutIndex = 0;
      for (let i = 0; i < 7; i++) {
        const day = daysOfWeek[i];
        if (workoutDayIndices.includes(i)) {
          const session = sortedSessions[workoutIndex % sortedSessions.length];
          processedPlan[day] = session?.id;
          console.log(`  ✅ ${day}: ${session?.title}`);
          workoutIndex++;
        } else {
          processedPlan[day] = 'rest';
          console.log(`  💤 ${day}: REST`);
        }
      }

      // Validate
      const actualWorkouts = Object.values(processedPlan).filter(v => v !== 'rest').length;
      if (actualWorkouts !== frequency) {
        console.error('❌ Frequency mismatch! Expected:', frequency, 'Got:', actualWorkouts);
        throw new Error('Plan generation failed - frequency mismatch');
      }

      console.log('✅ Plan validated:', actualWorkouts, 'workouts,', 7 - actualWorkouts, 'rest days');

      // Get Monday of current week
      const now = new Date();
      const dayOfWeek = now.getDay();
      const monday = new Date(now);
      monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      monday.setHours(0, 0, 0, 0);
      const weekStartDate = monday.toISOString().split('T')[0];

      console.log('💾 Persisting plan to database...');
      
      // Delete existing plans
      const existingPlans = await base44.entities.WeeklyPlan.list('-week_start_date', 100);
      if (existingPlans.length > 0) {
        console.log('🗑️ Deleting', existingPlans.length, 'existing plans...');
        for (const plan of existingPlans) {
          await base44.entities.WeeklyPlan.delete(plan.id);
        }
      }

      // Create new plan
      const newPlan = await base44.entities.WeeklyPlan.create({
        week_start_date: weekStartDate,
        frequency: frequency,
        plan: processedPlan,
        generated_by_ai: true,
        reasoning: `${frequency} workouts for ${userGoal} goal + ${7 - frequency} rest days`
      });

      console.log('✅ Plan saved:', newPlan.id);
      console.log('🎯 === PLAN GENERATION COMPLETE ===');

      return newPlan;
    } catch (error) {
      console.error('❌ Error generating plan:', error);
      throw error;
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    setLoadingMessage('Saving your profile...');
    
    try {
      console.log('🎯 === ONBOARDING SUBMIT START ===');
      
      // Step 1: Save profile
      await base44.auth.updateMe(formData);
      console.log('✅ Profile saved');
      
      // Step 2: Verify profile saved
      setLoadingMessage('Verifying your settings...');
      await new Promise(resolve => setTimeout(resolve, 300));
      const savedProfile = await base44.auth.me();
      console.log('✅ Profile verified. Frequency:', savedProfile.weekly_frequency);
      
      if (!savedProfile.weekly_frequency) {
        throw new Error('Profile frequency not saved correctly. Please try again.');
      }
      
      // Step 3: Generate plan (HARD BLOCK - DO NOT PROCEED WITHOUT IT)
      console.log('🔒 BLOCKING: Generating plan...');
      const plan = await generateInitialPlan(savedProfile);
      
      if (!plan || !plan.id) {
        throw new Error('Plan generation failed - no plan returned.');
      }
      
      console.log('✅ Plan confirmed persisted:', plan.id);
      
      // Step 4: Invalidate React Query cache to force refetch
      setLoadingMessage('Preparing your dashboard...');
      console.log('🗑️ Invalidating React Query caches for weeklyPlans and profile...');
      await queryClient.invalidateQueries(['weeklyPlans']);
      await queryClient.invalidateQueries(['profile']);
      
      // Step 5: Wait for cache to clear and refetch
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Step 6: Verify plan is fetchable before navigation
      console.log('🔍 Verifying plan is fetchable...');
      const verifyPlans = await base44.entities.WeeklyPlan.list('-week_start_date', 1);
      if (verifyPlans.length === 0 || verifyPlans[0].id !== plan.id) {
        throw new Error('Plan not fetchable after creation or ID mismatch!');
      }
      console.log('✅ Plan verified fetchable:', verifyPlans[0].id);
      
      console.log('🎯 === ONBOARDING COMPLETE - SAFE TO NAVIGATE ===');
      
      // NOW it's safe to navigate
      navigate(createPageUrl("Today"));
    } catch (error) {
      console.error("❌ Error during onboarding:", error);
      setLoadingMessage('');
      alert(`There was an error setting up your plan: ${error.message || 'Unknown error'}. Please try again.`);
      setLoading(false);
    }
  };

  const equipmentOptions = [
    { value: "mat", label: "Yoga Mat", emoji: "🧘" },
    { value: "ring", label: "Pilates Ring", emoji: "⭕" },
    { value: "bands", label: "Resistance Bands", emoji: "🎗️" },
    { value: "ball", label: "Exercise Ball", emoji: "⚽" },
    { value: "blocks", label: "Yoga Blocks", emoji: "🧱" }
  ];

  const targetAreas = [
    { value: "core", label: "Core", emoji: "💪" },
    { value: "posture", label: "Posture", emoji: "🧍" },
    { value: "hips_glutes", label: "Hips & Glutes", emoji: "🍑" },
    { value: "flexibility", label: "Flexibility", emoji: "🤸" },
    { value: "back", label: "Back", emoji: "🦴" },
    { value: "arms", label: "Arms", emoji: "💪" },
    { value: "legs", label: "Legs", emoji: "🦵" }
  ];

  const canProceedFromStep3 = formData.primary_goal !== null;
  const basicGoals = GOALS.filter(g => g.section === "basic");
  const shapingGoals = GOALS.filter(g => g.section === "shaping");
  const advancedGoals = GOALS.filter(g => g.section === "advanced");
  const suggestedTargets = formData.primary_goal ? GOAL_TO_TARGETS[formData.primary_goal] || [] : [];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center glow-effect mx-auto mb-6 animate-pulse">
            <Sparkles className="w-8 h-8" />
          </div>
          <Loader2 className="w-12 h-12 animate-spin text-purple-400 mx-auto mb-4" />
          <p className="text-white font-semibold mb-2">{loadingMessage}</p>
          <p className="text-slate-400 text-sm">This will only take a moment...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950 flex items-center justify-center p-4" style={{ paddingBottom: '120px' }}>
      <Card className="w-full max-w-2xl bg-slate-900/50 backdrop-blur-xl border-slate-800 text-white">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center glow-effect">
              <Sparkles className="w-8 h-8" />
            </div>
          </div>
          <CardTitle className="text-3xl gradient-text">Welcome to Your AI Pilates Coach</CardTitle>
          <CardDescription className="text-slate-400 mt-2">
            Let's personalize your journey to a stronger, healthier you
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="flex gap-2 mb-6">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`h-2 flex-1 rounded-full transition-all duration-300 ${
                  s <= step ? 'bg-gradient-to-r from-purple-500 to-pink-500' : 'bg-slate-800'
                }`}
              />
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <div className="text-center mb-4">
                <div className="text-sm text-slate-400">Step 1 of 4</div>
                <h3 className="text-xl font-semibold mt-1">📏 Your Starting Point</h3>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Height (cm)</Label>
                  <Input
                    type="number"
                    value={formData.height_cm}
                    onChange={(e) => handleChange("height_cm", parseFloat(e.target.value))}
                    className="bg-slate-800 border-slate-700 text-white"
                    placeholder="170"
                  />
                </div>
                <div>
                  <Label>Weight (kg)</Label>
                  <Input
                    type="number"
                    value={formData.initial_weight_kg}
                    onChange={(e) => handleChange("initial_weight_kg", parseFloat(e.target.value))}
                    className="bg-slate-800 border-slate-700 text-white"
                    placeholder="70"
                  />
                </div>
                <div>
                  <Label>Waist (cm)</Label>
                  <Input
                    type="number"
                    value={formData.initial_waist_cm}
                    onChange={(e) => handleChange("initial_waist_cm", parseFloat(e.target.value))}
                    className="bg-slate-800 border-slate-700 text-white"
                    placeholder="80"
                  />
                </div>
                <div>
                  <Label>Belly (cm)</Label>
                  <Input
                    type="number"
                    value={formData.initial_belly_cm}
                    onChange={(e) => handleChange("initial_belly_cm", parseFloat(e.target.value))}
                    className="bg-slate-800 border-slate-700 text-white"
                    placeholder="85"
                  />
                </div>
                <div>
                  <Label>Hips (cm)</Label>
                  <Input
                    type="number"
                    value={formData.initial_hips_cm}
                    onChange={(e) => handleChange("initial_hips_cm", parseFloat(e.target.value))}
                    className="bg-slate-800 border-slate-700 text-white"
                    placeholder="95"
                  />
                </div>
                <div>
                  <Label>Chest (cm)</Label>
                  <Input
                    type="number"
                    value={formData.initial_chest_cm}
                    onChange={(e) => handleChange("initial_chest_cm", parseFloat(e.target.value))}
                    className="bg-slate-800 border-slate-700 text-white"
                    placeholder="90"
                  />
                </div>
                <div>
                  <Label>Thigh (cm)</Label>
                  <Input
                    type="number"
                    value={formData.initial_thigh_cm}
                    onChange={(e) => handleChange("initial_thigh_cm", parseFloat(e.target.value))}
                    className="bg-slate-800 border-slate-700 text-white"
                    placeholder="55"
                  />
                </div>
                <div>
                  <Label>Body Fat % (optional)</Label>
                  <Input
                    type="number"
                    value={formData.initial_body_fat_percent}
                    onChange={(e) => handleChange("initial_body_fat_percent", parseFloat(e.target.value))}
                    className="bg-slate-800 border-slate-700 text-white"
                    placeholder="25"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="text-center mb-4">
                <div className="text-sm text-slate-400">Step 2 of 4</div>
                <h3 className="text-xl font-semibold mt-1">📸 Before Photos</h3>
                <p className="text-slate-400 text-sm mt-2">Take your starting photos to track your transformation</p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="mb-2 block">Front Photo</Label>
                  {formData.initial_photo_front_url ? (
                    <div className="relative">
                      <img src={formData.initial_photo_front_url} alt="Front" className="w-full h-64 object-cover rounded-lg" />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2"
                        onClick={() => handleChange("initial_photo_front_url", "")}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-slate-700 rounded-lg cursor-pointer hover:border-purple-500 transition-colors bg-slate-800/50">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePhotoUpload(e, 'front')}
                        className="hidden"
                      />
                      {uploadingFront ? (
                        <Loader2 className="w-12 h-12 text-purple-400 animate-spin" />
                      ) : (
                        <>
                          <Upload className="w-12 h-12 text-slate-400 mb-3" />
                          <span className="text-sm text-slate-400">Upload Front Photo</span>
                        </>
                      )}
                    </label>
                  )}
                </div>

                <div>
                  <Label className="mb-2 block">Side Photo</Label>
                  {formData.initial_photo_side_url ? (
                    <div className="relative">
                      <img src={formData.initial_photo_side_url} alt="Side" className="w-full h-64 object-cover rounded-lg" />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2"
                        onClick={() => handleChange("initial_photo_side_url", "")}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-slate-700 rounded-lg cursor-pointer hover:border-pink-500 transition-colors bg-slate-800/50">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePhotoUpload(e, 'side')}
                        className="hidden"
                      />
                      {uploadingSide ? (
                        <Loader2 className="w-12 h-12 text-pink-400 animate-spin" />
                      ) : (
                        <>
                          <Upload className="w-12 h-12 text-slate-400 mb-3" />
                          <span className="text-sm text-slate-400">Upload Side Photo</span>
                        </>
                      )}
                    </label>
                  )}
                </div>
              </div>

              <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4 text-sm text-slate-400">
                💡 <strong>Tip:</strong> Wear fitted clothing and maintain consistent lighting for best comparison results
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 max-h-[600px] overflow-y-auto pr-2">
              <div className="text-center mb-4">
                <div className="text-sm text-slate-400">Step 3 of 4</div>
                <h3 className="text-xl font-semibold mt-1">🎯 Personalize Your Training</h3>
                <p className="text-slate-400 text-sm mt-2">Choose your goal — we'll adjust intensity automatically</p>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                  <Target className="w-5 h-5 text-purple-400" />
                  Your Primary Goal
                </h3>
                <p className="text-sm text-slate-400 mb-4">Choose your main fitness objective</p>

                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Basic</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {basicGoals.map((goal) => (
                        <div
                          key={goal.key}
                          onClick={() => handleChange("primary_goal", goal.key)}
                          className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                            formData.primary_goal === goal.key
                              ? 'border-purple-500 bg-purple-500/20 shadow-lg shadow-purple-500/20'
                              : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
                          }`}
                        >
                          <div className="font-semibold text-sm text-white mb-1">{goal.label}</div>
                          <div className="text-xs text-slate-400 line-clamp-1">{goal.blurb}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Shaping & Toning</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {shapingGoals.map((goal) => (
                        <div
                          key={goal.key}
                          onClick={() => handleChange("primary_goal", goal.key)}
                          className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                            formData.primary_goal === goal.key
                              ? 'border-purple-500 bg-purple-500/20 shadow-lg shadow-purple-500/20'
                              : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
                          }`}
                        >
                          <div className="font-semibold text-sm text-white mb-1">{goal.label}</div>
                          <div className="text-xs text-slate-400 line-clamp-1">{goal.blurb}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Advanced</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {advancedGoals.map((goal) => (
                        <div
                          key={goal.key}
                          onClick={() => handleChange("primary_goal", goal.key)}
                          className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                            formData.primary_goal === goal.key
                              ? 'border-purple-500 bg-purple-500/20 shadow-lg shadow-purple-500/20'
                              : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
                          }`}
                        >
                          <div className="font-semibold text-sm text-white mb-1">{goal.label}</div>
                          <div className="text-xs text-slate-400 line-clamp-1">{goal.blurb}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {formData.primary_goal && suggestedTargets.length > 0 && (
                <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium mb-2 text-purple-300">
                        Auto-selected for your goal:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {targetAreas
                            .filter(area => suggestedTargets.includes(area.value))
                            .map(area => (
                            <div key={area.value} className="flex items-center gap-1 bg-slate-800/50 rounded-full px-3 py-1">
                              <span className="text-lg">{area.emoji}</span>
                              <span className="text-xs text-white">{area.label}</span>
                            </div>
                          ))}
                      </div>
                      <p className="text-xs text-slate-400 mt-2">
                        ✨ Intensity adjusts automatically based on your progress
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <Label>Any injuries or limitations?</Label>
                <Textarea
                  value={formData.injuries}
                  onChange={(e) => handleChange("injuries", e.target.value)}
                  className="bg-slate-800 border-slate-700 text-white mt-2"
                  placeholder="E.g., lower back pain, knee issues..."
                  rows={3}
                />
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">🏋️ Available Equipment</h3>
                <p className="text-sm text-slate-400 mb-3">Select all that you have</p>
                <div className="grid grid-cols-2 gap-3">
                  {equipmentOptions.map((item) => {
                    const isSelected = formData.equipment.includes(item.value);
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => toggleArrayItem("equipment", item.value)}
                        className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-gradient-to-br from-purple-600/30 to-pink-600/30 border-purple-500 shadow-lg shadow-purple-500/20'
                            : 'bg-slate-800/50 border-slate-700 hover:border-slate-600 hover:bg-slate-800/70'
                        }`}
                      >
                        <div className={`text-2xl mb-2 ${isSelected ? 'scale-110 filter brightness-125' : ''} transition-all duration-200`}>
                          {item.emoji}
                        </div>
                        <div className={`text-sm font-medium ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                          {item.label}
                        </div>
                        {isSelected && (
                          <div className="absolute top-2 right-2 w-6 h-6 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center shadow-lg animate-in zoom-in duration-200">
                            <Check className="w-4 h-4 text-white" strokeWidth={3} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {!canProceedFromStep3 && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
                  <p className="text-sm text-amber-400 flex items-center gap-2">
                    <span>⚠️</span>
                    <span>Please select your primary goal to continue</span>
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div className="text-center py-8">
                <div className="text-sm text-slate-400">Step 4 of 4</div>
                <Heart className="w-16 h-16 mx-auto mb-4 text-pink-500 mt-4" />
                <h3 className="text-2xl font-semibold mb-2">Almost There!</h3>
                <p className="text-slate-400">Let's set up your weekly routine</p>
              </div>

              <div>
                <Label className="text-lg">How many days per week?</Label>
                <div className="grid grid-cols-7 gap-2 mt-3">
                  {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                    <div
                      key={num}
                      onClick={() => handleChange("weekly_frequency", num)}
                      className={`aspect-square rounded-lg flex items-center justify-center font-bold text-lg cursor-pointer transition-all ${
                        formData.weekly_frequency === num
                          ? 'bg-gradient-to-br from-purple-500 to-pink-500 glow-effect'
                          : 'bg-slate-800 hover:bg-slate-700'
                      }`}
                    >
                      {num}
                    </div>
                  ))}
                </div>
                <div className="mt-4 text-center p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                  <p className="text-sm text-purple-300">
                    ✅ Selected: <strong>{formData.weekly_frequency} workouts/week</strong> + {7 - formData.weekly_frequency} rest days
                  </p>
                </div>
              </div>

              <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-lg p-6 text-center">
                <Sparkles className="w-8 h-8 mx-auto mb-3 text-purple-400" />
                <p className="text-sm font-medium">
                  Your AI coach will create a personalized weekly plan based on your profile!
                </p>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            {step > 1 && (
              <Button
                variant="outline"
                onClick={() => setStep(step - 1)}
                disabled={loading}
                className="flex items-center gap-2 border-slate-700 text-white hover:bg-slate-800 hover:scale-105 transition-all"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={2} />
                Back
              </Button>
            )}
            {step < 4 ? (
              <Button
                onClick={() => setStep(step + 1)}
                disabled={(step === 3 && !canProceedFromStep3) || loading}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-lg py-6"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Setting up...
                  </>
                ) : (
                  <>
                    Start My Journey <Sparkles className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
