"use client";

import { Activity, Flame, Wind, BarChart3, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { SummaryStats } from '@/app/actions';

interface StatsCardsProps {
  summaryStats: SummaryStats;
}

const formatValue = (value: number) => {
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
};


export function StatsCards({ summaryStats }: StatsCardsProps) {
  const stats = [
    {
      title: "Peak V̇O₂",
      value: formatValue(summaryStats.peakVO2),
      unit: "L/min",
      icon: <Activity className="h-5 w-5 text-muted-foreground" />,
      description: "Maximum oxygen consumption"
    },
    {
      title: "Avg. Fat Use",
      value: formatValue(summaryStats.avgFatUtilization),
      unit: "g/min",
      icon: <Flame className="h-5 w-5 text-muted-foreground" />,
      description: "Average fat oxidation rate"
    },
    {
      title: "Avg. Carb Use",
      value: formatValue(summaryStats.avgChoUtilization),
      unit: "g/min",
      icon: <Wind className="h-5 w-5 text-muted-foreground" />,
      description: "Average carbohydrate oxidation rate"
    },
    {
      title: "Total Fat Oxidized",
      value: formatValue(summaryStats.totalFatOxidized),
      unit: "grams",
      icon: <BarChart3 className="h-5 w-5 text-muted-foreground" />,
      description: "Total fat burned during test"
    },
    {
      title: "Total Carbs Oxidized",
      value: formatValue(summaryStats.totalChoOxidized),
      unit: "grams",
      icon: <TrendingUp className="h-5 w-5 text-muted-foreground" />,
      description: "Total carbs burned during test"
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
      {stats.map((stat) => (
        <Card key={stat.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
            {stat.icon}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stat.value}
            </div>
            <p className="text-xs text-muted-foreground">
              {stat.unit}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
