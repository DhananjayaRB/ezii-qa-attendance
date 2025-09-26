import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

export default function AttendanceChart() {
  // Mock data for the chart - in a real app, this would come from an API
  const chartData = [
    { day: "Mon", hours: 8.2, target: 8 },
    { day: "Tue", hours: 7.8, target: 8 },
    { day: "Wed", hours: 8.5, target: 8 },
    { day: "Thu", hours: 8.1, target: 8 },
    { day: "Fri", hours: 7.5, target: 8 },
    { day: "Sat", hours: 0, target: 0 },
    { day: "Sun", hours: 0, target: 0 },
  ];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-slate-800 border border-border rounded-lg shadow-lg p-3">
          <p className="font-medium">{`${label}`}</p>
          <p className="text-blue-600">
            {`Hours: ${payload[0].value}h`}
          </p>
          {payload[1] && (
            <p className="text-slate-400">
              {`Target: ${payload[1].value}h`}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Weekly Hours
        </CardTitle>
        <CardDescription>
          Your working hours for this week
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis 
              dataKey="day" 
              className="text-muted-foreground"
              fontSize={12}
            />
            <YAxis 
              className="text-muted-foreground"
              fontSize={12}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="hours"
              stroke="hsl(var(--primary))"
              fill="hsl(var(--primary))"
              fillOpacity={0.2}
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="target"
              stroke="hsl(var(--muted-foreground))"
              fill="none"
              strokeDasharray="5 5"
              strokeWidth={1}
            />
          </AreaChart>
        </ResponsiveContainer>
        
        <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-primary rounded-full" />
            <span>Actual Hours</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-1 bg-muted-foreground rounded" />
            <span>Target Hours</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
