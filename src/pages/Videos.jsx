import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlayCircle, Search, Clock, Target, X, Lightbulb, ArrowLeft, Home } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Videos() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [focusFilter, setFocusFilter] = useState("all");
  const [selectedVideo, setSelectedVideo] = useState(null);

  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.Session.list(),
    initialData: [],
  });

  const sessionsWithVideos = sessions.filter(s => s.video_url);

  const filteredSessions = sessionsWithVideos.filter(session => {
    const matchesSearch = session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      session.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLevel = levelFilter === "all" || session.level === levelFilter;
    const matchesFocus = focusFilter === "all" || session.focus_areas?.includes(focusFilter);
    return matchesSearch && matchesLevel && matchesFocus;
  });

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(createPageUrl("Today"));
    }
  };

  const handleHome = () => {
    navigate(createPageUrl("Today"));
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleBack();
      }
      if (e.altKey && e.key === 'ArrowLeft') {
        handleBack();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Sticky Header with Navigation */}
      <div className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-lg border-b border-slate-800 shadow-lg">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBack}
              aria-label="Go back"
              role="button"
              tabIndex={0}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all hover:scale-[1.03] active:opacity-80 focus:outline-none focus:ring-2 focus:ring-purple-500"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleBack();
                }
              }}
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={2} />
              <span className="hidden sm:inline text-sm font-medium">Back</span>
            </button>

            <button
              onClick={handleHome}
              aria-label="Go to dashboard"
              role="button"
              tabIndex={0}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all hover:scale-[1.03] active:opacity-80 focus:outline-none focus:ring-2 focus:ring-purple-500"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleHome();
                }
              }}
            >
              <Home className="w-5 h-5" strokeWidth={2} />
              <span className="hidden sm:inline text-sm font-medium">Home</span>
            </button>

            <div className="flex-1" />

            <div className="text-right">
              <h1 className="text-lg font-bold gradient-text hidden md:block">Exercise Videos</h1>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto">
        {/* Page Title & Description */}
        <div className="pt-4">
          <h1 className="text-3xl font-bold mb-2 md:hidden">
            <span className="gradient-text">Exercise Videos</span>
          </h1>
          <p className="text-slate-400">Watch and learn proper Pilates techniques</p>
        </div>

        {/* Filters */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search videos..."
              className="pl-10 bg-slate-900 border-slate-800 text-white"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Tabs value={levelFilter} onValueChange={setLevelFilter}>
              <TabsList className="bg-slate-900">
                <TabsTrigger value="all">All Levels</TabsTrigger>
                <TabsTrigger value="beginner">Beginner</TabsTrigger>
                <TabsTrigger value="intermediate">Intermediate</TabsTrigger>
                <TabsTrigger value="advanced">Advanced</TabsTrigger>
              </TabsList>
            </Tabs>

            <Tabs value={focusFilter} onValueChange={setFocusFilter}>
              <TabsList className="bg-slate-900">
                <TabsTrigger value="all">All Focus</TabsTrigger>
                <TabsTrigger value="core">Core</TabsTrigger>
                <TabsTrigger value="posture">Posture</TabsTrigger>
                <TabsTrigger value="flexibility">Flexibility</TabsTrigger>
                <TabsTrigger value="back">Back</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        {/* Video Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSessions.map((session) => (
            <Card
              key={session.id}
              className="bg-slate-900/50 border-slate-800 hover:border-purple-500/50 transition-all cursor-pointer group"
              onClick={() => setSelectedVideo(session)}
            >
              <CardHeader className="p-0">
                <div className="relative">
                  {session.thumbnail_url ? (
                    <img
                      src={session.thumbnail_url}
                      alt={session.title}
                      className="w-full h-48 object-cover rounded-t-lg"
                    />
                  ) : (
                    <div className="w-full h-48 bg-slate-800 rounded-t-lg flex items-center justify-center">
                      <PlayCircle className="w-16 h-16 text-slate-600" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-t-lg">
                    <PlayCircle className="w-16 h-16 text-white" />
                  </div>
                  <Badge className="absolute top-2 right-2 bg-purple-500/80 text-white border-none">
                    {session.level}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                <CardTitle className="text-lg mb-2">{session.title}</CardTitle>
                <p className="text-sm text-slate-400 mb-3 line-clamp-2">{session.description}</p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="border-purple-500/50 text-purple-400 text-xs">
                    <Clock className="w-3 h-3 mr-1" />
                    {session.duration_minutes} min
                  </Badge>
                  {session.focus_areas?.slice(0, 2).map((area) => (
                    <Badge key={area} variant="secondary" className="text-xs bg-slate-800 text-slate-300 border-slate-700">
                      <Target className="w-3 h-3 mr-1" />
                      {area}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredSessions.length === 0 && (
          <div className="text-center py-16">
            <PlayCircle className="w-16 h-16 mx-auto mb-4 text-slate-600" />
            <h3 className="text-xl font-semibold mb-2">No videos found</h3>
            <p className="text-slate-400">Try adjusting your search or filters</p>
          </div>
        )}
      </div>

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
              {/* Main Video */}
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
              
              <div className="flex flex-wrap gap-2">
                <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                  {selectedVideo.level}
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

              <div>
                <h3 className="font-semibold mb-2">About This Exercise</h3>
                <p className="text-slate-300">
                  {selectedVideo.video_description || selectedVideo.description}
                </p>
              </div>

              {/* Demo Clips */}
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

              {/* Animated Steps */}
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
                          <Badge variant="outline" className="border-slate-700">
                            {step.duration_seconds}s
                          </Badge>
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

              {selectedVideo.equipment_needed && selectedVideo.equipment_needed.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-2">Equipment Needed</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedVideo.equipment_needed.map((eq) => (
                      <Badge key={eq} variant="secondary" className="bg-slate-800">
                        {eq}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}