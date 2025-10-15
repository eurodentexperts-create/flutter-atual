import { Link, useLocation } from "wouter";
import { Users, Wrench, Calculator, Calendar } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslation } from 'react-i18next';

export function ModuleNav() {
  const [location] = useLocation();
  const { t } = useTranslation();

  const navItems = [
    {
      path: "/producao/clientes",
      label: t('navigation.clients'),
      icon: Users,
      color: "bg-blue-500",
      hoverColor: "hover:bg-blue-600",
      activeColor: "bg-blue-600"
    },
    {
      path: "/producao/servicos",
      label: t('navigation.services'),
      icon: Wrench,
      color: "bg-green-500",
      hoverColor: "hover:bg-green-600",
      activeColor: "bg-green-600"
    },
    {
      path: "/producao/orcamentos",
      label: t('navigation.budgets'),
      icon: Calculator,
      color: "bg-purple-500",
      hoverColor: "hover:bg-purple-600",
      activeColor: "bg-purple-600"
    },
    {
      path: "/producao/agenda",
      label: t('navigation.scheduling'),
      icon: Calendar,
      color: "bg-orange-500",
      hoverColor: "hover:bg-orange-600",
      activeColor: "bg-orange-600"
    },
  ];

  return (
    <div className="p-2 border-b bg-background">
      <div className="max-w-md mx-auto lg:max-w-none">
        <div className="grid grid-cols-4 gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path || location.startsWith(item.path + '/');
            
            return (
              <Link key={item.path} href={item.path}>
                <Card className={`cursor-pointer transition-all duration-200 transform hover:scale-105 hover:shadow-md ${
                  isActive ? 'ring-1 ring-primary shadow-md' : ''
                }`}>
                  <CardContent className="p-2">
                    <div className={`rounded-md p-3 text-white transition-colors duration-200 h-20 ${
                      isActive ? item.activeColor : `${item.color} ${item.hoverColor}`
                    }`}>
                      <div className="flex flex-col items-center justify-center text-center h-full gap-1.5">
                        <Icon className="w-6 h-6 flex-shrink-0" />
                        <span className="text-[11px] sm:text-xs font-medium leading-tight text-center break-words w-full px-0.5">
                          {item.label}
                        </span>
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