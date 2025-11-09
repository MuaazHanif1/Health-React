import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, TrendingDown, TrendingUp, Minus } from "lucide-react";

export default function BMISummary({ profile, measurements }) {
  const latestMeasurement = measurements.find(m => m.weight_kg != null);
  const currentBMI = latestMeasurement?.bmi;
  
  // Calculate initial BMI
  let initialBMI = null;
  if (profile?.initial_weight_kg && profile?.height_cm) {
    const heightM = profile.height_cm / 100;
    initialBMI = profile.initial_weight_kg / (heightM * heightM);
  }

  const bmiChange = currentBMI && initialBMI ? currentBMI - initialBMI : null;

  const getBMICategory = (bmi) => {
    if (!bmi) return { label: "Unknown", color: "bg-slate-600", description: "No data" };
    if (bmi < 18.5) return { label: "Underweight", color: "bg-blue-600", description: "Below healthy range" };
    if (bmi < 25) return { label: "Healthy", color: "bg-green-600", description: "Optimal range" };
    if (bmi < 30) return { label: "Overweight", color: "bg-yellow-600", description: "Above healthy range" };
    return { label: "Obese", color: "bg-red-600", description: "Consult healthcare provider" };
  };

  const currentCategory = getBMICategory(currentBMI);
  const initialCategory = getBMICategory(initialBMI);

  return (
    <Card className="bg-slate-900/50 border-slate-800">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-purple-400" />
          BMI Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current BMI */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-400">Current BMI</span>
            <Badge className={`${currentCategory.color} border-none`}>
              {currentCategory.label}
            </Badge>
          </div>
          {currentBMI ? (
            <>
              <div className="text-4xl font-bold mb-2" style={{ color: '#a855f7' }}>
                {currentBMI.toFixed(1)}
              </div>
              <p className="text-sm text-slate-400">{currentCategory.description}</p>
            </>
          ) : (
            <div className="text-slate-500">No weight data logged yet</div>
          )}
        </div>

        {/* BMI Progress */}
        {bmiChange != null && (
          <div className="border-t border-slate-800 pt-4">
            <div className="text-sm text-slate-400 mb-3">Progress Since Start</div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-slate-500 mb-1">Initial: {initialBMI?.toFixed(1)}</div>
                <Badge variant="outline" className="border-slate-700">
                  {initialCategory.label}
                </Badge>
              </div>
              <div className={`flex items-center gap-2 ${
                bmiChange < 0 ? 'text-green-400' : bmiChange > 0 ? 'text-red-400' : 'text-slate-400'
              }`}>
                {bmiChange < 0 ? <TrendingDown className="w-5 h-5" /> : bmiChange > 0 ? <TrendingUp className="w-5 h-5" /> : <Minus className="w-5 h-5" />}
                <span className="text-xl font-bold">
                  {bmiChange < 0 ? '' : '+'}{bmiChange.toFixed(1)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* BMI Scale Reference */}
        <div className="border-t border-slate-800 pt-4">
          <div className="text-xs text-slate-400 mb-3">BMI Scale Reference</div>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-blue-600"></div>
              <span className="text-xs text-slate-400">Under 18.5 - Underweight</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-green-600"></div>
              <span className="text-xs text-slate-400">18.5 - 24.9 - Healthy Weight</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-yellow-600"></div>
              <span className="text-xs text-slate-400">25 - 29.9 - Overweight</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-red-600"></div>
              <span className="text-xs text-slate-400">30+ - Obese</span>
            </div>
          </div>
        </div>

        {/* Height Info */}
        {profile?.height_cm && (
          <div className="border-t border-slate-800 pt-4">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Your Height</span>
              <span className="font-medium">{profile.height_cm} cm ({(profile.height_cm / 2.54).toFixed(1)} in)</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}