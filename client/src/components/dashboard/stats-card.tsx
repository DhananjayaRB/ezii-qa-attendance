import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  trendDirection?: "up" | "down";
  color?: "blue" | "green" | "orange" | "purple";
}

export default function StatsCard({
  title,
  value,
  icon: Icon,
  trend,
  trendDirection,
  color = "blue"
}: StatsCardProps) {
  const getColorClasses = (color: string) => {
    switch (color) {
      case "green":
        return {
          icon: "text-green-500",
          trend: "text-green-600"
        };
      case "orange":
        return {
          icon: "text-orange-500",
          trend: "text-orange-600"
        };
      case "purple":
        return {
          icon: "text-purple-500",
          trend: "text-purple-600"
        };
      default:
        return {
          icon: "text-blue-500",
          trend: "text-blue-600"
        };
    }
  };

  const colorClasses = getColorClasses(color);
  const TrendIcon = trendDirection === "up" ? TrendingUp : TrendingDown;

  return (
    <Card className="card-hover">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">
              {title}
            </p>
            <p className="text-3xl font-bold text-foreground">
              {value}
            </p>
            {trend && (
              <div className={cn(
                "flex items-center gap-1 text-sm",
                colorClasses.trend
              )}>
                <TrendIcon className="h-3 w-3" />
                {trend}
              </div>
            )}
          </div>
          
          <div className={cn(
            "w-12 h-12 rounded-lg bg-muted/50 flex items-center justify-center",
          )}>
            <Icon className={cn("h-6 w-6", colorClasses.icon)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
