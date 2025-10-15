import { Link, useLocation } from "wouter";
import { CreditCard, FileText, Receipt } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslation } from 'react-i18next';
import { useAuth } from "@/hooks/use-auth";

export function ModuleNav() {
  const [location] = useLocation();
  const { t } = useTranslation();
  const { user } = useAuth();
  
  const isAdmin = user?.role === 'administrator';

  const navItems = [
    {
      path: "/financeiro/registros",
      label: t('navigation.finances'),
      icon: CreditCard,
      color: "bg-emerald-500",
      hoverColor: "hover:bg-emerald-600",
      activeColor: "bg-emerald-600",
      adminOnly: false
    },
    {
      path: "/financeiro/pagamentos",
      label: t('navigation.payments'),
      icon: FileText,
      color: "bg-teal-500",
      hoverColor: "hover:bg-teal-600",
      activeColor: "bg-teal-600",
      adminOnly: false
    },
    {
      path: "/financeiro/faturacao",
      label: t('navigation.invoices'),
      icon: Receipt,
      color: "bg-indigo-500",
      hoverColor: "hover:bg-indigo-600",
      activeColor: "bg-indigo-600",
      adminOnly: true
    },
  ].filter(item => !item.adminOnly || isAdmin);

  return (
    <div className="p-2 border-b bg-background">
      <div className="max-w-md mx-auto lg:max-w-none">
        <div className={`grid gap-2 ${navItems.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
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