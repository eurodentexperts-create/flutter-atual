import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  CreditCard, 
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  FileText,
  User,
  Car,
  Calendar,
  Eye,
  DollarSign,
  TrendingUp,
  Filter,
  Download,
  Send,
  ThumbsUp,
  ThumbsDown,
  Receipt,
  Banknote,
  Search,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "react-i18next";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { type ServiceOrder, type User as UserType } from "@shared/schema";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface ServiceOrderFinancial extends ServiceOrder {
  client: { name: string };
  technician: { name: string };
}

interface PaymentRequest {
  id: number;
  technicianId: number;
  technician?: { name: string };
  serviceOrderIds: string;
  totalAmount: number;
  status: 'pending' | 'approved' | 'invoiced' | 'paid' | 'rejected';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface PaymentFilters {
  status: string;
  technician: string;
  period: string;
  searchText: string;
}

export default function PaymentManagement() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { toast } = useToast();
  
  // Estados
  const [isPaymentRequestOpen, setIsPaymentRequestOpen] = useState(false);
  const [selectedServiceOrders, setSelectedServiceOrders] = useState<number[]>([]);
  const [selectedClientFilter, setSelectedClientFilter] = useState<string>('all');
  const [selectedPaymentRequest, setSelectedPaymentRequest] = useState<PaymentRequest | null>(null);
  const [isPaymentDetailOpen, setIsPaymentDetailOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectingRequestId, setRejectingRequestId] = useState<number | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [activeTab, setActiveTab] = useState(user?.role === 'technician' ? 'my-requests' : 'pending');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [payingRequestId, setPayingRequestId] = useState<number | null>(null);
  const [paymentFormData, setPaymentFormData] = useState({
    paymentDate: format(new Date(), 'yyyy-MM-dd'),
    paymentMethod: 'transfer',
    paymentProof: '',
    paymentNotes: ''
  });
  const [uploadingProof, setUploadingProof] = useState(false);
  
  // Filtros
  const [filters, setFilters] = useState<PaymentFilters>({
    status: 'all',
    technician: 'all',
    period: 'all',
    searchText: ''
  });

  // Traduções
  const statusLabels = {
    pending: t('finances.status.pending'),
    approved: t('finances.status.approved'),
    invoiced: t('finances.status.invoiced'),
    paid: t('finances.status.paid'),
    rejected: t('finances.status.rejected')
  };

  // Queries
  const { data: serviceOrders = [], isLoading: ordersLoading } = useQuery<ServiceOrderFinancial[]>({
    queryKey: ['/api/finances/service-orders'],
    queryFn: async () => {
      const response = await apiRequest('/api/finances/service-orders', "GET");
      return response.json();
    },
    staleTime: 60000,
    refetchOnWindowFocus: true
  });

  const { data: paymentRequests = [], isLoading: requestsLoading } = useQuery<PaymentRequest[]>({
    queryKey: ['/api/payment-requests'],
    queryFn: async () => {
      const response = await apiRequest('/api/payment-requests?limit=1000', "GET");
      return response.json();
    },
    staleTime: 30000,
    refetchOnWindowFocus: true
  });

  const { data: allTechnicians = [] } = useQuery<UserType[]>({
    queryKey: ['/api/users'],
    queryFn: async () => {
      const response = await apiRequest('/api/users', "GET");
      return response.json();
    },
    enabled: user?.role === 'administrator'
  });

