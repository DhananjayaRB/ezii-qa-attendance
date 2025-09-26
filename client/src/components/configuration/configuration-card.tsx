import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConfigurationCardProps {
  number: number;
  title: string;
  description: string;
  icon: LucideIcon;
  color?: "primary" | "accent" | "warning" | "purple";
  onClick: () => void;
}

export default function ConfigurationCard({
  number,
  title,
  description,
  icon: Icon,
  color = "primary",
  onClick
}: ConfigurationCardProps) {
  const getColorClasses = (color: string) => {
    switch (color) {
      case "accent":
        return "bg-emerald-600 group-hover:bg-emerald-700";
      case "warning":
        return "bg-amber-600 group-hover:bg-amber-700";
      case "purple":
        return "bg-purple-600 group-hover:bg-purple-700";
      default:
        return "bg-primary group-hover:bg-primary/90";
    }
  };

  return (
    <Card 
      className="config-card"
      onClick={onClick}
    >
      <CardContent className="p-6">
        <div className="flex items-start space-x-4">
          <div className={cn(
            "w-12 h-12 text-white rounded-lg flex items-center justify-center text-xl font-bold transition-colors duration-200",
            number <= 9 ? getColorClasses(color) : "bg-primary group-hover:bg-primary/90"
          )}>
            {number <= 9 ? number : <Icon className="h-6 w-6" />}
          </div>
          
          <div className="flex-1 space-y-2">
            <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors duration-200">
              {title}
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {description}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
