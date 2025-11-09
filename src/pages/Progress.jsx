import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Award, Activity, Sparkles, TrendingUp, TrendingDown, Target, CheckCircle, Lightbulb, Calendar, Flame } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import MeasurementForm from "../components/progress/MeasurementForm";
import PhotoGallery from "../components/progress/PhotoGallery";
import MetricChart from "../components/progress/MetricChart";
import BMISummary from "../components/progress/BMISummary";
import BeforeAfter from "../components/progress/BeforeAfter";
import { format, startOfWeek, subDays, parseISO, startOfDay, endOfDay, differenceInDays } from "date-fns";

export default function Progress() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [progressInsight, setProgressInsight] = useState("");
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [timeRange, setTimeRange] = useState("30");

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => base44.auth.me(),
    initialData: null,
  });

  const { data: measurements = [] } = useQuery({
    queryKey: ['measurements'],
    queryFn: async () => {
      const data = await base44.entities.Measurement.list('-date');
      return data;
    },
    initialData: [],
  });

  const { data: workouts = [] } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => base44.entities.Workout.list('-date'),
    initialData: [],
  });

  const { data: weeklyPlans = [] } = useQuery({
    queryKey: ['weeklyPlans'],
    queryFn: () => base44.entities.WeeklyPlan.list('-week_start_date'),
    initialData: [],
  });

  const createMeasurementMutation = useMutation({
    mutationFn: async (data) => {
      let bmi = data.bmi;
      if (data.weight_kg && profile?.height_cm) {
        const heightM = profile.height_cm / 100;
        bmi = data.weight_kg / (heightM * heightM);
      }

      return base44.entities.Measurement.create({
        ...data,
        bmi: bmi ? parseFloat(bmi.toFixed(1)) : null
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['measurements']);
      setShowForm(false);
      generateProgressInsight();
    },
  });

  // ✅ FILTER MEASUREMENTS BY TIME RANGE
  const getFilteredMeasurements = () => {
    if (timeRange === "all") return measurements;
    
    const days = parseInt(timeRange);
    const cutoffDate = subDays(new Date(), days);
    
    return measurements.filter(m => {
      const measurementDate = parseISO(m.date);
      return measurementDate >= cutoffDate;
    });
  };

  // ✅ FILTER WORKOUTS BY TIME RANGE
  const getFilteredWorkouts = () => {
    if (timeRange === "all") return workouts.filter(w => w.completed);
    
    const days = parseInt(timeRange);
    const cutoffDate = subDays(new Date(), days);
    
    return workouts.filter(w => {
      if (!w.completed) return false;
      const workoutDate = parseISO(w.date);
      return workoutDate >= cutoffDate;
    });
  };

  // ✅ CALCULATE PLANNED SESSIONS IN RANGE
  const getPlannedSessionsInRange = () => {
    if (timeRange === "all") {
      // For "all time", use profile frequency × number of weeks since first workout
      const firstWorkout = workouts[workouts.length - 1];
      if (!firstWorkout) return 0;
      
      const daysSinceFirst = differenceInDays(new Date(), parseISO(firstWorkout.date));
      const weeksSinceFirst = Math.ceil(daysSinceFirst / 7);
      return weeksSinceFirst * (profile?.weekly_frequency || 3);
    }
    
    const days = parseInt(timeRange);
    const weeks = Math.ceil(days / 7);
    return weeks * (profile?.weekly_frequency || 3);
  };

  // ✅ ACTIVITY METRICS
  const getActivityMetrics = () => {
    const filteredWorkouts = getFilteredWorkouts();
    const sessionsCompleted = filteredWorkouts.length;
    const sessionsPlanned = getPlannedSessionsInRange();
    const consistencyPct = sessionsPlanned > 0 
      ? Math.round((sessionsCompleted / sessionsPlanned) * 100)
      : 0;

    return {
      sessionsCompleted,
      sessionsPlanned,
      consistencyPct
    };
  };

  // ✅ TREND SUMMARY
  const getTrendSummary = () => {
    const filtered = getFilteredMeasurements();
    const all = measurements;
    
    if (filtered.length === 0) return null;

    const latest = filtered[0];
    const earliest = all[all.length - 1];

    const weightDelta = (latest.weight_kg && earliest.weight_kg) 
      ? latest.weight_kg - earliest.weight_kg 
      : null;
    const waistDelta = (latest.waist_cm && earliest.waist_cm)
      ? latest.waist_cm - earliest.waist_cm
      : null;
    const bellyDelta = (latest.belly_cm && earliest.belly_cm)
      ? latest.belly_cm - earliest.belly_cm
      : null;

    // Build headline
    let headline = "";
    const parts = [];
    
    if (weightDelta !== null) {
      const sign = weightDelta < 0 ? "↓" : weightDelta > 0 ? "↑" : "";
      parts.push(`Weight ${sign}${Math.abs(weightDelta).toFixed(1)} kg`);
    }
    if (waistDelta !== null) {
      const sign = waistDelta < 0 ? "↓" : waistDelta > 0 ? "↑" : "";
      parts.push(`Waist ${sign}${Math.abs(waistDelta).toFixed(1)} cm`);
    }
    if (bellyDelta !== null) {
      const sign = bellyDelta < 0 ? "↓" : bellyDelta > 0 ? "↑" : "";
      parts.push(`Belly ${sign}${Math.abs(bellyDelta).toFixed(1)} cm`);
    }

    if (parts.length > 0) {
      const rangeLabel = timeRange === "all" ? "overall" : `${timeRange} days`;
      headline = parts.join(", ") + ` (${rangeLabel})`;
    }

    return {
      weightDelta,
      waistDelta,
      bellyDelta,
      headline
    };
  };

  // ✅ AI INSIGHT (Rules-based)
  const getAIInsight = () => {
    const { consistencyPct, sessionsCompleted } = getActivityMetrics();
    const trend = getTrendSummary();
    
    if (!trend) return null;

    const { weightDelta, waistDelta, bellyDelta } = trend;
    
    const improving = (x) => x !== null && x < -0.5;
    const staticish = (x) => x !== null && Math.abs(x) < 0.3;

    // Rule 1: Core progress outpacing weight loss
    if (improving(waistDelta) && staticish(weightDelta)) {
      return {
        title: "🎯 Core progress is outpacing weight loss",
        message: "Your waist and belly are shrinking faster than weight — this is body recomposition! Your core is getting stronger while maintaining muscle mass. Keep up 5–6 sessions per week and include 2 strength + posture days.",
        color: "from-green-500/20 to-emerald-500/20",
        borderColor: "border-green-500/30"
      };
    }

    // Rule 2: Low consistency
    if (consistencyPct < 60) {
      return {
        title: "💪 Build weekly consistency",
        message: `You completed ${consistencyPct}% of planned sessions. Aim for ≥80% next week by pre-scheduling 20-minute sessions. Even short workouts add up! Set reminders and pick a consistent time each day.`,
        color: "from-amber-500/20 to-yellow-500/20",
        borderColor: "border-amber-500/30"
      };
    }

    // Rule 3: Excellent overall reduction
    if (improving(weightDelta) && improving(waistDelta)) {
      return {
        title: "🔥 Excellent overall reduction",
        message: "Weight and waist are trending down together — you're on fire! Your current mix of core + flexibility is working perfectly. Maintain this routine and consider adding one advanced session per week for extra challenge.",
        color: "from-purple-500/20 to-pink-500/20",
        borderColor: "border-purple-500/30"
      };
    }

    // Rule 4: High consistency but static progress
    if (consistencyPct >= 80 && staticish(weightDelta) && staticish(waistDelta)) {
      return {
        title: "⚡ Strong consistency — expect breakthrough soon",
        message: `You've completed ${consistencyPct}% of sessions! Body composition changes often lag behind effort. Keep going for 2 more weeks at this consistency and you'll see visible results. Consider adding 1–2 higher-intensity sessions.`,
        color: "from-blue-500/20 to-cyan-500/20",
        borderColor: "border-blue-500/30"
      };
    }

    // Default: Tweak for faster results
    return {
      title: "🎨 Tweak your plan for faster results",
      message: "Add one extra core day and one flexibility day this week. Focus on form quality over speed. Re-measure after 7 days to track impact. Small adjustments can unlock big progress!",
      color: "from-indigo-500/20 to-purple-500/20",
      borderColor: "border-indigo-500/30"
    };
  };

  // ✅ CALCULATE METRICS FOR SELECTED RANGE
  const getMetricsForRange = () => {
    const filtered = getFilteredMeasurements();
    const all = measurements;
    
    const metrics = {
      weight_kg: { label: "Weight", unit: "kg", color: "#a855f7" },
      belly_cm: { label: "Belly", unit: "cm", color: "#f97316" },
      waist_cm: { label: "Waist", unit: "cm", color: "#ec4899" },
      hips_cm: { label: "Hips", unit: "cm", color: "#f59e0b" }
    };
    
    const result = {};
    
    Object.entries(metrics).forEach(([key, meta]) => {
      const allValues = all.filter(m => m[key] != null);
      const rangeValues = filtered.filter(m => m[key] != null);
      
      const latest = rangeValues[0]?.[key];
      const earliest = allValues[allValues.length - 1]?.[key];
      const weekAgo = rangeValues.find(m => {
        const daysAgo = Math.floor((new Date().getTime() - parseISO(m.date).getTime()) / (1000 * 60 * 60 * 24));
        return daysAgo >= 7 && daysAgo <= 14;
      })?.[key];
      
      result[key] = {
        ...meta,
        latest,
        changeSinceStart: latest && earliest ? latest - earliest : null,
        changeVsLastWeek: latest && weekAgo ? latest - weekAgo : null,
        count: rangeValues.length
      };
    });
    
    return result;
  };

  const rangeMetrics = getMetricsForRange();
  const filteredMeasurements = getFilteredMeasurements();
  const activityMetrics = getActivityMetrics();
  const trendSummary = getTrendSummary();
  const aiInsight = getAIInsight();

  const generateProgressInsight = async () => {
    if (loadingInsight) return;
    if (filteredMeasurements.length < 2) return;

    try {
      setLoadingInsight(true);
      const latestMeasurement = filteredMeasurements[0];
      const previousMeasurement = filteredMeasurements[1];

      const changes = [];
      if (latestMeasurement.weight_kg && previousMeasurement.weight_kg) {
        const diff = latestMeasurement.weight_kg - previousMeasurement.weight_kg;
        changes.push(`weight ${diff < 0 ? 'decreased' : 'increased'} by ${Math.abs(diff).toFixed(1)}kg`);
      }
      if (latestMeasurement.waist_cm && previousMeasurement.waist_cm) {
        const diff = latestMeasurement.waist_cm - previousMeasurement.waist_cm;
        changes.push(`waist ${diff < 0 ? 'decreased' : 'increased'} by ${Math.abs(diff).toFixed(1)}cm`);
      }

      if (changes.length > 0) {
        const prompt = `Based on this Pilates progress: ${changes.join(', ')} over the past week. Give one motivational sentence and one actionable tip for next week.`;
        
        const response = await base44.integrations.Core.InvokeLLM({
          prompt: prompt,
          add_context_from_internet: false
        });

        setProgressInsight(response);
      }
    } catch (error) {
      console.error('Error generating insight:', error);
    } finally {
      setLoadingInsight(false);
    }
  };

  useEffect(() => {
    if (filteredMeasurements.length >= 2 && !progressInsight) {
      generateProgressInsight();
    }
  }, [filteredMeasurements.length]);

  const badges = [
    { emoji: "🔥", label: "7 Day Streak", earned: (profile?.current_streak || 0) >= 7 },
    { emoji: "💪", label: "30 Day Warrior", earned: (profile?.current_streak || 0) >= 30 },
    { emoji: "⭐", label: "10 Workouts", earned: workouts.length >= 10 },
    { emoji: "🎯", label: "Goal Setter", earned: profile?.primary_goal != null },
    { emoji: "📸", label: "Progress Tracker", earned: measurements.some(m => m.photo_front_url || m.photo_side_url) },
  ];

  const thisWeekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const thisWeekWorkouts = workouts.filter(w => {
    const workoutDate = parseISO(w.date);
    return workoutDate >= thisWeekStart && w.completed;
  });

  const metrics = [
    { key: "weight_kg", label: "Weight", unit: "kg", color: "#a855f7", initialKey: "initial_weight_kg" },
    { key: "belly_cm", label: "Belly", unit: "cm", color: "#f97316", initialKey: "initial_belly_cm" },
    { key: "waist_cm", label: "Waist", unit: "cm", color: "#ec4899", initialKey: "initial_waist_cm" },
    { key: "hips_cm", label: "Hips", unit: "cm", color: "#f59e0b", initialKey: "initial_hips_cm" },
    { key: "chest_cm", label: "Chest", unit: "cm", color: "#3b82f6", initialKey: "initial_chest_cm" },
    { key: "thigh_cm", label: "Thigh", unit: "cm", color: "#10b981", initialKey: "initial_thigh_cm" },
    { key: "body_fat_percent", label: "Body Fat %", unit: "%", color: "#ef4444", initialKey: "initial_body_fat_percent" }
  ];

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto pb-32">
      {/* Header */}
      <div className="pt-4 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">
            <span className="gradient-text">Progress Dashboard</span>
          </h1>
          <p className="text-slate-400">Track your transformation with detailed metrics</p>
        </div>
        <Button
          onClick={() => setShowForm(true)}
          className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
        >
          <Plus className="w-4 h-4 mr-2" /> New Measurement
        </Button>
      </div>

      {showForm && (
        <MeasurementForm
          onSubmit={createMeasurementMutation.mutate}
          onCancel={() => setShowForm(false)}
          heightCm={profile?.height_cm}
        />
      )}

      {/* ✅ TIME RANGE FILTER */}
      <Card className="bg-slate-900/50 border-slate-800">
        <CardContent className="p-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="font-semibold text-white mb-1">Time Period</h3>
              <p className="text-sm text-slate-400">Select range to view progress</p>
            </div>
            <Tabs value={timeRange} onValueChange={setTimeRange}>
              <TabsList className="bg-slate-800">
                <TabsTrigger value="7">7 Days</TabsTrigger>
                <TabsTrigger value="30">30 Days</TabsTrigger>
                <TabsTrigger value="90">90 Days</TabsTrigger>
                <TabsTrigger value="all">All Time</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardContent>
      </Card>

      {/* ✅ NEW: ACTIVITY SUMMARY + TREND SUMMARY ROW */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Sessions & Consistency Card */}
        <Card className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-500/30 glow-effect">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="text-sm text-slate-400">Sessions Completed</div>
                <div className="text-3xl font-bold text-white">
                  {activityMetrics.sessionsCompleted} <span className="text-lg text-slate-400">of {activityMetrics.sessionsPlanned}</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Consistency</span>
                <Badge className={`${
                  activityMetrics.consistencyPct >= 80 ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                  activityMetrics.consistencyPct >= 60 ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                  'bg-red-500/20 text-red-400 border-red-500/30'
                }`}>
                  {activityMetrics.consistencyPct}%
                </Badge>
              </div>
              
              <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500"
                  style={{ width: `${Math.min(activityMetrics.consistencyPct, 100)}%` }}
                />
              </div>

              <p className="text-xs text-slate-400 mt-2">
                {timeRange === "all" ? "All time" : `Last ${timeRange} days`}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Trend Summary Card */}
        {trendSummary && trendSummary.headline && (
          <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/30 glow-effect">
            <CardContent className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center">
                  <TrendingDown className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm text-slate-400">Overall Trend</div>
                  <div className="text-xl font-bold text-white mt-1">
                    {trendSummary.headline}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4">
                {trendSummary.weightDelta !== null && (
                  <div className="text-center p-2 bg-slate-800/50 rounded-lg">
                    <div className={`text-lg font-bold ${trendSummary.weightDelta < 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {trendSummary.weightDelta < 0 ? '↓' : '↑'}{Math.abs(trendSummary.weightDelta).toFixed(1)}
                    </div>
                    <div className="text-xs text-slate-400">kg</div>
                  </div>
                )}
                {trendSummary.waistDelta !== null && (
                  <div className="text-center p-2 bg-slate-800/50 rounded-lg">
                    <div className={`text-lg font-bold ${trendSummary.waistDelta < 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {trendSummary.waistDelta < 0 ? '↓' : '↑'}{Math.abs(trendSummary.waistDelta).toFixed(1)}
                    </div>
                    <div className="text-xs text-slate-400">waist</div>
                  </div>
                )}
                {trendSummary.bellyDelta !== null && (
                  <div className="text-center p-2 bg-slate-800/50 rounded-lg">
                    <div className={`text-lg font-bold ${trendSummary.bellyDelta < 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {trendSummary.bellyDelta < 0 ? '↓' : '↑'}{Math.abs(trendSummary.bellyDelta).toFixed(1)}
                    </div>
                    <div className="text-xs text-slate-400">belly</div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ✅ NEW: AI INSIGHT CARD */}
      {aiInsight && (
        <Card className={`bg-gradient-to-r ${aiInsight.color} border ${aiInsight.borderColor} glow-effect`}>
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
                <Lightbulb className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-lg mb-2 text-white">{aiInsight.title}</h3>
                <p className="text-slate-200 leading-relaxed">{aiInsight.message}</p>
                
                <div className="flex gap-3 mt-4">
                  <Button
                    onClick={() => navigate(createPageUrl("Goals"))}
                    variant="outline"
                    size="sm"
                    className="border-purple-500 text-purple-300 hover:bg-purple-500/10"
                  >
                    <Target className="w-4 h-4 mr-2" />
                    View Plan
                  </Button>
                  <Button
                    onClick={() => navigate(createPageUrl("Library"))}
                    variant="outline"
                    size="sm"
                    className="border-pink-500 text-pink-300 hover:bg-pink-500/10"
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    Browse Sessions
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ✅ METRICS SUMMARY CARDS (RANGE-FILTERED) */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(rangeMetrics).map(([key, data]) => (
          <Card key={key} className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="text-sm text-slate-400 mb-2">{data.label}</div>
              <div className="text-2xl font-bold mb-1" style={{ color: data.color }}>
                {data.latest != null ? `${data.latest.toFixed(1)}${data.unit}` : '-'}
              </div>
              <div className="space-y-1">
                {data.changeSinceStart != null && (
                  <div className={`text-xs flex items-center gap-1 ${
                    data.changeSinceStart < 0 ? 'text-green-400' : data.changeSinceStart > 0 ? 'text-red-400' : 'text-slate-400'
                  }`}>
                    <span>📊</span>
                    <span>
                      {data.changeSinceStart < 0 ? '' : '+'}{data.changeSinceStart.toFixed(1)}{data.unit} since start
                    </span>
                  </div>
                )}
                {data.changeVsLastWeek != null && (
                  <div className={`text-xs flex items-center gap-1 ${
                    data.changeVsLastWeek < 0 ? 'text-green-400' : data.changeVsLastWeek > 0 ? 'text-red-400' : 'text-slate-400'
                  }`}>
                    <span>📅</span>
                    <span>
                      {data.changeVsLastWeek < 0 ? '' : '+'}{data.changeVsLastWeek.toFixed(1)}{data.unit} vs last week
                    </span>
                  </div>
                )}
                <div className="text-xs text-slate-500">
                  {data.count} measurement{data.count !== 1 ? 's' : ''} logged
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* AI Progress Insight (Legacy - from LLM) */}
      {progressInsight && (
        <Card className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-purple-500/30 glow-effect">
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <Sparkles className="w-6 h-6 text-purple-400 flex-shrink-0 mt-1" />
              <div className="flex-1">
                <div className="font-semibold text-purple-400 mb-2">Weekly Progress Insight</div>
                <p className="text-slate-200">{progressInsight}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Weekly Summary */}
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-purple-400" />
            This Week
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <div className="text-sm text-slate-400 mb-1">Workouts Completed</div>
              <div className="text-3xl font-bold text-purple-400">{thisWeekWorkouts.length}</div>
            </div>
            <div>
              <div className="text-sm text-slate-400 mb-1">Total Minutes</div>
              <div className="text-3xl font-bold text-pink-400">
                {thisWeekWorkouts.reduce((sum, w) => sum + (w.duration_minutes || 0), 0)}
              </div>
            </div>
            <div>
              <div className="text-sm text-slate-400 mb-1">Current Streak</div>
              <div className="text-3xl font-bold text-orange-400 flex items-center gap-2">
                <Flame className="w-8 h-8" />
                {profile?.current_streak || 0}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Badges */}
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="w-5 h-5 text-yellow-400" />
            Achievements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {badges.map((badge, idx) => (
              <div
                key={idx}
                className={`text-center p-4 rounded-lg border transition-all ${
                  badge.earned
                    ? 'bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border-yellow-500/50'
                    : 'bg-slate-800/30 border-slate-700 opacity-50'
                }`}
              >
                <div className="text-4xl mb-2">{badge.emoji}</div>
                <div className="text-sm font-medium">{badge.label}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* BMI Summary & Before/After */}
      <div className="grid md:grid-cols-2 gap-6">
        <BMISummary profile={profile} measurements={filteredMeasurements} />
        <BeforeAfter profile={profile} measurements={filteredMeasurements} />
      </div>

      {/* Charts Grid (RANGE-FILTERED) */}
      <div className="space-y-6">
        <div className="flex items-center gap-2 mb-2">
          <Activity className="w-5 h-5 text-purple-400" />
          <h2 className="text-xl font-bold">Detailed Metrics</h2>
          <span className="text-sm text-slate-400">
            ({timeRange === "all" ? "All time" : `Last ${timeRange} days`})
          </span>
        </div>
        
        {metrics.map((metric) => (
          <MetricChart
            key={metric.key}
            metric={metric}
            measurements={filteredMeasurements}
            profile={profile}
          />
        ))}
      </div>

      {/* Photo Gallery (RANGE-FILTERED) */}
      <PhotoGallery measurements={filteredMeasurements} />

      {/* Empty State */}
      {filteredMeasurements.length === 0 && (
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-12 text-center">
            <Activity className="w-16 h-16 mx-auto mb-4 text-slate-600" />
            <h3 className="text-xl font-semibold mb-2">No measurements in this range</h3>
            <p className="text-slate-400 mb-6">
              {timeRange === "all" 
                ? "Start tracking your progress by adding your first measurement"
                : `No measurements recorded in the last ${timeRange} days. Try a longer time range or add new measurements.`}
            </p>
            <Button
              onClick={() => setShowForm(true)}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              <Plus className="w-4 h-4 mr-2" /> Add Measurement
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}