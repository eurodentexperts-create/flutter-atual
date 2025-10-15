import { Switch, Route, Redirect } from "wouter";
import { ModuleNav } from "./components/ModuleNav";
import FinancialRecords from "./pages/financial-records";
import PaymentManagement from "./pages/payment-management";
import Invoices from "@/pages/invoices";

export default function FinanceiroModule() {
  return (
    <div className="flex flex-col h-full">
      <ModuleNav />
      <div className="flex-1 overflow-y-auto">
        <Switch>
          <Route path="/financeiro" component={() => <Redirect to="/financeiro/registros" />} />
          <Route path="/financeiro/registros" component={FinancialRecords} />
          <Route path="/financeiro/pagamentos" component={PaymentManagement} />
          <Route path="/financeiro/faturacao" component={Invoices} />
          {/* Rotas relativas para capturar :rest* paths */}
          <Route path="/" component={() => <Redirect to="/financeiro/registros" />} />
          <Route path="/registros" component={FinancialRecords} />
          <Route path="/pagamentos" component={PaymentManagement} />
          <Route path="/faturacao" component={Invoices} />
        </Switch>
      </div>
    </div>
  );
}