import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { 
  Euro, 
  Plus, 
  CreditCard, 
  TrendingUp, 
  TrendingDown, 
  DollarSign,
  Calendar,
  Filter,
  Download,
  Eye,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  BarChart3,
  FileText,
  User,
  Car
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "react-i18next";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { type FinancialRecord, type InsertFinancialRecord, type ServiceOrder, type User as UserType } from "@shared/schema";
import { format } from "date-fns";

// Tipos para filtros e dados
interface FinancialSummary {
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
}

interface ServiceOrderFinancial extends ServiceOrder {
  client: { name: string };
  technician: { name: string };
}

export default function Finances() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { toast } = useToast();
  
  // Estado para controlar a aba ativa
  const [activeTab, setActiveTab] = useState("overview");
  
  // Usar traduções dinâmicas
  const categoryLabels = {
    bonus: t('finances.categories.bonus'),
    displacement: t('finances.categories.displacement'),
    supplies: t('finances.categories.supplies'),
    other: t('finances.categories.other')
  };

  const statusLabels = {
    pending: t('finances.status.pending'),
    approved: t('finances.status.approved'),
    invoiced: t('finances.status.invoiced'),
    paid: t('finances.status.paid'),
    rejected: t('finances.status.rejected')
  };
  
  const [isAddRecordOpen, setIsAddRecordOpen] = useState(false);
  const [selectedPaymentRequest, setSelectedPaymentRequest] = useState<any>(null);
  const [isPaymentDetailOpen, setIsPaymentDetailOpen] = useState(false);
  const [isPaymentRequestOpen, setIsPaymentRequestOpen] = useState(false);
  const [selectedServiceOrders, setSelectedServiceOrders] = useState<number[]>([]);
  const [selectedTechnicianFilter, setSelectedTechnicianFilter] = useState<string>('all');
  const [selectedClientFilter, setSelectedClientFilter] = useState<string>('all');
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectingRequestId, setRejectingRequestId] = useState<number | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');

  // Estados para filtros do histórico financeiro
  const [historyTypeFilter, setHistoryTypeFilter] = useState<string>('all'); // 'all', 'income', 'expense'
  const [historyPeriodFilter, setHistoryPeriodFilter] = useState<string>('all'); // 'all', 'today', 'week', 'month', 'year'

  // Mutation para criar solicitação de pagamento
  const createPaymentRequestMutation = useMutation({
    mutationFn: async (data: { serviceOrderIds: string; totalAmount: number }) => {
      const response = await apiRequest('/api/payment-requests', 'POST', data);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erro ao criar solicitação de pagamento');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Sucesso!",
        description: "Solicitação de pagamento criada com sucesso.",
      });
      setIsPaymentRequestOpen(false);
      setSelectedServiceOrders([]);
      setSelectedClientFilter('all');
      
      // Invalidar cache para atualizar dados
      queryClient.invalidateQueries({ queryKey: ['/api/payment-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/service-orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/summary'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Mutation para aprovar solicitação de pagamento
  const approvePaymentRequestMutation = useMutation({
    mutationFn: async (requestId: number) => {
      const response = await apiRequest(`/api/payment-requests/${requestId}/approve`, 'PUT');
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erro ao aprovar solicitação');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Solicitação Aprovada!",
        description: "A solicitação foi aprovada com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/payment-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/service-orders'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Mutation para rejeitar solicitação de pagamento
  const rejectPaymentRequestMutation = useMutation({
    mutationFn: async (data: { requestId: number; notes: string }) => {
      const response = await apiRequest(`/api/payment-requests/${data.requestId}/reject`, 'PUT', { notes: data.notes });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erro ao rejeitar solicitação');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Solicitação Rejeitada",
        description: "A solicitação foi rejeitada com sucesso.",
      });
      setIsRejectModalOpen(false);
      setRejectingRequestId(null);
      setRejectNotes('');
      queryClient.invalidateQueries({ queryKey: ['/api/payment-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/service-orders'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Mutation para faturar solicitação de pagamento
  const invoicePaymentRequestMutation = useMutation({
    mutationFn: async (requestId: number) => {
      const response = await apiRequest(`/api/payment-requests/${requestId}/invoice`, 'PUT');
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erro ao faturar solicitação');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Solicitação Faturada!",
        description: "A solicitação foi faturada com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/payment-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/service-orders'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Mutation para marcar como pago (AUTOMAÇÃO COMPLETA)
  const payPaymentRequestMutation = useMutation({
    mutationFn: async (requestId: number) => {
      const response = await apiRequest(`/api/payment-requests/${requestId}/pay`, 'PUT');
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erro ao processar pagamento');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Pagamento Processado!",
        description: "Pagamento processado e registros financeiros criados automaticamente.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/payment-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/service-orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/summary'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/records'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Mutation para adicionar registro financeiro manual
  const createFinancialRecordMutation = useMutation({
    mutationFn: async (data: InsertFinancialRecord) => {
      const response = await apiRequest('/api/finances/records', 'POST', data);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erro ao criar registro financeiro');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Registro Criado!",
        description: "O registro financeiro foi adicionado com sucesso.",
      });
      setIsAddRecordOpen(false);
      setRecordForm({
        type: 'income',
        amount: 0,
        description: '',
        category: 'other',
        date: new Date(),
      });
      
      // Invalidar cache para atualizar dados
      queryClient.invalidateQueries({ queryKey: ['/api/finances/records'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/summary'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Estados para formulário de registro manual
  const [recordForm, setRecordForm] = useState<Partial<InsertFinancialRecord>>({
    type: 'income',
    amount: 0,
    description: '',
    category: 'other',
    date: new Date(),
  });

  // Queries para dados financeiros
  const { data: financialSummary, isLoading: summaryLoading } = useQuery<FinancialSummary>({
    queryKey: ['/api/finances/summary'],
    queryFn: async () => {
      const response = await apiRequest('/api/finances/summary', "GET");
      return response.json();
    },
    staleTime: 60000, // Cache válido por 60 segundos
    refetchOnWindowFocus: true, // Atualiza quando usuário volta para a aba
  });

  const { data: financialRecords = [], isLoading: recordsLoading } = useQuery<FinancialRecord[]>({
    queryKey: ['/api/finances/records'],
    queryFn: async () => {
      const response = await apiRequest('/api/finances/records', "GET");
      return response.json();
    },
    staleTime: 60000, // Cache válido por 60 segundos
    refetchOnWindowFocus: true, // Atualiza quando usuário volta para a aba
  });

  const { data: serviceOrders = [], isLoading: ordersLoading } = useQuery<ServiceOrderFinancial[]>({
    queryKey: ['/api/finances/service-orders'],
    queryFn: async () => {
      const response = await apiRequest('/api/finances/service-orders', "GET");
      return response.json();
    },
    staleTime: 60000, // Cache válido por 60 segundos
    refetchOnWindowFocus: true, // Atualiza quando usuário volta para a aba
  });

  const { data: paymentRequests = [] } = useQuery({
    queryKey: ['/api/payment-requests'],
    queryFn: async () => {
      const response = await apiRequest('/api/payment-requests', "GET");
      return response.json();
    },
    staleTime: 60000, // Cache válido por 60 segundos
    refetchOnWindowFocus: true, // Atualiza quando usuário volta para a aba
  });

  const { data: allTechnicians = [] } = useQuery<UserType[]>({
    queryKey: ['/api/users'],
    queryFn: async () => {
      const response = await apiRequest('/api/users', "GET");
      return response.json();
    },
    enabled: user?.role === 'administrator'
  });

  // Filtrar solicitações de pagamento por técnico
  const filteredPaymentRequests = (paymentRequests as any[]).filter((request: any) => {
    // Para técnicos: mostrar apenas suas próprias solicitações
    if (user?.role === 'technician') {
      return request.technicianId === user.id;
    }
    
    // Para administradores: aplicar filtro selecionado
    if (selectedTechnicianFilter === 'all') return true;
    return request.technicianId?.toString() === selectedTechnicianFilter;
  });

  // Função para submeter solicitação de pagamento
  const submitPaymentRequest = () => {
    const totalAmount = serviceOrders
      .filter((order: any) => selectedServiceOrders.includes(order.id))
      .reduce((total, order) => total + (order.serviceValue || 0), 0);

    createPaymentRequestMutation.mutate({
      serviceOrderIds: JSON.stringify(selectedServiceOrders),
      totalAmount: totalAmount
    });
  };

  // Filtrar ordens de serviço para o modal de solicitação
  const getFilteredServiceOrders = () => {
    return serviceOrders.filter((order: any) => {
      // Apenas OS concluídas do técnico logado
      if (order.status !== 'completed' || order.technicianId !== user?.id) return false;
      
      // Filtro por cliente
      if (selectedClientFilter === 'all') return true;
      return order.clientId?.toString() === selectedClientFilter;
    });
  };

  // Obter lista única de clientes das OS do técnico
  const getAvailableClients = () => {
    const technicianOrders = serviceOrders.filter((order: any) => 
      order.status === 'completed' && order.technicianId === user?.id
    );
    
    const uniqueClients = technicianOrders.reduce((acc: any[], order: any) => {
      if (order.client && !acc.find(c => c.id === order.client.id)) {
        acc.push(order.client);
      }
      return acc;
    }, []);
    
    return uniqueClients;
  };

  // Função para marcar/desmarcar todas as OS filtradas
  const handleSelectAll = (checked: boolean) => {
    const filteredOrders = getFilteredServiceOrders();
    if (checked) {
      setSelectedServiceOrders(filteredOrders.map((order: any) => order.id));
    } else {
      setSelectedServiceOrders([]);
    }
  };

  // Verificar se todas as OS filtradas estão selecionadas
  const isAllSelected = () => {
    const filteredOrders = getFilteredServiceOrders();
    return filteredOrders.length > 0 && filteredOrders.every((order: any) => 
      selectedServiceOrders.includes(order.id)
    );
  };

  // Buscar detalhes das ordens de serviço de uma solicitação
  const getServiceOrdersForRequest = (serviceOrderIds: string) => {
    try {
      const ids = JSON.parse(serviceOrderIds || '[]');
      return serviceOrders?.filter((order: any) => 
        ids.includes(order.id)
      ) || [];
    } catch {
      return [];
    }
  };

  // Função para abrir detalhes de uma solicitação
  const handleViewPaymentDetails = (request: any) => {
    setSelectedPaymentRequest(request);
    setIsPaymentDetailOpen(true);
  };

  // Criar histórico financeiro combinado para técnicos
  const getTechnicianFinancialHistory = () => {
    if (user?.role !== 'technician') return [];
    
    // Filtrar ordens do técnico logado
    const technicianOrders = serviceOrders.filter((order: any) => 
      order.technicianId === user.id && order.status === 'paid'
    );
    
    // Converter ordens em transações financeiras
    const orderTransactions = technicianOrders.map((order: any) => ({
      id: `order-${order.id}`,
      type: 'income',
      description: `OS #${order.id} - ${order.client?.name}`,
      details: `${order.vehicle} (${order.plate})`,
      category: order.serviceType === 'granizo' ? 'granizo' : 'amassado',
      amount: order.serviceValue || 0,
      date: order.date,
      source: 'service_order'
    }));
    
    // Combinar com registros financeiros (apenas do técnico se aplicável)
    const combinedHistory = [
      ...orderTransactions,
      ...financialRecords.filter((record: any) => 
        !record.technicianId || record.technicianId === user.id
      ).map((record: any) => ({
        ...record,
        source: 'manual_record'
      }))
    ];
    
    // Ordenar por data (mais recente primeiro)
    return combinedHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const technicianHistory = getTechnicianFinancialHistory();

  // Determinar qual dados mostrar baseado no perfil
  const getHistoryData = () => {
    if (user?.role === 'technician') {
      return technicianHistory;
    }
    return financialRecords; // Administradores veem registros manuais
  };

  const historyData = getHistoryData();

  // Função para filtrar histórico financeiro por tipo e período
  const getFilteredHistoryData = () => {
    let filtered = [...historyData];

    // Filtro por tipo
    if (historyTypeFilter !== 'all') {
      filtered = filtered.filter(record => record.type === historyTypeFilter);
    }

    // Filtro por período
    if (historyPeriodFilter !== 'all') {
      const now = new Date();
      const recordDate = new Date();

      filtered = filtered.filter(record => {
        const itemDate = new Date(record.date);
        
        switch (historyPeriodFilter) {
          case 'today':
            return itemDate.toDateString() === now.toDateString();
          case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return itemDate >= weekAgo;
          case 'month':
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            return itemDate >= monthAgo;
          case 'year':
            const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
            return itemDate >= yearAgo;
          default:
            return true;
        }
      });
    }

    return filtered;
  };

  const filteredHistoryData = getFilteredHistoryData();

  if (summaryLoading || recordsLoading || ordersLoading) {
    return (
      <div className="p-4 space-y-4 pb-24">
        <div className="animate-pulse space-y-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-24 bg-muted rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-0 space-y-6 lg:space-y-8 pb-24 lg:pb-0 bg-background">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('finances.title')}</h1>
          <p className="text-sm text-muted-foreground">
            {user?.role === 'administrator' ? t('finances.subtitle.admin') : t('finances.subtitle.technician')}
          </p>
        </div>
        
        <div className="flex space-x-2">
          {/* Botão para solicitar pagamento - só para técnicos */}
          {user?.role === 'technician' && (
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => setIsPaymentRequestOpen(true)}
              className="flex items-center gap-2"
            >
              <CreditCard className="h-4 w-4" />
              {t('finances.buttons.requestPayment')}
            </Button>
          )}
          
          {/* Botão para adicionar registro - só para administradores */}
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

      {/* Cards de resumo financeiro - sempre visível */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 lg:gap-6">
        <Card className="border-0 shadow-md bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-green-700 dark:text-green-300">{t('finances.cards.totalRevenue')}</p>
                <p className="text-xl font-bold text-green-800 dark:text-green-200">
                  €{financialSummary?.totalRevenue?.toFixed(2) || '0.00'}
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
                <p className="text-xs font-medium text-red-700 dark:text-red-300">{t('finances.cards.totalExpenses')}</p>
                <p className="text-xl font-bold text-red-800 dark:text-red-200">
                  €{financialSummary?.totalExpenses?.toFixed(2) || '0.00'}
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
                <p className="text-xs font-medium text-blue-700 dark:text-blue-300">{t('finances.cards.netIncome')}</p>
                <p className="text-xl font-bold text-blue-800 dark:text-blue-200">
                  €{financialSummary?.netIncome?.toFixed(2) || '0.00'}
                </p>
              </div>
              <div className="p-2 bg-blue-200 dark:bg-blue-700 rounded-full">
                <DollarSign className="h-4 w-4 text-blue-700 dark:text-blue-200" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sistema de Navegação por Abas */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
          <TabsTrigger value="overview" className="text-xs lg:text-sm">
            <BarChart3 className="h-4 w-4 mr-1 lg:mr-2" />
            {t('finances.tabs.all')}
          </TabsTrigger>
          <TabsTrigger value="services" className="text-xs lg:text-sm">
            <FileText className="h-4 w-4 mr-1 lg:mr-2" />
            {t('finances.tabs.services')}
          </TabsTrigger>
          <TabsTrigger value="requests" className="text-xs lg:text-sm">
            <Clock className="h-4 w-4 mr-1 lg:mr-2" />
            {t('finances.tabs.payments')}
          </TabsTrigger>
        </TabsList>

        {/* Conteúdo da Aba Overview - Histórico Financeiro */}
        <TabsContent value="overview" className="space-y-6">
          <Card className="border-0 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  {t('finances.sections.history')}
                </CardTitle>
                
                {/* Filtros do Histórico */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                    <Select value={historyTypeFilter} onValueChange={setHistoryTypeFilter}>
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        <SelectItem value="income">Receitas</SelectItem>
                        <SelectItem value="expense">Despesas</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <Select value={historyPeriodFilter} onValueChange={setHistoryPeriodFilter}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todo período</SelectItem>
                      <SelectItem value="today">Hoje</SelectItem>
                      <SelectItem value="week">7 dias</SelectItem>
                      <SelectItem value="month">30 dias</SelectItem>
                      <SelectItem value="year">1 ano</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  {/* Botão para limpar filtros */}
                  {(historyTypeFilter !== 'all' || historyPeriodFilter !== 'all') && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setHistoryTypeFilter('all');
                        setHistoryPeriodFilter('all');
                      }}
                      className="flex items-center gap-1"
                    >
                      <XCircle className="h-3 w-3" />
                      Limpar
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              {/* Indicador de resultados filtrados */}
              {(historyTypeFilter !== 'all' || historyPeriodFilter !== 'all') && (
                <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    Mostrando {filteredHistoryData.length} de {historyData.length} registros
                    {historyTypeFilter !== 'all' && (
                      <span> • Tipo: {historyTypeFilter === 'income' ? 'Receitas' : 'Despesas'}</span>
                    )}
                    {historyPeriodFilter !== 'all' && (
                      <span> • Período: {
                        historyPeriodFilter === 'today' ? 'Hoje' :
                        historyPeriodFilter === 'week' ? 'Últimos 7 dias' :
                        historyPeriodFilter === 'month' ? 'Últimos 30 dias' :
                        historyPeriodFilter === 'year' ? 'Último ano' : ''
                      }</span>
                    )}
                  </p>
                </div>
              )}
              
              <div className="space-y-4">
                {filteredHistoryData.length > 0 ? (
                  filteredHistoryData.map((record: any) => (
                    <div key={record.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-full ${record.type === 'income' ? 'bg-green-100 dark:bg-green-900/20' : 'bg-red-100 dark:bg-red-900/20'}`}>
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
                          {record.source === 'service_order' && (
                            <p className="text-xs text-blue-600 dark:text-blue-400">Ordem de Serviço</p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${record.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                          {record.type === 'income' ? '+' : '-'}€{record.amount.toFixed(2)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(record.date).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">{t('finances.messages.noTransactions')}</p>
                    <p className="text-sm text-muted-foreground mt-1">{t('finances.messages.transactionsWillAppear')}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Conteúdo da Aba Services - Ordens de Serviço */}
        <TabsContent value="services" className="space-y-6">
          <Card className="border-0 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                {t('finances.tabs.services')}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {serviceOrders.filter((order: any) => 
                  user?.role === 'administrator' || order.technicianId === user?.id
                ).length > 0 ? (
                  serviceOrders.filter((order: any) => 
                    user?.role === 'administrator' || order.technicianId === user?.id
                  ).slice(0, 10).map((order: any) => (
                    <div key={order.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-full">
                          <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                          <p className="font-medium">OS #{order.id} - {order.client?.name}</p>
                          <p className="text-sm text-muted-foreground">{order.vehicle}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-green-600 dark:text-green-400">
                          €{(user?.role === 'administrator' ? order.adminValue : order.serviceValue)?.toFixed(2) || '0.00'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(order.date).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">Nenhuma ordem de serviço encontrada</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Conteúdo da Aba Requests - Todos os Pagamentos */}
        <TabsContent value="requests" className="space-y-6">
          {/* Seção de Solicitações de Pagamento */}
          {(paymentRequests as any[]).length > 0 && (
            <Card className="border-0 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    {user?.role === 'administrator' ? t('finances.sections.paymentRequests') : t('finances.sections.myRequests')}
                  </CardTitle>
                  
                  {/* Filtro por técnico - apenas para administradores */}
                  {user?.role === 'administrator' && allTechnicians.length > 0 && (
                    <div className="flex items-center gap-2">
                      <Filter className="h-4 w-4 text-muted-foreground" />
                      <Select value={selectedTechnicianFilter} onValueChange={setSelectedTechnicianFilter}>
                        <SelectTrigger className="w-48">
                          <SelectValue placeholder={t('finances.filters.filterByTechnician')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">{t('finances.filters.allTechnicians')}</SelectItem>
                          {allTechnicians.map((tech: any) => (
                            <SelectItem key={tech.id} value={tech.id.toString()}>
                              {tech.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {filteredPaymentRequests.map((request: any) => {
                    const getStatusIcon = (status: string) => {
                      switch (status) {
                        case 'pending':
                          return <Clock className="h-4 w-4 text-yellow-500" />;
                        case 'approved':
                          return <CheckCircle className="h-4 w-4 text-blue-500" />;
                        case 'invoiced':
                          return <AlertCircle className="h-4 w-4 text-purple-500" />;
                        case 'paid':
                          return <CheckCircle className="h-4 w-4 text-green-500" />;
                        case 'rejected':
                          return <XCircle className="h-4 w-4 text-red-500" />;
                        default:
                          return <Clock className="h-4 w-4 text-gray-500" />;
                      }
                    };

                    return (
                      <div 
                        key={`request-${request.id}`} 
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                        onClick={() => handleViewPaymentDetails(request)}
                      >
                        <div className="flex items-center space-x-3">
                          {getStatusIcon(request.status)}
                          <div>
                            <p className="font-medium">
                              {t('finances.requests.title')} #{request.id}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {JSON.parse(request.serviceOrderIds || '[]').length} ordens de serviço
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Clique para ver detalhes das ordens
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-blue-600 dark:text-blue-400">
                            €{request.totalAmount?.toFixed(2) || '0.00'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {statusLabels[request.status as keyof typeof statusLabels] || request.status}
                          </p>
                          <div className="flex items-center text-xs text-muted-foreground mt-1">
                            <Eye className="h-3 w-3 mr-1" />
                            Ver detalhes
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Seção de Registros Financeiros Manuais */}
          {financialRecords.length > 0 && (
            <Card className="border-0 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
                <CardTitle className="flex items-center gap-2">
                  <Euro className="h-5 w-5" />
                  Registros Manuais
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {financialRecords.map((record: any) => (
                    <div key={`record-${record.id}`} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-full ${record.type === 'income' ? 'bg-green-100 dark:bg-green-900/20' : 'bg-red-100 dark:bg-red-900/20'}`}>
                          {record.type === 'income' ? 
                            <TrendingUp className="h-4 w-4 text-green-600 dark:text-green-400" /> : 
                            <TrendingDown className="h-4 w-4 text-red-600 dark:text-red-400" />
                          }
                        </div>
                        <div>
                          <p className="font-medium">{record.description}</p>
                          <p className="text-sm text-muted-foreground">
                            {categoryLabels[record.category as keyof typeof categoryLabels] || record.category}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${record.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                          {record.type === 'income' ? '+' : '-'}€{record.amount.toFixed(2)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(record.date).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
          
          {/* Mensagem quando não há dados */}
          {(paymentRequests as any[]).length === 0 && financialRecords.length === 0 && (
            <div className="text-center py-12">
              <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <CreditCard className="h-8 w-8 text-gray-400" />
              </div>
              <p className="text-lg font-medium text-muted-foreground">Nenhum pagamento encontrado</p>
              <p className="text-sm text-muted-foreground mt-1">
                Solicitações e registros manuais aparecerão aqui
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Modal para Criar Nova Solicitação de Pagamento */}
      <Dialog open={isPaymentRequestOpen} onOpenChange={(open) => {
        setIsPaymentRequestOpen(open);
        if (!open) {
          setSelectedServiceOrders([]);
          setSelectedClientFilter('all');
        }
      }}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Solicitar Pagamento
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Selecione as ordens de serviço concluídas para solicitar pagamento:
              </p>
              
              {/* Filtros */}
              <div className="flex gap-4 items-center">
                <div className="flex-1">
                  <Select value={selectedClientFilter} onValueChange={setSelectedClientFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Filtrar por cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os clientes</SelectItem>
                      {getAvailableClients().map((client: any) => (
                        <SelectItem key={client.id} value={client.id.toString()}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Checkbox Marcar Todas */}
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="select-all"
                    checked={isAllSelected()}
                    onCheckedChange={handleSelectAll}
                    disabled={getFilteredServiceOrders().length === 0}
                  />
                  <label htmlFor="select-all" className="text-sm font-medium cursor-pointer">
                    Marcar Todas ({getFilteredServiceOrders().length})
                  </label>
                </div>
              </div>
            </div>
            
            {/* Lista de Ordens de Serviço Disponíveis */}
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {getFilteredServiceOrders().length > 0 ? (
                getFilteredServiceOrders().map((order: any) => (
                  <div key={order.id} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50">
                    <input
                      type="checkbox"
                      id={`order-${order.id}`}
                      checked={selectedServiceOrders.includes(order.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedServiceOrders([...selectedServiceOrders, order.id]);
                        } else {
                          setSelectedServiceOrders(selectedServiceOrders.filter(id => id !== order.id));
                        }
                      }}
                      className="h-4 w-4"
                    />
                    <label htmlFor={`order-${order.id}`} className="flex-1 cursor-pointer">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium">OS #{order.id} - {order.client?.name}</p>
                          <p className="text-sm text-muted-foreground">{order.vehicle} ({order.plate})</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-green-600">€{order.serviceValue?.toFixed(2) || '0.00'}</p>
                          <p className="text-xs text-muted-foreground">{new Date(order.date).toLocaleDateString('pt-BR')}</p>
                        </div>
                      </div>
                    </label>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhuma ordem de serviço concluída disponível</p>
                </div>
              )}
            </div>
            
            {/* Total Selecionado */}
            {selectedServiceOrders.length > 0 && (
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="font-medium">Total Selecionado</span>
                  <span className="text-xl font-bold text-blue-600">
                    €{serviceOrders
                      .filter((order: any) => selectedServiceOrders.includes(order.id))
                      .reduce((total, order) => total + (order.serviceValue || 0), 0)
                      .toFixed(2)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {selectedServiceOrders.length} {selectedServiceOrders.length === 1 ? 'ordem selecionada' : 'ordens selecionadas'}
                </p>
              </div>
            )}
            
            {/* Botões de Ação */}
            <div className="flex justify-end space-x-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsPaymentRequestOpen(false);
                  setSelectedServiceOrders([]);
                }}
              >
                Cancelar
              </Button>
              <Button 
                disabled={selectedServiceOrders.length === 0}
                onClick={submitPaymentRequest}
              >
                Enviar Solicitação
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Detalhes da Solicitação de Pagamento */}
      <Dialog open={isPaymentDetailOpen} onOpenChange={setIsPaymentDetailOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Detalhes da Solicitação #{selectedPaymentRequest?.id}
            </DialogTitle>
          </DialogHeader>
          
          {selectedPaymentRequest && (
            <div className="space-y-6">
              {/* Informações da Solicitação */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Status</p>
                  <p className="font-semibold">{statusLabels[selectedPaymentRequest.status as keyof typeof statusLabels] || selectedPaymentRequest.status}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Valor Total</p>
                  <p className="font-semibold text-blue-600">€{selectedPaymentRequest.totalAmount?.toFixed(2) || '0.00'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Data de Criação</p>
                  <p className="font-semibold">{new Date(selectedPaymentRequest.createdAt).toLocaleDateString('pt-BR')}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Técnico</p>
                  <p className="font-semibold">{selectedPaymentRequest.technician?.name || 'N/A'}</p>
                </div>
              </div>

              {/* Lista de Ordens de Serviço */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Ordens de Serviço Incluídas</h3>
                <div className="space-y-3">
                  {getServiceOrdersForRequest(selectedPaymentRequest.serviceOrderIds).map((order: any) => (
                    <div key={order.id} className="p-4 border rounded-lg bg-background">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <FileText className="h-4 w-4 text-blue-500" />
                            <span className="font-medium">OS #{order.id}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <User className="h-3 w-3" />
                            {order.client?.name}
                          </div>
                        </div>
                        
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Car className="h-4 w-4 text-green-500" />
                            <span className="font-medium">{order.vehicle}</span>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {order.plate} • {order.serviceType === 'granizo' ? 'Granizo' : 'Amassado'}
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <div className="flex items-center gap-2 justify-end mb-2">
                            <Calendar className="h-4 w-4 text-purple-500" />
                            <span className="text-sm">{new Date(order.date).toLocaleDateString('pt-BR')}</span>
                          </div>
                          <div className="font-semibold text-green-600">
                            €{(user?.role === 'administrator' ? order.adminValue : order.serviceValue)?.toFixed(2) || '0.00'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                {getServiceOrdersForRequest(selectedPaymentRequest.serviceOrderIds).length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Nenhuma ordem de serviço encontrada</p>
                  </div>
                )}
              </div>

              {/* Resumo Financeiro */}
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <h4 className="font-semibold mb-2">Resumo Financeiro</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Número de Ordens</p>
                    <p className="font-semibold">{getServiceOrdersForRequest(selectedPaymentRequest.serviceOrderIds).length}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Valor Total</p>
                    <p className="font-semibold text-blue-600">€{selectedPaymentRequest.totalAmount?.toFixed(2) || '0.00'}</p>
                  </div>
                </div>
              </div>

              {/* Botões de Ações Administrativas (Fluxo Automatizado) */}
              {user?.role === 'administrator' && (
                <div className="border-t pt-6">
                  <h4 className="font-semibold mb-4 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" />
                    Ações Administrativas
                  </h4>
                  <div className="flex flex-wrap gap-3">
                    {selectedPaymentRequest.status === 'pending' && (
                      <>
                        <Button 
                          onClick={() => approvePaymentRequestMutation.mutate(selectedPaymentRequest.id)}
                          disabled={approvePaymentRequestMutation.isPending}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          {approvePaymentRequestMutation.isPending ? 'Aprovando...' : 'Aprovar'}
                        </Button>
                        <Button 
                          variant="destructive"
                          onClick={() => {
                            setRejectingRequestId(selectedPaymentRequest.id);
                            setIsRejectModalOpen(true);
                          }}
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Rejeitar
                        </Button>
                      </>
                    )}
                    
                    {selectedPaymentRequest.status === 'approved' && (
                      <Button 
                        onClick={() => invoicePaymentRequestMutation.mutate(selectedPaymentRequest.id)}
                        disabled={invoicePaymentRequestMutation.isPending}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        {invoicePaymentRequestMutation.isPending ? 'Faturando...' : 'Faturar'}
                      </Button>
                    )}
                    
                    {selectedPaymentRequest.status === 'invoiced' && (
                      <Button 
                        onClick={() => payPaymentRequestMutation.mutate(selectedPaymentRequest.id)}
                        disabled={payPaymentRequestMutation.isPending}
                        className="bg-purple-600 hover:bg-purple-700"
                      >
                        <CreditCard className="h-4 w-4 mr-2" />
                        {payPaymentRequestMutation.isPending ? 'Processando...' : 'Marcar como Pago (AUTOMÁTICO)'}
                      </Button>
                    )}
                    
                    {selectedPaymentRequest.status === 'paid' && (
                      <div className="flex items-center gap-2 text-green-600 font-medium">
                        <CheckCircle className="h-4 w-4" />
                        Pagamento Processado ✓
                      </div>
                    )}
                    
                    {selectedPaymentRequest.status === 'rejected' && (
                      <div className="flex items-center gap-2 text-red-600 font-medium">
                        <XCircle className="h-4 w-4" />
                        Solicitação Rejeitada
                      </div>
                    )}
                  </div>
                  
                  {/* Status atual destacado */}
                  <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm font-medium">Status Atual: 
                      <span className="ml-2 font-bold text-blue-600">
                        {statusLabels[selectedPaymentRequest.status as keyof typeof statusLabels] || selectedPaymentRequest.status}
                      </span>
                    </p>
                    {selectedPaymentRequest.status === 'paid' && (
                      <p className="text-xs text-muted-foreground mt-1">
                        ✅ Registros financeiros criados automaticamente
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal para Rejeitar Solicitação */}
      <Dialog open={isRejectModalOpen} onOpenChange={setIsRejectModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-500" />
              Rejeitar Solicitação
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Informe o motivo da rejeição desta solicitação de pagamento:
            </p>
            
            <div className="space-y-2">
              <Label htmlFor="reject-notes">Motivo da Rejeição</Label>
              <Textarea
                id="reject-notes"
                placeholder="Digite o motivo da rejeição..."
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                rows={4}
              />
            </div>
            
            <div className="flex justify-end space-x-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsRejectModalOpen(false);
                  setRejectingRequestId(null);
                  setRejectNotes('');
                }}
              >
                Cancelar
              </Button>
              <Button 
                variant="destructive"
                disabled={!rejectNotes.trim() || rejectPaymentRequestMutation.isPending}
                onClick={() => {
                  if (rejectingRequestId) {
                    rejectPaymentRequestMutation.mutate({
                      requestId: rejectingRequestId,
                      notes: rejectNotes
                    });
                  }
                }}
              >
                {rejectPaymentRequestMutation.isPending ? 'Rejeitando...' : 'Confirmar Rejeição'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal para Adicionar Registros Manuais */}
      <Dialog open={isAddRecordOpen} onOpenChange={setIsAddRecordOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-green-500" />
              Adicionar Registro Financeiro
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Select 
                value={recordForm.type} 
                onValueChange={(value) => setRecordForm({...recordForm, type: value as 'income' | 'expense'})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">Receita</SelectItem>
                  <SelectItem value="expense">Despesa</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Valor (€)</Label>
              <Input
                type="number"
                step="0.01"
                value={recordForm.amount || ''}
                onChange={(e) => setRecordForm({...recordForm, amount: parseFloat(e.target.value) || 0})}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <Label>Descrição</Label>
              <Input
                value={recordForm.description || ''}
                onChange={(e) => setRecordForm({...recordForm, description: e.target.value})}
                placeholder="Digite a descrição..."
              />
            </div>

            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select 
                value={recordForm.category || 'other'} 
                onValueChange={(value) => setRecordForm({...recordForm, category: value})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="service">Serviço</SelectItem>
                  <SelectItem value="maintenance">Manutenção</SelectItem>
                  <SelectItem value="equipment">Equipamento</SelectItem>
                  <SelectItem value="fuel">Combustível</SelectItem>
                  <SelectItem value="other">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Data</Label>
              <Input
                type="date"
                value={recordForm.date ? new Date(recordForm.date).toISOString().split('T')[0] : ''}
                onChange={(e) => setRecordForm({...recordForm, date: new Date(e.target.value)})}
              />
            </div>
            
            <div className="flex justify-end space-x-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsAddRecordOpen(false);
                  setRecordForm({
                    type: 'income',
                    amount: 0,
                    description: '',
                    category: 'other',
                    date: new Date(),
                  });
                }}
              >
                Cancelar
              </Button>
              <Button 
                onClick={() => {
                  createFinancialRecordMutation.mutate(recordForm as InsertFinancialRecord);
                }}
                disabled={!recordForm.amount || !recordForm.description || createFinancialRecordMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                {createFinancialRecordMutation.isPending ? 'Adicionando...' : 'Adicionar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}