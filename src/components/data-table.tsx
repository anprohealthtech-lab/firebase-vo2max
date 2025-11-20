"use client";

import type { UtilizationData, ParsedData } from "@/app/actions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "./ui/scroll-area";

interface DataTableProps {
  data: UtilizationData[] | ParsedData[];
  showCalculations: boolean;
}

export function DataTable({ data, showCalculations }: DataTableProps) {
  if (!data || data.length === 0) {
    return null;
  }

  const getFatUtilization = (vo2: number, vco2: number) => {
    return Math.max(0, 1.695 * vo2 - 1.701 * vco2);
  };
  
  const getChoUtilization = (vo2: number, vco2: number) => {
    return Math.max(0, 4.585 * vco2 - 3.226 * vo2);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Raw Data Table</CardTitle>
        <CardDescription>
          Detailed data points extracted from your file, with calculated utilization values.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[450px] rounded-md border">
          <Table>
            <TableHeader className="sticky top-0 bg-muted/50 backdrop-blur">
              <TableRow>
                <TableHead className="w-[100px]">Time (s)</TableHead>
                <TableHead>HR (bpm)</TableHead>
                <TableHead>V̇O₂ (L/min)</TableHead>
                <TableHead>V̇CO₂ (L/min)</TableHead>
                {showCalculations && <TableHead>Fat (g/min)</TableHead>}
                {showCalculations && <TableHead>CHO (g/min)</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row) => (
                <TableRow key={row.time}>
                  <TableCell>{row.time}</TableCell>
                  <TableCell>{row.hr.toFixed(0)}</TableCell>
                  <TableCell>{row.vo2.toFixed(3)}</TableCell>
                  <TableCell>{row.vco2.toFixed(3)}</TableCell>
                  {showCalculations && (
                    <>
                      <TableCell>{getFatUtilization(row.vo2, row.vco2).toFixed(3)}</TableCell>
                      <TableCell>{getChoUtilization(row.vo2, row.vco2).toFixed(3)}</TableCell>
                    </>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}