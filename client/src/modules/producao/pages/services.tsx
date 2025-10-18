import { useState, useMemo, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus } from "lucide-react";
import { Link } from "wouter";
import { AddServiceModal } from "@/components/modals/add-service-modal";
import { AdvancedFilters, type FilterState, type SortState } from "@/components/filters/advanced-filters";
import { type ServiceOrder, type Client, type User } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { statusLabels, statusColors, serviceTypeColors, type ServiceOrderStatus } from "@/lib/service-order-status";
import { apiRequest } from "@/lib/queryClient";
import { usePagination } from "@/hooks/use-pagination";
import { DataPagination } from "@/components/data-pagination";
import { useOfflineServiceOrders } from "@/hooks/use-offline-service-orders";
import { SyncStatusBadge } from "@/components/sync/SyncStatusBadge";

type ServiceOrderWithDetails = ServiceOrder & {
  client: Client;
  technician: User;
};

export default function Services() {
  const { t } = useTranslation();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const { user } = useAuth();
  const isManager = user?.role === 'manager';
  
  // Hook de paginação
  const { page, limit, setPage } = usePagination(1, 20);

  // Estado dos filtros avançados
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    status: 'all',
    client: 'all',
    technician: 'all',
    serviceType: 'all',
    dateFrom: '',
    dateTo: '',
    valueFrom: '',
    valueTo: ''
  });

  // Estado da ordenação
  const [sorting, setSorting] = useState<SortState>({
    field: 'date',
    direction: 'desc'
  });

  const getServiceTypeLabel = (serviceType: string) => {
    switch (serviceType) {
      case 'amassado':
        return t('services.serviceTypes.amassado');
      case 'granizo':
        return t('services.serviceTypes.granizo');
      case 'outros':
        return t('services.serviceTypes.outros');
      default:
        return serviceType;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'in_progress':
        return t('services.status.in_progress');
      case 'completed':
        return t('services.status.completed');
      case 'pending_approval':
        return t('services.status.pending_approval');
      case 'approved':
        return t('services.status.approved');
      case 'invoiced':
        return t('services.status.invoiced');
      case 'paid':
        return t('services.status.paid');
      default:
        return status;
    }
  };

  const { serviceOrders: rawServiceOrders = [], isLoading: isLoadingOrders, isOffline } = useOfflineServiceOrders();

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ['/api/clients'],
    queryFn: async () => {
      const response = await apiRequest('/api/clients', "GET");
      return response.json();
    }
  });

  const { data: technicians = [] } = useQuery<User[]>({
    queryKey: ['/api/users/technicians'],
    queryFn: async () => {
      const response = await apiRequest('/api/users', "GET");
      const users = await response.json();
      return users.filter((user: User) => user.role === 'technician' || user.role === 'administrator');
    }
  });

  const serviceOrders = useMemo(() => {
    return rawServiceOrders.map((order: any) => {
      const client = clients.find((c: Client) => c.id === order.clientId) || { id: order.clientId, name: t('common.loading'), location: '' };
      const technician = technicians.find((t: User) => t.id === order.technicianId) || { id: order.technicianId || 0, name: t('common.loading'), role: 'technician' };
      
      return {
        ...order,
        client,
        technician
      };
    });
  }, [rawServiceOrders, clients, technicians, t]);

  const isLoading = isLoadingOrders;

  // Lógica de filtragem e ordenação usando useMemo para performance
  const filteredAndSortedOrders = useMemo(() => {
    let filtered = serviceOrders.filter(order => {
      // Busca de texto livre (placa, chassi, cliente, veículo)
      if (filters.search) {
        const searchTerm = filters.search.toLowerCase();
        const searchableText = [
          order.plate || '',
          order.chassis || '',
          order.client.name || '',
          order.vehicle || ''
        ].join(' ').toLowerCase();
        
        if (!searchableText.includes(searchTerm)) {
          return false;
        }
      }

      // Filtro por status
      if (filters.status !== 'all' && order.status !== filters.status) {
        return false;
      }

      // Filtro por cliente
      if (filters.client !== 'all' && order.clientId.toString() !== filters.client) {
        return false;
      }

      // Filtro por técnico
      if (filters.technician !== 'all' && order.technicianId.toString() !== filters.technician) {
        return false;
      }

      // Filtro por tipo de serviço
      if (filters.serviceType !== 'all' && order.serviceType !== filters.serviceType) {
        return false;
      }

      // Filtro por data
      if (filters.dateFrom) {
        const orderDate = new Date(order.date);
        const fromDate = new Date(filters.dateFrom);
        if (orderDate < fromDate) {
          return false;
        }
      }

      if (filters.dateTo) {
        const orderDate = new Date(order.date);
        const toDate = new Date(filters.dateTo);
        if (orderDate > toDate) {
          return false;
        }
      }

      // Filtro por valor
      if (filters.valueFrom) {
        const orderValue = order.serviceValue || 0;
        const minValue = parseFloat(filters.valueFrom);
        if (orderValue < minValue) {
          return false;
        }
      }

      if (filters.valueTo) {
        const orderValue = order.serviceValue || 0;
        const maxValue = parseFloat(filters.valueTo);
        if (orderValue > maxValue) {
          return false;
        }
      }

      return true;
    });

    // Aplicar ordenação
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sorting.field) {
        case 'date':
          aValue = new Date(a.date);
          bValue = new Date(b.date);
          break;
        case 'client':
          aValue = a.client.name.toLowerCase();
          bValue = b.client.name.toLowerCase();
          break;
        case 'technician':
          aValue = a.technician.name.toLowerCase();
          bValue = b.technician.name.toLowerCase();
          break;
        case 'status':
          aValue = a.status;
          bValue = b.status;
          break;
        case 'value':
          aValue = a.serviceValue || 0;
          bValue = b.serviceValue || 0;
          break;
        case 'vehicle':
          aValue = a.vehicle.toLowerCase();
          bValue = b.vehicle.toLowerCase();
          break;
        default:
          return 0;
      }

      if (aValue < bValue) {
        return sorting.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sorting.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });

    return filtered;
  }, [serviceOrders, filters, sorting]);

  // Aplicar paginação nos resultados filtrados
  const paginatedOrders = useMemo(() => {
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    return filteredAndSortedOrders.slice(startIndex, endIndex);
  }, [filteredAndSortedOrders, page, limit]);

  const totalPages = Math.ceil(filteredAndSortedOrders.length / limit);

  // Track previous filter key to detect real changes
  const prevFilterKeyRef = useRef<string>('');
  
  // Create stable filter key for dependency tracking
  const filterKey = useMemo(() => 
    JSON.stringify({ filters, sorting })
  , [filters, sorting]);

  // Reset pagination ONLY when filters or sorting actually change
  useEffect(() => {
    if (prevFilterKeyRef.current && prevFilterKeyRef.current !== filterKey) {
      setPage(1);
    }
    prevFilterKeyRef.current = filterKey;
  }, [filterKey]); // setPage is stable, no need to include

  // Calcular número de filtros ativos
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.search) count++;
    if (filters.status !== 'all') count++;
    if (filters.client !== 'all') count++;
    if (filters.technician !== 'all') count++;
    if (filters.serviceType !== 'all') count++;
    if (filters.dateFrom) count++;
    if (filters.dateTo) count++;
    if (filters.valueFrom) count++;
    if (filters.valueTo) count++;
    return count;
  }, [filters]);

  if (isLoading) {
    return (
      <div className="p-4 space-y-4">
        <div className="animate-pulse space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-200 rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-0 space-y-4 lg:space-y-6">
      {/* Sync Status Badge */}
      <div className="flex justify-end">
        <SyncStatusBadge />
      </div>

      {/* Filtros Avançados */}
      <AdvancedFilters
        filters={filters}
        sorting={sorting}
        clients={clients}
        technicians={technicians}
        onFiltersChange={setFilters}
        onSortingChange={setSorting}
        activeFiltersCount={activeFiltersCount}
      />

      {/* Botão Adicionar */}
      {!isManager && (
        <div className="flex justify-end">
          <Button onClick={() => setIsAddModalOpen(true)} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            {t('services.addOrder')}
          </Button>
        </div>
      )}

      {/* Service Orders List - layout otimizado para desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 lg:gap-6">
        {filteredAndSortedOrders.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <div className="text-gray-500">
                {activeFiltersCount === 0 ? t('services.noOrders') : t('services.noFilteredOrders')}
              </div>
              {activeFiltersCount === 0 && !isManager && (
                <Button 
                  onClick={() => setIsAddModalOpen(true)}
                  className="mt-4"
                  variant="outline"
                >
                  {t('services.createFirst')}
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          paginatedOrders.map((order: any) => {
            const isLocalOnly = order._isSynced === false;
            
            if (isLocalOnly) {
              return (
                <Card key={order.id} className="opacity-75">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="text-sm font-semibold text-gray-800">
                            #OS-{order.id.toString().padStart(3, '0')}
                          </span>
                          <Badge className={statusColors[order.status as keyof typeof statusColors]}>
                            {getStatusLabel(order.status)}
                          </Badge>
                          <span className="text-xs bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 px-2 py-0.5 rounded">
                            {t('common.notSynced')}
                          </span>
                        </div>
                        <h4 className="font-semibold text-gray-900">{order.client.name}</h4>
                        <p className="text-sm text-gray-500">
                          {order.vehicle}
                          {order.plate && ` - ${order.plate}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-lg text-gray-900">
                          €{user?.role === 'administrator' && order.adminValue ? order.adminValue : order.serviceValue}
                        </p>
                        {user?.role === 'administrator' && order.adminValue && (
                          <p className="text-xs text-gray-400">
                            {t('services.base')}: €{order.serviceValue}
                          </p>
                        )}
                        <p className="text-xs text-gray-500">
                          {new Date(order.date).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Badge className={serviceTypeColors[order.serviceType as keyof typeof serviceTypeColors]}>
                          {getServiceTypeLabel(order.serviceType)}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {t('services.by')}: {order.technician.name}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            }
            
            return (
              <Link key={order.id} to={`/producao/servicos/${order.id}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="text-sm font-semibold text-gray-800">
                            #OS-{order.id.toString().padStart(3, '0')}
                          </span>
                          <Badge className={statusColors[order.status as keyof typeof statusColors]}>
                            {getStatusLabel(order.status)}
                          </Badge>
                        </div>
                        <h4 className="font-semibold text-gray-900">{order.client.name}</h4>
                        <p className="text-sm text-gray-500">
                          {order.vehicle}
                          {order.plate && ` - ${order.plate}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-lg text-gray-900">
                          €{user?.role === 'administrator' && order.adminValue ? order.adminValue : order.serviceValue}
                        </p>
                        {user?.role === 'administrator' && order.adminValue && (
                          <p className="text-xs text-gray-400">
                            {t('services.base')}: €{order.serviceValue}
                          </p>
                        )}
                        <p className="text-xs text-gray-500">
                          {new Date(order.date).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Badge className={serviceTypeColors[order.serviceType as keyof typeof serviceTypeColors]}>
                          {getServiceTypeLabel(order.serviceType)}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {t('services.by')}: {order.technician.name}
                        </span>
                      </div>
                      <Button variant="ghost" size="sm" className="text-primary hover:text-blue-600">
                        {t('services.viewDetails')}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })
        )}
      </div>

      {/* Paginação */}
      {filteredAndSortedOrders.length > 0 && (
        <DataPagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
          showInfo
          totalItems={filteredAndSortedOrders.length}
        />
      )}

      <AddServiceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />
    </div>
  );
}
