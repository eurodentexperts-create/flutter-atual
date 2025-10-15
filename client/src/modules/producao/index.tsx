import { Switch, Route, Redirect } from "wouter";
import { ModuleNav } from "./components/ModuleNav";
import Clients from "./pages/clients";
import ClientDetails from "./pages/client-details";
import Services from "./pages/services";
import ServiceDetails from "./pages/service-details";
import Budgets from "./pages/budgets";
import BudgetDetails from "./pages/budget-details";
import Scheduling from "./pages/scheduling";
import { useLocation } from "wouter";

export default function ProducaoModule() {
  const [location] = useLocation();
  
  return (
    <div className="flex flex-col h-full">
      <ModuleNav />
      <div className="flex-1 overflow-y-auto">
        <Switch>
          <Route path="/producao" component={() => {
            return <Redirect to="/producao/clientes" />;
          }} />
          <Route path="/producao/clientes" component={() => {
            return <Clients />;
          }} />
          <Route path="/producao/clientes/:id" component={() => {
            return <ClientDetails />;
          }} />
          <Route path="/producao/servicos" component={() => {
            return <Services />;
          }} />
          <Route path="/producao/servicos/:id" component={() => {
            return <ServiceDetails />;
          }} />
          <Route path="/producao/orcamentos" component={Budgets} />
          <Route path="/producao/orcamentos/:id" component={BudgetDetails} />
          <Route path="/producao/agenda" component={Scheduling} />
        </Switch>
      </div>
    </div>
  );
}