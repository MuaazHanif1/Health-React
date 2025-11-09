
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Play, Clock, Target, Lock, Search, Sparkles, X, Check, PlayCircle, ChevronDown, ChevronUp, Crown, Shield, Upload, Lightbulb } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";

const PROGRAM_GOALS = [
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

const FOCUS_OPTIONS = ["core", "posture", "back", "flexibility", "hips_glutes", "legs", "arms", "balance", "cardio", "breath", "mobility", "strength", "endurance", "obliques"];
const EQUIPMENT_OPTIONS = ["mat", "ring", "bands", "blocks", "ball", "none"];

export default function Library() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGoal, setSelectedGoal] = useState("all");
  const [durationFilter, setDurationFilter] = useState("all");
  const [focusFilters, setFocusFilters] = useState([]);
  const [equipmentFilters, setEquipmentFilters] = useState([]);
  const [accessFilter, setAccessFilter] = useState("all");
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [expandedGoals, setExpandedGoals] = useState({});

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

  const hasPremium = () => profile?.is_premium === true;
  const isAdmin = () => profile?.role === 'admin';

  const completeWorkoutMutation = useMutation({
    mutationFn: async ({ sessionId, sessionTitle, duration }) => {
      await base44.entities.Workout.create({
        session_id: sessionId,
        session_title: sessionTitle,
        date: format(new Date(), 'yyyy-MM-dd'),
        duration_minutes: duration,
        completed: true
      });

      const newStreak = (profile?.current_streak || 0) + 1;
      await base44.auth.updateMe({
        current_streak: newStreak,
        longest_streak: Math.max(newStreak, profile?.longest_streak || 0),
        last_workout_date: format(new Date(), 'yyyy-MM-dd')
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['workouts']);
      queryClient.invalidateQueries(['profile']);
      setSelectedVideo(null);
    },
  });

  const toggleFocusFilter = (focus) => {
    setFocusFilters(prev =>
      prev.includes(focus) ? prev.filter(f => f !== focus) : [...prev, focus]
    );
  };

  const toggleEquipmentFilter = (equipment) => {
    setEquipmentFilters(prev =>
      prev.includes(equipment) ? prev.filter(e => e !== equipment) : [...prev, equipment]
    );
  };

  const toggleGoalExpansion = (goalKey) => {
    setExpandedGoals(prev => ({
      ...prev,
      [goalKey]: !prev[goalKey]
    }));
  };

  const filteredSessions = sessions.filter(session => {
    if (session.archived) return false;

    // Search query
    const matchesSearch = !searchQuery || 
      session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      session.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      session.focus_areas?.some(f => f.toLowerCase().includes(searchQuery.toLowerCase())) ||
      session.equipment_needed?.some(e => e.toLowerCase().includes(searchQuery.toLowerCase()));

    // Goal filter
    const matchesGoal = selectedGoal === "all" || session.program_series === selectedGoal;

    // Duration filter
    let matchesDuration = true;
    if (durationFilter === "<=10") matchesDuration = session.duration_minutes <= 10;
    else if (durationFilter === "11-15") matchesDuration = session.duration_minutes >= 11 && session.duration_minutes <= 15;
    else if (durationFilter === "16-20") matchesDuration = session.duration_minutes >= 16 && session.duration_minutes <= 20;
    else if (durationFilter === "21-25") matchesDuration = session.duration_minutes >= 21 && session.duration_minutes <= 25;

    // Focus filters
    const matchesFocus = focusFilters.length === 0 || 
      focusFilters.every(f => session.focus_areas?.includes(f)); // Changed from some to every for "all selected focus areas"

    // Equipment filters
    const matchesEquipment = equipmentFilters.length === 0 ||
      equipmentFilters.every(e => session.equipment_needed?.includes(e) || (e === "none" && (!session.equipment_needed || session.equipment_needed.length === 0)));

    // Access filter
    const matchesAccess = accessFilter === "all" ||
      (accessFilter === "free" && !session.is_premium) ||
      (accessFilter === "premium" && session.is_premium);

    return matchesSearch && matchesGoal && matchesDuration && matchesFocus && matchesEquipment && matchesAccess;
  });

  // Group by program_series and sort by series_index
  const sessionsByGoal = filteredSessions.reduce((acc, session) => {
    const key = session.program_series || 'uncategorized';
    if (!acc[key]) acc[key] = [];
    acc[key].push(session);
    return acc;
  }, {});

  // Sort sessions within each goal by series_index
  Object.keys(sessionsByGoal).forEach(goalKey => {
    sessionsByGoal[goalKey].sort((a, b) => (a.series_index || 0) - (b.series_index || 0));
  });

  const handlePlay = (session) => {
    if (session.is_premium && !hasPremium()) {
      setShowUpgradeModal(true);
      return;
    }
    
    console.log('🎯 library_play_session', {
      goal: session.program_series,
      series_index: session.series_index,
      title: session.title
    });

    if (session.video_url) {
      setSelectedVideo(session);
    } else {
      navigate(createPageUrl(`Play?session=${session.id}`));
    }
  };

  const handleMarkDone = () => {
    if (selectedVideo) {
      completeWorkoutMutation.mutate({
        sessionId: selectedVideo.id,
        sessionTitle: selectedVideo.title,
        duration: selectedVideo.duration_minutes
      });
    }
  };

  const renderSessionCard = (session) => {
    const isLocked = session.is_premium && !hasPremium();
    const isPlaceholder = !session.video_url && (!session.steps || session.steps.length === 0);
    const goalInfo = PROGRAM_GOALS.find(g => g.key === session.program_series);

    return (
      <Card
        key={session.id}
        className={`bg-slate-900/50 border-slate-800 transition-all group ${
          isLocked ? 'opacity-90' : isPlaceholder ? 'opacity-75' : 'hover:border-purple-500/50 cursor-pointer'
        }`}
        onClick={() => {
          if (!isLocked && !isPlaceholder) {
            handlePlay(session);
          }
        }}
      >
        <CardHeader className="p-4">
          {session.thumbnail_url ? (
            <div className="relative mb-3 rounded-lg overflow-hidden">
              <img
                src={session.thumbnail_url}
                alt={session.title}
                className={`w-full h-32 object-cover ${!isLocked && !isPlaceholder ? 'group-hover:scale-105' : ''} transition-transform duration-300`}
              />
              
              {isLocked && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                  <div className="text-center">
                    <Lock className="w-12 h-12 text-purple-400 mx-auto mb-2" />
                    <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-none">
                      PRO
                    </Badge>
                  </div>
                </div>
              )}
              
              {isPlaceholder && !isLocked && (
                <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center">
                  <div className="text-center">
                    <Upload className="w-12 h-12 text-amber-400 mx-auto mb-2" />
                    <Badge className="bg-amber-500/80 text-white">
                      ⚠️ Video Upload Pending
                    </Badge>
                  </div>
                </div>
              )}
              
              {!isLocked && !isPlaceholder && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <PlayCircle className="w-16 h-16 text-white" />
                </div>
              )}
              
              {/* Series Index Badge */}
              {session.series_index !== undefined && (
                <Badge className="absolute top-2 left-2 bg-slate-900/80 text-white border-none text-xs">
                  {session.series_index}/10
                </Badge>
              )}

              {/* Premium Badge */}
              {session.is_premium && (
                <Badge className="absolute top-2 right-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white border-none">
                  <Crown className="w-3 h-3 mr-1" />
                  PRO
                </Badge>
              )}
            </div>
          ) : (
            <div className="relative mb-3 rounded-lg overflow-hidden h-32 bg-slate-800 flex items-center justify-center">
              <div className="text-center">
                {isPlaceholder ? (
                  <>
                    <Upload className="w-12 h-12 text-amber-400 mx-auto mb-2" />
                    <Badge className="bg-amber-500/80 text-white text-xs">
                      ⚠️ Upload Pending
                    </Badge>
                  </>
                ) : (
                  <PlayCircle className="w-12 h-12 text-slate-600" />
                )}
              </div>
              
              {session.series_index !== undefined && (
                <Badge className="absolute top-2 left-2 bg-slate-900/80 text-white border-none text-xs">
                  {session.series_index}/10
                </Badge>
              )}
              
              {session.is_premium && (
                <Badge className="absolute top-2 right-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white border-none">
                  <Crown className="w-3 h-3 mr-1" />
                  PRO
                </Badge>
              )}
            </div>
          )}
          <CardTitle className="text-base flex items-start justify-between gap-2">
            <span>{session.title}</span>
            {!session.is_premium && !isPlaceholder && (
              <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs flex-shrink-0">
                FREE
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          {session.description && (
            <p className="text-sm text-slate-400 mb-3 line-clamp-2">{session.description}</p>
          )}
          <div className="flex flex-wrap gap-2 mb-3">
            <Badge variant="outline" className="border-purple-500/50 text-purple-400 text-xs">
              <Clock className="w-3 h-3 mr-1" />
              {session.duration_minutes} min
            </Badge>
            {session.level_hint && (
              <Badge variant="outline" className="border-pink-500/50 text-pink-400 text-xs capitalize">
                {session.level_hint}
              </Badge>
            )}
          </div>
          {session.focus_areas && session.focus_areas.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {session.focus_areas.slice(0, 2).map((area) => (
                <Badge key={area} variant="secondary" className="text-xs bg-slate-800 text-slate-300 border-slate-700 capitalize">
                  {area}
                </Badge>
              ))}
              {session.focus_areas.length > 2 && (
                <Badge variant="secondary" className="text-xs bg-slate-800 text-slate-300 border-slate-700">
                  +{session.focus_areas.length - 2}
                </Badge>
              )}
            </div>
          )}
          
          {isPlaceholder ? (
            <div className="space-y-2">
              <Badge className="w-full bg-amber-500/20 text-amber-400 border-amber-500/30 text-xs py-2 flex items-center justify-center gap-2">
                <Lightbulb className="w-3 h-3" />
                Video will be uploaded soon
              </Badge>
              {isAdmin() && (
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(createPageUrl(`AdminLibrary?edit=${session.id}`));
                  }}
                  variant="outline"
                  className="w-full border-purple-500 text-purple-400 hover:bg-purple-500/10"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Video
                </Button>
              )}
            </div>
          ) : isLocked ? (
            <Button
              onClick={(e) => {
                e.stopPropagation();
                setShowUpgradeModal(true);
              }}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              <Lock className="w-4 h-4 mr-2" />
              Unlock
            </Button>
          ) : (
            <Button
              onClick={(e) => {
                e.stopPropagation();
                handlePlay(session);
              }}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              <Play className="w-4 h-4 mr-2" />
              Play
            </Button>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto" style={{ paddingBottom: '120px' }}>
      {/* Header */}
      <div className="pt-4">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-bold">
            <span className="gradient-text">Exercise Library</span>
          </h1>
          {isAdmin() && (
            <Button
              onClick={() => navigate(createPageUrl("AdminLibrary"))}
              variant="outline"
              className="border-purple-500 text-purple-400 hover:bg-purple-500/10"
            >
              <Shield className="w-4 h-4 mr-2" />
              Admin Panel
            </Button>
          )}
        </div>
        <p className="text-slate-400">Explore our structured Pilates programs</p>
      </div>

      {/* Filters */}
      <div className="space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sessions..."
            className="pl-10 bg-slate-900 border-slate-800 text-white"
          />
        </div>

        {/* Filter Row */}
        <div className="flex flex-wrap gap-3">
          {/* Goal Selector */}
          <Select value={selectedGoal} onValueChange={(value) => {
            setSelectedGoal(value);
            console.log('🎯 library_filter_change', { goal: value });
          }}>
            <SelectTrigger className="w-[250px] bg-slate-900 border-slate-800 text-white">
              <SelectValue placeholder="All Goals" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700 max-h-[400px]">
              <SelectItem value="all">All Goals</SelectItem>
              {PROGRAM_GOALS.map(goal => (
                <SelectItem key={goal.key} value={goal.key}>{goal.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Duration Filter */}
          <Select value={durationFilter} onValueChange={setDurationFilter}>
            <SelectTrigger className="w-[150px] bg-slate-900 border-slate-800 text-white">
              <SelectValue placeholder="Duration" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="all">All Durations</SelectItem>
              <SelectItem value="<=10">≤10 min</SelectItem>
              <SelectItem value="11-15">11-15 min</SelectItem>
              <SelectItem value="16-20">16-20 min</SelectItem>
              <SelectItem value="21-25">21-25 min</SelectItem>
            </SelectContent>
          </Select>

          {/* Access Filter */}
          <Select value={accessFilter} onValueChange={setAccessFilter}>
            <SelectTrigger className="w-[150px] bg-slate-900 border-slate-800 text-white">
              <SelectValue placeholder="Access" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="all">All Access</SelectItem>
              <SelectItem value="free">Free Only</SelectItem>
              <SelectItem value="premium">Premium Only</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Focus Chips */}
        <div>
          <div className="text-sm text-slate-400 mb-2">Focus Areas:</div>
          <div className="flex flex-wrap gap-2">
            {FOCUS_OPTIONS.map(focus => (
              <Badge
                key={focus}
                onClick={() => toggleFocusFilter(focus)}
                className={`cursor-pointer capitalize ${
                  focusFilters.includes(focus)
                    ? 'bg-purple-500 text-white border-purple-500'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-purple-500'
                }`}
              >
                {focus}
              </Badge>
            ))}
          </div>
        </div>

        {/* Equipment Chips */}
        <div>
          <div className="text-sm text-slate-400 mb-2">Equipment:</div>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_OPTIONS.map(equipment => (
              <Badge
                key={equipment}
                onClick={() => toggleEquipmentFilter(equipment)}
                className={`cursor-pointer capitalize ${
                  equipmentFilters.includes(equipment)
                    ? 'bg-pink-500 text-white border-pink-500'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-pink-500'
                }`}
              >
                {equipment}
              </Badge>
            ))}
          </div>
        </div>

        {/* Active Filters Summary */}
        {(focusFilters.length > 0 || equipmentFilters.length > 0 || selectedGoal !== "all" || durationFilter !== "all" || accessFilter !== "all") && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm text-slate-400">Active filters:</span>
            {selectedGoal !== "all" && (
              <Badge variant="outline" className="border-purple-500 text-purple-400">
                Goal: {PROGRAM_GOALS.find(g => g.key === selectedGoal)?.label}
                <X className="w-3 h-3 ml-1 cursor-pointer" onClick={() => setSelectedGoal("all")} />
              </Badge>
            )}
            {durationFilter !== "all" && (
              <Badge variant="outline" className="border-purple-500 text-purple-400">
                Duration: {durationFilter}
                <X className="w-3 h-3 ml-1 cursor-pointer" onClick={() => setDurationFilter("all")} />
              </Badge>
            )}
            {accessFilter !== "all" && (
              <Badge variant="outline" className="border-purple-500 text-purple-400 capitalize">
                {accessFilter}
                <X className="w-3 h-3 ml-1 cursor-pointer" onClick={() => setAccessFilter("all")} />
              </Badge>
            )}
            {focusFilters.map(f => (
                <Badge key={f} variant="outline" className="border-purple-500 text-purple-400 capitalize">
                    {f}
                    <X className="w-3 h-3 ml-1 cursor-pointer" onClick={() => toggleFocusFilter(f)} />
                </Badge>
            ))}
            {equipmentFilters.map(e => (
                <Badge key={e} variant="outline" className="border-pink-500 text-pink-400 capitalize">
                    {e}
                    <X className="w-3 h-3 ml-1 cursor-pointer" onClick={() => toggleEquipmentFilter(e)} />
                </Badge>
            ))}
            {(focusFilters.length > 0 || equipmentFilters.length > 0 || selectedGoal !== "all" || durationFilter !== "all" || accessFilter !== "all") && (
                <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                    setFocusFilters([]);
                    setEquipmentFilters([]);
                    setSelectedGoal("all");
                    setDurationFilter("all");
                    setAccessFilter("all");
                }}
                className="text-slate-400 hover:text-white"
                >
                Clear all
                </Button>
            )}
          </div>
        )}
      </div>

      {/* Sessions Display */}
      {selectedGoal !== "all" ? (
        // Single Goal View - Show all series for the selected goal
        <div>
          <h2 className="text-2xl font-bold mb-4">
            {PROGRAM_GOALS.find(g => g.key === selectedGoal)?.label}
          </h2>
          {sessionsByGoal[selectedGoal] && sessionsByGoal[selectedGoal].length > 0 ? (
            <div>
              <div className="flex items-center justify-between mb-4">
                <Badge variant="outline" className="text-slate-400">
                  {sessionsByGoal[selectedGoal].length} / 10 sessions
                </Badge>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sessionsByGoal[selectedGoal].map(session => renderSessionCard(session))}
              </div>
            </div>
          ) : (
            <div className="text-center py-16 bg-slate-900/30 rounded-lg">
              <Target className="w-16 h-16 mx-auto mb-4 text-slate-600" />
              <h3 className="text-xl font-semibold mb-2">No sessions found</h3>
              <p className="text-slate-400">This program is still being built or doesn't match your current filters.</p>
            </div>
          )}
        </div>
      ) : (
        // All Goals View - Show collapsible sections
        <div className="space-y-6">
          {PROGRAM_GOALS.map(goal => {
            const goalSessions = sessionsByGoal[goal.key] || [];
            if (goalSessions.length === 0 && (searchQuery || focusFilters.length > 0 || equipmentFilters.length > 0 || durationFilter !== "all" || accessFilter !== "all")) {
              return null; // Hide empty goals when filters are active
            }

            const isExpanded = expandedGoals[goal.key];
            const displaySessions = isExpanded ? goalSessions : goalSessions.slice(0, 3);

            return (
              <Card key={goal.key} className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-xl">{goal.label}</CardTitle>
                      <p className="text-sm text-slate-400 mt-1">
                        {goalSessions.length} / 10 sessions
                      </p>
                    </div>
                    {goalSessions.length > 3 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleGoalExpansion(goal.key)}
                        className="text-purple-400 hover:text-purple-300"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="w-4 h-4 mr-1" />
                            Show Less
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4 mr-1" />
                            View All {goalSessions.length}
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {goalSessions.length > 0 ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {displaySessions.map(session => renderSessionCard(session))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-400">
                      <p className="text-sm">No sessions found for this program matching your filters.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {filteredSessions.length === 0 && (
        <div className="text-center py-16">
          <Search className="w-16 h-16 mx-auto mb-4 text-slate-600" />
          <h3 className="text-xl font-semibold mb-2">No sessions found</h3>
          <p className="text-slate-400">Try adjusting your search or filters</p>
        </div>
      )}

      {/* Video Player Modal */}
      <Dialog open={!!selectedVideo} onOpenChange={() => setSelectedVideo(null)}>
        <DialogContent className="max-w-5xl bg-slate-900 border-slate-800 text-white max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-2xl">{selectedVideo?.title}</DialogTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedVideo(null)}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          </DialogHeader>
          {selectedVideo && (
            <div className="space-y-6">
              {/* Main Video Player */}
              <div className="aspect-video rounded-lg overflow-hidden bg-black">
                <iframe
                  width="100%"
                  height="100%"
                  src={selectedVideo.video_url}
                  title={selectedVideo.title}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                ></iframe>
              </div>
              
              {/* Session Info */}
              <div className="flex flex-wrap gap-2">
                <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 capitalize">
                  {selectedVideo.level_hint}
                </Badge>
                <Badge variant="outline" className="border-slate-700">
                  <Clock className="w-3 h-3 mr-1" />
                  {selectedVideo.duration_minutes} minutes
                </Badge>
                {selectedVideo.focus_areas?.map((area) => (
                  <Badge key={area} variant="outline" className="border-slate-700 capitalize">
                    {area}
                  </Badge>
                ))}
              </div>

              {/* Description */}
              <div>
                <h3 className="font-semibold mb-2">About This Exercise</h3>
                <p className="text-slate-300">
                  {selectedVideo.video_description || selectedVideo.description}
                </p>
              </div>

              {/* Demo Clips Section */}
              {selectedVideo.demo_clips && selectedVideo.demo_clips.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <PlayCircle className="w-5 h-5 text-purple-400" />
                    Quick Demo Clips
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {selectedVideo.demo_clips.map((clip, idx) => (
                      <div key={idx} className="relative group">
                        <video
                          src={clip.clip_url}
                          loop
                          muted
                          playsInline
                          className="w-full h-32 object-cover rounded-lg bg-slate-800"
                          onMouseEnter={(e) => e.target.play()}
                          onMouseLeave={(e) => e.target.pause()}
                        />
                        <div className="absolute bottom-2 left-2 right-2">
                          <Badge className="bg-purple-500/80 text-white text-xs">
                            {clip.name}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Coaching Tips */}
              {selectedVideo.coaching_tips && selectedVideo.coaching_tips.length > 0 && (
                <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-lg p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Lightbulb className="w-5 h-5 text-purple-400" />
                    Coaching Tips
                  </h3>
                  <ul className="space-y-2">
                    {selectedVideo.coaching_tips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-slate-300">
                        <span className="text-purple-400 mt-0.5">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Animated Step-by-Step Guide */}
              {selectedVideo.steps && selectedVideo.steps.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3">Step-by-Step Guide</h3>
                  <div className="space-y-3">
                    {selectedVideo.steps.map((step, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-800/50 rounded-lg p-4 hover:bg-slate-800 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center text-purple-400 font-semibold">
                              {idx + 1}
                            </div>
                            <h4 className="font-medium">{step.name}</h4>
                          </div>
                          {step.duration_seconds && (
                            <Badge variant="outline" className="border-slate-700">
                                {step.duration_seconds}s
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-slate-400 ml-11">{step.description}</p>
                        {step.reps && (
                          <div className="ml-11 mt-2">
                            <Badge className="bg-pink-500/20 text-pink-400 border-pink-500/30 text-xs">
                              {step.reps}
                            </Badge>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Equipment */}
              {selectedVideo.equipment_needed && selectedVideo.equipment_needed.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-2">Equipment Needed</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedVideo.equipment_needed.map((eq) => (
                      <Badge key={eq} variant="secondary" className="bg-slate-800 capitalize">
                        {eq}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-slate-800">
                <Button
                  onClick={() => navigate(createPageUrl(`Play?session=${selectedVideo.id}`))}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Play className="w-4 h-4 mr-2" /> Start Guided Workout
                </Button>
                <Button
                  onClick={handleMarkDone}
                  disabled={completeWorkoutMutation.isLoading}
                  variant="outline"
                  className="flex-1 border-green-500 text-green-400 hover:bg-green-500/10"
                >
                  <Check className="w-4 h-4 mr-2" /> Mark as Done
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Upgrade Modal */}
      <Dialog open={showUpgradeModal} onOpenChange={setShowUpgradeModal}>
        <DialogContent className="max-w-lg bg-slate-900 border-slate-800 text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl gradient-text flex items-center gap-2">
              <Crown className="w-6 h-6 text-purple-400" />
              Unlock Premium Workouts
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            <p className="text-slate-300 text-center">
              Get access to advanced classes, full library, and personalized plans.
            </p>

            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 bg-slate-800/50 rounded-lg">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-white">Advanced Workouts & Programs</div>
                  <div className="text-sm text-slate-400">Access to all premium sessions and specialized programs</div>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-slate-800/50 rounded-lg">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-white">Personalized Weekly Plans</div>
                  <div className="text-sm text-slate-400">AI-generated plans tailored to your goals</div>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-slate-800/50 rounded-lg">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-white">Streak & Progress Insights</div>
                  <div className="text-sm text-slate-400">Detailed analytics and AI coaching tips</div>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-slate-800/50 rounded-lg">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-white">Priority AI Recommendations</div>
                  <div className="text-sm text-slate-400">Get the best workout suggestions first</div>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowUpgradeModal(false)}
                className="flex-1 border-slate-700 hover:bg-slate-800"
              >
                Maybe Later
              </Button>
              <Button
                onClick={() => {
                  setShowUpgradeModal(false);
                  navigate(createPageUrl("Settings"));
                }}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Upgrade Now
              </Button>
            </div>

            <p className="text-xs text-slate-500 text-center">
              Demo mode. In production, this would connect to App Store / Google Play billing
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
