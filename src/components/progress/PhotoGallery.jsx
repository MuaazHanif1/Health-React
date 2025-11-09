import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Camera } from "lucide-react";
import { format } from "date-fns";

export default function PhotoGallery({ measurements }) {
  const photosWithMeasurements = measurements.filter(m => m.photo_front_url || m.photo_side_url);

  if (photosWithMeasurements.length === 0) {
    return (
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-purple-400" />
            Progress Photos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Camera className="w-12 h-12 mx-auto mb-3 text-slate-600" />
            <p className="text-slate-400">No progress photos yet</p>
            <p className="text-sm text-slate-500 mt-1">Add front and side photos when logging measurements</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-slate-900/50 border-slate-800">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="w-5 h-5 text-purple-400" />
          Progress Photos ({photosWithMeasurements.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {photosWithMeasurements.map((measurement) => (
            <div key={measurement.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                  {format(new Date(measurement.date), 'MMMM d, yyyy')}
                </Badge>
                {measurement.weight_kg && (
                  <span className="text-sm text-slate-400">Weight: {measurement.weight_kg} kg</span>
                )}
              </div>
              
              <div className="grid md:grid-cols-2 gap-4">
                {measurement.photo_front_url && (
                  <div className="relative group">
                    <div className="aspect-[3/4] rounded-lg overflow-hidden bg-slate-800">
                      <img
                        src={measurement.photo_front_url}
                        alt="Front view"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="absolute bottom-2 left-2">
                      <Badge className="bg-purple-500/80 text-white border-none">Front</Badge>
                    </div>
                  </div>
                )}
                
                {measurement.photo_side_url && (
                  <div className="relative group">
                    <div className="aspect-[3/4] rounded-lg overflow-hidden bg-slate-800">
                      <img
                        src={measurement.photo_side_url}
                        alt="Side view"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="absolute bottom-2 left-2">
                      <Badge className="bg-pink-500/80 text-white border-none">Side</Badge>
                    </div>
                  </div>
                )}
              </div>

              {measurement.notes && (
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <p className="text-sm text-slate-300">{measurement.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}