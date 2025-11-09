import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, GripVertical, Trash2, Search, AlertCircle, Info, Loader2 } from "lucide-react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";

const UNIT_OPTIONS = ["reps", "seconds", "breaths", "hold"];
const SIDE_OPTIONS = [
  { value: "none", label: "None" },
  { value: "per-side", label: "Per Side" },
  { value: "left", label: "Left" },
  { value: "right", label: "Right" }
];

export default function ExercisePicker({ steps, onStepsChange, programSeries, focusAreas }) {
  const queryClient = useQueryClient();
  const [showAddStep, setShowAddStep] = useState(false);
  const [showAddRound, setShowAddRound] = useState(false);
  const [showCreateExercise, setShowCreateExercise] = useState(false);
  const [showAllExercises, setShowAllExercises] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [newStep, setNewStep] = useState({
    exercise_id: "",
    exercise_name: "",
    value: null,
    unit: "reps",
    side: "none"
  });
  
  const [newRound, setNewRound] = useState({
    rounds: 3,
    block: []
  });
  
  const [newExercise, setNewExercise] = useState({
    name: "",
    focus_areas: [],
    equipment: [],
    tags: [],
    default_unit: "reps",
    default_value: 10,
    description: "",
    mapped_goals: []
  });

  const { data: exercises = [] } = useQuery({
    queryKey: ['exercises'],
    queryFn: () => base44.entities.Exercise.list(),
    initialData: [],
  });

  const createExerciseMutation = useMutation({
    mutationFn: (data) => base44.entities.Exercise.create(data),
    onSuccess: (newEx) => {
      queryClient.invalidateQueries(['exercises']);
      setShowCreateExercise(false);
      setNewExercise({
        name: "",
        focus_areas: [],
        equipment: [],
        tags: [],
        default_unit: "reps",
        default_value: 10,
        description: "",
        mapped_goals: []
      });
      // Auto-select the newly created exercise
      setNewStep({
        ...newStep,
        exercise_id: newEx.id,
        exercise_name: newEx.name,
        value: newEx.default_value,
        unit: newEx.default_unit
      });
    },
  });

  // Filter exercises based on program_series and focus_areas
  const filteredExercises = exercises.filter(ex => {
    if (!ex.is_active) return false;
    
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesName = ex.name.toLowerCase().includes(query);
      const matchesTags = ex.tags?.some(t => t.toLowerCase().includes(query));
      if (!matchesName && !matchesTags) return false;
    }
    
    // If "Show all" is enabled, skip goal/focus filtering
    if (showAllExercises) return true;
    
    // Filter by goal
    if (programSeries && ex.mapped_goals?.length > 0) {
      if (!ex.mapped_goals.includes(programSeries)) return false;
    }
    
    // Filter by focus areas (if any selected)
    if (focusAreas?.length > 0 && ex.focus_areas?.length > 0) {
      const hasMatch = ex.focus_areas.some(f => focusAreas.includes(f));
      if (!hasMatch) return false;
    }
    
    return true;
  });

  const handleAddStep = () => {
    if (!newStep.exercise_id) return;
    
    const exercise = exercises.find(ex => ex.id === newStep.exercise_id);
    
    onStepsChange([...steps, {
      type: "exercise",
      exercise_id: newStep.exercise_id,
      exercise_name: newStep.exercise_name || exercise?.name,
      value: newStep.value,
      unit: newStep.unit,
      side: newStep.side
    }]);
    
    setNewStep({
      exercise_id: "",
      exercise_name: "",
      value: null,
      unit: "reps",
      side: "none"
    });
    setShowAddStep(false);
    setSearchQuery("");
  };

  const handleAddRound = () => {
    if (newRound.block.length === 0) return;
    
    onStepsChange([...steps, {
      type: "rounds",
      rounds: newRound.rounds,
      block: newRound.block
    }]);
    
    setNewRound({ rounds: 3, block: [] });
    setShowAddRound(false);
  };

  const handleAddToRoundBlock = () => {
    if (!newStep.exercise_id) return;
    
    const exercise = exercises.find(ex => ex.id === newStep.exercise_id);
    
    setNewRound({
      ...newRound,
      block: [...newRound.block, {
        exercise_id: newStep.exercise_id,
        exercise_name: newStep.exercise_name || exercise?.name,
        value: newStep.value,
        unit: newStep.unit,
        side: newStep.side
      }]
    });
    
    setNewStep({
      exercise_id: "",
      exercise_name: "",
      value: null,
      unit: "reps",
      side: "none"
    });
    setSearchQuery("");
  };

  const handleRemoveStep = (index) => {
    onStepsChange(steps.filter((_, i) => i !== index));
  };

  const handleRemoveFromBlock = (index) => {
    setNewRound({
      ...newRound,
      block: newRound.block.filter((_, i) => i !== index)
    });
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    
    const items = Array.from(steps);
    const [reordered] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reordered);
    
    onStepsChange(items);
  };

  const handleExerciseSelect = (exerciseId) => {
    const exercise = exercises.find(ex => ex.id === exerciseId);
    if (exercise) {
      setNewStep({
        exercise_id: exercise.id,
        exercise_name: exercise.name,
        value: exercise.default_value,
        unit: exercise.default_unit,
        side: "none"
      });
    }
  };

  const getTotalDuration = () => {
    let total = 0;
    steps.forEach(step => {
      if (step.type === "exercise" && step.unit === "seconds") {
        total += step.value || 0;
        if (step.side === "per-side") total *= 2;
      } else if (step.type === "rounds" && step.block) {
        step.block.forEach(ex => {
          if (ex.unit === "seconds") {
            let val = ex.value || 0;
            if (ex.side === "per-side") val *= 2;
            total += val * (step.rounds || 1);
          }
        });
      }
    });
    return Math.round(total / 60);
  };

  const toggleArrayItem = (array, item) => {
    return array.includes(item) ? array.filter(i => i !== item) : [...array, item];
  };

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="flex flex-wrap gap-3 items-center">
        <Button
          type="button"
          onClick={() => setShowAddStep(true)}
          variant="outline"
          className="bg-purple-500/10 border-purple-500 text-purple-400 hover:bg-purple-500/20"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Step
        </Button>
        <Button
          type="button"
          onClick={() => setShowAddRound(true)}
          variant="outline"
          className="bg-pink-500/10 border-pink-500 text-pink-400 hover:bg-pink-500/20"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Round Block
        </Button>
        
        <div className="flex-1" />
        
        {steps.length > 0 && (
          <Badge variant="outline" className="text-slate-400">
            <Info className="w-3 h-3 mr-1" />
            Est. Duration: ~{getTotalDuration()}min
          </Badge>
        )}
      </div>

      {/* Steps List with Drag-and-Drop */}
      {steps.length > 0 ? (
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="steps">
            {(provided) => (
              <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                {steps.map((step, index) => (
                  <Draggable key={`step-${index}`} draggableId={`step-${index}`} index={index}>
                    {(provided) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        className="bg-slate-800/50 border border-slate-700 rounded-lg p-3"
                      >
                        <div className="flex items-center gap-3">
                          <div {...provided.dragHandleProps}>
                            <GripVertical className="w-4 h-4 text-slate-500 cursor-move" />
                          </div>
                          
                          <div className="flex-1">
                            {step.type === "rounds" ? (
                              <div>
                                <Badge className="bg-pink-500/20 text-pink-400 border-pink-500/30 mb-2">
                                  {step.rounds}× Round
                                </Badge>
                                <div className="ml-4 space-y-1">
                                  {step.block?.map((ex, i) => (
                                    <div key={i} className="text-sm text-slate-300">
                                      • {ex.exercise_name}: {ex.value} {ex.unit} {ex.side !== "none" ? `(${ex.side})` : ""}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <div className="text-slate-200">
                                {step.exercise_name}: <strong>{step.value} {step.unit}</strong>
                                {step.side !== "none" && <span className="text-slate-400"> ({step.side})</span>}
                              </div>
                            )}
                          </div>
                          
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveStep(index)}
                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      ) : (
        <div className="text-center py-8 bg-slate-800/30 rounded-lg border border-slate-700 border-dashed">
          <p className="text-slate-400 text-sm">No steps added yet. Click "+ Add Step" to start building your session.</p>
        </div>
      )}

      {/* Add Step Dialog */}
      <Dialog open={showAddStep} onOpenChange={setShowAddStep}>
        <DialogContent className="max-w-2xl bg-slate-900 border-slate-800 text-white max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Exercise Step</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Search & Filter Toggle */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Search exercises..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-slate-800 border-slate-700"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowAllExercises(!showAllExercises)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  {showAllExercises ? "✓ Showing all exercises" : "Filter by goal/focus"}
                </Button>
                <Badge variant="outline" className="text-xs text-slate-400">
                  {filteredExercises.length} exercises
                </Badge>
              </div>
            </div>

            {/* Exercise Dropdown */}
            <div>
              <Label>Exercise *</Label>
              <Select value={newStep.exercise_id} onValueChange={handleExerciseSelect}>
                <SelectTrigger className="bg-slate-800 border-slate-700">
                  <SelectValue placeholder="Select exercise..." />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 max-h-[300px]">
                  <div className="sticky top-0 bg-slate-800 p-2 border-b border-slate-700">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full border-green-500 text-green-400 hover:bg-green-500/10"
                      onClick={() => {
                        setShowCreateExercise(true);
                        setShowAddStep(false);
                      }}
                    >
                      <Plus className="w-3 h-3 mr-2" />
                      Create New Exercise
                    </Button>
                  </div>
                  {filteredExercises.map(ex => (
                    <SelectItem key={ex.id} value={ex.id}>
                      <div className="flex items-center gap-2">
                        <span>{ex.name}</span>
                        <span className="text-xs text-slate-500">
                          ({ex.default_value} {ex.default_unit})
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Value & Unit */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Value *</Label>
                <Input
                  type="number"
                  min="1"
                  value={newStep.value || ""}
                  onChange={(e) => setNewStep({ ...newStep, value: parseInt(e.target.value) })}
                  className="bg-slate-800 border-slate-700"
                  placeholder="e.g., 10"
                />
              </div>
              <div>
                <Label>Unit *</Label>
                <Select value={newStep.unit} onValueChange={(value) => setNewStep({ ...newStep, unit: value })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    {UNIT_OPTIONS.map(unit => (
                      <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Side */}
            <div>
              <Label>Side</Label>
              <Select value={newStep.side} onValueChange={(value) => setNewStep({ ...newStep, side: value })}>
                <SelectTrigger className="bg-slate-800 border-slate-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {SIDE_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowAddStep(false);
                  setNewStep({ exercise_id: "", exercise_name: "", value: null, unit: "reps", side: "none" });
                  setSearchQuery("");
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleAddStep}
                disabled={!newStep.exercise_id || !newStep.value}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500"
              >
                Add Step
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Round Block Dialog */}
      <Dialog open={showAddRound} onOpenChange={setShowAddRound}>
        <DialogContent className="max-w-3xl bg-slate-900 border-slate-800 text-white max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Round Block</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Rounds Count */}
            <div>
              <Label>Number of Rounds *</Label>
              <Input
                type="number"
                min="1"
                max="10"
                value={newRound.rounds}
                onChange={(e) => setNewRound({ ...newRound, rounds: parseInt(e.target.value) })}
                className="bg-slate-800 border-slate-700"
              />
            </div>

            {/* Block Exercises */}
            <div>
              <Label className="mb-2 block">Exercises in Block *</Label>
              {newRound.block.length > 0 && (
                <div className="space-y-2 mb-4">
                  {newRound.block.map((ex, index) => (
                    <div key={index} className="bg-slate-800/50 border border-slate-700 rounded-lg p-3 flex items-center justify-between">
                      <div className="text-sm text-slate-200">
                        {ex.exercise_name}: {ex.value} {ex.unit} {ex.side !== "none" ? `(${ex.side})` : ""}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveFromBlock(index)}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Add Exercise to Block */}
              <Card className="bg-slate-800/30 border-slate-700 p-4 space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="Search exercises..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-slate-800 border-slate-700"
                  />
                </div>
                
                <Select value={newStep.exercise_id} onValueChange={handleExerciseSelect}>
                  <SelectTrigger className="bg-slate-800 border-slate-700">
                    <SelectValue placeholder="Select exercise..." />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700 max-h-[200px]">
                    {filteredExercises.map(ex => (
                      <SelectItem key={ex.id} value={ex.id}>{ex.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    type="number"
                    min="1"
                    placeholder="Value"
                    value={newStep.value || ""}
                    onChange={(e) => setNewStep({ ...newStep, value: parseInt(e.target.value) })}
                    className="bg-slate-800 border-slate-700"
                  />
                  <Select value={newStep.unit} onValueChange={(value) => setNewStep({ ...newStep, unit: value })}>
                    <SelectTrigger className="bg-slate-800 border-slate-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      {UNIT_OPTIONS.map(unit => (
                        <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={newStep.side} onValueChange={(value) => setNewStep({ ...newStep, side: value })}>
                    <SelectTrigger className="bg-slate-800 border-slate-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      {SIDE_OPTIONS.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddToRoundBlock}
                  disabled={!newStep.exercise_id || !newStep.value}
                  className="w-full bg-purple-500/20 text-purple-400 hover:bg-purple-500/30"
                >
                  <Plus className="w-3 h-3 mr-2" />
                  Add to Block
                </Button>
              </Card>
            </div>

            <div className="flex gap-3 pt-4 border-t border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowAddRound(false);
                  setNewRound({ rounds: 3, block: [] });
                  setNewStep({ exercise_id: "", exercise_name: "", value: null, unit: "reps", side: "none" });
                  setSearchQuery("");
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleAddRound}
                disabled={newRound.block.length === 0}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500"
              >
                Add Round Block
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Exercise Dialog */}
      <Dialog open={showCreateExercise} onOpenChange={setShowCreateExercise}>
        <DialogContent className="max-w-2xl bg-slate-900 border-slate-800 text-white max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Exercise</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>Exercise Name * (3-40 chars)</Label>
              <Input
                value={newExercise.name}
                onChange={(e) => setNewExercise({ ...newExercise, name: e.target.value })}
                className="bg-slate-800 border-slate-700"
                placeholder="e.g., Plank Hold"
                maxLength={40}
              />
            </div>

            <div>
              <Label>Focus Areas * (select at least 1)</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {["core", "posture", "back", "flexibility", "hips_glutes", "legs", "arms", "balance", "cardio", "breath", "mobility", "strength", "endurance", "obliques"].map(area => (
                  <Button
                    key={area}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setNewExercise({ ...newExercise, focus_areas: toggleArrayItem(newExercise.focus_areas, area) })}
                    className={newExercise.focus_areas.includes(area) ? 'bg-purple-500/20 border-purple-500' : 'border-slate-700'}
                  >
                    {area}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <Label>Equipment</Label>
              <div className="grid grid-cols-4 gap-2 mt-2">
                {["mat", "ring", "bands", "blocks", "ball", "none"].map(eq => (
                  <Button
                    key={eq}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setNewExercise({ ...newExercise, equipment: toggleArrayItem(newExercise.equipment, eq) })}
                    className={newExercise.equipment.includes(eq) ? 'bg-pink-500/20 border-pink-500' : 'border-slate-700'}
                  >
                    {eq}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Default Unit *</Label>
                <Select value={newExercise.default_unit} onValueChange={(value) => setNewExercise({ ...newExercise, default_unit: value })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    {UNIT_OPTIONS.map(unit => (
                      <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Default Value</Label>
                <Input
                  type="number"
                  min="1"
                  value={newExercise.default_value || ""}
                  onChange={(e) => setNewExercise({ ...newExercise, default_value: parseInt(e.target.value) })}
                  className="bg-slate-800 border-slate-700"
                />
              </div>
            </div>

            <div>
              <Label>Description (optional, 0-160 chars)</Label>
              <Input
                value={newExercise.description}
                onChange={(e) => setNewExercise({ ...newExercise, description: e.target.value })}
                className="bg-slate-800 border-slate-700"
                maxLength={160}
              />
            </div>

            <div className="flex items-center gap-2 p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
              <input
                type="checkbox"
                checked={programSeries ? newExercise.mapped_goals.includes(programSeries) : false}
                onChange={(e) => {
                  if (programSeries) {
                    setNewExercise({
                      ...newExercise,
                      mapped_goals: e.target.checked ? [programSeries] : []
                    });
                  }
                }}
                className="w-4 h-4"
                disabled={!programSeries}
              />
              <Label className="text-sm cursor-pointer">
                Add to current program series {programSeries ? `(${programSeries})` : "(select a series first)"}
              </Label>
            </div>

            <div className="flex gap-3 pt-4 border-t border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowCreateExercise(false);
                  setShowAddStep(true);
                  setNewExercise({
                    name: "",
                    focus_areas: [],
                    equipment: [],
                    tags: [],
                    default_unit: "reps",
                    default_value: 10,
                    description: "",
                    mapped_goals: []
                  });
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => createExerciseMutation.mutate(newExercise)}
                disabled={!newExercise.name || newExercise.name.length < 3 || newExercise.focus_areas.length === 0 || createExerciseMutation.isLoading}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500"
              >
                {createExerciseMutation.isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>Create Exercise</>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}