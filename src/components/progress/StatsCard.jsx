import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";

export default function StatsCard({ label, value, unit, change, color }) {
  return (
    <Card className="bg-slate-900/50 border-slate-800">
      <CardContent className="p-4">
        <div className="text-sm text-slate-400 mb-2">{label}</div>
        <div className="flex items-end justify-between">
          <div>
            <div className="text-2xl font-bold" style={{ color }}>
              {value != null ? `${value.toFixed(1)}${unit}` : '-'}
            </div>
            {change != null && (
              <div className={`text-xs flex items-center gap-1 mt-1 ${
                change < 0 ? 'text-green-400' : change > 0 ? 'text-red-400' : 'text-slate-400'
              }`}>
                {change < 0 ? <TrendingDown className="w-3 h-3" /> : change > 0 ? <TrendingUp className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                {Math.abs(change).toFixed(1)}{unit} from start
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}