import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { format, subDays, startOfMonth, endOfMonth, parseISO } from "date-fns";
import { ptBR, de } from "date-fns/locale";
import { useTranslation } from "react-i18next";
import { 
  BarChart3, 
  FileDown, 
  Calendar, 
  User, 
  Car, 
  Euro, 
  PieChart, 
  BarChart, 
  LineChart,
  ArrowDown,
  Filter,
  DownloadCloud
} from "lucide-react";
import { ResponsiveContainer, BarChart as ReBarChart, XAxis, YAxis, Bar, Cell, Tooltip, PieChart as RePieChart, Pie, LineChart as ReLineChart, Line, CartesianGrid, Legend } from "recharts";

// Funções de exportação
import {
  exportToPDF,
  exportToExcel
} from '@/lib/report-export';

interface ServiceOrderReport {
  id: number;
  clientId: number;
  technicianId: number;
  vehicle: string;
  plate: string;
  serviceType: string;
  serviceValue: number;
  adminValue?: number;
  status: string;
  date: string;
  createdAt: string;
  client: {
    id: number;
    name: string;
    location: string;
  };
  technician: {
    id: number;
    name: string;
    role: string;
  };
}

interface TechnicianReport {
  technicianId: number;
  technicianName: string;
  totalOrders: number;
  completedOrders: number;
  totalRevenue: number;
  serviceTypes: {
    amassado: number;
    granizo: number;
    outros: number;
  };
}

interface ServiceTypeReport {
  type: string;
  count: number;
  revenue: number;
}

interface RevenueReportItem {
  date: string;
  revenue: number;
  displayDate: string;
  expenses?: number;
  profit?: number;
}

interface FilterState {
  dateFrom: string;
  dateTo: string;
  technicianId: string;
  clientIds: string[];
  serviceType: string;
  statuses: string[];
}

const CHART_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];
const STATUS_COLORS = {
  pending: "#F59E0B",
  in_progress: "#3B82F6",
  completed: "#10B981",
  cancelled: "#EF4444"
};

const SERVICE_TYPE_COLORS = {
  amassado: "#3B82F6",
  granizo: "#10B981",
  outros: "#8B5CF6"
};

const SERVICE_TYPE_LABELS = {
  amassado: "Amassado de Rua",
  granizo: "Granizo",
  outros: "Outros"
};

const STATUS_LABELS = {
  pending: "Pendente",
  in_progress: "Em Andamento",
  completed: "Concluído",
  cancelled: "Cancelado"
};

