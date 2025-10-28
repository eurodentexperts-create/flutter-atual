import { useState, useEffect, lazy, Suspense } from "react";
import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "./lib/protected-route";
import { ModuleGuard } from "@/components/ModuleGuard";
import { BottomNavigation } from "@/components/bottom-navigation";
import { useAuth } from "@/hooks/use-auth";
import { LogOut, Euro, Settings as SettingsIcon, BarChart3, Home, Users, Wrench, Calculator, CreditCard, Calendar, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { HeaderMenu } from "@/components/header-menu";
import { GlobalSearch } from "@/components/global-search";
import { useTranslation } from 'react-i18next';
import { logCollector } from "@/services/LogCollector";

// Lazy load pages for better code splitting
const AuthPage = lazy(() => import("@/pages/auth-page"));
const Dashboard = lazy(() => import("@/pages/dashboard"));
const Settings = lazy(() => import("@/pages/settings"));
const NotFound = lazy(() => import("@/pages/not-found"));
const DebugLogsPage = lazy(() => import("@/pages/debug-logs"));
const PublicBudgetView = lazy(() => import("@/pages/public-budget-view"));

// Lazy load Producao module components
const ProducaoNav = lazy(() => import("@/modules/producao/components/ModuleNav").then(m => ({ default: m.ModuleNav })));
const Clients = lazy(() => import("@/modules/producao/pages/clients"));
const ClientDetails = lazy(() => import("@/modules/producao/pages/client-details"));
const Services = lazy(() => import("@/modules/producao/pages/services"));
const ServiceDetails = lazy(() => import("@/modules/producao/pages/service-details"));
const Budgets = lazy(() => import("@/modules/producao/pages/budgets"));
const BudgetDetails = lazy(() => import("@/modules/producao/pages/budget-details"));
const Scheduling = lazy(() => import("@/modules/producao/pages/scheduling"));

// Lazy load heavy modules (Financeiro and Relatorios)
const FinanceiroModule = lazy(() => import("@/modules/financeiro"));
const RelatoriosModule = lazy(() => import("@/modules/relatorios"));

// Loading fallback component
function LoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
    </div>
  );
}

// Wrapper components for lazy loaded routes (required for wouter compatibility)
const PublicBudgetViewWrapper = () => <Suspense fallback={<LoadingFallback />}><PublicBudgetView /></Suspense>;
const DebugLogsPageWrapper = () => <Suspense fallback={<LoadingFallback />}><DebugLogsPage /></Suspense>;
const AuthPageWrapper = () => <Suspense fallback={<LoadingFallback />}><AuthPage /></Suspense>;
const NotFoundWrapper = () => <Suspense fallback={<LoadingFallback />}><NotFound /></Suspense>;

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
          {/* Public routes - NO authentication required */}
          <Route path="/public/budget/:token" component={PublicBudgetViewWrapper} />
          
          <ProtectedRoute path="/" component={() => (
            <Suspense fallback={<LoadingFallback />}>
              <Dashboard />
            </Suspense>
          )} />
          
          {/* Módulo Produção - rotas diretas */}
          <ProtectedRoute 
            path="/producao/clientes" 
            component={() => (
              <ModuleGuard module="producao">
                <Suspense fallback={<LoadingFallback />}>
                  <div className="flex flex-col">
                    <ProducaoNav />
                    <div>
                      <Clients />
                    </div>
                  </div>
                </Suspense>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao/clientes/:id" 
            component={() => (
              <ModuleGuard module="producao">
                <Suspense fallback={<LoadingFallback />}>
                  <div className="flex flex-col">
                    <ProducaoNav />
                    <div>
                      <ClientDetails />
                    </div>
                  </div>
                </Suspense>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao/servicos" 
            component={() => (
              <ModuleGuard module="producao">
                <Suspense fallback={<LoadingFallback />}>
                  <div className="flex flex-col">
                    <ProducaoNav />
                    <div>
                      <Services />
                    </div>
                  </div>
                </Suspense>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao/servicos/:id" 
            component={() => (
              <ModuleGuard module="producao">
                <Suspense fallback={<LoadingFallback />}>
                  <div className="flex flex-col">
                    <ProducaoNav />
                    <div>
                      <ServiceDetails />
                    </div>
                  </div>
                </Suspense>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao/orcamentos" 
            component={() => (
              <ModuleGuard module="producao">
                <Suspense fallback={<LoadingFallback />}>
                  <div className="flex flex-col">
                    <ProducaoNav />
                    <div>
                      <Budgets />
                    </div>
                  </div>
                </Suspense>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao/orcamentos/:id" 
            component={() => (
              <ModuleGuard module="producao">
                <Suspense fallback={<LoadingFallback />}>
                  <div className="flex flex-col">
                    <ProducaoNav />
                    <div>
                      <BudgetDetails />
                    </div>
                  </div>
                </Suspense>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/producao/agenda" 
            component={() => (
              <ModuleGuard module="producao">
                <Suspense fallback={<LoadingFallback />}>
                  <div className="flex flex-col">
                    <ProducaoNav />
                    <div>
                      <Scheduling />
                    </div>
                  </div>
                </Suspense>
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
                <Suspense fallback={<LoadingFallback />}>
                  <FinanceiroModule />
                </Suspense>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/financeiro/:subpath*" 
            component={() => (
              <ModuleGuard module="financeiro">
                <Suspense fallback={<LoadingFallback />}>
                  <FinanceiroModule />
                </Suspense>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/relatorios" 
            component={() => (
              <ModuleGuard module="relatorios">
                <Suspense fallback={<LoadingFallback />}>
                  <RelatoriosModule />
                </Suspense>
              </ModuleGuard>
            )} 
          />
          <ProtectedRoute 
            path="/relatorios/:subpath*" 
            component={() => (
              <ModuleGuard module="relatorios">
                <Suspense fallback={<LoadingFallback />}>
                  <RelatoriosModule />
                </Suspense>
              </ModuleGuard>
            )} 
          />
          
          {/* Páginas individuais */}
          <ProtectedRoute path="/settings" component={() => (
            <Suspense fallback={<LoadingFallback />}>
              <Settings />
            </Suspense>
          )} />
          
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
          
          <ProtectedRoute path="/debug-logs" component={DebugLogsPageWrapper} />
          
          <Route path="/auth" component={AuthPageWrapper} />
          <Route path="/login" component={AuthPageWrapper} />
          <Route component={NotFoundWrapper} />
        </Switch>
      </AppLayout>
    </AuthProvider>
  );
}

function App() {
  useEffect(() => {
    // Initialize log collector for in-app debugging
    logCollector.initialize();
    console.log('[App] Log collector initialized');
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
