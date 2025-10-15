// Status das ordens de serviço e suas permissões

export type ServiceOrderStatus = 
  | 'in_progress'
  | 'completed'
  | 'pending_approval'
  | 'approved'
  | 'invoiced'
  | 'paid';

export type UserRole = 'administrator' | 'technician' | 'manager';

// Mapeamento dos status para exibição - usa as chaves de tradução
export const statusLabels: Record<ServiceOrderStatus, string> = {
  in_progress: 'serviceOrders.status.inProgress',
  completed: 'serviceOrders.status.completed',
  pending_approval: 'serviceOrders.status.pendingApproval',
  approved: 'serviceOrders.status.approved',
  invoiced: 'serviceOrders.status.invoiced',
  paid: 'serviceOrders.status.paid'
};

// Cores dos status para badges
export const statusColors: Record<ServiceOrderStatus, string> = {
  in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  pending_approval: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  invoiced: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  paid: 'bg-muted text-muted-foreground'
};

// Cores dos tipos de serviço para badges
export const serviceTypeColors = {
  amassado: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  granizo: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  outros: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'
};

// Função para verificar se o usuário pode alterar o status
export function canChangeStatus(
  currentStatus: ServiceOrderStatus,
  newStatus: ServiceOrderStatus,
  userRole: UserRole
): boolean {
  // Técnicos só podem alternar entre "Em andamento" e "Concluído"
  if (userRole === 'technician') {
    return (
      (currentStatus === 'in_progress' && newStatus === 'completed') ||
      (currentStatus === 'completed' && newStatus === 'in_progress')
    );
  }

  // Administradores podem alterar qualquer status
  if (userRole === 'administrator') {
    return true;
  }

  // Gestores têm as mesmas permissões que administradores por enquanto
  if (userRole === 'manager') {
    return true;
  }

  return false;
}

// Função para obter os próximos status possíveis
export function getAvailableStatuses(
  currentStatus: ServiceOrderStatus,
  userRole: UserRole
): ServiceOrderStatus[] {
  const allStatuses: ServiceOrderStatus[] = [
    'in_progress',
    'completed',
    'pending_approval',
    'approved',
    'invoiced',
    'paid'
  ];

  if (userRole === 'technician') {
    // Técnicos só podem alternar entre em andamento e concluído
    if (currentStatus === 'in_progress') {
      return ['completed'];
    }
    if (currentStatus === 'completed') {
      return ['in_progress'];
    }
    return [];
  }

  // Administradores e gestores podem escolher qualquer status
  return allStatuses.filter(status => status !== currentStatus);
}

// Função para determinar a ordem lógica dos status
export function getStatusOrder(status: ServiceOrderStatus): number {
  const order: Record<ServiceOrderStatus, number> = {
    in_progress: 1,
    completed: 2,
    pending_approval: 3,
    approved: 4,
    invoiced: 5,
    paid: 6
  };
  return order[status];
}

// Função para verificar se o status é final
export function isFinalStatus(status: ServiceOrderStatus): boolean {
  return status === 'paid';
}