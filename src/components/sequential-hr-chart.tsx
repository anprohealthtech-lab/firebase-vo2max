"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip } from "recharts"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart"
import type { SequentialHrData } from "@/app/actions"

const chartConfig = {
  cho: {
    label: "CHO Utilization",
    color: "hsl(var(--chart-1))",
  },
  fat: {
    label: "Fat Utilization",
    color: "hsl(var(--chart-2))",
  },
}

interface SequentialHrChartProps {
  data: SequentialHrData[];
}

export function SequentialHrChart({ data }: SequentialHrChartProps) {
  if (!data || data.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Sequential Heart Rate vs. Substrate Utilization</CardTitle>
        <CardDescription>Substrate utilization at each heart rate data point (gm/hr)</CardDescription>
        {data.length > 0 && (
          <div className="mt-2 text-sm font-medium text-green-600 dark:text-green-400">
            Finding: The Fat utilization is highest from heart rate {
              (() => {
                // Find the range with highest fat utilization
                // Simple heuristic: find the point with max fat
                const maxFatPoint = data.reduce((prev, current) => (prev.fat > current.fat) ? prev : current, data[0]);
                return `${maxFatPoint.hr} bpm at ${maxFatPoint.fat} gm/hr rate`;
              })()
            }
          </div>
        )}
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[350px] w-full">
          <BarChart accessibilityLayer data={data} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="hr"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => `${value}`}
              label={{ value: "Heart Rate (bpm)", position: 'insideBottom', offset: -15 }}
              interval="preserveStartEnd"
              minTickGap={20}
            />
            <YAxis
              dataKey="fat"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => `${value}`}
              label={{ value: "gm/hr", angle: -90, position: 'insideLeft', offset: 10 }}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar dataKey="cho" stackId="a" fill="var(--color-cho)" radius={[4, 4, 0, 0]} barSize={20} name="CHO Utilization" />
            <Bar dataKey="fat" stackId="a" fill="var(--color-fat)" radius={[4, 4, 0, 0]} barSize={20} name="Fat Utilization" />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
