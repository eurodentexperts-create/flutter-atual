import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonCard } from "@/components/ui/skeleton-card";
import { SkeletonTable } from "@/components/ui/skeleton-table";
import { 
  Euro, 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  DollarSign,
  Calendar,
  Filter,
  Download,
  Eye,
  EyeOff,
  Search,
  FileText,
  BarChart3,
  PieChart,
  TrendingUpIcon,
  RefreshCw,
  X,
  ChevronLeft,
  ChevronRight,
  Receipt
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "react-i18next";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { type FinancialRecord, type InsertFinancialRecord, type ServiceOrder } from "@shared/schema";
import { format, parseISO, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { 
  LineChart, Line, BarChart, Bar, PieChart as RechartsChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from "recharts";
// TODO: Import export functions when available
// import { generateReportPDF } from "@/lib/pdf-generator";
// import { exportToExcel } from "@/lib/report-export";

// Interfaces
interface FinancialSummary {
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
}

interface ServiceOrderFinancial extends ServiceOrder {
  client: { name: string };
  technician: { name: string };
}

interface FilterState {
  type: 'all' | 'income' | 'expense';
  period: 'all' | 'today' | 'week' | 'month' | 'year' | 'custom';
  category: string;
  technician: string;
  client: string;
  minValue: number | null;
  maxValue: number | null;
  searchText: string;
  startDate: Date | null;
  endDate: Date | null;
}

export default function FinancialRecords() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { toast } = useToast();
  
  // Estados
  const [activeTab, setActiveTab] = useState("overview");
  const [isAddRecordOpen, setIsAddRecordOpen] = useState(false);
  const [privacyMode, setPrivacyMode] = useState(() => 
    localStorage.getItem('financePrivacyMode') === 'true'
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  
  // Estado para filtros avançados
  const [filters, setFilters] = useState<FilterState>({
    type: 'all',
    period: 'month',
    category: 'all',
    technician: 'all',
    client: 'all',
    minValue: null,
    maxValue: null,
    searchText: '',
    startDate: startOfMonth(new Date()),
    endDate: endOfMonth(new Date())
  });

  const [showFilters, setShowFilters] = useState(false);

  // Toggle privacy mode
  const togglePrivacyMode = () => {
    const newMode = !privacyMode;
    setPrivacyMode(newMode);
    localStorage.setItem('financePrivacyMode', String(newMode));
    toast({
      title: newMode ? t('finances.privacyMode.enabled') : t('finances.privacyMode.disabled'),
      description: newMode ? t('finances.privacyMode.enabledDesc') : t('finances.privacyMode.disabledDesc'),
    });
  };

  // Formatar valor com privacidade
  const formatValue = (value: number) => {
    if (privacyMode) return '€ ****';
    return `€${value.toFixed(2)}`;
  };

  // Queries
  const { data: financialSummary, isLoading: summaryLoading } = useQuery<FinancialSummary>({
    queryKey: ['/api/finances/summary', filters],
    queryFn: async () => {
      const response = await apiRequest('/api/finances/summary', "GET");
      return response.json();
    },
    staleTime: 60000,
    refetchOnWindowFocus: true
  });

  const { data: financialRecords = [], isLoading: recordsLoading } = useQuery<FinancialRecord[]>({
    queryKey: ['/api/finances/records'],
    queryFn: async () => {
      const response = await apiRequest('/api/finances/records', "GET");
      const data = await response.json();
      return data;
    },
    staleTime: 60000,
    refetchOnWindowFocus: true
  });

  const { data: serviceOrders = [], isLoading: ordersLoading } = useQuery<ServiceOrderFinancial[]>({
    queryKey: ['/api/finances/service-orders'],
    queryFn: async () => {
      const response = await apiRequest('/api/finances/service-orders', "GET");
      return response.json();
    },
    staleTime: 60000,
    refetchOnWindowFocus: true
  });

  const { data: allTechnicians = [] } = useQuery({
    queryKey: ['/api/users'],
    queryFn: async () => {
      const response = await apiRequest('/api/users', "GET");
      return response.json();
    },
    enabled: user?.role === 'administrator'
  });

  const { data: allClients = [] } = useQuery({
    queryKey: ['/api/clients'],
    queryFn: async () => {
      const response = await apiRequest('/api/clients', "GET");
      return response.json();
    }
  });

  // Mutation para adicionar registro
  const createFinancialRecordMutation = useMutation({
    mutationFn: async (data: InsertFinancialRecord) => {
      const response = await apiRequest('/api/finances/records', 'POST', data);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || t('finances.errors.createFailed'));
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('finances.toast.recordCreated'),
        description: t('finances.toast.recordCreatedDesc'),
      });
      setIsAddRecordOpen(false);
      setRecordForm({
        type: 'income',
        amount: 0,
        description: '',
        category: 'other',
        date: new Date(),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/records'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/summary'] });
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: error.message || t('finances.errors.createFailed'),
        variant: "destructive",
      });
    }
  });

  // Estado do formulário
  const [recordForm, setRecordForm] = useState<Partial<InsertFinancialRecord>>({
    type: 'income',
    amount: 0,
    description: '',
    category: 'other',
    date: new Date(),
  });

  // Traduções
  const categoryLabels = {
    bonus: t('finances.categories.bonus'),
    salary: t('finances.categories.salary'),
    fuel: t('finances.categories.fuel'),
    travel: t('finances.categories.travel'),
    food: t('finances.categories.food'),
    transport: t('finances.categories.transport'),
    maintenance: t('finances.categories.maintenance'),
    rent: t('finances.categories.rent'),
    taxes: t('finances.categories.taxes'),
    displacement: t('finances.categories.displacement'),
    supplies: t('finances.categories.supplies'),
    utilities: t('finances.categories.utilities'),
    insurance: t('finances.categories.insurance'),
    marketing: t('finances.categories.marketing'),
    equipment: t('finances.categories.equipment'),
    other: t('finances.categories.other'),
    granizo: t('serviceTypes.granizo'),
    amassado: t('serviceTypes.amassado')
  };

  // Combinar dados para técnicos
  const getCombinedFinancialData = () => {
    const data: any[] = [];
    
    // Adicionar ordens de serviço pagas
    if (user?.role === 'technician') {
      const paidOrders = serviceOrders.filter((order: any) => 
        order.technicianId === user.id && order.status === 'paid'
      );
      
      paidOrders.forEach((order: any) => {
        data.push({
          id: `order-${order.id}`,
          type: 'income',
          description: `OS #${order.id} - ${order.client?.name}`,
          details: `${order.vehicle} (${order.plate})`,
          category: order.serviceType === 'granizo' ? 'granizo' : 'amassado',
          amount: order.serviceValue || 0,
          date: order.date,
          source: 'service_order',
          technician: order.technician,
          client: order.client
        });
      });
    }
    
    // Adicionar registros manuais
    financialRecords.forEach((record: any) => {
      if (user?.role === 'administrator' || !record.technicianId || record.technicianId === user?.id) {
        data.push({
          ...record,
          source: 'manual_record',
          technician: record.technician || null,
          client: null
        });
      }
    });
    
    return data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const combinedData = getCombinedFinancialData();

  // Aplicar filtros
  const getFilteredData = () => {
    let filtered = [...combinedData];
    
    // Filtro por tipo
    if (filters.type !== 'all') {
      filtered = filtered.filter(record => record.type === filters.type);
    }
    
    // Filtro por período
    if (filters.period !== 'all') {
      const now = new Date();
      let startDate: Date;
      let endDate: Date = now;
      
      switch (filters.period) {
        case 'today':
          startDate = new Date(now.setHours(0, 0, 0, 0));
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = startOfMonth(now);
          endDate = endOfMonth(now);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        case 'custom':
          if (filters.startDate) startDate = filters.startDate;
          if (filters.endDate) endDate = filters.endDate;
          break;
        default:
          startDate = new Date(0);
      }
      
      filtered = filtered.filter(record => {
        const date = new Date(record.date);
        return date >= startDate && date <= endDate;
      });
    }
    
    // Filtro por categoria
    if (filters.category !== 'all') {
      filtered = filtered.filter(record => record.category === filters.category);
    }
    
    // Filtro por técnico
    if (filters.technician !== 'all' && user?.role === 'administrator') {
      filtered = filtered.filter(record => 
        record.technician?.id?.toString() === filters.technician
      );
    }
    
    // Filtro por cliente
    if (filters.client !== 'all') {
      filtered = filtered.filter(record => 
        record.client?.id?.toString() === filters.client
      );
    }
    
    // Filtro por valores
    if (filters.minValue !== null) {
      filtered = filtered.filter(record => record.amount >= filters.minValue!);
    }
    if (filters.maxValue !== null) {
      filtered = filtered.filter(record => record.amount <= filters.maxValue!);
    }
    
    // Busca textual
    if (filters.searchText) {
      const search = filters.searchText.toLowerCase();
      filtered = filtered.filter(record => 
        record.description?.toLowerCase().includes(search) ||
        record.details?.toLowerCase().includes(search) ||
        record.client?.name?.toLowerCase().includes(search) ||
        record.technician?.name?.toLowerCase().includes(search)
      );
    }
    
    return filtered;
  };

  const filteredData = getFilteredData();

  // Contador de filtros ativos
  const activeFiltersCount = [
    filters.type !== 'all',
    filters.period !== 'month',
    filters.category !== 'all',
    filters.technician !== 'all',
    filters.client !== 'all',
    filters.minValue !== null,
    filters.maxValue !== null,
    filters.searchText !== ''
  ].filter(Boolean).length;

  // Paginação
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Dados para gráficos
  const getChartData = () => {
    const monthCodes = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    
    const last6Months = Array.from({ length: 6 }, (_, i) => {
      const date = subMonths(new Date(), 5 - i);
      const monthIndex = date.getMonth();
      return {
        month: monthCodes[monthIndex],
        revenue: 0,
        expense: 0,
        profit: 0
      };
    });

    filteredData.forEach(record => {
      const monthIndex = new Date(record.date).getMonth();
      const month = monthCodes[monthIndex];
      const monthData = last6Months.find(m => m.month === month);
      if (monthData) {
        if (record.type === 'income') {
          monthData.revenue += record.amount;
        } else {
          monthData.expense += record.amount;
        }
        monthData.profit = monthData.revenue - monthData.expense;
      }
    });

    return last6Months;
  };

  const getCategoryData = () => {
    const categories: Record<string, number> = {};
    
    filteredData.forEach(record => {
      if (record.type === 'income') {
        const category = categoryLabels[record.category as keyof typeof categoryLabels] || record.category;
        categories[category] = (categories[category] || 0) + record.amount;
      }
    });
    
    return Object.entries(categories).map(([name, value]) => ({ name, value }));
  };

  const chartData = getChartData();
  const categoryData = getCategoryData();
  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

  // Funções de exportação (temporariamente simplificadas)
  const handleExportPDF = () => {
    // TODO: Implementar exportação PDF quando biblioteca estiver disponível
    toast({
      title: t('common.info'),
      description: "Exportação PDF será implementada em breve.",
    });
  };

  const handleExportExcel = () => {
    // Criar CSV simples como alternativa temporária
    const headers = [t('common.date'), t('common.type'), t('common.description'), t('common.category'), t('common.value')];
    const csvContent = [
      headers.join(','),
      ...filteredData.map(record => [
        format(new Date(record.date), 'dd/MM/yyyy'),
        record.type === 'income' ? t('finances.types.income') : t('finances.types.expense'),
        `"${record.description}"`,
        categoryLabels[record.category as keyof typeof categoryLabels] || record.category,
        record.amount.toFixed(2)
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio-financeiro-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    
    toast({
      title: t('common.success'),
      description: "Relatório CSV exportado com sucesso.",
    });
  };

  // Manual refresh
  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/finances'] });
    toast({
      title: t('common.refreshing'),
      description: t('finances.messages.dataRefreshed'),
    });
  };

  if (summaryLoading || recordsLoading || ordersLoading) {
    return (
      <div className="p-4 lg:p-6 space-y-6 lg:space-y-8 pb-24">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
          <SkeletonCard count={3} type="default" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-10 w-full max-w-md" />
          <SkeletonTable rows={8} columns={5} showHeader={true} showActions={true} />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 space-y-6 lg:space-y-8 pb-24 lg:pb-0 bg-background">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('finances.records.title')}</h1>
          <p className="text-sm text-muted-foreground">
            {t('finances.records.subtitle')}
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          {/* Privacy Mode Toggle */}
          <Button
            variant="outline"
            size="sm"
            onClick={togglePrivacyMode}
            className="hidden lg:flex items-center gap-2"
          >
            {privacyMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {privacyMode ? t('finances.privacyMode.hide') : t('finances.privacyMode.show')}
          </Button>
          
          {/* Refresh Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
          
          {/* Add Record Button - Admin only */}
          {user?.role === 'administrator' && (
            <Button 
              size="sm" 
              onClick={() => setIsAddRecordOpen(true)}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t('finances.buttons.add')}
            </Button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 lg:gap-6">
        <Card className="border-0 shadow-md bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-green-700 dark:text-green-300">
                  {t('finances.cards.totalRevenue')}
                </p>
                <p className="text-xl font-bold text-green-800 dark:text-green-200">
                  {formatValue(financialSummary?.totalRevenue || 0)}
                </p>
              </div>
              <div className="p-2 bg-green-200 dark:bg-green-700 rounded-full">
                <TrendingUp className="h-4 w-4 text-green-700 dark:text-green-200" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-red-700 dark:text-red-300">
                  {t('finances.cards.totalExpenses')}
                </p>
                <p className="text-xl font-bold text-red-800 dark:text-red-200">
                  {formatValue(financialSummary?.totalExpenses || 0)}
                </p>
              </div>
              <div className="p-2 bg-red-200 dark:bg-red-700 rounded-full">
                <TrendingDown className="h-4 w-4 text-red-700 dark:text-red-200" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-blue-700 dark:text-blue-300">
                  {t('finances.cards.netIncome')}
                </p>
                <p className="text-xl font-bold text-blue-800 dark:text-blue-200">
                  {formatValue(financialSummary?.netIncome || 0)}
                </p>
              </div>
              <div className="p-2 bg-blue-200 dark:bg-blue-700 rounded-full">
                <DollarSign className="h-4 w-4 text-blue-700 dark:text-blue-200" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
          <TabsTrigger value="overview">
            <BarChart3 className="h-4 w-4 mr-1" />
            {t('finances.tabs.overview')}
          </TabsTrigger>
          <TabsTrigger value="history">
            <FileText className="h-4 w-4 mr-1" />
            {t('finances.tabs.history')}
          </TabsTrigger>
          <TabsTrigger value="analytics">
            <PieChart className="h-4 w-4 mr-1" />
            {t('finances.tabs.analytics')}
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('finances.charts.trend')}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="month" 
                    tickFormatter={(value) => {
                      const monthCodes = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
                      if (monthCodes.includes(value)) {
                        return t(`common.months.short.${value}`);
                      }
                      return value;
                    }}
                  />
                  <YAxis />
                  <Tooltip 
                    labelFormatter={(label) => {
                      const monthCodes = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
                      if (monthCodes.includes(label)) {
                        return t(`common.months.short.${label}`);
                      }
                      return label;
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#10b981" 
                    name={t('finances.charts.revenue')}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="expense" 
                    stroke="#ef4444" 
                    name={t('finances.charts.expense')}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="profit" 
                    stroke="#3b82f6" 
                    name={t('finances.charts.profit')}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <CardTitle>{t('finances.history.title')}</CardTitle>
                <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowFilters(!showFilters)}
                    className="flex-1 sm:flex-none"
                  >
                    <Filter className="h-4 w-4 mr-1" />
                    {t('finances.buttons.filters')}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportPDF}
                    className="flex-1 sm:flex-none"
                  >
                    <Download className="h-4 w-4 mr-1" />
                    PDF
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportExcel}
                    className="flex-1 sm:flex-none"
                  >
                    <Download className="h-4 w-4 mr-1" />
                    Excel
                  </Button>
                </div>
              </div>
              
              {/* Advanced Filters */}
              {showFilters && (
                <div className="mt-4 p-4 bg-muted/50 rounded-lg space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Search */}
                    <div>
                      <Label>{t('finances.filters.search')}</Label>
                      <div className="relative">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder={t('finances.filters.searchPlaceholder')}
                          value={filters.searchText}
                          onChange={(e) => setFilters({ ...filters, searchText: e.target.value })}
                          className="pl-8"
                        />
                      </div>
                    </div>
                    
                    {/* Type Filter */}
                    <div>
                      <Label>{t('finances.filters.type')}</Label>
                      <Select 
                        value={filters.type} 
                        onValueChange={(value: any) => setFilters({ ...filters, type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">{t('common.all')}</SelectItem>
                          <SelectItem value="income">{t('finances.types.income')}</SelectItem>
                          <SelectItem value="expense">{t('finances.types.expense')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {/* Category Filter */}
                    <div>
                      <Label>{t('finances.filters.category')}</Label>
                      <Select 
                        value={filters.category} 
                        onValueChange={(value) => setFilters({ ...filters, category: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">{t('common.all')}</SelectItem>
                          {Object.entries(categoryLabels).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {/* Period Filter */}
                    <div>
                      <Label>{t('finances.filters.period')}</Label>
                      <Select 
                        value={filters.period} 
                        onValueChange={(value: any) => setFilters({ ...filters, period: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">{t('common.all')}</SelectItem>
                          <SelectItem value="today">{t('finances.periods.today')}</SelectItem>
                          <SelectItem value="week">{t('finances.periods.week')}</SelectItem>
                          <SelectItem value="month">{t('finances.periods.month')}</SelectItem>
                          <SelectItem value="year">{t('finances.periods.year')}</SelectItem>
                          <SelectItem value="custom">{t('finances.periods.custom')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {/* Technician Filter - Admin only */}
                    {user?.role === 'administrator' && (
                      <div>
                        <Label>{t('finances.filters.technician')}</Label>
                        <Select 
                          value={filters.technician} 
                          onValueChange={(value) => setFilters({ ...filters, technician: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t('common.all')}</SelectItem>
                            {allTechnicians.map((tech: any) => (
                              <SelectItem key={tech.id} value={tech.id.toString()}>
                                {tech.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    
                    {/* Client Filter */}
                    <div>
                      <Label>{t('finances.filters.client')}</Label>
                      <Select 
                        value={filters.client} 
                        onValueChange={(value) => setFilters({ ...filters, client: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">{t('common.all')}</SelectItem>
                          {allClients.map((client: any) => (
                            <SelectItem key={client.id} value={client.id.toString()}>
                              {client.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  {/* Value Range */}
                  <div className="space-y-2">
                    <Label>{t('finances.filters.valueRange')}</Label>
                    <div className="flex items-center gap-4">
                      <Input
                        type="number"
                        placeholder={t('finances.filters.min')}
                        value={filters.minValue || ''}
                        onChange={(e) => setFilters({ 
                          ...filters, 
                          minValue: e.target.value ? Number(e.target.value) : null 
                        })}
                        className="w-32"
                      />
                      <span className="text-muted-foreground">-</span>
                      <Input
                        type="number"
                        placeholder={t('finances.filters.max')}
                        value={filters.maxValue || ''}
                        onChange={(e) => setFilters({ 
                          ...filters, 
                          maxValue: e.target.value ? Number(e.target.value) : null 
                        })}
                        className="w-32"
                      />
                    </div>
                  </div>
                  
                  {/* Clear Filters */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFilters({
                        type: 'all',
                        period: 'month',
                        category: 'all',
                        technician: 'all',
                        client: 'all',
                        minValue: null,
                        maxValue: null,
                        searchText: '',
                        startDate: startOfMonth(new Date()),
                        endDate: endOfMonth(new Date())
                      });
                    }}
                  >
                    <X className="h-4 w-4 mr-1" />
                    {t('finances.buttons.clearFilters')}
                  </Button>
                </div>
              )}
            </CardHeader>
            
            <CardContent>
              {/* Results Summary */}
              {(filters.type !== 'all' || filters.searchText || filters.category !== 'all') && (
                <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    {t('finances.filters.showing')} {filteredData.length} {t('finances.filters.of')} {combinedData.length} {t('finances.filters.records')}
                  </p>
                </div>
              )}
              
              {/* Records List */}
              {paginatedData.length === 0 ? (
                <EmptyState
                  icon={Receipt}
                  variant={activeFiltersCount > 0 ? 'no-results' : 'no-data'}
                  title={activeFiltersCount > 0 ? t('finances.messages.noFilterResults') : t('finances.messages.noTransactions')}
                  description={activeFiltersCount > 0 ? t('finances.messages.tryAdjustFilters') : t('finances.messages.noTransactionsDesc')}
                />
              ) : (
                <div className="space-y-4">
                  {paginatedData.map((record: any) => (
                    <div 
                      key={record.id} 
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-full ${
                          record.type === 'income' 
                            ? 'bg-green-100 dark:bg-green-900/20' 
                            : 'bg-red-100 dark:bg-red-900/20'
                        }`}>
                          {record.source === 'service_order' ? (
                            <FileText className="h-4 w-4 text-green-600 dark:text-green-400" />
                          ) : record.type === 'income' ? (
                            <TrendingUp className="h-4 w-4 text-green-600 dark:text-green-400" />
                          ) : (
                            <TrendingDown className="h-4 w-4 text-red-600 dark:text-red-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{record.description}</p>
                          <p className="text-sm text-muted-foreground">
                            {record.details || (categoryLabels[record.category as keyof typeof categoryLabels] || record.category)}
                          </p>
                          {record.technician && (
                            <p className="text-xs text-muted-foreground">
                              {t('common.technician')}: {record.technician.name}
                            </p>
                          )}
                          {record.client && (
                            <p className="text-xs text-muted-foreground">
                              {t('common.client')}: {record.client.name}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${
                          record.type === 'income' 
                            ? 'text-green-600 dark:text-green-400' 
                            : 'text-red-600 dark:text-red-400'
                        }`}>
                          {record.type === 'income' ? '+' : '-'}
                          {formatValue(record.amount)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(record.date), 'dd/MM/yyyy')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-6">
                  <p className="text-sm text-muted-foreground">
                    {t('common.page')} {currentPage} {t('common.of')} {totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue by Category */}
            <Card>
              <CardHeader>
                <CardTitle>{t('finances.charts.byCategory')}</CardTitle>
              </CardHeader>
              <CardContent>
                {categoryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </RechartsChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex items-center justify-center">
                    <p className="text-muted-foreground">{t('finances.messages.noData')}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Monthly Comparison */}
            <Card>
              <CardHeader>
                <CardTitle>{t('finances.charts.monthlyComparison')}</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="month" 
                      tickFormatter={(value) => {
                        const monthCodes = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
                        if (monthCodes.includes(value)) {
                          return t(`common.months.short.${value}`);
                        }
                        return value;
                      }}
                    />
                    <YAxis />
                    <Tooltip 
                      labelFormatter={(label) => {
                        const monthCodes = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
                        if (monthCodes.includes(label)) {
                          return t(`common.months.short.${label}`);
                        }
                        return label;
                      }}
                    />
                    <Legend />
                    <Bar dataKey="revenue" fill="#10b981" name={t('finances.charts.revenue')} />
                    <Bar dataKey="expense" fill="#ef4444" name={t('finances.charts.expense')} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Top Performers - Admin only */}
          {user?.role === 'administrator' && (
            <Card>
              <CardHeader>
                <CardTitle>{t('finances.charts.topPerformers')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {allTechnicians
                    .map((tech: any) => {
                      const techRevenue = filteredData
                        .filter(r => r.technician?.id === tech.id && r.type === 'income')
                        .reduce((sum, r) => sum + r.amount, 0);
                      return { ...tech, revenue: techRevenue };
                    })
                    .sort((a: any, b: any) => b.revenue - a.revenue)
                    .slice(0, 5)
                    .map((tech: any, index: number) => (
                      <div key={tech.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center text-sm font-bold">
                            {index + 1}
                          </div>
                          <p className="font-medium">{tech.name}</p>
                        </div>
                        <p className="font-semibold text-green-600">
                          {formatValue(tech.revenue)}
                        </p>
                      </div>
                    ))
                  }
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Add Record Dialog */}
      <Dialog open={isAddRecordOpen} onOpenChange={setIsAddRecordOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('finances.addRecord.title')}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>{t('common.type')}</Label>
              <Select 
                value={recordForm.type} 
                onValueChange={(value: any) => setRecordForm({ ...recordForm, type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">{t('finances.types.income')}</SelectItem>
                  <SelectItem value="expense">{t('finances.types.expense')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>{t('common.description')}</Label>
              <Textarea
                value={recordForm.description}
                onChange={(e) => setRecordForm({ ...recordForm, description: e.target.value })}
                placeholder={t('finances.addRecord.descriptionPlaceholder')}
              />
            </div>
            
            <div>
              <Label>{t('common.category')}</Label>
              <Select 
                value={recordForm.category ?? undefined} 
                onValueChange={(value) => setRecordForm({ ...recordForm, category: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(categoryLabels).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>{t('common.value')}</Label>
              <Input
                type="number"
                step="0.01"
                value={recordForm.amount}
                onChange={(e) => setRecordForm({ ...recordForm, amount: Number(e.target.value) })}
              />
            </div>
            
            <div>
              <Label>{t('common.date')}</Label>
              <Input
                type="date"
                value={recordForm.date ? format(recordForm.date, 'yyyy-MM-dd') : ''}
                onChange={(e) => setRecordForm({ ...recordForm, date: e.target.value ? new Date(e.target.value) : new Date() })}
              />
            </div>
            
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsAddRecordOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button 
                onClick={() => createFinancialRecordMutation.mutate(recordForm as InsertFinancialRecord)}
                disabled={createFinancialRecordMutation.isPending}
              >
                {createFinancialRecordMutation.isPending 
                  ? t('common.saving') 
                  : t('common.save')
                }
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}