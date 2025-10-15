import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";
import { ReactNode } from "react";

interface ModuleGuardProps {
  children: ReactNode;
  module: 'producao' | 'financeiro' | 'relatorios';
  fallback?: string;
}

export function ModuleGuard({ children, module, fallback = "/" }: ModuleGuardProps) {
  const { user } = useAuth();

  if (!user) {
    return <Redirect to="/auth" />;
  }

  // Regras de acesso por módulo
  const canAccess = () => {
    switch (module) {
      case 'producao':
        // Todos os usuários autenticados podem acessar produção
        return true;
      
      case 'financeiro':
        // Apenas administradores e técnicos podem acessar financeiro
        // Gestores NÃO têm acesso ao módulo financeiro
        // Técnicos veem apenas seus próprios dados e valores (serviceValue)
        return user.role === 'administrator' || user.role === 'technician';
      
      case 'relatorios':
        // Todos os usuários autenticados podem acessar relatórios
        // Gestores veem relatórios sem valores financeiros
        return true;
      
      default:
        return false;
    }
  };

  if (!canAccess()) {
    return <Redirect to={fallback} />;
  }

  return <>{children}</>;
}