  // Mutations
  const createPaymentRequestMutation = useMutation({
    mutationFn: async (data: { serviceOrderIds: string; totalAmount: number }) => {
      const response = await apiRequest('/api/payment-requests', 'POST', data);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || t('finances.errors.createRequest'));
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('finances.toast.requestSent'),
        description: t('finances.toast.requestSentDesc'),
      });
      setIsPaymentRequestOpen(false);
      setSelectedServiceOrders([]);
      setSelectedClientFilter('all');
      queryClient.invalidateQueries({ queryKey: ['/api/payment-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/service-orders'] });
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const approvePaymentRequestMutation = useMutation({
    mutationFn: async (requestId: number) => {
      const response = await apiRequest(`/api/payment-requests/${requestId}/approve`, 'PUT');
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || t('finances.errors.approveRequest'));
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('finances.toast.requestApproved'),
        description: t('finances.toast.requestApprovedDesc'),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/payment-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/service-orders'] });
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const rejectPaymentRequestMutation = useMutation({
    mutationFn: async (data: { requestId: number; notes: string }) => {
      const response = await apiRequest(`/api/payment-requests/${data.requestId}/reject`, 'PUT', { notes: data.notes });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || t('finances.errors.rejectRequest'));
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('finances.toast.requestRejected'),
        description: t('finances.toast.requestRejectedDesc'),
      });
      setIsRejectModalOpen(false);
      setRejectingRequestId(null);
      setRejectNotes('');
      queryClient.invalidateQueries({ queryKey: ['/api/payment-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/service-orders'] });
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const invoicePaymentRequestMutation = useMutation({
    mutationFn: async (requestId: number) => {
      const response = await apiRequest(`/api/payment-requests/${requestId}/invoice`, 'PUT');
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || t('finances.errors.invoiceRequest'));
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('finances.toast.requestInvoiced'),
        description: t('finances.toast.requestInvoicedDesc'),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/payment-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/service-orders'] });
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const payPaymentRequestMutation = useMutation({
    mutationFn: async (data: { requestId: number; paymentData: typeof paymentFormData }) => {
      const response = await apiRequest(`/api/payment-requests/${data.requestId}/pay`, 'PUT', data.paymentData);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || t('finances.errors.payRequest'));
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('finances.toast.paymentProcessed'),
        description: t('finances.toast.paymentProcessedDesc'),
      });
      setIsPaymentModalOpen(false);
      setPayingRequestId(null);
      setPaymentFormData({
        paymentDate: format(new Date(), 'yyyy-MM-dd'),
        paymentMethod: 'transfer',
        paymentProof: '',
        paymentNotes: ''
      });
      queryClient.invalidateQueries({ queryKey: ['/api/payment-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/service-orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/summary'] });
      queryClient.invalidateQueries({ queryKey: ['/api/finances/records'] });
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Funções de upload de comprovante
  const uploadPaymentProof = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('folder', 'gsa_payment_proofs');
    
    setUploadingProof(true);
    try {
      const token = localStorage.getItem('accessToken');
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch('/api/upload-image', {
        method: 'POST',
        headers,
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Erro ao fazer upload do comprovante');
      }

      const data = await response.json();
      if (!data.url) {
        throw new Error('Resposta do servidor não contém URL do comprovante');
      }
      
      return data.url;
    } finally {
      setUploadingProof(false);
    }
  };

  const handleProofFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      const url = await uploadPaymentProof(file);
      setPaymentFormData(prev => ({ ...prev, paymentProof: url }));
      toast({
        title: t('common.success'),
        description: 'Comprovante anexado com sucesso',
      });
    } catch (error) {
      toast({
        title: t('common.error'),
        description: error instanceof Error ? error.message : 'Erro ao anexar comprovante',
        variant: 'destructive'
      });
    }
  };

  // Funções auxiliares
  const getFilteredServiceOrders = () => {
    return serviceOrders.filter((order: any) => {
      if (order.status !== 'completed' || order.technicianId !== user?.id) return false;
      if (selectedClientFilter === 'all') return true;
      return order.clientId?.toString() === selectedClientFilter;
    });
  };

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

  const handleSelectAll = (checked: boolean) => {
    const filteredOrders = getFilteredServiceOrders();
    if (checked) {
      setSelectedServiceOrders(filteredOrders.map((order: any) => order.id));
    } else {
      setSelectedServiceOrders([]);
    }
  };

  const isAllSelected = () => {
    const filteredOrders = getFilteredServiceOrders();
    return filteredOrders.length > 0 && filteredOrders.every((order: any) => 
      selectedServiceOrders.includes(order.id)
    );
  };

  const getServiceOrdersForRequest = (serviceOrderIds: string) => {
    try {
      const ids = JSON.parse(serviceOrderIds || '[]');
      return serviceOrders?.filter((order: any) => ids.includes(order.id)) || [];
    } catch {
      return [];
    }
  };

  const submitPaymentRequest = () => {
    const totalAmount = serviceOrders
      .filter((order: any) => selectedServiceOrders.includes(order.id))
      .reduce((total, order) => total + (order.serviceValue || 0), 0);

    createPaymentRequestMutation.mutate({
      serviceOrderIds: JSON.stringify(selectedServiceOrders),
      totalAmount: totalAmount
    });
  };

  // Aplicar filtros
  const getFilteredRequests = () => {
    let filtered = [...paymentRequests];
    
    // Filtro por role
    if (user?.role === 'technician') {
      filtered = filtered.filter(req => req.technicianId === user.id);
    }
    
    // Filtro por status
    if (filters.status !== 'all') {
      filtered = filtered.filter(req => req.status === filters.status);
    }
    
    // Filtro por técnico (admin apenas)
    if (filters.technician !== 'all' && user?.role === 'administrator') {
      filtered = filtered.filter(req => req.technicianId?.toString() === filters.technician);
    }
    
    // Filtro por período
    if (filters.period !== 'all') {
      const now = new Date();
      let startDate: Date;
      
      switch (filters.period) {
        case 'today':
          startDate = new Date(now.setHours(0, 0, 0, 0));
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        default:
          startDate = new Date(0);
      }
      
      filtered = filtered.filter(req => new Date(req.createdAt) >= startDate);
    }
    
    // Busca textual
    if (filters.searchText) {
      const search = filters.searchText.toLowerCase();
      filtered = filtered.filter(req => 
        req.id.toString().includes(search) ||
        req.technician?.name?.toLowerCase().includes(search) ||
        req.notes?.toLowerCase().includes(search)
      );
    }
    
    return filtered;
  };

  const filteredRequests = getFilteredRequests();

  // Separar por status para as abas
  const pendingRequests = filteredRequests.filter(r => r.status === 'pending');
  const approvedRequests = filteredRequests.filter(r => r.status === 'approved');
  const invoicedRequests = filteredRequests.filter(r => r.status === 'invoiced');
  const paidRequests = filteredRequests.filter(r => r.status === 'paid');
  const rejectedRequests = filteredRequests.filter(r => r.status === 'rejected');

  // Paginação
  const getCurrentPageData = (data: PaymentRequest[]) => {
    const totalPages = Math.ceil(data.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return {
      data: data.slice(start, end),
      totalPages
    };
  };

  // Estatísticas
  const getStatistics = () => {
    const pending = pendingRequests.length;
    const approved = approvedRequests.length;
    const invoiced = invoicedRequests.length;
    const paid = paidRequests.length;
    const rejected = rejectedRequests.length;
    const total = pending + approved + invoiced + paid + rejected;
    
    const pendingValue = pendingRequests.reduce((sum, req) => sum + req.totalAmount, 0);
    const approvedValue = approvedRequests.reduce((sum, req) => sum + req.totalAmount, 0);
    const invoicedValue = invoicedRequests.reduce((sum, req) => sum + req.totalAmount, 0);
    const paidValue = paidRequests.reduce((sum, req) => sum + req.totalAmount, 0);
    const rejectedValue = rejectedRequests.reduce((sum, req) => sum + req.totalAmount, 0);
    // Total considera apenas receita (exclui rejeitados)
    const totalValue = pendingValue + approvedValue + invoicedValue + paidValue;
    
    return {
      counts: { total, pending, approved, invoiced, paid, rejected },
      values: { total: totalValue, pending: pendingValue, approved: approvedValue, invoiced: invoicedValue, paid: paidValue, rejected: rejectedValue }
    };
  };

  const stats = getStatistics();

  // Componente de Card de Solicitação
  const PaymentRequestCard = ({ request }: { request: PaymentRequest }) => {
    const getStatusIcon = (status: string) => {
      switch (status) {
        case 'pending':
          return <Clock className="h-4 w-4 text-yellow-500" />;
        case 'approved':
          return <CheckCircle className="h-4 w-4 text-blue-500" />;
        case 'invoiced':
          return <Receipt className="h-4 w-4 text-purple-500" />;
        case 'paid':
          return <Banknote className="h-4 w-4 text-green-500" />;
        case 'rejected':
          return <XCircle className="h-4 w-4 text-red-500" />;
        default:
          return <AlertCircle className="h-4 w-4 text-gray-500" />;
      }
    };

    const getStatusColor = (status: string) => {
      switch (status) {
        case 'pending':
          return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        case 'approved':
          return 'bg-blue-100 text-blue-800 border-blue-200';
        case 'invoiced':
          return 'bg-purple-100 text-purple-800 border-purple-200';
        case 'paid':
          return 'bg-green-100 text-green-800 border-green-200';
        case 'rejected':
          return 'bg-red-100 text-red-800 border-red-200';
        default:
          return 'bg-gray-100 text-gray-800 border-gray-200';
      }
    };

    const orders = getServiceOrdersForRequest(request.serviceOrderIds);
    const canApprove = user?.role === 'administrator' && request.status === 'pending';
    const canInvoice = user?.role === 'administrator' && request.status === 'approved';
    const canReject = user?.role === 'administrator' && (request.status === 'pending' || request.status === 'approved');
    const canPay = user?.role === 'administrator' && request.status === 'invoiced';

    return (
      <Card 
        className={`hover:shadow-lg transition-all cursor-pointer border-2 ${
          request.status === 'pending' ? 'border-yellow-200' : 
          request.status === 'rejected' ? 'border-red-200' : 
          'border-gray-200'
        }`}
        onClick={() => {
          setSelectedPaymentRequest(request);
          setIsPaymentDetailOpen(true);
        }}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              {getStatusIcon(request.status)}
              <div>
                <p className="font-semibold text-sm">
                  {t('finances.requests.title')} #{request.id}
                </p>
                <p className="text-xs text-muted-foreground">
                  {request.technician?.name || t('common.unknown')}
                </p>
              </div>
            </div>
            <Badge className={getStatusColor(request.status)}>
              {statusLabels[request.status]}
            </Badge>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{t('finances.requests.orders')}:</span>
              <span className="font-medium">{orders.length}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{t('common.total')}:</span>
              <span className="font-bold text-lg">€{request.totalAmount.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{t('common.date')}:</span>
              <span>{format(new Date(request.createdAt), 'dd/MM/yyyy')}</span>
            </div>
          </div>
          
          {/* Quick Actions */}
          {user?.role === 'administrator' && (
            <div className="mt-4 flex gap-2" onClick={(e) => e.stopPropagation()}>
              {canApprove && (
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={() => approvePaymentRequestMutation.mutate(request.id)}
                  disabled={approvePaymentRequestMutation.isPending}
                >
                  <ThumbsUp className="h-3 w-3 mr-1" />
                  {t('finances.actions.approve')}
                </Button>
              )}
              {canReject && (
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 text-red-600 hover:text-red-700"
                  onClick={() => {
                    setRejectingRequestId(request.id);
                    setIsRejectModalOpen(true);
                  }}
                >
                  <ThumbsDown className="h-3 w-3 mr-1" />
                  {t('finances.actions.reject')}
                </Button>
              )}
              {canInvoice && (
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={() => invoicePaymentRequestMutation.mutate(request.id)}
                  disabled={invoicePaymentRequestMutation.isPending}
                >
                  <Receipt className="h-3 w-3 mr-1" />
                  {t('finances.actions.invoice')}
                </Button>
              )}
              {canPay && (
                <Button
                  size="sm"
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                  onClick={() => {
                    setPayingRequestId(request.id);
                    setIsPaymentModalOpen(true);
                  }}
                  disabled={payPaymentRequestMutation.isPending}
                >
                  <Banknote className="h-3 w-3 mr-1" />
                  {t('finances.actions.pay')}
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  if (ordersLoading || requestsLoading) {
    return (
      <div className="p-4 space-y-4 pb-24">
        <div className="animate-pulse space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-32 bg-muted rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 space-y-6 lg:space-y-8 pb-24 lg:pb-0 bg-background">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('finances.payments.title')}</h1>
          <p className="text-sm text-muted-foreground">
            {user?.role === 'administrator' 
              ? t('finances.payments.subtitleAdmin')
              : t('finances.payments.subtitleTechnician')
            }
          </p>
        </div>
        
        {/* Actions */}
        {user?.role === 'technician' && (
          <Button 
            onClick={() => setIsPaymentRequestOpen(true)}
            className="flex items-center gap-2"
          >
            <Send className="h-4 w-4" />
            {t('finances.buttons.requestPayment')}
          </Button>
        )}
      </div>

      {/* Statistics Cards */}
      {user?.role === 'administrator' && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card className="border-0 shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('finances.stats.pending')}
                  </p>
                  <p className="text-2xl font-bold">{stats.counts.pending}</p>
                  <p className="text-sm text-yellow-600">
                    €{stats.values.pending.toFixed(2)}
                  </p>
                </div>
                <Clock className="h-8 w-8 text-yellow-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('finances.stats.approved')}
                  </p>
                  <p className="text-2xl font-bold">{stats.counts.approved}</p>
                  <p className="text-sm text-blue-600">
                    €{stats.values.approved.toFixed(2)}
                  </p>
                </div>
                <CheckCircle className="h-8 w-8 text-blue-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('finances.stats.invoiced')}
                  </p>
                  <p className="text-2xl font-bold">{stats.counts.invoiced}</p>
                  <p className="text-sm text-purple-600">
                    €{stats.values.invoiced.toFixed(2)}
                  </p>
                </div>
                <Receipt className="h-8 w-8 text-purple-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('finances.stats.paid')}
                  </p>
                  <p className="text-2xl font-bold">{stats.counts.paid}</p>
                  <p className="text-sm text-green-600">
                    €{stats.values.paid.toFixed(2)}
                  </p>
                </div>
                <Banknote className="h-8 w-8 text-green-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('finances.stats.rejected')}
                  </p>
                  <p className="text-2xl font-bold">{stats.counts.rejected}</p>
                  <p className="text-sm text-red-600">
                    €{stats.values.rejected.toFixed(2)}
                  </p>
                </div>
                <XCircle className="h-8 w-8 text-red-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('finances.stats.total')}
                  </p>
                  <p className="text-2xl font-bold">{stats.counts.total}</p>
                  <p className="text-sm text-blue-600">
                    €{stats.values.total.toFixed(2)}
                  </p>
                </div>
                <CreditCard className="h-8 w-8 text-blue-500 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">{t('finances.filters.title')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('finances.filters.searchPlaceholder')}
                value={filters.searchText}
                onChange={(e) => setFilters({ ...filters, searchText: e.target.value })}
                className="pl-8"
              />
            </div>
            
            {/* Status Filter */}
            <Select 
              value={filters.status} 
              onValueChange={(value) => setFilters({ ...filters, status: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder={t('finances.filters.status')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('common.all')}</SelectItem>
                <SelectItem value="pending">{t('finances.status.pending')}</SelectItem>
                <SelectItem value="approved">{t('finances.status.approved')}</SelectItem>
                <SelectItem value="invoiced">{t('finances.status.invoiced')}</SelectItem>
                <SelectItem value="paid">{t('finances.status.paid')}</SelectItem>
                <SelectItem value="rejected">{t('finances.status.rejected')}</SelectItem>
              </SelectContent>
            </Select>
            
            {/* Technician Filter - Admin only */}
            {user?.role === 'administrator' && (
              <Select 
                value={filters.technician} 
                onValueChange={(value) => setFilters({ ...filters, technician: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('finances.filters.technician')} />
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
            )}
            
            {/* Period Filter */}
            <Select 
              value={filters.period} 
              onValueChange={(value) => setFilters({ ...filters, period: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder={t('finances.filters.period')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('common.all')}</SelectItem>
                <SelectItem value="today">{t('finances.periods.today')}</SelectItem>
                <SelectItem value="week">{t('finances.periods.week')}</SelectItem>
                <SelectItem value="month">{t('finances.periods.month')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Requests Tabs */}
      {user?.role === 'administrator' ? (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="pending" className="relative">
              <Clock className="h-4 w-4 mr-1" />
              {t('finances.status.pending')}
              {pendingRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-yellow-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {pendingRequests.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="approved">
              <CheckCircle className="h-4 w-4 mr-1" />
              {t('finances.status.approved')}
            </TabsTrigger>
            <TabsTrigger value="invoiced">
              <Receipt className="h-4 w-4 mr-1" />
              {t('finances.status.invoiced')}
            </TabsTrigger>
            <TabsTrigger value="paid">
              <Banknote className="h-4 w-4 mr-1" />
              {t('finances.status.paid')}
            </TabsTrigger>
            <TabsTrigger value="rejected">
              <XCircle className="h-4 w-4 mr-1" />
              {t('finances.status.rejected')}
            </TabsTrigger>
          </TabsList>

          {/* Pending Tab */}
          <TabsContent value="pending" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pendingRequests.length > 0 ? (
                pendingRequests.map(request => (
                  <PaymentRequestCard key={request.id} request={request} />
                ))
              ) : (
                <div className="col-span-full text-center py-12">
                  <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-muted-foreground">{t('finances.messages.noPendingRequests')}</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Approved Tab */}
          <TabsContent value="approved" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {approvedRequests.length > 0 ? (
                approvedRequests.map(request => (
                  <PaymentRequestCard key={request.id} request={request} />
                ))
              ) : (
                <div className="col-span-full text-center py-12">
                  <CheckCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-muted-foreground">{t('finances.messages.noApprovedRequests')}</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Invoiced Tab */}
          <TabsContent value="invoiced" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {invoicedRequests.length > 0 ? (
                invoicedRequests.map(request => (
                  <PaymentRequestCard key={request.id} request={request} />
                ))
              ) : (
                <div className="col-span-full text-center py-12">
                  <Receipt className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-muted-foreground">{t('finances.messages.noInvoicedRequests')}</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Paid Tab */}
          <TabsContent value="paid" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paidRequests.length > 0 ? (
                paidRequests.map(request => (
                  <PaymentRequestCard key={request.id} request={request} />
                ))
              ) : (
                <div className="col-span-full text-center py-12">
                  <Banknote className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-muted-foreground">{t('finances.messages.noPaidRequests')}</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Rejected Tab */}
          <TabsContent value="rejected" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rejectedRequests.length > 0 ? (
                rejectedRequests.map(request => (
                  <PaymentRequestCard key={request.id} request={request} />
                ))
              ) : (
                <div className="col-span-full text-center py-12">
                  <XCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-muted-foreground">{t('finances.messages.noRejectedRequests')}</p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      ) : (
        // Technician View - Simple List
        <Card>
          <CardHeader>
            <CardTitle>{t('finances.sections.myRequests')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRequests.length > 0 ? (
                filteredRequests.map(request => (
                  <PaymentRequestCard key={request.id} request={request} />
                ))
              ) : (
                <div className="col-span-full text-center py-12">
                  <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-muted-foreground">{t('finances.messages.noRequests')}</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    {t('finances.messages.createRequestHint')}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment Request Dialog - Technician */}
      <Dialog open={isPaymentRequestOpen} onOpenChange={setIsPaymentRequestOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              {t('finances.requests.create')}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Instructions */}
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                {t('finances.requests.instructions')}
              </AlertDescription>
            </Alert>
            
            {/* Client Filter */}
            <div>
              <Label>{t('finances.filters.filterByClient')}</Label>
              <Select value={selectedClientFilter} onValueChange={setSelectedClientFilter}>
                <SelectTrigger>
                  <SelectValue placeholder={t('finances.filters.selectClient')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('common.all')}</SelectItem>
                  {getAvailableClients().map((client: any) => (
                    <SelectItem key={client.id} value={client.id.toString()}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Select All Checkbox */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="select-all"
                checked={isAllSelected()}
                onCheckedChange={handleSelectAll}
                disabled={getFilteredServiceOrders().length === 0}
              />
              <label htmlFor="select-all" className="text-sm font-medium cursor-pointer">
                {t('finances.requests.selectAll')} ({getFilteredServiceOrders().length})
              </label>
            </div>
            
            {/* Service Orders List */}
            <div className="space-y-3 max-h-60 overflow-y-auto border rounded-lg p-4">
              {getFilteredServiceOrders().length > 0 ? (
                getFilteredServiceOrders().map((order: any) => (
                  <div key={order.id} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50">
                    <Checkbox
                      checked={selectedServiceOrders.includes(order.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedServiceOrders([...selectedServiceOrders, order.id]);
                        } else {
                          setSelectedServiceOrders(selectedServiceOrders.filter(id => id !== order.id));
                        }
                      }}
                    />
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium">OS #{order.id}</p>
                          <p className="text-sm text-muted-foreground">
                            {order.client?.name} - {order.vehicle} ({order.plate})
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-green-600">
                            €{order.serviceValue?.toFixed(2) || '0.00'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(order.date), 'dd/MM/yyyy')}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>{t('finances.messages.noCompletedOrders')}</p>
                </div>
              )}
            </div>
            
            {/* Total Summary */}
            {selectedServiceOrders.length > 0 && (
              <Card className="bg-blue-50 dark:bg-blue-900/20">
                <CardContent className="p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">{t('finances.requests.totalSelected')}</p>
                      <p className="text-sm text-muted-foreground">
                        {selectedServiceOrders.length} {selectedServiceOrders.length === 1 
                          ? t('finances.requests.orderSingular') 
                          : t('finances.requests.orderPlural')
                        }
                      </p>
                    </div>
                    <p className="text-2xl font-bold text-blue-600">
                      €{serviceOrders
                        .filter((order: any) => selectedServiceOrders.includes(order.id))
                        .reduce((total, order) => total + (order.serviceValue || 0), 0)
                        .toFixed(2)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
            
            {/* Action Buttons */}
            <div className="flex justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsPaymentRequestOpen(false);
                  setSelectedServiceOrders([]);
                  setSelectedClientFilter('all');
                }}
              >
                {t('common.cancel')}
              </Button>
              <Button 
                disabled={selectedServiceOrders.length === 0 || createPaymentRequestMutation.isPending}
                onClick={submitPaymentRequest}
              >
                {createPaymentRequestMutation.isPending ? (
                  <>
                    <Clock className="h-4 w-4 mr-2 animate-spin" />
                    {t('common.sending')}
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    {t('finances.buttons.sendRequest')}
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment Details Dialog */}
      <Dialog open={isPaymentDetailOpen} onOpenChange={setIsPaymentDetailOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {t('finances.requests.details')} #{selectedPaymentRequest?.id}
            </DialogTitle>
          </DialogHeader>
          
          {selectedPaymentRequest && (
            <div className="space-y-6">
              {/* Request Info */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{t('finances.requests.information')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{t('common.status')}</p>
                      <Badge className="mt-1">
                        {statusLabels[selectedPaymentRequest.status]}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{t('common.total')}</p>
                      <p className="font-bold text-lg">
                        €{selectedPaymentRequest.totalAmount?.toFixed(2) || '0.00'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{t('common.technician')}</p>
                      <p className="font-medium">
                        {selectedPaymentRequest.technician?.name || t('common.unknown')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{t('common.createdAt')}</p>
                      <p className="font-medium">
                        {format(new Date(selectedPaymentRequest.createdAt), 'dd/MM/yyyy HH:mm')}
                      </p>
                    </div>
                  </div>
                  
                  {selectedPaymentRequest.notes && (
                    <div className="mt-4 p-3 bg-muted rounded-lg">
                      <p className="text-sm font-medium mb-1">{t('common.notes')}:</p>
                      <p className="text-sm">{selectedPaymentRequest.notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              {/* Service Orders */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{t('finances.requests.includedOrders')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {getServiceOrdersForRequest(selectedPaymentRequest.serviceOrderIds).map((order: any) => (
                      <div key={order.id} className="p-3 border rounded-lg">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium">OS #{order.id}</p>
                            <p className="text-sm text-muted-foreground">
                              {order.client?.name}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {order.vehicle} - {order.plate}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(order.date), 'dd/MM/yyyy')}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-green-600">
                              €{order.serviceValue?.toFixed(2) || '0.00'}
                            </p>
                            <Badge variant="outline" className="mt-1">
                              {t(`serviceTypes.${order.serviceType}`)}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
              
              {/* Actions */}
              {user?.role === 'administrator' && (
                <div className="flex justify-end gap-2">
                  {selectedPaymentRequest.status === 'pending' && (
                    <>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setRejectingRequestId(selectedPaymentRequest.id);
                          setIsRejectModalOpen(true);
                          setIsPaymentDetailOpen(false);
                        }}
                      >
                        <ThumbsDown className="h-4 w-4 mr-2" />
                        {t('finances.actions.reject')}
                      </Button>
                      <Button
                        onClick={() => {
                          approvePaymentRequestMutation.mutate(selectedPaymentRequest.id);
                          setIsPaymentDetailOpen(false);
                        }}
                      >
                        <ThumbsUp className="h-4 w-4 mr-2" />
                        {t('finances.actions.approve')}
                      </Button>
                    </>
                  )}
                  {selectedPaymentRequest.status === 'approved' && (
                    <>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setRejectingRequestId(selectedPaymentRequest.id);
                          setIsRejectModalOpen(true);
                          setIsPaymentDetailOpen(false);
                        }}
                      >
                        <ThumbsDown className="h-4 w-4 mr-2" />
                        {t('finances.actions.reject')}
                      </Button>
                      <Button
                        onClick={() => {
                          invoicePaymentRequestMutation.mutate(selectedPaymentRequest.id);
                          setIsPaymentDetailOpen(false);
                        }}
                      >
                        <Receipt className="h-4 w-4 mr-2" />
                        {t('finances.actions.invoice')}
                      </Button>
                    </>
                  )}
                  {selectedPaymentRequest.status === 'invoiced' && (
                    <Button
                      className="bg-green-600 hover:bg-green-700 text-white"
                      onClick={() => {
                        setPayingRequestId(selectedPaymentRequest.id);
                        setIsPaymentModalOpen(true);
                        setIsPaymentDetailOpen(false);
                      }}
                    >
                      <Banknote className="h-4 w-4 mr-2" />
                      {t('finances.actions.pay')}
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={isRejectModalOpen} onOpenChange={setIsRejectModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('finances.actions.rejectRequest')}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {t('finances.messages.rejectConfirm')}
              </AlertDescription>
            </Alert>
            
            <div>
              <Label>{t('finances.messages.rejectReason')}</Label>
              <Textarea
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                placeholder={t('finances.placeholders.rejectReason')}
                className="min-h-[100px]"
              />
            </div>
            
            <div className="flex justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsRejectModalOpen(false);
                  setRejectingRequestId(null);
                  setRejectNotes('');
                }}
              >
                {t('common.cancel')}
              </Button>
              <Button 
                variant="destructive"
                disabled={!rejectNotes || rejectPaymentRequestMutation.isPending}
                onClick={() => {
                  if (rejectingRequestId) {
                    rejectPaymentRequestMutation.mutate({
                      requestId: rejectingRequestId,
                      notes: rejectNotes
                    });
                  }
                }}
              >
                {t('finances.actions.reject')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Pagamento */}
      <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
        <DialogContent className="max-w-lg" data-testid="dialog-payment">
          <DialogHeader>
            <DialogTitle data-testid="title-payment-modal">
              {t('finances.payment.title')}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="paymentDate" data-testid="label-payment-date">
                {t('finances.payment.date')}
              </Label>
              <Input
                id="paymentDate"
                type="date"
                value={paymentFormData.paymentDate}
                onChange={(e) => setPaymentFormData(prev => ({ ...prev, paymentDate: e.target.value }))}
                data-testid="input-payment-date"
              />
            </div>

            <div>
              <Label htmlFor="paymentMethod" data-testid="label-payment-method">
                {t('finances.payment.method')}
              </Label>
              <Select
                value={paymentFormData.paymentMethod}
                onValueChange={(value) => setPaymentFormData(prev => ({ ...prev, paymentMethod: value }))}
              >
                <SelectTrigger id="paymentMethod" data-testid="select-payment-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="transfer" data-testid="option-transfer">{t('finances.payment.methods.transfer')}</SelectItem>
                  <SelectItem value="pix" data-testid="option-pix">{t('finances.payment.methods.pix')}</SelectItem>
                  <SelectItem value="cash" data-testid="option-cash">{t('finances.payment.methods.cash')}</SelectItem>
                  <SelectItem value="check" data-testid="option-check">{t('finances.payment.methods.check')}</SelectItem>
                  <SelectItem value="other" data-testid="option-other">{t('finances.payment.methods.other')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="paymentProof" data-testid="label-payment-proof">
                {t('finances.payment.proof')}
              </Label>
              <div className="flex gap-2 items-center">
                <Input
                  id="paymentProof"
                  type="file"
                  accept="image/*"
                  onChange={handleProofFileChange}
                  disabled={uploadingProof}
                  data-testid="input-payment-proof"
                />
                {uploadingProof && <Loader2 className="h-4 w-4 animate-spin" />}
              </div>
              {paymentFormData.paymentProof && (
                <div className="mt-2">
                  <img 
                    src={paymentFormData.paymentProof} 
                    alt="Comprovante" 
                    className="max-h-32 rounded border" 
                    data-testid="img-payment-proof-preview"
                  />
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="paymentNotes" data-testid="label-payment-notes">
                {t('finances.payment.notes')} ({t('common.optional')})
              </Label>
              <Textarea
                id="paymentNotes"
                value={paymentFormData.paymentNotes}
                onChange={(e) => setPaymentFormData(prev => ({ ...prev, paymentNotes: e.target.value }))}
                rows={3}
                data-testid="textarea-payment-notes"
              />
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setIsPaymentModalOpen(false)}
                disabled={payPaymentRequestMutation.isPending}
                data-testid="button-cancel-payment"
              >
                {t('common.cancel')}
              </Button>
              <Button
                onClick={() => {
                  if (payingRequestId) {
                    payPaymentRequestMutation.mutate({
                      requestId: payingRequestId,
                      paymentData: paymentFormData
                    });
                  }
                }}
                disabled={payPaymentRequestMutation.isPending}
                className="bg-green-600 hover:bg-green-700 text-white"
                data-testid="button-confirm-payment"
              >
                {payPaymentRequestMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                <Banknote className="h-4 w-4 mr-2" />
                {t('finances.payment.confirm')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}