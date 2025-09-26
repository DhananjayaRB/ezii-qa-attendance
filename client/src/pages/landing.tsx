import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, Users, Shield, BarChart3, MapPin, Fingerprint } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  const features = [
    {
      icon: Clock,
      title: "Smart Time Tracking",
      description: "Automated attendance tracking with biometric integration and real-time monitoring."
    },
    {
      icon: Users,
      title: "Employee Management",
      description: "Comprehensive employee profiles, role-based access, and organizational hierarchy."
    },
    {
      icon: Shield,
      title: "Geo-fencing & Security",
      description: "Location-based attendance validation with secure geo-fencing technology."
    },
    {
      icon: BarChart3,
      title: "Advanced Analytics",
      description: "Detailed reports and insights to optimize workforce management and productivity."
    },
    {
      icon: MapPin,
      title: "Location Intelligence",
      description: "GPS tracking and location verification for remote and on-site employees."
    },
    {
      icon: Fingerprint,
      title: "Biometric Authentication",
      description: "Secure fingerprint and facial recognition for accurate attendance verification."
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <div className="flex items-center justify-center mb-8">
            <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center shadow-lg">
              <Clock className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold text-slate-900 dark:text-slate-100 mb-6">
            AttendanceFlow
          </h1>
          
          <p className="text-xl text-slate-600 dark:text-slate-400 mb-4 max-w-2xl mx-auto">
            Enterprise-grade attendance management system with advanced biometric integration, 
            geo-fencing, and intelligent analytics
          </p>
          
          <p className="text-lg text-slate-500 dark:text-slate-500 mb-8">
            Streamline workforce management with cutting-edge technology
          </p>
          
          <Button 
            onClick={handleLogin}
            size="lg"
            className="text-lg px-8 py-6 shadow-xl hover:shadow-2xl transition-all duration-300"
          >
            Access Your Dashboard
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          {features.map((feature, index) => {
            const IconComponent = feature.icon;
            return (
              <Card key={index} className="card-hover border-0 shadow-lg">
                <CardHeader className="text-center pb-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <IconComponent className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-center leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Enterprise Features */}
        <Card className="shadow-2xl border-0 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader className="text-center pb-8">
            <CardTitle className="text-3xl text-slate-900 dark:text-slate-100 mb-4">
              Enterprise-Ready Features
            </CardTitle>
            <CardDescription className="text-lg">
              Built for organizations that demand reliability, security, and scalability
            </CardDescription>
          </CardHeader>
          
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">99.9%</div>
              <div className="text-slate-600 dark:text-slate-400">Uptime SLA</div>
            </div>
            
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">256-bit</div>
              <div className="text-slate-600 dark:text-slate-400">Encryption</div>
            </div>
            
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">24/7</div>
              <div className="text-slate-600 dark:text-slate-400">Support</div>
            </div>
            
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">SOC 2</div>
              <div className="text-slate-600 dark:text-slate-400">Compliant</div>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-16 text-slate-500 dark:text-slate-400">
          <p>Secure, reliable, and built for the modern workplace</p>
        </div>
      </div>
    </div>
  );
}
