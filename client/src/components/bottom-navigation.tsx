import { Link, useLocation } from "wouter";
import { ChartBar, Factory, CreditCard, BarChart3, Settings } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "react-i18next";

export function BottomNavigation() {
  const [location] = useLocation();
  const { user } = useAuth();
  const { t } = useTranslation();

  const getNavItems = () => {
    const allNavItems = [
      { 
        path: "/", 
        label: t('navigation.dashboard'), 
        icon: ChartBar,
        requiredRoles: ['administrator', 'manager', 'technician'] // todos podem acessar
      },
      { 
        path: "/producao", 
        label: t('navigation.production'), 
        icon: Factory,
        requiredRoles: ['administrator', 'manager', 'technician'] // todos podem acessar
      },
      { 
        path: "/financeiro", 
        label: t('navigation.financial'), 
        icon: CreditCard,
        requiredRoles: ['administrator', 'technician'] // gestores NÃO têm acesso
      },
      { 
        path: "/relatorios", 
        label: t('navigation.reports'), 
        icon: BarChart3,
        requiredRoles: ['administrator', 'manager', 'technician'] // todos podem acessar
      }
    ];

    // Filtrar itens baseado no role do usuário
    return allNavItems.filter(item => 
      user && item.requiredRoles.includes(user.role)
    );
  };

  const navItems = getNavItems();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-2 py-2 glass-effect animate-fade-in" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
      <div className="flex items-center justify-around">
        {navItems.map(({ path, label, icon: Icon }) => {
          const isActive = location === path || location.startsWith(path + '/');
          const displayLabel = label;
          
          return (
            <Link key={path} href={path}>
              <button
                className={`flex flex-col items-center py-2 px-2 rounded-xl transition-all duration-300 btn-hover-effect min-w-0 flex-1 ${
                  isActive 
                    ? "gradient-primary text-primary-foreground shadow-md" 
                    : "text-muted-foreground hover:bg-secondary/50"
                }`}
                aria-label={`${t('navigation.goTo')} ${displayLabel}`}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon className={`h-4 w-4 mb-1 flex-shrink-0 ${isActive ? "animate-bounce-in" : ""}`} />
                <span className={`text-[10px] font-medium leading-tight text-center ${isActive ? "font-semibold" : ""}`}>{displayLabel}</span>
                {isActive && (
                  <div className="w-1 h-1 rounded-full bg-primary-foreground mt-1"></div>
                )}
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
