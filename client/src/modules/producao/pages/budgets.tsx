import { useState, useMemo, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calculator, Plus, Eye, Car, Calendar, User as UserIcon, Download } from "lucide-react";
import { AddBudgetModal } from "@/components/modals/add-budget-modal";
import { AdvancedFilters } from "@/components/filters/advanced-filters";
import type { FilterState, SortState } from "@/components/filters/advanced-filters";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { BudgetPDFGenerator } from "@/lib/pdf-generator";
import { useTranslation } from "react-i18next";
import { apiRequest } from "@/lib/queryClient";
import type { Budget, Client, User } from "@shared/schema";
import { usePagination } from "@/hooks/use-pagination";
import { DataPagination } from "@/components/data-pagination";
import { useOfflineBudgets } from "@/hooks/use-offline-budgets";

type BudgetWithClient = Budget & { client: Client };

export default function Budgets() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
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

  const { budgets: rawBudgets = [], isLoading: isLoadingBudgets, isOffline } = useOfflineBudgets();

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

  const budgets = useMemo(() => {
    return rawBudgets.map((budget: any) => {
      const client = clients.find((c: Client) => c.id === budget.clientId) || { id: budget.clientId, name: t('common.loading'), location: '' };
      
      return {
        ...budget,
        client
      };
    });
  }, [rawBudgets, clients, t]);

  const isLoading = isLoadingBudgets;

  // Lógica de filtragem e ordenação usando useMemo para performance
  const filteredAndSortedBudgets = useMemo(() => {
    let filtered = budgets.filter(budget => {
      // Busca de texto livre (cliente, veículo, placa, chassi)
      if (filters.search) {
        const searchTerm = filters.search.toLowerCase();
        const searchableText = [
          budget.client.name || '',
          budget.vehicle || '',
          budget.plate || '',
          budget.chassis || ''
        ].join(' ').toLowerCase();
        
        if (!searchableText.includes(searchTerm)) {
          return false;
        }
      }

      // Filtro por status
      if (filters.status !== 'all' && budget.status !== filters.status) {
        return false;
      }

      // Filtro por cliente
      if (filters.client !== 'all' && budget.clientId.toString() !== filters.client) {
        return false;
      }

      // Filtro por data
      if (filters.dateFrom) {
        const budgetDate = new Date(budget.date);
        const fromDate = new Date(filters.dateFrom);
        if (budgetDate < fromDate) {
          return false;
        }
      }

      if (filters.dateTo) {
        const budgetDate = new Date(budget.date);
        const toDate = new Date(filters.dateTo);
        if (budgetDate > toDate) {
          return false;
        }
      }

      // Filtro por valor
      if (filters.valueFrom) {
        const budgetValue = budget.totalValue ? parseFloat(budget.totalValue.toString()) : 0;
        const minValue = parseFloat(filters.valueFrom);
        if (budgetValue < minValue) {
          return false;
        }
      }

      if (filters.valueTo) {
        const budgetValue = budget.totalValue ? parseFloat(budget.totalValue.toString()) : 0;
        const maxValue = parseFloat(filters.valueTo);
        if (budgetValue > maxValue) {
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
        case 'status':
          aValue = a.status;
          bValue = b.status;
          break;
        case 'value':
          aValue = a.totalValue ? parseFloat(a.totalValue.toString()) : 0;
          bValue = b.totalValue ? parseFloat(b.totalValue.toString()) : 0;
          break;
        case 'vehicle':
          aValue = a.vehicle ? a.vehicle.toLowerCase() : '';
          bValue = b.vehicle ? b.vehicle.toLowerCase() : '';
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
  }, [budgets, filters, sorting]);

  // Aplicar paginação nos resultados filtrados
  const paginatedBudgets = useMemo(() => {
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    return filteredAndSortedBudgets.slice(startIndex, endIndex);
  }, [filteredAndSortedBudgets, page, limit]);

  const totalPages = Math.ceil(filteredAndSortedBudgets.length / limit);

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

  // Contador de filtros ativos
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "draft":
        return "bg-gray-100 text-gray-800";
      case "sent":
        return "bg-blue-100 text-blue-800";
      case "approved":
        return "bg-green-100 text-green-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "draft":
        return t('budgets.status.draft');
      case "sent":
        return t('budgets.status.sent');
      case "approved":
        return t('budgets.status.approved');
      case "rejected":
        return t('budgets.status.rejected');
      default:
        return status;
    }
  };

  const handleGeneratePDF = async (budget: BudgetWithClient) => {
    try {
      // Buscar orçamento completo com imagens (lista não inclui por performance)
      console.log('[Budgets] Fetching complete budget data for PDF generation...');
      const budgetResponse = await apiRequest(`/api/budgets/${budget.id}`, "GET");
      const completeBudget = await budgetResponse.json();
      
      console.log('[Budgets] Complete budget fetched:', {
        id: completeBudget.id,
        hasVehicleImage: !!completeBudget.vehicleImage,
        vehicleImageLength: completeBudget.vehicleImage?.length
      });
      
      // Buscar company_settings para branding dinâmico no PDF
      let companySettings;
      try {
        const settingsResponse = await apiRequest('/api/company-settings', "GET");
        companySettings = await settingsResponse.json();
      } catch (error) {
        console.warn('[Budgets] Could not fetch company settings, using defaults');
      }
      
      const pdfGenerator = new BudgetPDFGenerator(t, companySettings);
      const success = await pdfGenerator.downloadPDF(completeBudget);
      
      if (success) {
        toast({
          title: t('budgets.pdfGenerated'),
          description: t('budgets.pdfGeneratedDesc'),
        });
      } else {
        toast({
          title: t('budgets.pdfError'),
          description: t('budgets.pdfErrorDesc'),
          variant: "destructive",
        });
      }
    } catch (error) {
      // Error handling: failed to generate PDF
      console.error('[Budgets] Error generating PDF:', error);
      toast({
        title: t('budgets.pdfError'),
        description: t('budgets.pdfErrorDesc'),
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 pb-24">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{t('budgets.title')}</h1>
        </div>
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/4"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-0 space-y-6 lg:space-y-8">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 truncate">{t('budgets.title')}</h1>
          <p className="text-gray-600 text-sm">
            {isManager ? t('dashboard.budgetPreview') : t('dashboard.manageBudgets')}
          </p>
        </div>
        {!isManager && (
          <Button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">{t('budgets.addNew')}</span>
            <span className="sm:hidden">{t('common.add')}</span>
          </Button>
        )}
      </div>

      {/* Filtros Avançados */}
      <div className="mb-6">
        <AdvancedFilters
          filters={filters}
          sorting={sorting}
          clients={clients}
          technicians={technicians}
          onFiltersChange={setFilters}
          onSortingChange={setSorting}
          activeFiltersCount={activeFiltersCount}
        />
      </div>

      {filteredAndSortedBudgets.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
              <Calculator className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {budgets.length === 0 ? t('budgets.noBudgets') : 'Nenhum orçamento encontrado com os filtros aplicados'}
            </h3>
            <p className="text-gray-500 text-sm mb-4">
              {budgets.length === 0 ? t('budgets.createBudget') : 'Tente ajustar os filtros para ver mais resultados.'}
            </p>
            {!isManager && budgets.length === 0 && (
              <Button
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                {t('budgets.addNew')}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 lg:gap-6">
          {paginatedBudgets.map((budget) => {
            const isLocalOnly = budget._isSynced === false;
            
            return isLocalOnly ? (
              <Card key={budget.id} className="opacity-75">
                <CardContent className="p-4">
                  <div className="space-y-4">
                    {/* Header with title and status */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-semibold text-gray-900 truncate">
                          {t('budgets.budgetNumber', { number: budget.id })}
                        </h3>
                        <Badge className={getStatusColor(budget.status)}>
                          {getStatusLabel(budget.status)}
                        </Badge>
                        <span className="text-xs bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 px-2 py-0.5 rounded">
                          {t('common.notSynced')}
                        </span>
                      </div>
                      {budget.totalValue && !isManager && (
                        <div className="text-right">
                          <span className="text-lg font-bold text-green-600">
                            €{parseFloat(budget.totalValue.toString()).toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Information grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-gray-600">
                      <div className="flex items-center gap-2 min-w-0">
                        <UserIcon className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">{budget.client.name}</span>
                      </div>
                      
                      <div className="flex items-center gap-2 min-w-0">
                        <Car className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">{budget.vehicle}</span>
                      </div>
                      
                      <div className="flex items-center gap-2 min-w-0">
                        <Calendar className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">
                          {format(new Date(budget.date), "dd/MM/yyyy")}
                        </span>
                      </div>
                      
                      {budget.plate && (
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-medium text-gray-500 flex-shrink-0">{t('budgets.plate')}:</span>
                          <span className="truncate">{budget.plate}</span>
                        </div>
                      )}
                      
                      {budget.chassis && (
                        <div className="flex items-center gap-2 min-w-0 sm:col-span-2">
                          <span className="font-medium text-gray-500 flex-shrink-0">{t('budgets.chassis')}:</span>
                          <span className="font-mono text-xs truncate">{budget.chassis}</span>
                        </div>
                      )}
                    </div>

                    {/* Disabled action buttons for unsynced budgets */}
                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t">
                      <Button variant="outline" size="sm" className="w-full opacity-50" disabled>
                        <Eye className="h-4 w-4 mr-2" />
                        {t('budgets.viewDetails')}
                      </Button>
                      <Button variant="outline" size="sm" className="w-full opacity-50" disabled>
                        <Download className="h-4 w-4 mr-2" />
                        {t('budgets.downloadPDF')}
                      </Button>
                    </div>

                    {/* Created date */}
                    <div className="text-xs text-gray-500 pt-2 border-t">
                      {t('serviceOrders.createdAt')} {format(new Date(budget.createdAt), "dd/MM/yyyy 'às' HH:mm")}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card key={budget.id} className="hover:shadow-md transition-shadow overflow-hidden">
                <CardContent className="p-4">
                  <div className="space-y-4">
                    {/* Header with title and status */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-semibold text-gray-900 truncate">
                          {t('budgets.budgetNumber', { number: budget.id })}
                        </h3>
                        <Badge className={getStatusColor(budget.status)}>
                          {getStatusLabel(budget.status)}
                        </Badge>
                      </div>
                      {budget.totalValue && !isManager && (
                        <div className="text-right">
                          <span className="text-lg font-bold text-green-600">
                            €{parseFloat(budget.totalValue.toString()).toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>

                  {/* Information grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-gray-600">
                    <div className="flex items-center gap-2 min-w-0">
                      <UserIcon className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">{budget.client.name}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 min-w-0">
                      <Car className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">{budget.vehicle}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 min-w-0">
                      <Calendar className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">
                        {format(new Date(budget.date), "dd/MM/yyyy")}
                      </span>
                    </div>
                    
                    {budget.plate && (
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-gray-500 flex-shrink-0">{t('budgets.plate')}:</span>
                        <span className="truncate">{budget.plate}</span>
                      </div>
                    )}
                    
                    {budget.chassis && (
                      <div className="flex items-center gap-2 min-w-0 sm:col-span-2">
                        <span className="font-medium text-gray-500 flex-shrink-0">{t('budgets.chassis')}:</span>
                        <span className="font-mono text-xs truncate">{budget.chassis}</span>
                      </div>
                    )}
                  </div>

                    {/* Action buttons */}
                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t">
                      <Link href={`/budgets/${budget.id}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full">
                          <Eye className="h-4 w-4 mr-2" />
                          {t('budgets.viewDetails')}
                        </Button>
                      </Link>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1"
                        onClick={() => handleGeneratePDF(budget)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        {t('budgets.downloadPDF')}
                      </Button>
                    </div>

                    {/* Created date */}
                    <div className="text-xs text-gray-500 pt-2 border-t">
                      {t('serviceOrders.createdAt')} {format(new Date(budget.createdAt), "dd/MM/yyyy 'às' HH:mm")}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Paginação */}
      {filteredAndSortedBudgets.length > 0 && (
        <DataPagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
          showInfo
          totalItems={filteredAndSortedBudgets.length}
        />
      )}

      <AddBudgetModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />
    </div>
  );
}
