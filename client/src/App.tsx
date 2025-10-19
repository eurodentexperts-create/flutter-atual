import { useState, useEffect } from "react";
import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "./lib/protected-route";
import { ModuleGuard } from "@/components/ModuleGuard";
import AuthPage from "@/pages/auth-page";
import Dashboard from "@/pages/dashboard";
import Settings from "@/pages/settings";
import { ModuleNav as ProducaoNav } from "@/modules/producao/components/ModuleNav";
import Clients from "@/modules/producao/pages/clients";
import ClientDetails from "@/modules/producao/pages/client-details";
import Services from "@/modules/producao/pages/services";
import ServiceDetails from "@/modules/producao/pages/service-details";
import Budgets from "@/modules/producao/pages/budgets";
import BudgetDetails from "@/modules/producao/pages/budget-details";
import Scheduling from "@/modules/producao/pages/scheduling";
import FinanceiroModule from "@/modules/financeiro";
import RelatoriosModule from "@/modules/relatorios";
import { BottomNavigation } from "@/components/bottom-navigation";
import { useAuth } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";
import { LogOut, Euro, Settings as SettingsIcon, BarChart3, Home, Users, Wrench, Calculator, CreditCard, Calendar, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { HeaderMenu } from "@/components/header-menu";
import { GlobalSearch } from "@/components/global-search";
import { useTranslation } from 'react-i18next';
import { SplashScreen } from "@/components/SplashScreen";
import { Capacitor } from '@capacitor/core';
import { requestPermissions } from "@/plugins/capacitor";
import { SyncProvider } from "@/providers/SyncProvider";
import DebugLogsPage from "@/pages/debug-logs";
import { logCollector } from "@/services/LogCollector";

function AppHeader() {
  const { user, logoutMutation } = useAuth();
  const { t } = useTranslation();
  
  if (!user) return null;

  return (
    <header className="lg:hidden shadow-md border-b px-5 py-4 flex items-center justify-between max-w-md mx-auto bg-primary text-primary-foreground animate-fade-in rounded-b-xl">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">GSA</h2>
        <p className="text-xs opacity-90 font-medium">{t('common.appSubtitle')}</p>
        <div className="flex items-center space-x-1 mt-1.5">
          <div className="w-2 h-2 rounded-full bg-primary-foreground opacity-75"></div>
          <p className="text-sm opacity-95 font-medium">
            {user.name.split(' ')[0]} • {user.role === 'administrator' ? t('common.roles.admin') : 
                         user.role === 'technician' ? t('common.roles.tech') : t('common.roles.manager')}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <GlobalSearch />
        <HeaderMenu />
      </div>
    </header>
  );
}

function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  
  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Layout */}
      <div className="lg:hidden max-w-md mx-auto bg-card min-h-screen relative">
        <AppHeader />
        <main className="overflow-y-auto pb-20" style={{ height: user ? 'calc(100vh - 140px)' : '100vh' }}>
          {children}
        </main>
        {user && <BottomNavigation />}
      </div>
      
      {/* Desktop Layout */}
      <div className="hidden lg:block">
        <DesktopLayout user={user}>
          {children}
        </DesktopLayout>
      </div>
    </div>
  );
}

function DesktopLayout({ children, user }: { children: React.ReactNode; user: any }) {
  const { t } = useTranslation();

  // Se não há usuário logado, não mostrar header e menu
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 w-full">
        <main className="overflow-y-auto bg-gray-50 w-full h-screen">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden flex-col bg-gray-50 w-full">
      {/* Desktop Header */}
      <div className="flex-shrink-0 bg-white border-b border-gray-200 px-6 py-4 w-full">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">G</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">GSA</h1>
                <p className="text-sm text-gray-500">{t('common.appSubtitle')}</p>
              </div>
            </div>
            
            {/* User Info */}
            <div className="flex items-center space-x-3 ml-8">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-600 font-semibold text-sm">{user?.name?.charAt(0)}</span>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-800">{user?.name}</p>
                <p className="text-xs text-gray-500">
                  {user?.role === 'administrator' ? t('common.roles.admin') : 
                   user?.role === 'technician' ? t('common.roles.tech') : t('common.roles.manager')}
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3 ml-auto">
            <GlobalSearch />
            <HeaderMenu />
          </div>
        </div>
      </div>

      {/* Main Content - min-h-0 evita que flex-1 ultrapasse limites */}
      <main className="min-h-0 flex-1 overflow-y-auto bg-gray-50 px-6 py-6 pb-24 w-full">
        {children}
      </main>

      {/* Menu inferior - flex-shrink-0 */}
      <div className="flex-shrink-0">
        <BottomNavigation />
      </div>
    </div>
  );
}