export default function Reports() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, i18n } = useTranslation();
  const isAdmin = user?.role === 'administrator';
  const isTechnician = user?.role === 'technician';
  const isManager = user?.role === 'manager';
  

  
  // Get current locale for date-fns
  const currentLocale = i18n.language === 'de' ? de : ptBR;

  const [activeTab, setActiveTab] = useState("overview");
  const [reportType, setReportType] = useState<string>("services");
  const [exportFormat, setExportFormat] = useState<string>("pdf");

  // Função utilitária para verificar status concluído/pago
  const isCompletedOrder = (status: string): boolean => {
    return status === 'paid' || status === 'completed' || status === 'invoiced';
  };
  
  // Data para filtros
  const today = new Date();
  const defaultDateFrom = format(startOfMonth(today), 'yyyy-MM-dd');
  const defaultDateTo = format(today, 'yyyy-MM-dd');
  
  // Estado para filtros de data
  const [startDate, setStartDate] = useState<Date>(parseISO(defaultDateFrom));
  const [endDate, setEndDate] = useState<Date>(parseISO(defaultDateTo));
  
  // Estado para outros filtros
  const [selectedTechnician, setSelectedTechnician] = useState<string>('all');
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  
  // Estado combinado para exportação
  const [filters, setFilters] = useState<FilterState>({
    dateFrom: defaultDateFrom,
    dateTo: defaultDateTo,
    technicianId: 'all',
    clientIds: [],
    serviceType: 'all',
    statuses: [],
  });

  // Query para listar técnicos (para o filtro)
  const { data: technicians = [] } = useQuery<any[]>({
    queryKey: ['/api/users'],
    enabled: isAdmin || isManager,
  });

  // Query para listar clientes (para o filtro)
  const { data: clients = [] } = useQuery<any[]>({
    queryKey: ['/api/clients'],
    enabled: isAdmin || isManager,
  });

  // Query para buscar ordens de serviço com filtros aplicados
  const { data: serviceOrders = [], isLoading: ordersLoading } = useQuery<ServiceOrderReport[]>({
    queryKey: ['/api/reports/service-orders', filters.dateFrom, filters.dateTo, filters.technicianId, filters.clientIds, filters.serviceType, filters.statuses],
    queryFn: async () => {
      try {
        // Construir URL com parâmetros de consulta
        let url = '/api/reports/service-orders';
        const params = new URLSearchParams();
        
        params.append('dateFrom', filters.dateFrom);
        params.append('dateTo', filters.dateTo);
        if (filters.technicianId !== 'all') params.append('technicianId', filters.technicianId);
        if (filters.clientIds.length > 0) {
          filters.clientIds.forEach(id => params.append('clientId', id));
        }
        if (filters.serviceType !== 'all') params.append('serviceType', filters.serviceType);
        if (filters.statuses.length > 0) {
          filters.statuses.forEach(status => params.append('status', status));
        }
        
        if (params.toString()) {
          url += `?${params.toString()}`;
        }
        
        const token = localStorage.getItem('authToken');
        const headers: Record<string, string> = {};
        
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }
        
        const response = await fetch(url, { headers });
        if (!response.ok) {
          throw new Error(`Failed to fetch service orders: ${response.status}`);
        }
        
        const data = await response.json();
        return data;
      } catch (error) {
        // Error handling: failed to fetch service orders
        return [];
      }
    },
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    enabled: !!user,
  });

  // Dados para relatório por técnico
  const { data: techniciansData = [], isLoading: techniciansLoading } = useQuery<any[]>({
    queryKey: ['/api/reports/technicians', filters.dateFrom, filters.dateTo],
    queryFn: async () => {
      try {
        // Construir URL com parâmetros de consulta
        let url = '/api/reports/technicians';
        const params = new URLSearchParams();
        
        params.append('dateFrom', filters.dateFrom);
        params.append('dateTo', filters.dateTo);
        
        if (params.toString()) {
          url += `?${params.toString()}`;
        }
        
        const token = localStorage.getItem('authToken');
        const headers: Record<string, string> = {};
        
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }
        
        const response = await fetch(url, { headers });
        if (!response.ok) {
          throw new Error(`Failed to fetch technicians data: ${response.status}`);
        }
        
        const data = await response.json();
        return data;
      } catch (error) {
        // Error handling: failed to fetch technicians data
        return [];
      }
    },
    enabled: !!user, // Disponível para qualquer usuário autenticado (a API gerencia permissões)
    staleTime: 0,
    refetchOnMount: true,
  });
  
  // Dados de usuários para filtros
  const { data: users = [], isLoading: usersLoading } = useQuery<any[]>({
    queryKey: ['/api/users'],
    queryFn: async () => {
      try {
        const token = localStorage.getItem('authToken');
        const headers: Record<string, string> = {};
        
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }
        
        const response = await fetch('/api/users', { headers });
        if (!response.ok) {
          throw new Error('Failed to fetch users');
        }
        const data = await response.json();
        return data;
      } catch (error) {
        // Error handling: failed to fetch users data
        return [];
      }
    },
    enabled: !!user && (isAdmin || isManager), // Apenas administradores e gerentes veem todos os usuários
    staleTime: 0,
    refetchOnMount: true,
  });

  // Preparar dados para gráficos
  const prepareServiceTypeData = () => {
    const typeCounts: { [key: string]: { count: number, revenue: number } } = {
      amassado: { count: 0, revenue: 0 },
      granizo: { count: 0, revenue: 0 },
      outros: { count: 0, revenue: 0 }
    };

    // Apenas considerar ordens pagas para o gráfico
    const paidOrders = serviceOrders.filter(order => isCompletedOrder(order.status));
    
    paidOrders.forEach(order => {
      const type = order.serviceType as keyof typeof typeCounts;
      if (typeCounts[type]) {
        typeCounts[type].count += 1;
        
        // Para técnicos, usar serviceValue, para outros perfis usar adminValue se disponível
        const value = isTechnician ? order.serviceValue : (order.adminValue || order.serviceValue);
        typeCounts[type].revenue += value;
      }
    });

    return Object.entries(typeCounts).map(([type, data]) => ({
      type,
      name: t(`reports.serviceTypes.${type}`) || type,
      count: data.count,
      revenue: data.revenue
    }));
  };

  const prepareStatusData = () => {
    const statusCounts: { [key: string]: number } = {
      pending: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0
    };

    serviceOrders.forEach(order => {
      if (statusCounts[order.status as keyof typeof statusCounts] !== undefined) {
        statusCounts[order.status as keyof typeof statusCounts] += 1;
      }
    });

    return Object.entries(statusCounts).map(([status, count]) => ({
      status,
      name: t(`reports.status.${status}`) || status,
      count
    }));
  };

  // Preparar dados para relatório de técnicos
  const prepareTechnicianReport = (): TechnicianReport[] => {
    if (isTechnician) {
      // Técnicos veem apenas seus próprios dados
      const techOrders = serviceOrders.filter(order => order.technicianId === user?.id);
      const completedOrders = techOrders.filter(order => isCompletedOrder(order.status));
      
      return [{
        technicianId: user!.id,
        technicianName: user!.name,
        totalOrders: techOrders.length,
        completedOrders: completedOrders.length,
        totalRevenue: completedOrders.reduce((sum, order) => sum + order.serviceValue, 0),
        serviceTypes: {
          amassado: techOrders.filter(order => order.serviceType === 'amassado').length,
          granizo: techOrders.filter(order => order.serviceType === 'granizo').length,
          outros: techOrders.filter(order => order.serviceType === 'outros').length,
        }
      }];
    } else if (isAdmin) {
      // Administradores veem dados de todos os técnicos
      const technicians = users.filter(u => u.role === 'technician');
      
      return technicians.map(tech => {
        const techOrders = serviceOrders.filter(order => order.technicianId === tech.id);
        const completedOrders = techOrders.filter(order => isCompletedOrder(order.status));
        
        return {
          technicianId: tech.id,
          technicianName: tech.name,
          totalOrders: techOrders.length,
          completedOrders: completedOrders.length,
          totalRevenue: completedOrders.reduce((sum, order) => sum + (order.adminValue || order.serviceValue), 0),
          serviceTypes: {
            amassado: techOrders.filter(order => order.serviceType === 'amassado').length,
            granizo: techOrders.filter(order => order.serviceType === 'granizo').length,
            outros: techOrders.filter(order => order.serviceType === 'outros').length,
          }
        };
      });
    }
    
    return [];
  };

  // Preparar dados para gráfico de receita (dados reais apenas - vazio inicialmente)
  const prepareRevenueData = (): RevenueReportItem[] => {
    if (!isAdmin) return [];
    
    // Filtrar apenas ordens concluídas (paid, completed, invoiced)
    const completedOrders = serviceOrders.filter(order => isCompletedOrder(order.status));
    
    if (completedOrders.length === 0) return [];
    
    // Agrupar receita por mês
    const monthlyRevenue: { [key: string]: number } = {};
    
    completedOrders.forEach(order => {
      try {
        const orderDate = new Date(order.date);
        if (isNaN(orderDate.getTime())) {
          // Skip orders with invalid dates
          return;
        }
        
        const monthLabel = format(orderDate, 'MMM yyyy', { locale: currentLocale });
        
        if (!monthlyRevenue[monthLabel]) {
          monthlyRevenue[monthLabel] = 0;
        }
        
        // Usar adminValue para administradores
        const value = order.adminValue || order.serviceValue;
        monthlyRevenue[monthLabel] += value;
      } catch (error) {
        // Error handling: skip order with invalid date format
      }
    });
    
    // Converter para array e ordenar por data
    const revenueData = Object.entries(monthlyRevenue)
      .map(([month, revenue]) => ({
        date: month,
        displayDate: month,
        revenue: Math.round(revenue * 100) / 100 // Arredondar para 2 casas decimais
      }))
      .sort((a, b) => {
        // Ordenar por mês/ano
        const dateA = new Date(a.date + ' 01');
        const dateB = new Date(b.date + ' 01');
        return dateA.getTime() - dateB.getTime();
      });
    
    return revenueData;
  };

  // Filtrar dados conforme perfil do usuário
  const filteredServiceOrders = serviceOrders.filter(order => {
    if (isTechnician) {
      return order.technicianId === user?.id;
    } else if (isManager) {
      // Gerentes só veem clientes vinculados a eles (esta lógica depende da implementação do backend)
      return true; // O backend já deve filtrar isso
    }
    return true; // Administradores veem tudo
  });

  // Função para exportar relatório
  const exportReport = async () => {
    try {
      // Passa o perfil do usuário para as funções de exportação
      const userRole = user?.role || '';
      const exportFn = exportFormat === 'pdf' ? exportToPDF : exportToExcel;
      
      if (reportType === 'services') {
        // Pre-translate service types and status before exporting
        const translatedOrders = filteredServiceOrders.map(order => ({
          ...order,
          serviceType: t(`serviceTypes.${order.serviceType}`) || order.serviceType,
          status: t(`status.${order.status}`) || order.status
        }));
        
        await exportFn({
          data: translatedOrders,
          title: t("reports.export.types.services"),
          filters,
          userRole,
          t,
          locale: i18n.language,
          type: 'services',
          translations: {
            serviceTypes: {
              amassado: t('serviceTypes.amassado'),
              granizo: t('serviceTypes.granizo'),
              outros: t('serviceTypes.outros')
            },
            status: {
              pending: t('status.pending'),
              in_progress: t('status.in_progress'),
              completed: t('status.completed'),
              cancelled: t('status.cancelled'),
              paid: t('status.paid'),
              invoiced: t('status.invoiced')
            }
          }
        });
      } else if (reportType === 'technicians') {
        const techReport = prepareTechnicianReport();
        await exportFn({
          data: techReport,
          title: t("reports.export.types.technicians"),
          filters,
          userRole,
          t,
          locale: i18n.language,
          type: 'technicians',
          translations: {
            serviceTypes: {
              amassado: t('serviceTypes.amassado'),
              granizo: t('serviceTypes.granizo'),
              outros: t('serviceTypes.outros')
            },
            status: {
              pending: t('status.pending'),
              in_progress: t('status.in_progress'),
              completed: t('status.completed'),
              cancelled: t('status.cancelled'),
              paid: t('status.paid'),
              invoiced: t('status.invoiced')
            }
          }
        });
      } else if (reportType === 'revenue' && isAdmin) {
        const revenueData = prepareRevenueData();
        await exportFn({
          data: revenueData,
          title: t("reports.export.types.revenue"),
          filters,
          userRole,
          t,
          locale: i18n.language,
          type: 'revenue'
        });
      }
      
      toast({
        title: t("reports.export.success"),
        description: `O relatório foi exportado em formato ${exportFormat === 'excel' ? 'Excel' : 'PDF'}.`,
      });
    } catch (error) {
      // Error handling: report export failed
      toast({
        title: t("reports.export.error"),
        description: "Não foi possível gerar o relatório. Tente novamente mais tarde.",
        variant: "destructive",
      });
    }
  };

  // Preparar dados para gráficos
  const serviceTypeData = prepareServiceTypeData();
  const statusData = prepareStatusData();
  const technicianReport = prepareTechnicianReport();
  const revenueData = prepareRevenueData();

  return (
    <div className="p-4 lg:p-0 space-y-6 lg:space-y-8 pb-24 lg:pb-0">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <BarChart3 className="h-6 w-6" />
          {t("reports.title")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("reports.subtitle")}
        </p>
      </div>

      {/* Filtros */}
      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Filter className="h-4 w-4" />
            {t("reports.filters.title")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            <div className="space-y-1">
              <Label htmlFor="dateFrom">{t("reports.filters.dateFrom")}</Label>
              <Input
                id="dateFrom"
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilters({...filters, dateFrom: e.target.value})}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dateTo">{t("reports.filters.dateTo")}</Label>
              <Input
                id="dateTo"
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilters({...filters, dateTo: e.target.value})}
              />
            </div>
            
            {(isAdmin || isManager) && (
              <div className="space-y-1">
                <Label htmlFor="technicianFilter">{t("reports.filters.technician")}</Label>
                <Select 
                  value={filters.technicianId} 
                  onValueChange={(value) => setFilters({...filters, technicianId: value})}
                >
                  <SelectTrigger id="technicianFilter">
                    <SelectValue placeholder={t("reports.filters.allTechnicians")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("reports.filters.allTechnicians")}</SelectItem>
                    {technicians.filter(tech => tech.role === 'technician').map((tech) => (
                      <SelectItem key={tech.id} value={tech.id.toString()}>
                        {tech.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            {(isAdmin || isManager) && (
              <div className="space-y-1">
                <Label htmlFor="clientFilter">{t("reports.filters.clients")}</Label>
                <MultiSelect
                  options={clients.map((client) => ({
                    label: client.name,
                    value: client.id.toString(),
                  }))}
                  selected={filters.clientIds}
                  onChange={(selected) => setFilters({...filters, clientIds: selected})}
                  placeholder={t("reports.filters.selectClients")}
                  maxCount={2}
                />
              </div>
            )}
            
            <div className="space-y-1">
              <Label htmlFor="serviceTypeFilter">{t("reports.filters.serviceType")}</Label>
              <Select 
                value={filters.serviceType} 
                onValueChange={(value) => setFilters({...filters, serviceType: value})}
              >
                <SelectTrigger id="serviceTypeFilter">
                  <SelectValue placeholder={t("reports.filters.allTypes")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("reports.filters.allTypes")}</SelectItem>
                  <SelectItem value="amassado">{t("reports.serviceTypes.amassado")}</SelectItem>
                  <SelectItem value="granizo">{t("reports.serviceTypes.granizo")}</SelectItem>
                  <SelectItem value="outros">{t("reports.serviceTypes.outros")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-1">
              <Label htmlFor="statusFilter">{t("reports.filters.status")}</Label>
              <MultiSelect
                options={[
                  { label: t("reports.status.pending"), value: "pending" },
                  { label: t("reports.status.in_progress"), value: "in_progress" },
                  { label: t("reports.status.completed"), value: "completed" },
                  { label: t("reports.status.cancelled"), value: "cancelled" },
                  { label: t("reports.status.paid"), value: "paid" },
                ]}
                selected={filters.statuses}
                onChange={(selected) => setFilters({...filters, statuses: selected})}
                placeholder={t("reports.filters.selectStatus")}
                maxCount={2}
              />
            </div>
            
            <div className="col-span-2 lg:col-span-4 xl:col-span-6 mt-6 border-t pt-4">
              <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between lg:space-y-0 gap-4">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setFilters({
                    dateFrom: defaultDateFrom,
                    dateTo: defaultDateTo,
                    technicianId: 'all',
                    clientIds: [],
                    serviceType: 'all',
                    statuses: [],
                  })}
                  className="w-full lg:w-auto"
                >
                  {t("reports.filters.clearFilters")}
                </Button>
                
                <div className="flex flex-col space-y-3 lg:flex-row lg:items-center lg:space-y-0 lg:space-x-3">
                  <Select 
                    value={reportType} 
                    onValueChange={setReportType}
                  >
                    <SelectTrigger className="w-full lg:w-[160px]">
                      <SelectValue placeholder={t("reports.export.type")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="services">{t("reports.export.types.services")}</SelectItem>
                      {isAdmin && <SelectItem value="revenue">{t("reports.export.types.revenue")}</SelectItem>}
                      {(isAdmin || isTechnician) && <SelectItem value="technicians">{t("reports.export.types.technicians")}</SelectItem>}
                    </SelectContent>
                  </Select>
                
                  <div className="flex space-x-3">
                    <Select 
                      value={exportFormat} 
                      onValueChange={setExportFormat}
                    >
                      <SelectTrigger className="w-[100px]">
                        <SelectValue placeholder={t("reports.export.format")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pdf">{t("reports.export.formats.pdf")}</SelectItem>
                        <SelectItem value="excel">{t("reports.export.formats.excel")}</SelectItem>
                      </SelectContent>
                    </Select>
                  
                    <Button 
                      onClick={exportReport}
                      className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 flex-1"
                    >
                      <DownloadCloud className="h-4 w-4" />
                      <span className="hidden sm:inline">{t("reports.export.button")}</span>
                      <span className="sm:hidden">Export</span>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Conteúdo dos Relatórios em Abas */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">{t("reports.tabs.overview")}</TabsTrigger>
          <TabsTrigger value="services">{t("reports.tabs.services")}</TabsTrigger>
          {(isAdmin || isTechnician) && (
            <TabsTrigger value="performance">{t("reports.tabs.performance")}</TabsTrigger>
          )}
        </TabsList>
        
        {/* Aba de Visão Geral */}
        <TabsContent value="overview" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {/* Card de Totais */}
            <Card className="col-span-1 lg:col-span-2 xl:col-span-3 border-0 shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{t("reports.overview.summary")}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                  <div className="flex flex-col items-center justify-center p-4 bg-blue-50 rounded-lg">
                    <Car className="h-8 w-8 text-blue-500 mb-2" />
                    <span className="text-sm text-gray-600">{t("reports.overview.totalOrders")}</span>
                    <span className="text-xl font-bold">{filteredServiceOrders.length}</span>
                  </div>
                  
                  <div className="flex flex-col items-center justify-center p-4 bg-green-50 rounded-lg">
                    <CheckMarkIcon className="h-8 w-8 text-green-500 mb-2" />
                    <span className="text-sm text-gray-600">{t("reports.overview.completed")}</span>
                    <span className="text-xl font-bold">
                      {filteredServiceOrders.filter(o => isCompletedOrder(o.status)).length}
                    </span>
                  </div>
                  
                  {(isAdmin || isTechnician) && (
                    <div className="flex flex-col items-center justify-center p-4 bg-amber-50 rounded-lg">
                      <Euro className="h-8 w-8 text-amber-500 mb-2" />
                      <span className="text-sm text-gray-600">{t("reports.overview.revenue")}</span>
                      <span className="text-xl font-bold">
                        €{filteredServiceOrders
                          .filter(o => isCompletedOrder(o.status))
                          .reduce((sum, order) => {
                            const value = isTechnician ? order.serviceValue : (order.adminValue || order.serviceValue);
                            return sum + value;
                          }, 0)
                          .toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            
            {/* Gráfico de Tipos de Serviço */}
            <Card className="border-0 shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{t("reports.overview.servicesByType")}</CardTitle>
              </CardHeader>
              <CardContent className="flex justify-center">
                {serviceTypeData.length > 0 ? (
                  <div className="w-full h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RePieChart>
                        <Pie
                          data={serviceTypeData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="count"
                          nameKey="name"
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        >
                          {serviceTypeData.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={SERVICE_TYPE_COLORS[entry.type as keyof typeof SERVICE_TYPE_COLORS] || CHART_COLORS[index % CHART_COLORS.length]} 
                            />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value: any) => [`${value} ${t("reports.services", "serviços")}`, t("reports.quantity", "Quantidade")]}
                        />
                      </RePieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    {t("reports.noData")}
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Gráfico de Status */}
            <Card className="border-0 shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{t("reports.statusDistribution", "Status dos Serviços")}</CardTitle>
              </CardHeader>
              <CardContent className="flex justify-center">
                {statusData.length > 0 ? (
                  <div className="w-full h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <ReBarChart data={statusData}>
                        <XAxis dataKey="name" fontSize={12} />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" name={t("reports.quantity", "Quantidade")}>
                          {statusData.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={STATUS_COLORS[entry.status as keyof typeof STATUS_COLORS] || CHART_COLORS[index % CHART_COLORS.length]} 
                            />
                          ))}
                        </Bar>
                      </ReBarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    {t("reports.noData")}
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Gráfico de Receita (apenas admin) */}
            {isAdmin && (
              <Card className="col-span-2 border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{t("reports.revenueEvolution", "Evolução da Receita")}</CardTitle>
                </CardHeader>
                <CardContent>
                  {revenueData.length > 0 ? (
                    <div className="w-full h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <ReLineChart data={revenueData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="displayDate" />
                          <YAxis />
                          <Tooltip formatter={(value) => [`€${value}`, t("reports.value", "Valor")]} />
                          <Legend />
                          <Line 
                            type="monotone" 
                            dataKey="revenue" 
                            name={t("reports.revenue", "Receita")} 
                            stroke="#10B981" 
                            activeDot={{ r: 8 }} 
                          />
                          {isAdmin && (
                            <Line 
                              type="monotone" 
                              dataKey="expenses" 
                              name="Despesas" 
                              stroke="#EF4444" 
                              activeDot={{ r: 8 }} 
                            />
                          )}
                          {isAdmin && (
                            <Line 
                              type="monotone" 
                              dataKey="profit" 
                              name="Lucro" 
                              stroke="#3B82F6" 
                              activeDot={{ r: 8 }} 
                            />
                          )}
                        </ReLineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      {t("reports.noData")}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
        
        {/* Aba de Serviços */}
        <TabsContent value="services" className="space-y-4 mt-4">
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Lista de Ordens de Serviço</CardTitle>
            </CardHeader>
            <CardContent>
              {ordersLoading ? (
                <div className="flex justify-center items-center h-40">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                </div>
              ) : filteredServiceOrders.length > 0 ? (
                <div className="rounded-lg border overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          OS
                        </th>
                        <th scope="col" className="px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Cliente
                        </th>
                        <th scope="col" className="hidden lg:table-cell px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Técnico
                        </th>
                        <th scope="col" className="px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Tipo
                        </th>
                        <th scope="col" className="px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Valor
                        </th>
                        <th scope="col" className="px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th scope="col" className="hidden lg:table-cell px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Data
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredServiceOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-gray-50">
                          <td className="px-3 lg:px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            #{order.id.toString().padStart(3, '0')}
                          </td>
                          <td className="px-3 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <div className="lg:hidden text-xs text-gray-400">{order.technician?.name}</div>
                            {order.client?.name}
                          </td>
                          <td className="hidden lg:table-cell px-3 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {order.technician?.name}
                          </td>
                          <td className="px-3 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {SERVICE_TYPE_LABELS[order.serviceType as keyof typeof SERVICE_TYPE_LABELS]}
                          </td>
                          <td className="px-3 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {(() => {
                              const value = isTechnician ? order.serviceValue : (order.adminValue || order.serviceValue);
                              return value !== undefined ? `€${value.toFixed(2)}` : '-';
                            })()}
                          </td>
                          <td className="px-3 lg:px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                              ${order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 
                                order.status === 'in_progress' ? 'bg-blue-100 text-blue-800' : 
                                order.status === 'completed' ? 'bg-green-100 text-green-800' : 
                                'bg-red-100 text-red-800'}`}>
                              {STATUS_LABELS[order.status as keyof typeof STATUS_LABELS]}
                            </span>
                            <div className="lg:hidden text-xs text-gray-400 mt-1">
                              {new Date(order.date).toLocaleDateString('pt-BR')}
                            </div>
                          </td>
                          <td className="hidden lg:table-cell px-3 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(order.date).toLocaleDateString('pt-BR')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  Nenhuma ordem de serviço encontrada com os filtros selecionados
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Aba de Desempenho (só visível para admin e técnicos) */}
        {(isAdmin || isTechnician) && (
          <TabsContent value="performance" className="space-y-4 mt-4">
            <Card className="border-0 shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  {isTechnician ? "Meu Desempenho" : "Desempenho dos Técnicos"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {usersLoading || ordersLoading ? (
                  <div className="flex justify-center items-center h-40">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                  </div>
                ) : technicianReport.length > 0 ? (
                  <div className="space-y-6">
                    {technicianReport.map(tech => (
                      <div key={tech.technicianId} className="space-y-4 border-b pb-4">
                        <div className="flex items-center space-x-2">
                          <User className="h-5 w-5 text-blue-500" />
                          <h3 className="font-medium">{tech.technicianName}</h3>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4">
                          <div className="bg-gray-50 p-3 rounded">
                            <p className="text-sm text-gray-500">Total de Ordens</p>
                            <p className="text-xl font-bold">{tech.totalOrders}</p>
                          </div>
                          <div className="bg-gray-50 p-3 rounded">
                            <p className="text-sm text-gray-500">Concluídas</p>
                            <p className="text-xl font-bold">{tech.completedOrders}</p>
                          </div>
                          <div className="bg-gray-50 p-3 rounded">
                            <p className="text-sm text-gray-500">Faturamento</p>
                            <p className="text-xl font-bold">€{tech.totalRevenue.toFixed(2)}</p>
                          </div>
                        </div>
                        
                        <div className="h-[200px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <ReBarChart
                              data={[
                                { name: 'Amassado', value: tech.serviceTypes.amassado, fill: SERVICE_TYPE_COLORS.amassado },
                                { name: 'Granizo', value: tech.serviceTypes.granizo, fill: SERVICE_TYPE_COLORS.granizo },
                                { name: 'Outros', value: tech.serviceTypes.outros, fill: SERVICE_TYPE_COLORS.outros },
                              ]}
                            >
                              <XAxis dataKey="name" />
                              <YAxis />
                              <Tooltip />
                              <Bar dataKey="value" name="Quantidade" fill="#8884d8">
                                {[
                                  { name: 'Amassado', value: tech.serviceTypes.amassado, fill: SERVICE_TYPE_COLORS.amassado },
                                  { name: 'Granizo', value: tech.serviceTypes.granizo, fill: SERVICE_TYPE_COLORS.granizo },
                                  { name: 'Outros', value: tech.serviceTypes.outros, fill: SERVICE_TYPE_COLORS.outros },
                                ].map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                              </Bar>
                            </ReBarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    Nenhum dado de desempenho disponível para o período selecionado
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

// Componente de ícone de check
function CheckMarkIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
      <polyline points="22 4 12 14.01 9 11.01"></polyline>
    </svg>
  );
}