import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format, subDays } from "date-fns";

export default function MetricChart({ metric, measurements, profile }) {
  const [timeFilter, setTimeFilter] = useState("30");

  const getFilteredMeasurements = () => {
    if (timeFilter === "all") return measurements;
    const days = parseInt(timeFilter);
    const cutoffDate = subDays(new Date(), days);
    return measurements.filter(m => new Date(m.date) >= cutoffDate);
  };

  const getMetricData = () => {
    return getFilteredMeasurements()
      .filter(m => m[metric.key] != null)
      .reverse()
      .map(m => ({
        date: format(new Date(m.date), 'MMM d'),
        value: m[metric.key],
        fullDate: m.date
      }));
  };

  const getChange = (days) => {
    const now = new Date();
    const targetDate = subDays(now, days);
    
    const recent = measurements.find(m => new Date(m.date) >= targetDate && m[metric.key] != null);
    const latest = measurements.find(m => m[metric.key] != null);
    
    if (!recent || !latest) return null;
    return latest[metric.key] - recent[metric.key];
  };

  const getChangeFromStart = () => {
    const latest = measurements.find(m => m[metric.key] != null);
    const initial = profile?.[metric.initialKey];
    
    if (!latest || initial == null) return null;
    return latest[metric.key] - initial;
  };

  const chartData = getMetricData();
  const changeFromStart = getChangeFromStart();
  const change7Days = getChange(7);
  const latestMeasurement = measurements.find(m => m[metric.key] != null);
  const currentValue = latestMeasurement?.[metric.key];

  const renderChangeIndicator = (change) => {
    if (change == null) return null;
    const isPositive = change > 0;
    const isNegative = change < 0;
    
    return (
      <div className={`flex items-center gap-1 ${
        isNegative ? 'text-green-400' : isPositive ? 'text-red-400' : 'text-slate-400'
      }`}>
        {isNegative ? <TrendingDown className="w-4 h-4" /> : isPositive ? <TrendingUp className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
        <span className="font-semibold">{isNegative ? '' : '+'}{change.toFixed(1)}{metric.unit}</span>
      </div>
    );
  };

  return (
    <Card className="bg-slate-900/50 border-slate-800">
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: metric.color + '20' }}>
              <div className="w-6 h-6 rounded-full" style={{ backgroundColor: metric.color }}></div>
            </div>
            <div>
              <CardTitle className="text-xl">{metric.label}</CardTitle>
              {currentValue != null && (
                <div className="text-2xl font-bold mt-1" style={{ color: metric.color }}>
                  {currentValue.toFixed(1)}{metric.unit}
                </div>
              )}
            </div>
          </div>
          <Tabs value={timeFilter} onValueChange={setTimeFilter}>
            <TabsList className="bg-slate-800">
              <TabsTrigger value="7">7 Days</TabsTrigger>
              <TabsTrigger value="30">30 Days</TabsTrigger>
              <TabsTrigger value="90">90 Days</TabsTrigger>
              <TabsTrigger value="all">All</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent>
        {/* Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-slate-800/50 rounded-lg p-4">
            <div className="text-xs text-slate-400 mb-2">Change Since Start</div>
            {changeFromStart != null ? (
              renderChangeIndicator(changeFromStart)
            ) : (
              <div className="text-sm text-slate-500">No baseline</div>
            )}
          </div>
          
          <div className="bg-slate-800/50 rounded-lg p-4">
            <div className="text-xs text-slate-400 mb-2">Change vs Last Week</div>
            {change7Days != null ? (
              renderChangeIndicator(change7Days)
            ) : (
              <div className="text-sm text-slate-500">No data</div>
            )}
          </div>

          <div className="bg-slate-800/50 rounded-lg p-4 col-span-2 md:col-span-1">
            <div className="text-xs text-slate-400 mb-2">Measurements Logged</div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-purple-400">
                {measurements.filter(m => m[metric.key] != null).length}
              </span>
              <Badge variant="outline" className="border-slate-700">
                {timeFilter === "all" ? "All time" : `Last ${timeFilter}d`}
              </Badge>
            </div>
          </div>
        </div>

        {/* Chart */}
        {chartData.length > 0 ? (
          <div className="h-64 md:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis 
                  dataKey="date" 
                  stroke="#94a3b8" 
                  tick={{ fontSize: 12 }}
                />
                <YAxis 
                  stroke="#94a3b8"
                  tick={{ fontSize: 12 }}
                  domain={['dataMin - 2', 'dataMax + 2']}
                />
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: '#1e293b', 
                    border: '1px solid #334155', 
                    borderRadius: '8px' 
                  }}
                  labelStyle={{ color: '#cbd5e1' }}
                  formatter={(value) => [`${value.toFixed(1)}${metric.unit}`, metric.label]}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={metric.color}
                  strokeWidth={3}
                  dot={{ fill: metric.color, r: 5, strokeWidth: 2, stroke: '#0f172a' }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center border-2 border-dashed border-slate-800 rounded-lg">
            <div className="text-center">
              <div className="text-4xl mb-3">📊</div>
              <p className="text-slate-400 mb-2">No measurements yet</p>
              <p className="text-sm text-slate-500">Log your first {metric.label.toLowerCase()} measurement to see trends</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}