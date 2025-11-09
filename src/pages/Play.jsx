import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Play, Pause, Check, Sparkles, Heart, Volume2, VolumeX, RotateCcw } from "lucide-react";
import { format } from "date-fns";

export default function PlayPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const iframeRef = useRef(null);
  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get('session');

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [showCompletion, setShowCompletion] = useState(false);
  const [aiTip, setAiTip] = useState("");
  const [videoMuted, setVideoMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);

  const { data: session } = useQuery({
    queryKey: ['session', sessionId],
    queryFn: async () => {
      const sessions = await base44.entities.Session.list();
      return sessions.find(s => s.id === sessionId);
    },
    enabled: !!sessionId,
  });

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => base44.auth.me(),
  });

  const completeWorkoutMutation = useMutation({
    mutationFn: async () => {
      const tipPrompt = `User just completed a ${session.level} Pilates session: "${session.title}". 
      Focus areas: ${session.focus_areas?.join(', ')}. 
      Give a short, encouraging tip (max 2 sentences) about form, recovery, or progression.`;
      
      const tipResult = await base44.integrations.Core.InvokeLLM({
        prompt: tipPrompt,
      });

      const tip = typeof tipResult === 'string' ? tipResult : tipResult.output || "Great work! Remember to stay hydrated and listen to your body.";
      
      await base44.entities.Workout.create({
        session_id: sessionId,
        session_title: session.title,
        date: format(new Date(), 'yyyy-MM-dd'),
        duration_minutes: session.duration_minutes,
        completed: true,
        ai_tip: tip
      });

      const newStreak = (profile?.current_streak || 0) + 1;
      await base44.auth.updateMe({
        current_streak: newStreak,
        longest_streak: Math.max(newStreak, profile?.longest_streak || 0),
        last_workout_date: format(new Date(), 'yyyy-MM-dd')
      });

      return tip;
    },
    onSuccess: (tip) => {
      setAiTip(tip);
      setShowCompletion(true);
      queryClient.invalidateQueries(['workouts']);
      queryClient.invalidateQueries(['profile']);
    },
  });

  // Initialize step and timer
  useEffect(() => {
    if (session?.steps && session.steps.length > 0 && currentStepIndex === 0) {
      const firstStep = session.steps[0];
      setTimeRemaining(firstStep.time_sec || 30);
    }
  }, [session, currentStepIndex]);

  // Handle step change
  useEffect(() => {
    const currentStep = session?.steps?.[currentStepIndex];
    if (currentStep) {
      setTimeRemaining(currentStep.time_sec || 30);
      setVideoError(false);
      // Reset playing state when changing steps
      setIsPlaying(false);
    }
  }, [currentStepIndex, session]);

  // Timer logic
  useEffect(() => {
    if (!isPlaying || timeRemaining <= 0 || !session?.steps) return;

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          // Move to next step
          if (currentStepIndex < session.steps.length - 1) {
            const nextStep = session.steps[currentStepIndex + 1];
            setCurrentStepIndex(currentStepIndex + 1);
            return nextStep.time_sec || 30;
          } else {
            // Workout complete
            setIsPlaying(false);
            completeWorkoutMutation.mutate();
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPlaying, timeRemaining, currentStepIndex, session]);

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleReplay = () => {
    const currentStep = session?.steps?.[currentStepIndex];
    setTimeRemaining(currentStep?.time_sec || 30);
    setIsPlaying(true);
    
    // Reload iframe to restart video
    if (iframeRef.current && currentStep?.video_url) {
      const src = iframeRef.current.src;
      iframeRef.current.src = src;
    }
  };

  const handleNext = () => {
    if (currentStepIndex < (session?.steps?.length || 0) - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
      setIsPlaying(false);
    }
  };

  const handlePrevious = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
      setIsPlaying(false);
    }
  };

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  const currentStep = session.steps?.[currentStepIndex];
  const progress = session.steps ? ((currentStepIndex + 1) / session.steps.length) * 100 : 0;

  if (showCompletion) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-lg w-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-purple-500/30 glow-effect">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-6 glow-effect">
              <Check className="w-10 h-10" />
            </div>
            <h2 className="text-3xl font-bold mb-3 gradient-text">Workout Complete!</h2>
            <p className="text-lg text-slate-300 mb-6">
              Amazing job on completing "{session.title}"
            </p>
            
            {aiTip && (
              <div className="bg-slate-900/50 rounded-lg p-4 mb-6 border border-purple-500/30">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <span className="font-semibold text-purple-400">AI Coach Tip</span>
                </div>
                <p className="text-slate-300">{aiTip}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-slate-900/50 rounded-lg p-4">
                <div className="text-3xl mb-1">🔥</div>
                <div className="font-bold text-xl">{profile?.current_streak || 1}</div>
                <div className="text-sm text-slate-400">Day Streak</div>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-4">
                <div className="text-3xl mb-1">⏱️</div>
                <div className="font-bold text-xl">{session.duration_minutes}</div>
                <div className="text-sm text-slate-400">Minutes</div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => navigate(createPageUrl("Library"))}
                className="flex-1 border-slate-700 hover:bg-slate-800"
              >
                Browse More
              </Button>
              <Button
                onClick={() => navigate(createPageUrl("Today"))}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                Back to Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-6 flex items-center justify-center">
      <div className="max-w-2xl w-full space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(createPageUrl("Today"))}
            className="text-slate-400 hover:text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="text-center">
            <h2 className="font-semibold">{session.title}</h2>
            <p className="text-sm text-slate-400">
              Step {currentStepIndex + 1} of {session.steps?.length || 0}
            </p>
          </div>
          <div className="w-10" />
        </div>

        {/* Progress Bar */}
        <div>
          <Progress value={progress} className="h-2 bg-slate-800" />
        </div>

        {/* Safety Notice */}
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
          <p className="text-sm text-amber-400 text-center">
            ⚠️ Listen to your body. Stop if you feel pain or discomfort.
          </p>
        </div>

        {/* Main Exercise Card with Video */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="p-6">
            {/* YouTube Video Player (if available) */}
            {currentStep?.video_url && !videoError ? (
              <div className="mb-6">
                <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-800 mb-4">
                  <iframe
                    ref={iframeRef}
                    src={currentStep.video_url}
                    className="w-full h-full"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    onError={() => setVideoError(true)}
                  />
                </div>
                
                {/* Video Controls */}
                <div className="flex items-center justify-center gap-3 mb-4">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleReplay}
                    className="text-white hover:text-purple-400"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Replay
                  </Button>
                </div>
              </div>
            ) : currentStep?.thumb && videoError ? (
              <div className="mb-6">
                <img 
                  src={currentStep.thumb} 
                  alt={currentStep.name}
                  className="w-full aspect-video object-cover rounded-lg mb-4"
                />
              </div>
            ) : null}

            {/* Timer and Exercise Info */}
            <div className="text-center mb-8">
              {currentStep?.time_sec ? (
                <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-5xl font-bold glow-effect">
                  {timeRemaining}s
                </div>
              ) : (
                <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-3xl font-bold glow-effect">
                  {currentStep?.reps || 'Ready'}
                </div>
              )}
              <h3 className="text-2xl font-bold mb-3">{currentStep?.name || currentStep?.text}</h3>
              <p className="text-slate-400 mb-4">{currentStep?.description}</p>
              {currentStep?.reps && (
                <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                  {currentStep.reps}
                </Badge>
              )}
            </div>

            {/* Control Buttons */}
            <div className="flex gap-3">
              {currentStepIndex > 0 && (
                <Button
                  onClick={handlePrevious}
                  variant="outline"
                  className="flex-1 border-slate-700 hover:bg-slate-800"
                >
                  Previous
                </Button>
              )}
              {currentStep?.time_sec ? (
                <Button
                  onClick={handlePlayPause}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-lg py-6"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-5 h-5 mr-2" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 mr-2" /> {timeRemaining === currentStep.time_sec ? 'Start' : 'Resume'}
                    </>
                  )}
                </Button>
              ) : (
                <Button
                  onClick={handleNext}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-lg py-6"
                >
                  {currentStepIndex < (session.steps?.length || 0) - 1 ? 'Next' : 'Complete'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Steps */}
        {session.steps && session.steps.length > currentStepIndex + 1 && (
          <Card className="bg-slate-900/30 border-slate-800">
            <CardContent className="p-4">
              <h4 className="text-sm font-semibold text-slate-400 mb-3">Up Next</h4>
              <div className="space-y-2">
                {session.steps.slice(currentStepIndex + 1, currentStepIndex + 4).map((step, index) => (
                  <div key={index} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-3">
                      {step.thumb && (
                        <img src={step.thumb} alt={step.name} className="w-12 h-12 object-cover rounded" />
                      )}
                      <span className="text-slate-300">{step.name || step.text}</span>
                    </div>
                    <span className="text-slate-500">
                      {step.time_sec ? `${step.time_sec}s` : step.reps}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}