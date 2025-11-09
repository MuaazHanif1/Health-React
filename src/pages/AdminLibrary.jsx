
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Edit, Upload, Trash2, Loader2, ArrowLeft, Shield, AlertCircle, CheckCircle, Info } from "lucide-react";
import ExercisePicker from "../components/admin/ExercisePicker";

// Program Series with validation rules
const PROGRAM_TEMPLATES = {
  flat_belly: {
    name: "Flat Belly / Core Activation",
    default_focus: ["core", "posture"],
    allowed_equipment: ["mat", "ring", "bands", "none"],
    duration_range: [8, 18]
  },
  posture_backcare: {
    name: "Better Posture / Back Care",
    default_focus: ["posture", "back"],
    allowed_equipment: ["mat", "blocks", "bands", "none"],
    duration_range: [10, 20]
  },
  gentle_flex: {
    name: "Gentle Flexibility",
    default_focus: ["flexibility", "mobility"],
    allowed_equipment: ["mat", "bands", "ring", "none"],
    duration_range: [8, 18]
  },
  stress_relief: {
    name: "Stress Relief & Relaxation",
    default_focus: ["breath", "flexibility"],
    allowed_equipment: ["mat", "none"],
    duration_range: [8, 15]
  },
  energy_boost: {
    name: "Energy & Morning Boost",
    default_focus: ["mobility", "core"],
    allowed_equipment: ["mat", "ring", "bands", "none"],
    duration_range: [8, 15]
  },
  low_impact_rehab: {
    name: "Low-Impact Recovery / Rehab",
    default_focus: ["mobility", "flexibility", "back"],
    allowed_equipment: ["mat", "ring", "bands", "blocks", "none"],
    duration_range: [10, 15]
  },
  core_strength: {
    name: "Core Strength & Tone",
    default_focus: ["core", "strength"],
    allowed_equipment: ["mat", "ring", "bands"],
    duration_range: [12, 20]
  },
  total_body_tone: {
    name: "Total Body Toning",
    default_focus: ["strength", "core", "legs", "arms"],
    allowed_equipment: ["mat", "ring", "bands"],
    duration_range: [10, 25]
  },
  glutes_hips: {
    name: "Glutes & Hips Sculpt",
    default_focus: ["hips_glutes", "legs"],
    allowed_equipment: ["mat", "bands", "ring"],
    duration_range: [10, 20]
  },
  balance_stability: {
    name: "Improve Balance & Stability",
    default_focus: ["balance", "core"],
    allowed_equipment: ["mat", "ring", "bands"],
    duration_range: [10, 18]
  },
  functional_strength: {
    name: "Functional Strength & Endurance",
    default_focus: ["strength", "endurance", "core"],
    allowed_equipment: ["mat", "ring", "bands"],
    duration_range: [12, 25]
  },
  tone_weight: {
    name: "Tone & Weight Management",
    default_focus: ["core", "cardio", "strength"],
    allowed_equipment: ["mat", "ring", "bands"],
    duration_range: [8, 20]
  },
  midday_mobility: {
    name: "Midday Reset / Mobility",
    default_focus: ["mobility", "flexibility", "breath"],
    allowed_equipment: ["mat", "ring", "bands", "none"],
    duration_range: [8, 14]
  },
  adv_core_def: {
    name: "Advanced Core Definition",
    default_focus: ["core", "strength"],
    allowed_equipment: ["mat", "ring", "bands"],
    duration_range: [10, 25]
  },
  power_conditioning: {
    name: "Power & Strength Conditioning",
    default_focus: ["strength", "endurance"],
    allowed_equipment: ["mat", "ring", "bands"],
    duration_range: [12, 25]
  },
  posture_spine_flow: {
    name: "Posture Perfection & Spine Flow",
    default_focus: ["posture", "back"],
    allowed_equipment: ["mat", "ring", "bands", "blocks"],
    duration_range: [10, 20]
  },
  flex_mastery: {
    name: "Flexibility Mastery",
    default_focus: ["flexibility", "mobility"],
    allowed_equipment: ["mat", "ring", "bands"],
    duration_range: [10, 25]
  },
  core_cardio_fusion: {
    name: "Core + Cardio Fusion",
    default_focus: ["core", "cardio"],
    allowed_equipment: ["mat", "ring", "bands"],
    duration_range: [10, 22]
  },
  balance_control: {
    name: "Balance & Control Mastery",
    default_focus: ["balance", "core"],
    allowed_equipment: ["mat", "ring", "bands"],
    duration_range: [10, 20]
  },
  strength_transform: {
    name: "Strength Transformation (Full Body)",
    default_focus: ["strength", "endurance"],
    allowed_equipment: ["mat", "ring", "bands"],
    duration_range: [12, 25]
  }
};

