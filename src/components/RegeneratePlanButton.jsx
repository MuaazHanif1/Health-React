import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { RotateCcw, Loader2, Check, AlertCircle } from "lucide-react";
import { format } from "date-fns";

// ✅ CANONICAL TITLES - Same as Today page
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

export default function RegeneratePlanButton({ variant = "default", onSuccess, showIcon = true, className = "" }) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info"); // "info" | "success" | "error"

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => base44.auth.me(),
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.Session.list(),
  });

  const resolveGoal = (input) => {
    const GOAL_MAP = {
      "flat_belly": "Flat Belly / Core Activation",
      "Flat Belly / Core Activation": "Flat Belly / Core Activation",
      "posture_backcare": "Better Posture / Back Care",
      "Better Posture / Back Care": "Better Posture / Back Care",
      "core_strength": "Core Strength & Tone",
      "Core Strength & Tone": "Core Strength & Tone",
    };
    
    if (!input) return null;
    const str = String(input).trim();
    const slug = str.toLowerCase().replace(/[^\w]+/g, "_");
    return GOAL_MAP[str] || GOAL_MAP[slug] || str;
  };

  const getGoalSessions = (goalKey) => {
    if (!CANONICAL_TITLES[goalKey]) {
      return [];
    }

    const canonicalMap = CANONICAL_TITLES[goalKey];

    return sessions.filter(s => {
      if (s.archived) return false;
      if (!s.steps || s.steps.length === 0) return false;
      if (!s.series_index) return false;

      const expectedTitle = canonicalMap[s.series_index];
      if (!expectedTitle) return false;

      const actualTitle = String(s.title || "").trim();
      return actualTitle === expectedTitle;
    }).sort((a, b) => a.series_index - b.series_index);
  };

  const regenerateMutation = useMutation({
    mutationFn: async () => {
      console.log('🔄 === REGENERATING PLAN ===');
      
      const frequency = profile?.weekly_frequency;
      const userGoal = profile?.primary_goal;
      
      if (!frequency || frequency < 1 || frequency > 7) {
        throw new Error('Invalid weekly frequency setting');
      }
      
      if (!userGoal) {
        throw new Error('No primary goal selected');
      }

      const goalKey = resolveGoal(userGoal);
      console.log('🔑 Goal:', goalKey);

      // Get canonical sessions
      let goalSessions = getGoalSessions(goalKey);
      const isPremium = profile?.is_premium || false;
      goalSessions = goalSessions.filter(s => !s.is_premium || isPremium);

      console.log(`🔒 Found ${goalSessions.length} canonical sessions`);

      if (goalSessions.length === 0) {
        throw new Error(`No sessions available for "${goalKey}". Please contact support.`);
      }

      // Order sessions: [1,3,5,7,9,2,4,6,8,10]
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

      // Get current week Monday
      const now = new Date();
      const dayOfWeek = now.getDay();
      const monday = new Date(now);
      monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      monday.setHours(0, 0, 0, 0);
      const weekStartDate = monday.toISOString().split('T')[0];

      // Delete existing plan for this week
      const existingPlans = await base44.entities.WeeklyPlan.list('-week_start_date', 100);
      const currentWeekPlan = existingPlans.find(p => p.week_start_date === weekStartDate);
      
      if (currentWeekPlan) {
        console.log('🗑️ Deleting existing plan:', currentWeekPlan.id);
        await base44.entities.WeeklyPlan.delete(currentWeekPlan.id);
      }

      // Create new plan
      const newPlan = await base44.entities.WeeklyPlan.create({
        week_start_date: weekStartDate,
        frequency: frequency,
        plan: processedPlan,
        generated_by_ai: true,
        reasoning: `Regenerated: ${frequency} workouts from "${goalKey}" (canonical) + ${7 - frequency} rest days`
      });

      console.log('✅ Plan regenerated:', newPlan.id);
      
      return newPlan;
    },
    onSuccess: (data) => {
      setMessageType("success");
      setMessage("✅ Weekly plan regenerated successfully!");
      
      // Invalidate queries
      queryClient.invalidateQueries(['weeklyPlans']);
      queryClient.refetchQueries(['weeklyPlans'], { force: true });
      
      // Clear message after 3 seconds
      setTimeout(() => setMessage(""), 3000);
      
      // Call optional callback
      onSuccess?.(data);
    },
    onError: (error) => {
      setMessageType("error");
      setMessage(error.message || "Failed to regenerate plan. Please try again.");
      
      // Clear message after 5 seconds
      setTimeout(() => setMessage(""), 5000);
    },
  });

  const handleRegenerate = () => {
    if (!profile?.primary_goal) {
      setMessageType("error");
      setMessage("Please select a goal first in the Goals page");
      setTimeout(() => setMessage(""), 5000);
      return;
    }
    
    if (!profile?.weekly_frequency) {
      setMessageType("error");
      setMessage("Please set your weekly frequency in the Goals page");
      setTimeout(() => setMessage(""), 5000);
      return;
    }

    regenerateMutation.mutate();
  };

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <Button
        onClick={handleRegenerate}
        disabled={regenerateMutation.isPending}
        variant={variant}
        className={
          variant === "outline"
            ? "border-purple-500 text-purple-400 hover:bg-purple-500/10"
            : "bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
        }
      >
        {regenerateMutation.isPending ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Regenerating...
          </>
        ) : (
          <>
            {showIcon && <RotateCcw className="w-4 h-4 mr-2" />}
            Regenerate Weekly Plan
          </>
        )}
      </Button>
      
      {message && (
        <div
          className={`text-sm px-3 py-2 rounded-lg border flex items-start gap-2 ${
            messageType === "error"
              ? "bg-red-500/10 text-red-400 border-red-500/30"
              : messageType === "success"
              ? "bg-green-500/10 text-green-400 border-green-500/30"
              : "bg-blue-500/10 text-blue-400 border-blue-500/30"
          }`}
        >
          {messageType === "error" && <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />}
          {messageType === "success" && <Check className="w-4 h-4 flex-shrink-0 mt-0.5" />}
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}