function Router() {
  return (
    <AuthProvider>
      <AppLayout>
        <Switch>
          <ProtectedRoute path="/" component={Dashboard} />
          
          {/* Módulo Produção - rotas diretas */}
          <ProtectedRoute 
            path="/producao/clientes" 
            component={() => (
              <ModuleGuard module="producao">
                <div className="flex flex-col">
                  <ProducaoNav />
                  <div>
                    <Clients />
                  </div>
                </div>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao/clientes/:id" 
            component={() => (
              <ModuleGuard module="producao">
                <div className="flex flex-col">
                  <ProducaoNav />
                  <div>
                    <ClientDetails />
                  </div>
                </div>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao/servicos" 
            component={() => (
              <ModuleGuard module="producao">
                <div className="flex flex-col">
                  <ProducaoNav />
                  <div>
                    <Services />
                  </div>
                </div>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao/servicos/:id" 
            component={() => (
              <ModuleGuard module="producao">
                <div className="flex flex-col">
                  <ProducaoNav />
                  <div>
                    <ServiceDetails />
                  </div>
                </div>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao/orcamentos" 
            component={() => (
              <ModuleGuard module="producao">
                <div className="flex flex-col">
                  <ProducaoNav />
                  <div>
                    <Budgets />
                  </div>
                </div>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao/orcamentos/:id" 
            component={() => (
              <ModuleGuard module="producao">
                <div className="flex flex-col">
                  <ProducaoNav />
                  <div>
                    <BudgetDetails />
                  </div>
                </div>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao/agenda" 
            component={() => (
              <ModuleGuard module="producao">
                <div className="flex flex-col">
                  <ProducaoNav />
                  <div>
                    <Scheduling />
                  </div>
                </div>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao" 
            component={() => (
              <Redirect to="/producao/clientes" />
            )} 
          />
          <ProtectedRoute 
            path="/financeiro" 
            component={() => (
              <ModuleGuard module="financeiro">
                <FinanceiroModule />
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/financeiro/:subpath*" 
            component={() => (
              <ModuleGuard module="financeiro">
                <FinanceiroModule />
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/relatorios" 
            component={() => (
              <ModuleGuard module="relatorios">
                <RelatoriosModule />
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/relatorios/:subpath*" 
            component={() => (
              <ModuleGuard module="relatorios">
                <RelatoriosModule />
              </ModuleGuard>
            )} 
          />
          
          {/* Páginas individuais */}
          <ProtectedRoute path="/settings" component={Settings} />
          
          {/* Redirecionamentos das rotas antigas */}
          <Route path="/clients" component={() => <Redirect to="/producao/clientes" />} />
          <Route path="/clients/:id" component={({ params }) => <Redirect to={`/producao/clientes/${params.id}`} />} />
          <Route path="/services" component={() => <Redirect to="/producao/servicos" />} />
          <Route path="/services/:id" component={({ params }) => <Redirect to={`/producao/servicos/${params.id}`} />} />
          <Route path="/budgets" component={() => <Redirect to="/producao/orcamentos" />} />
          <Route path="/budgets/:id" component={({ params }) => <Redirect to={`/producao/orcamentos/${params.id}`} />} />
          <Route path="/scheduling" component={() => <Redirect to="/producao/agenda" />} />
          <Route path="/finances" component={() => <Redirect to="/financeiro/registros" />} />
          <Route path="/invoices" component={() => <Redirect to="/financeiro/faturacao" />} />
          <Route path="/reports" component={() => <Redirect to="/relatorios/dashboard" />} />
          <Route path="/audit-logs" component={() => <Redirect to="/relatorios/auditoria" />} />
          
          <ProtectedRoute path="/debug-logs" component={DebugLogsPage} />
          
          <Route path="/auth" component={AuthPage} />
          <Route path="/login" component={AuthPage} />
          <Route component={NotFound} />
        </Switch>
      </AppLayout>
    </AuthProvider>
  );
}

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {
    // Initialize log collector for in-app debugging
    logCollector.initialize();
    console.log('[App] Log collector initialized');
    
    // Only show splash screen on native mobile apps
    if (!isNative) {
      setShowSplash(false);
    } else {
      // Request permissions on app startup for native mobile
      console.log('[App] Requesting runtime permissions...');
      requestPermissions().then(permissions => {
        console.log('[App] Permissions granted:', permissions);
      }).catch(error => {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error('[App] Error requesting permissions:', errorMsg);
        console.error('[App] Error details:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
      });
    }
  }, [isNative]);

  const handleSplashComplete = () => {
    setShowSplash(false);
  };

  if (showSplash && isNative) {
    return <SplashScreen onComplete={handleSplashComplete} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SyncProvider>
          <Toaster />
          <Router />
        </SyncProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
