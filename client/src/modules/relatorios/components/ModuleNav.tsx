import { Link, useLocation } from "wouter";
import { BarChart3, FileText, TrendingUp, FileSearch, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslation } from 'react-i18next';

export function ModuleNav() {
  const [location] = useLocation();
  const { t } = useTranslation();

  const navItems = [
    {
      path: "/relatorios/analytics",
      label: t('reports.nav.analytics', 'Analytics'),
      icon: TrendingUp,
      color: "bg-blue-500",
      hoverColor: "hover:bg-blue-600",
      activeColor: "bg-blue-600"
    },
    {
      path: "/relatorios/detailed",
      label: t('reports.nav.detailed', 'Detalhado'),
      icon: FileSearch,
      color: "bg-green-500",
      hoverColor: "hover:bg-green-600",
      activeColor: "bg-green-600"
    },
    {
      path: "/relatorios/audit",
      label: t('reports.nav.audit', 'Auditoria'),
      icon: Shield,
      color: "bg-purple-500",
      hoverColor: "hover:bg-purple-600",
      activeColor: "bg-purple-600"
    },
  ];

  return (
    <div className="p-2 border-b bg-background">
      <div className="max-w-md mx-auto lg:max-w-none">
        <div className="grid grid-cols-3 gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path || location.startsWith(item.path + '/');
            
            return (
              <Link key={item.path} href={item.path}>
                <Card className={`cursor-pointer transition-all duration-200 transform hover:scale-105 hover:shadow-md ${
                  isActive ? 'ring-1 ring-primary shadow-md' : ''
                }`}>
                  <CardContent className="p-2">
                    <div className={`rounded-md p-2 text-white transition-colors duration-200 ${
                      isActive ? item.activeColor : `${item.color} ${item.hoverColor}`
                    }`}>
                      <div className="flex flex-col items-center text-center space-y-1">
                        <Icon className="w-5 h-5" />
                        <span className="text-xs font-medium leading-tight">{item.label}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}