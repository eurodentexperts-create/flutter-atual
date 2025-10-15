import { Switch, Route, Redirect } from "wouter";
import { ModuleNav } from "./components/ModuleNav";
import AnalyticsDashboard from "./pages/analytics-dashboard";
import DetailedReports from "./pages/detailed-reports";
import AuditTrail from "./pages/audit-trail";

// Manter a página antiga como backup
import Reports from "./pages/reports";
import { AuditLogsPage } from "./pages/audit-logs";

export default function RelatoriosModule() {
  return (
    <div className="flex flex-col h-full">
      <ModuleNav />
      <div className="flex-1 overflow-y-auto">
        <Switch>
          <Route path="/relatorios" component={() => <Redirect to="/relatorios/analytics" />} />
          <Route path="/relatorios/analytics" component={AnalyticsDashboard} />
          <Route path="/relatorios/detailed" component={DetailedReports} />
          <Route path="/relatorios/audit" component={AuditTrail} />
          
          {/* Manter rotas antigas para compatibilidade */}
          <Route path="/relatorios/dashboard" component={Reports} />
          <Route path="/relatorios/auditoria" component={AuditLogsPage} />
          
          {/* Rotas relativas para capturar :rest* paths */}
          <Route path="/" component={() => <Redirect to="/relatorios/analytics" />} />
          <Route path="/analytics" component={AnalyticsDashboard} />
          <Route path="/detailed" component={DetailedReports} />
          <Route path="/audit" component={AuditTrail} />
          
          {/* Rotas antigas relativas */}
          <Route path="/dashboard" component={Reports} />
          <Route path="/auditoria" component={AuditLogsPage} />
        </Switch>
      </div>
    </div>
  );
}