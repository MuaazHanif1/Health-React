import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { base44 } from "@/api/base44Client";
import { Upload, X, Loader2 } from "lucide-react";
import { format } from "date-fns";

export default function MeasurementForm({ onSubmit, onCancel, heightCm }) {
  const [loading, setLoading] = useState(false);
  const [uploadingFront, setUploadingFront] = useState(false);
  const [uploadingSide, setUploadingSide] = useState(false);
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    weight_kg: "",
    waist_cm: "",
    hips_cm: "",
    belly_cm: "",
    chest_cm: "",
    thigh_cm: "",
    body_fat_percent: "",
    photo_front_url: "",
    photo_side_url: "",
    notes: ""
  });

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePhotoUpload = async (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === 'front') setUploadingFront(true);
    else setUploadingSide(true);
    
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      handleChange(type === 'front' ? "photo_front_url" : "photo_side_url", file_url);
    } catch (error) {
      console.error("Error uploading photo:", error);
    }
    
    if (type === 'front') setUploadingFront(false);
    else setUploadingSide(false);
  };

  const handleSubmit = async () => {
    setLoading(true);
    const cleanData = {};
    Object.keys(formData).forEach(key => {
      if (formData[key] !== "" && formData[key] !== null && formData[key] !== undefined) {
        cleanData[key] = formData[key];
      }
    });
    await onSubmit(cleanData);
    setLoading(false);
  };

  return (
    <Card className="bg-slate-900/50 border-slate-800">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>New Measurement</CardTitle>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Date */}
        <div>
          <Label className="block text-sm font-semibold text-slate-200 mb-2">Date</Label>
          <Input
            type="date"
            value={formData.date}
            onChange={(e) => handleChange("date", e.target.value)}
            className="bg-slate-800 border-slate-700 text-white"
          />
        </div>

        {/* Measurements Grid */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="block text-sm font-semibold text-slate-200 mb-2">Weight (kg)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.weight_kg}
                onChange={(e) => handleChange("weight_kg", parseFloat(e.target.value))}
                className="bg-slate-800 border-slate-700 text-white"
                placeholder="e.g. 70.5"
              />
            </div>
            <div>
              <Label className="block text-sm font-semibold text-slate-200 mb-2">Body Fat (%)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.body_fat_percent}
                onChange={(e) => handleChange("body_fat_percent", parseFloat(e.target.value))}
                className="bg-slate-800 border-slate-700 text-white"
                placeholder="e.g. 25.0"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <Label className="block text-sm font-semibold text-slate-200 mb-2">Waist (cm)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.waist_cm}
                onChange={(e) => handleChange("waist_cm", parseFloat(e.target.value))}
                className="bg-slate-800 border-slate-700 text-white"
                placeholder="e.g. 80"
              />
            </div>
            <div>
              <Label className="block text-sm font-semibold text-slate-200 mb-2">Belly (cm)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.belly_cm}
                onChange={(e) => handleChange("belly_cm", parseFloat(e.target.value))}
                className="bg-slate-800 border-slate-700 text-white"
                placeholder="e.g. 85"
              />
            </div>
            <div>
              <Label className="block text-sm font-semibold text-slate-200 mb-2">Hips (cm)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.hips_cm}
                onChange={(e) => handleChange("hips_cm", parseFloat(e.target.value))}
                className="bg-slate-800 border-slate-700 text-white"
                placeholder="e.g. 95"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="block text-sm font-semibold text-slate-200 mb-2">Chest (cm)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.chest_cm}
                onChange={(e) => handleChange("chest_cm", parseFloat(e.target.value))}
                className="bg-slate-800 border-slate-700 text-white"
                placeholder="e.g. 90"
              />
            </div>
            <div>
              <Label className="block text-sm font-semibold text-slate-200 mb-2">Thigh (cm)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.thigh_cm}
                onChange={(e) => handleChange("thigh_cm", parseFloat(e.target.value))}
                className="bg-slate-800 border-slate-700 text-white"
                placeholder="e.g. 55"
              />
            </div>
          </div>
        </div>

        {/* Photo Uploads */}
        <div className="grid md:grid-cols-2 gap-4">
          {/* Front Photo */}
          <div>
            <Label className="block text-sm font-semibold text-slate-200 mb-2">
              Front Photo <span className="text-slate-400 font-normal">(optional)</span>
            </Label>
            <div>
              {formData.photo_front_url ? (
                <div className="relative">
                  <img src={formData.photo_front_url} alt="Front" className="w-full h-48 object-cover rounded-lg" />
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={() => handleChange("photo_front_url", "")}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-700 rounded-lg cursor-pointer hover:border-purple-500 transition-colors bg-slate-800/50">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handlePhotoUpload(e, 'front')}
                    className="hidden"
                  />
                  {uploadingFront ? (
                    <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-slate-400 mb-2" />
                      <span className="text-sm text-slate-400">Upload Photo</span>
                    </>
                  )}
                </label>
              )}
            </div>
          </div>

          {/* Side Photo */}
          <div>
            <Label className="block text-sm font-semibold text-slate-200 mb-2">
              Side Photo <span className="text-slate-400 font-normal">(optional)</span>
            </Label>
            <div>
              {formData.photo_side_url ? (
                <div className="relative">
                  <img src={formData.photo_side_url} alt="Side" className="w-full h-48 object-cover rounded-lg" />
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={() => handleChange("photo_side_url", "")}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-700 rounded-lg cursor-pointer hover:border-pink-500 transition-colors bg-slate-800/50">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handlePhotoUpload(e, 'side')}
                    className="hidden"
                  />
                  {uploadingSide ? (
                    <Loader2 className="w-8 h-8 text-pink-400 animate-spin" />
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-slate-400 mb-2" />
                      <span className="text-sm text-slate-400">Upload Photo</span>
                    </>
                  )}
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Notes */}
        <div>
          <Label className="block text-sm font-semibold text-slate-200 mb-2">
            Notes <span className="text-slate-400 font-normal">(optional)</span>
          </Label>
          <Textarea
            value={formData.notes}
            onChange={(e) => handleChange("notes", e.target.value)}
            className="bg-slate-800 border-slate-700 text-white"
            placeholder="How are you feeling? Any observations..."
            rows={3}
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={onCancel}
            className="flex-1 border-slate-700 hover:bg-slate-800"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
          >
            {loading ? "Saving..." : "Save Measurement"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}