const EQUIPMENT_OPTIONS = ["mat", "ring", "bands", "blocks", "ball", "none"];
const FOCUS_AREAS_OPTIONS = ["core", "posture", "back", "flexibility", "hips_glutes", "arms", "legs", "balance", "cardio", "breath", "mobility", "strength", "endurance"];
const LEVEL_HINTS = ["Beginner", "Beginner/Int", "Intermediate", "Int/Adv", "Advanced", "All Levels"];

export default function AdminLibrary() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    duration_minutes: 15,
    equipment_needed: [],
    focus_areas: [],
    thumbnail_prompt: "",
    steps: [], // Changed from steps_input to steps
    is_premium: false,
    program_series: "",
    series_index: 1,
    level_hint: "",
  });

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => base44.auth.me(),
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.Session.list(),
    initialData: [],
  });

  const isAdmin = profile?.role === 'admin';

  // Validate form data
  const validateForm = () => {
    const errors = {};
    
    // Title validation (3-80 chars)
    if (!formData.title || formData.title.length < 3 || formData.title.length > 80) {
      errors.title = "Title must be 3-80 characters";
    }
    
    // Description validation (30-600 chars)
    if (!formData.description || formData.description.length < 30 || formData.description.length > 600) {
      errors.description = "Description must be 30-600 characters";
    }
    
    // Duration validation
    if (!formData.duration_minutes || formData.duration_minutes < 8 || formData.duration_minutes > 25) {
      errors.duration_minutes = "Duration must be 8-25 minutes";
    }
    
    // Program series validation
    if (!formData.program_series) {
      errors.program_series = "Program series is required";
    } else {
      const template = PROGRAM_TEMPLATES[formData.program_series];
      
      // Check duration range for series
      const [minDur, maxDur] = template.duration_range;
      if (formData.duration_minutes < minDur || formData.duration_minutes > maxDur) {
        errors.duration_minutes = `Duration must be ${minDur}-${maxDur} minutes for this series`;
      }
      
      // Check equipment constraints
      const invalidEquipment = formData.equipment_needed.filter(eq => !template.allowed_equipment.includes(eq));
      if (invalidEquipment.length > 0) {
        errors.equipment_needed = `Equipment not allowed for this series: ${invalidEquipment.join(', ')}`;
      }
    }
    
    // Series index validation (1-10)
    if (!formData.series_index || formData.series_index < 1 || formData.series_index > 10) {
      errors.series_index = "Series index must be 1-10";
    }
    
    // Check for duplicate series_index within same program
    const existingSession = sessions.find(s => 
      s.program_series === formData.program_series && 
      s.series_index === formData.series_index &&
      s.id !== editingSession?.id
    );
    if (existingSession) {
      errors.series_index = `Series index ${formData.series_index} already exists in this program`;
    }
    
    // Steps validation - check structured steps
    if (!formData.steps || formData.steps.length === 0) {
      errors.steps = "At least 1 step or round block required";
    }
    
    // Focus areas validation
    if (formData.focus_areas.length === 0) {
      errors.focus_areas = "At least one focus area is required";
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle program series change - auto-fill defaults
  const handleProgramSeriesChange = (seriesKey) => {
    const template = PROGRAM_TEMPLATES[seriesKey];
    if (template) {
      setFormData(prev => ({
        ...prev,
        program_series: seriesKey,
        focus_areas: template.default_focus,
        // Suggest mid-range duration
        duration_minutes: Math.floor((template.duration_range[0] + template.duration_range[1]) / 2)
      }));
    }
  };

  const createSessionMutation = useMutation({
    mutationFn: async ({ formData, file }) => {
      if (!isAdmin) throw new Error('FORBIDDEN');
      
      if (!validateForm()) {
        throw new Error('VALIDATION_FAILED');
      }
      
      const { file_url: videoUrl } = await base44.integrations.Core.UploadFile({ file });
      
      // Generate slug
      const slug = `${formData.program_series}-${formData.series_index}-${formData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      
      const newSession = await base44.entities.Session.create({
        title: formData.title,
        description: formData.description,
        duration_minutes: formData.duration_minutes,
        equipment_needed: formData.equipment_needed,
        focus_areas: formData.focus_areas,
        thumbnail_prompt: formData.thumbnail_prompt,
        steps: formData.steps, // Already structured
        is_premium: formData.is_premium,
        program_series: formData.program_series,
        series_index: formData.series_index,
        level_hint: formData.level_hint,
        level: "beginner", // Default, not used for difficulty logic
        video_url: videoUrl,
        thumbnail_url: videoUrl, // Will be replaced with actual thumbnail
        slug: slug,
        archived: false
      });
      
      console.log('🎯 admin_session_created', {
        program_series: formData.program_series,
        series_index: formData.series_index,
        duration_minutes: formData.duration_minutes,
        equipment: formData.equipment_needed,
        focus_areas: formData.focus_areas
      });
      
      return newSession;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['sessions']);
      setShowCreateModal(false);
      resetForm();
    },
    onError: (error) => {
      if (error.message === 'FORBIDDEN') {
        navigate(createPageUrl("Library"));
      } else if (error.message === 'VALIDATION_FAILED') {
        console.error('Validation errors:', validationErrors);
      }
    }
  });

  const updateSessionMutation = useMutation({
    mutationFn: async ({ sessionId, updates }) => {
      if (!isAdmin) throw new Error('FORBIDDEN');
      
      if (!validateForm()) {
        throw new Error('VALIDATION_FAILED');
      }
      
      return await base44.entities.Session.update(sessionId, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['sessions']);
      setShowEditModal(false);
      setEditingSession(null);
    },
  });

  const deleteSessionMutation = useMutation({
    mutationFn: async (sessionId) => {
      if (!isAdmin) throw new Error('FORBIDDEN');
      await base44.entities.Session.update(sessionId, { archived: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['sessions']);
    },
  });

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      duration_minutes: 15,
      equipment_needed: [],
      focus_areas: [],
      thumbnail_prompt: "",
      steps: [],
      is_premium: false,
      program_series: "",
      series_index: 1,
      level_hint: "",
    });
    setValidationErrors({});
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const fileInput = document.getElementById('video-file');
    const file = fileInput?.files[0];
    
    if (!file) {
      alert("Please select a video file");
      return;
    }
    
    // File validation
    if (file.size > 500 * 1024 * 1024) {
      alert("File size must be under 500MB");
      return;
    }
    
    if (!validateForm()) {
      alert("Please fix validation errors before submitting");
      return;
    }
    
    setUploading(true);
    await createSessionMutation.mutateAsync({ formData, file });
    setUploading(false);
  };

  const toggleArrayItem = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter(item => item !== value)
        : [...prev[field], value]
    }));
  };

  const openEditModal = (session) => {
    setEditingSession(session);
    setFormData({
      title: session.title,
      description: session.description || "",
      duration_minutes: session.duration_minutes,
      equipment_needed: session.equipment_needed || [],
      focus_areas: session.focus_areas || [],
      thumbnail_prompt: session.thumbnail_prompt || "",
      steps: session.steps || [],
      is_premium: session.is_premium || false,
      program_series: session.program_series || "",
      series_index: session.series_index || 1,
      level_hint: session.level_hint || "",
    });
    setShowEditModal(true);
  };

  const activeSessions = sessions.filter(s => !s.archived);
  
  // Group by program series
  const sessionsByProgram = activeSessions.reduce((acc, session) => {
    const key = session.program_series || 'uncategorized';
    if (!acc[key]) acc[key] = [];
    acc[key].push(session);
    return acc;
  }, {});

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md bg-slate-900/50 border-slate-800">
          <CardContent className="p-8 text-center">
            <Shield className="w-16 h-16 mx-auto mb-4 text-slate-600" />
            <h2 className="text-2xl font-bold mb-2 text-white">Admin Access Required</h2>
            <p className="text-slate-400 mb-6">
              You don't have permission to manage videos.
            </p>
            <Button onClick={() => navigate(createPageUrl("Library"))}>
              Back to Library
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6" style={{ paddingBottom: '120px' }}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(createPageUrl("Library"))}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold gradient-text">Admin: Session Manager</h1>
              <p className="text-slate-400">Aligned with Pilates program specification</p>
            </div>
          </div>
          <Button
            onClick={() => {
              resetForm();
              setShowCreateModal(true);
            }}
            className="bg-gradient-to-r from-purple-500 to-pink-500"
          >
            <Plus className="w-4 h-4 mr-2" /> Add Session
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-purple-400">{activeSessions.length}</div>
              <div className="text-sm text-slate-400">Total Sessions</div>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-green-400">{Object.keys(sessionsByProgram).length}</div>
              <div className="text-sm text-slate-400">Program Series</div>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-pink-400">{activeSessions.filter(s => s.is_premium).length}</div>
              <div className="text-sm text-slate-400">Premium Sessions</div>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-orange-400">{sessions.filter(s => s.archived).length}</div>
              <div className="text-sm text-slate-400">Archived</div>
            </CardContent>
          </Card>
        </div>

        {/* Sessions by Program Series */}
        {Object.entries(sessionsByProgram).map(([seriesKey, programSessions]) => {
          const template = PROGRAM_TEMPLATES[seriesKey];
          const sortedSessions = programSessions.sort((a, b) => (a.series_index || 0) - (b.series_index || 0));
          
          return (
            <Card key={seriesKey} className="bg-slate-900/50 border-slate-800">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{template?.name || seriesKey}</CardTitle>
                  <Badge variant="outline">{sortedSessions.length} / 10 sessions</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sortedSessions.map((session) => (
                    <Card key={session.id} className="bg-slate-800/50 border-slate-700 group">
                      <CardHeader className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <Badge className="mb-2 bg-purple-500/20 text-purple-400">{session.series_index}/10</Badge>
                            <h3 className="font-semibold text-sm">{session.title}</h3>
                          </div>
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0"
                              onClick={() => openEditModal(session)}
                            >
                              <Edit className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0 text-red-400"
                              onClick={() => deleteSessionMutation.mutate(session.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="outline" className="text-xs">{session.duration_minutes}min</Badge>
                          {session.level_hint && (
                            <Badge variant="outline" className="text-xs">{session.level_hint}</Badge>
                          )}
                          {session.is_premium && (
                            <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs">PRO</Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}

        {/* Create Modal */}
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="max-w-4xl bg-slate-900 border-slate-800 text-white max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Session</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label>Program Series *</Label>
                  <Select 
                    value={formData.program_series} 
                    onValueChange={handleProgramSeriesChange}
                  >
                    <SelectTrigger className="bg-slate-800 border-slate-700">
                      <SelectValue placeholder="Select program series" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700 max-h-[300px]">
                      {Object.entries(PROGRAM_TEMPLATES).map(([key, template]) => (
                        <SelectItem key={key} value={key}>{template.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {validationErrors.program_series && (
                    <div className="text-red-400 text-sm mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {validationErrors.program_series}
                    </div>
                  )}
                </div>

                <div>
                  <Label>Series Index (1-10) *</Label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.series_index}
                    onChange={(e) => setFormData({ ...formData, series_index: parseInt(e.target.value) })}
                    className="bg-slate-800 border-slate-700"
                  />
                  {validationErrors.series_index && (
                    <div className="text-red-400 text-sm mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {validationErrors.series_index}
                    </div>
                  )}
                </div>

                <div>
                  <Label>Duration (minutes) *</Label>
                  <Input
                    type="number"
                    min="8"
                    max="25"
                    value={formData.duration_minutes}
                    onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
                    className="bg-slate-800 border-slate-700"
                  />
                  {validationErrors.duration_minutes && (
                    <div className="text-red-400 text-sm mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {validationErrors.duration_minutes}
                    </div>
                  )}
                </div>

                <div className="col-span-2">
                  <Label>Title (3-80 chars) *</Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="bg-slate-800 border-slate-700"
                    placeholder="e.g., Core Foundation Flow"
                  />
                  {validationErrors.title && (
                    <div className="text-red-400 text-sm mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {validationErrors.title}
                    </div>
                  )}
                </div>
                
                <div className="col-span-2">
                  <Label>Description (30-600 chars) *</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="bg-slate-800 border-slate-700"
                    rows={3}
                    placeholder="Detailed description of the workout..."
                  />
                  <div className="text-xs text-slate-400 mt-1">{formData.description.length} / 600 characters</div>
                  {validationErrors.description && (
                    <div className="text-red-400 text-sm mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {validationErrors.description}
                    </div>
                  )}
                </div>

                <div className="col-span-2">
                  <Label>Focus Areas *</Label>
                  <div className="grid grid-cols-4 gap-2 mt-2">
                    {FOCUS_AREAS_OPTIONS.map(area => (
                      <Button
                        key={area}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => toggleArrayItem('focus_areas', area)}
                        className={formData.focus_areas.includes(area) ? 'bg-purple-500/20 border-purple-500' : 'border-slate-700'}
                      >
                        {area}
                      </Button>
                    ))}
                  </div>
                  {validationErrors.focus_areas && (
                    <div className="text-red-400 text-sm mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {validationErrors.focus_areas}
                    </div>
                  )}
                </div>

                <div className="col-span-2">
                  <Label>Equipment</Label>
                  <div className="grid grid-cols-6 gap-2 mt-2">
                    {EQUIPMENT_OPTIONS.map(eq => (
                      <Button
                        key={eq}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => toggleArrayItem('equipment_needed', eq)}
                        className={formData.equipment_needed.includes(eq) ? 'bg-purple-500/20 border-purple-500' : 'border-slate-700'}
                      >
                        {eq}
                      </Button>
                    ))}
                  </div>
                  {validationErrors.equipment_needed && (
                    <div className="text-red-400 text-sm mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {validationErrors.equipment_needed}
                    </div>
                  )}
                </div>

                <div className="col-span-2">
                  <Label>Exercise Steps * (Structured Picker)</Label>
                  <ExercisePicker
                    steps={formData.steps}
                    onStepsChange={(newSteps) => setFormData({ ...formData, steps: newSteps })}
                    programSeries={formData.program_series}
                    focusAreas={formData.focus_areas}
                  />
                  {validationErrors.steps && (
                    <div className="text-red-400 text-sm mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {validationErrors.steps}
                    </div>
                  )}
                </div>

                <div>
                  <Label>Level Hint (optional)</Label>
                  <Select 
                    value={formData.level_hint} 
                    onValueChange={(value) => setFormData({ ...formData, level_hint: value })}
                  >
                    <SelectTrigger className="bg-slate-800 border-slate-700">
                      <SelectValue placeholder="Select level hint" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      {LEVEL_HINTS.map(hint => (
                        <SelectItem key={hint} value={hint}>{hint}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="text-xs text-slate-400 mt-1">Display only - AI handles difficulty</div>
                </div>

                <div>
                  <Label>Thumbnail Prompt (optional)</Label>
                  <Input
                    value={formData.thumbnail_prompt}
                    onChange={(e) => setFormData({ ...formData, thumbnail_prompt: e.target.value })}
                    className="bg-slate-800 border-slate-700"
                    placeholder="e.g., pilates ring core squeeze"
                  />
                </div>

                <div className="col-span-2 flex items-center justify-between p-3 bg-slate-800 rounded-lg">
                  <Label>Premium Content</Label>
                  <Switch
                    checked={formData.is_premium}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_premium: checked })}
                  />
                </div>

                <div className="col-span-2">
                  <Label>Video File *</Label>
                  <Input
                    id="video-file"
                    type="file"
                    accept="video/mp4,video/webm"
                    className="bg-slate-800 border-slate-700"
                  />
                  <p className="text-xs text-slate-500 mt-1">Max 500MB • .mp4, .webm • Min 720p</p>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1"
                  disabled={uploading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500"
                  disabled={uploading}
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Create Session
                    </>
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
