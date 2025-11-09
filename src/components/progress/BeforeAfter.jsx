import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Camera, Calendar } from "lucide-react";
import { format, differenceInDays } from "date-fns";

export default function BeforeAfter({ profile, measurements }) {
  // Get initial photos from profile
  const initialFront = profile?.initial_photo_front_url;
  const initialSide = profile?.initial_photo_side_url;
  
  // Get latest photos from measurements
  const latestWithPhotos = measurements.find(m => m.photo_front_url || m.photo_side_url);
  const latestFront = latestWithPhotos?.photo_front_url;
  const latestSide = latestWithPhotos?.photo_side_url;

  const hasBeforePhotos = initialFront || initialSide;
  const hasAfterPhotos = latestFront || latestSide;

  const daysSinceStart = latestWithPhotos && profile?.created_date 
    ? differenceInDays(new Date(latestWithPhotos.date), new Date(profile.created_date))
    : 0;

  if (!hasBeforePhotos && !hasAfterPhotos) {
    return (
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-purple-400" />
            Before & After Photos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <Camera className="w-16 h-16 mx-auto mb-4 text-slate-600" />
            <p className="text-slate-400 mb-2">No progress photos yet</p>
            <p className="text-sm text-slate-500">Add photos during onboarding and measurements to track visual progress</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-slate-900/50 border-slate-800">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-purple-400" />
            Before & After
          </CardTitle>
          {daysSinceStart > 0 && (
            <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
              <Calendar className="w-3 h-3 mr-1" />
              {daysSinceStart} days
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Front Comparison */}
        {(initialFront || latestFront) && (
          <div>
            <div className="text-sm font-semibold text-slate-400 mb-2">Front View</div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-slate-500 mb-2">Before</div>
                {initialFront ? (
                  <div className="aspect-[3/4] rounded-lg overflow-hidden bg-slate-800">
                    <img
                      src={initialFront}
                      alt="Before - Front"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="aspect-[3/4] rounded-lg bg-slate-800/50 border-2 border-dashed border-slate-700 flex items-center justify-center">
                    <Camera className="w-8 h-8 text-slate-600" />
                  </div>
                )}
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-2">
                  After {latestWithPhotos && `(${format(new Date(latestWithPhotos.date), 'MMM d')})`}
                </div>
                {latestFront ? (
                  <div className="aspect-[3/4] rounded-lg overflow-hidden bg-slate-800 ring-2 ring-purple-500">
                    <img
                      src={latestFront}
                      alt="After - Front"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="aspect-[3/4] rounded-lg bg-slate-800/50 border-2 border-dashed border-slate-700 flex items-center justify-center">
                    <Camera className="w-8 h-8 text-slate-600" />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Side Comparison */}
        {(initialSide || latestSide) && (
          <div>
            <div className="text-sm font-semibold text-slate-400 mb-2">Side View</div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-slate-500 mb-2">Before</div>
                {initialSide ? (
                  <div className="aspect-[3/4] rounded-lg overflow-hidden bg-slate-800">
                    <img
                      src={initialSide}
                      alt="Before - Side"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="aspect-[3/4] rounded-lg bg-slate-800/50 border-2 border-dashed border-slate-700 flex items-center justify-center">
                    <Camera className="w-8 h-8 text-slate-600" />
                  </div>
                )}
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-2">
                  After {latestWithPhotos && `(${format(new Date(latestWithPhotos.date), 'MMM d')})`}
                </div>
                {latestSide ? (
                  <div className="aspect-[3/4] rounded-lg overflow-hidden bg-slate-800 ring-2 ring-pink-500">
                    <img
                      src={latestSide}
                      alt="After - Side"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="aspect-[3/4] rounded-lg bg-slate-800/50 border-2 border-dashed border-slate-700 flex items-center justify-center">
                    <Camera className="w-8 h-8 text-slate-600" />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Encouragement Message */}
        {hasBeforePhotos && hasAfterPhotos && (
          <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-lg p-4 text-center">
            <p className="text-sm font-medium text-purple-400">
              🎉 Great work! Keep taking photos to track your amazing transformation
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}