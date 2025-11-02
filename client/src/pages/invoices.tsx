import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { type CompanySettings } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { 
  FileText, 
  Plus, 
  Calendar, 
  Euro, 
  User, 
  Download,
  Search,
  AlertCircle,
  X,
  Edit,
  FileDown,
  ChevronDown,
  Receipt,
  FileCheck,
  FileMinus
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import i18n from '@/i18n';

type Invoice = {
  id: number;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string | null;
  total: number;
  vatAmount: number;
  vatRate: number;
  vatExemptionReason: string | null;
  status: 'draft' | 'issued' | 'paid' | 'cancelled';
  managerId: number;
  managerFiscalName: string;
  managerNif: string;
  serviceOrderIds: string;
  serie: string;
  notes: string | null;
  createdAt: string;
};

type ServiceOrder = {
  id: number;
  vehicle: string;
  plate: string | null;
  chassis: string | null;
  serviceType: string;
  awCount: number | null;
  workedParts: string | null;
  adminValue: number;
  date: string;
  client: {
    id: number;
    name: string;
  };
  technician: {
    id: number;
    name: string;
  };
  managerId: number;
  managerName: string;
  managerFiscalName: string;
  managerNif: string;
};

export default function Invoices() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedServiceOrders, setSelectedServiceOrders] = useState<number[]>([]);
  const [selectedManager, setSelectedManager] = useState<number | null>(null);
  const [documentType, setDocumentType] = useState<string>('FT');
  const [observations, setObservations] = useState<string>('');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [isExportSaftDialogOpen, setIsExportSaftDialogOpen] = useState(false);
  const [saftStartDate, setSaftStartDate] = useState('');
  const [saftEndDate, setSaftEndDate] = useState('');
  const [saftStatus, setSaftStatus] = useState('issued');
  const [saftManagerId, setSaftManagerId] = useState('');
  const [isCreateCreditDebitDialogOpen, setIsCreateCreditDebitDialogOpen] = useState(false);
  const [selectedInvoiceForCredit, setSelectedInvoiceForCredit] = useState<Invoice | null>(null);
  const [creditDebitReason, setCreditDebitReason] = useState<string>('');

  const { data: invoices = [], isLoading } = useQuery<Invoice[]>({
    queryKey: ['/api/invoices'],
  });

  const { data: approvedServiceOrders = [] } = useQuery<ServiceOrder[]>({
    queryKey: ['/api/invoices/service-orders/approved'],
    enabled: isCreateDialogOpen,
  });

  // Query for service orders when editing (approved + invoiced ones from this invoice)
  const { data: editableServiceOrders = [] } = useQuery<ServiceOrder[]>({
    queryKey: [`/api/invoices/${editingInvoice?.id}/service-orders`],
    enabled: isEditDialogOpen && !!editingInvoice,
  });

  // Query for company settings to get IBAN for auto-fill
  const { data: companySettings } = useQuery<CompanySettings | undefined>({
    queryKey: ['/api/company-settings'],
    enabled: isCreateDialogOpen || isEditDialogOpen,
  });

  // Query for managers (for SAF-T export filter)
  const { data: managers = [] } = useQuery<{ id: number; name: string; fiscalName: string }[]>({
    queryKey: ['/api/users'],
    enabled: isExportSaftDialogOpen,
    select: (data: any[]) => data.filter((u: any) => u.role === 'manager').map((u: any) => ({
      id: u.id,
      name: u.name,
      fiscalName: u.fiscalName || u.name
    })),
  });

  // Auto-fill observations with IBAN when create dialog opens
  useEffect(() => {
    if (isCreateDialogOpen && companySettings?.iban) {
      const ibanNote = `IBAN: ${companySettings.iban}`;
      setObservations(ibanNote);
    }
  }, [isCreateDialogOpen, companySettings?.iban]);

  const createInvoiceMutation = useMutation({
    mutationFn: async (data: { serviceOrderIds: number[]; managerId: number; status: 'draft' | 'issued'; serie: string; notes?: string }) => {
      const response = await apiRequest('/api/invoices/create-from-service-orders', 'POST', data);
      return response.json();
    },
    onSuccess: (data, variables) => {
      const isDraft = variables.status === 'draft';
      toast({
        title: isDraft ? "Rascunho criado" : "Fatura criada",
        description: isDraft 
          ? "O rascunho foi salvo. Você pode finalizá-lo depois em Configurações da Empresa." 
          : "A fatura foi criada com sucesso e as OS foram marcadas como faturadas",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/invoices'] });
      queryClient.invalidateQueries({ queryKey: ['/api/invoices/service-orders/approved'] });
      setIsCreateDialogOpen(false);
      setSelectedServiceOrders([]);
      setSelectedManager(null);
      setObservations('');
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao criar fatura",
        variant: "destructive",
      });
    },
  });

  const updateInvoiceMutation = useMutation({
    mutationFn: async (data: { invoiceId: number; serviceOrderIds: number[]; status: 'draft' | 'issued'; serie: string; notes?: string }) => {
      const response = await apiRequest(`/api/invoices/${data.invoiceId}/update`, 'POST', data);
      return response.json();
    },
    onSuccess: (data, variables) => {
      const isDraft = variables.status === 'draft';
      toast({
        title: isDraft ? "Rascunho atualizado" : "Fatura emitida",
        description: isDraft 
          ? "O rascunho foi atualizado com sucesso." 
          : "A fatura foi emitida e as OS foram marcadas como faturadas",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/invoices'] });
      queryClient.invalidateQueries({ queryKey: ['/api/invoices/service-orders/approved'] });
      setIsEditDialogOpen(false);
      setEditingInvoice(null);
      setSelectedServiceOrders([]);
      setSelectedManager(null);
      setObservations('');
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao atualizar fatura",
        variant: "destructive",
      });
    },
  });

  const cancelInvoiceMutation = useMutation({
    mutationFn: async (invoiceId: number) => {
      const response = await apiRequest(`/api/invoices/${invoiceId}/cancel`, 'POST');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Fatura cancelada",
        description: "A fatura foi cancelada e as OS voltaram para aprovado",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/invoices'] });
      queryClient.invalidateQueries({ queryKey: ['/api/invoices/service-orders/approved'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao cancelar fatura",
        variant: "destructive",
      });
    },
  });

  const handleCancelInvoice = (invoice: Invoice) => {
    if (confirm(`Tem certeza que deseja cancelar a fatura ${invoice.invoiceNumber}?`)) {
      cancelInvoiceMutation.mutate(invoice.id);
    }
  };

  const handleDownloadInvoice = async (invoice: Invoice) => {
    try {
      // Show loading toast
      toast({
        title: "Gerando PDF...",
        description: "Aguarde um momento",
      });

      // Get current language from i18n
      const currentLang = i18n.language || 'pt-BR';

      // Fetch PDF with authentication and language (use 'blob' responseType for binary data)
      const response = await apiRequest(`/api/invoices/${invoice.id}/pdf?lang=${currentLang}`, 'GET', undefined, 'blob');
      const pdfBlob = await response.blob();
      
      // Download file using web download
      const fileName = `${invoice.invoiceNumber.replace(/\s+/g, '_')}.pdf`;
      const url = window.URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 100);
      
      toast({
        title: "PDF baixado com sucesso",
        description: `Fatura ${invoice.invoiceNumber} salva em Documentos`,
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao baixar fatura",
        variant: "destructive",
      });
    }
  };

  const isAdmin = user?.role === 'administrator';

  const filteredInvoices = invoices.filter(invoice => {
    const matchesSearch = 
      invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (invoice.managerFiscalName ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (invoice.managerNif ?? '').toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Group service orders by manager and then by client
  const serviceOrdersByManager = approvedServiceOrders.reduce((acc, so) => {
    const managerId = so.managerId;
    if (!acc[managerId]) {
      acc[managerId] = {
        managerName: so.managerName,
        managerFiscalName: so.managerFiscalName,
        managerNif: so.managerNif,
        clientGroups: {}
      };
    }
    
    const clientId = so.client.id;
    if (!acc[managerId].clientGroups[clientId]) {
      acc[managerId].clientGroups[clientId] = {
        clientName: so.client.name,
        serviceOrders: []
      };
    }
    
    acc[managerId].clientGroups[clientId].serviceOrders.push(so);
    return acc;
  }, {} as Record<number, { 
    managerName: string; 
    managerFiscalName: string; 
    managerNif: string; 
    clientGroups: Record<number, { clientName: string; serviceOrders: ServiceOrder[] }> 
  }>);

  const handleServiceOrderToggle = (soId: number, managerId: number) => {
    if (selectedManager && selectedManager !== managerId) {
      toast({
        title: "Atenção",
        description: "Você só pode selecionar OS do mesmo gestor para uma fatura",
        variant: "destructive",
      });
      return;
    }

    if (selectedServiceOrders.includes(soId)) {
      setSelectedServiceOrders(prev => prev.filter(id => id !== soId));
      if (selectedServiceOrders.length === 1) {
        setSelectedManager(null);
      }
    } else {
      setSelectedServiceOrders(prev => [...prev, soId]);
      setSelectedManager(managerId);
    }
  };

  const handleCreateInvoice = (status: 'draft' | 'issued' = 'issued') => {
    if (selectedServiceOrders.length === 0) {
      toast({
        title: "Erro",
        description: "Selecione pelo menos uma OS",
        variant: "destructive",
      });
      return;
    }

    if (!selectedManager) {
      toast({
        title: "Erro",
        description: "Gestor não selecionado",
        variant: "destructive",
      });
      return;
    }

    createInvoiceMutation.mutate({
      serviceOrderIds: selectedServiceOrders,
      managerId: selectedManager,
      status,
      serie: documentType,
      notes: observations.trim() || undefined
    });
  };

  const handleUpdateInvoice = (status: 'draft' | 'issued' = 'draft') => {
    if (!editingInvoice) return;
    
    if (selectedServiceOrders.length === 0) {
      toast({
        title: "Erro",
        description: "Selecione pelo menos uma OS",
        variant: "destructive",
      });
      return;
    }

    updateInvoiceMutation.mutate({
      invoiceId: editingInvoice.id,
      serviceOrderIds: selectedServiceOrders,
      status,
      serie: documentType,
      notes: observations.trim() || undefined
    });
  };

  // Translation map for vehicle parts
  const partsTranslation: Record<string, string> = {
    hood: 'Capô',
    roof: 'Teto',
    leftFrontDoor: 'Porta Dianteira Esquerda',
    rightFrontDoor: 'Porta Dianteira Direita',
    leftRearDoor: 'Porta Traseira Esquerda',
    rightRearDoor: 'Porta Traseira Direita',
    leftFrontFender: 'Para-lama Dianteiro Esquerdo',
    rightFrontFender: 'Para-lama Dianteiro Direito',
    leftRearFender: 'Para-lama Traseiro Esquerdo',
    rightRearFender: 'Para-lama Traseiro Direito',
    frontBumper: 'Para-choque Dianteiro',
    rearBumper: 'Para-choque Traseiro',
    trunk: 'Porta-malas',
    lowerTrunk: 'Porta-malas Inferior',
    tailgate: 'Tampa Traseira',
    leftMudguard: 'Para-lama Esquerdo',
    rightMudguard: 'Para-lama Direito',
  };

  const generatePreviewDescription = (so: ServiceOrder): string => {
    const date = format(new Date(so.date), 'dd/MM/yyyy', { locale: ptBR });
    const plateOrChassis = so.plate || so.chassis || 'N/A';
    
    let serviceDetails = '';
    if (so.serviceType === 'granizo' && so.awCount) {
      serviceDetails = `Granizo - ${so.awCount} AW`;
    } else if (so.serviceType === 'amassado' && so.workedParts) {
      const parts = JSON.parse(so.workedParts);
      const translatedParts = parts.map((part: string) => partsTranslation[part] || part);
      serviceDetails = `Amassado de rua - Peças: ${translatedParts.join(', ')}`;
    } else {
      serviceDetails = so.serviceType.charAt(0).toUpperCase() + so.serviceType.slice(1);
    }
    
    return `OS #${so.id} - ${date} - ${so.vehicle} - ${plateOrChassis} | Serviço: ${serviceDetails}`;
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { label: 'Rascunho', variant: 'secondary' as const },
      issued: { label: 'Emitida', variant: 'default' as const },
      paid: { label: 'Paga', variant: 'default' as const },
      cancelled: { label: 'Cancelada', variant: 'destructive' as const },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const formatCurrency = (value: string) => {
    return new Intl.NumberFormat('pt-PT', {
      style: 'currency',
      currency: 'EUR'
    }).format(parseFloat(value));
  };

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'dd/MM/yyyy', { locale: ptBR });
  };

  const handleExportSaft = async () => {
    try {
      // Build query params
      const params = new URLSearchParams();
      if (saftStartDate) params.append('startDate', saftStartDate);
      if (saftEndDate) params.append('endDate', saftEndDate);
      if (saftStatus) params.append('status', saftStatus);
      if (saftManagerId) params.append('managerId', saftManagerId);

      // Get auth token for authorization
      const token = localStorage.getItem('accessToken');
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/invoices/export/saft?${params.toString()}`, {
        headers
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erro ao exportar SAF-T');
      }

      // Get the XML text and create blob with explicit XML type
      const xmlText = await response.text();
      const blob = new Blob([xmlText], { type: 'text/xml;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      // Get filename from Content-Disposition header or use default
      const contentDisposition = response.headers.get('Content-Disposition');
      const filenameMatch = contentDisposition?.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      const filename = filenameMatch ? filenameMatch[1].replace(/['"]/g, '') : 'SAFT_export.xml';
      
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "SAF-T exportado",
        description: "Ficheiro pronto para enviar ao portal e-fatura",
      });

      // Close dialog and reset filters
      setIsExportSaftDialogOpen(false);
      setSaftStartDate('');
      setSaftEndDate('');
      setSaftStatus('issued');
      setSaftManagerId('');
    } catch (error) {
      toast({
        title: "Erro ao exportar",
        description: error instanceof Error ? error.message : "Erro desconhecido",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-4 sm:mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0 mb-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
              <FileText className="w-6 h-6 sm:w-8 sm:h-8 flex-shrink-0" />
              <span className="truncate">Faturação</span>
            </h1>
            <p className="text-sm sm:text-base text-gray-600 mt-1">
              Gestão de faturas e documentos fiscais
            </p>
          </div>
          
          {isAdmin && (
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <Button 
                onClick={() => setIsExportSaftDialogOpen(true)}
                variant="outline"
                className="w-full sm:w-auto"
                data-testid="button-export-saft"
              >
                <FileDown className="w-4 h-4 mr-2" />
                Exportar SAF-T
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="w-full sm:w-auto" data-testid="button-new-document">
                    <Plus className="w-4 h-4 mr-2" />
                    Novo Documento
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem 
                    onClick={() => {
                      setDocumentType('FT');
                      setIsCreateDialogOpen(true);
                    }}
                    data-testid="button-new-ft"
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    <div className="flex flex-col">
                      <span className="font-medium">FT - Fatura</span>
                      <span className="text-xs text-gray-500">Documento de venda padrão</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => {
                      setDocumentType('FR');
                      setIsCreateDialogOpen(true);
                    }}
                    data-testid="button-new-fr"
                  >
                    <Receipt className="w-4 h-4 mr-2" />
                    <div className="flex flex-col">
                      <span className="font-medium">FR - Fatura-Recibo</span>
                      <span className="text-xs text-gray-500">Fatura com recibo de pagamento</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => {
                      setDocumentType('NC');
                      setIsCreateCreditDebitDialogOpen(true);
                    }}
                    data-testid="button-new-nc"
                  >
                    <FileMinus className="w-4 h-4 mr-2" />
                    <div className="flex flex-col">
                      <span className="font-medium">NC - Nota de Crédito</span>
                      <span className="text-xs text-gray-500">Anulação ou devolução</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => {
                      setDocumentType('ND');
                      setIsCreateCreditDebitDialogOpen(true);
                    }}
                    data-testid="button-new-nd"
                  >
                    <FileCheck className="w-4 h-4 mr-2" />
                    <div className="flex flex-col">
                      <span className="font-medium">ND - Nota de Débito</span>
                      <span className="text-xs text-gray-500">Correção de valores a mais</span>
                    </div>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-end">
          <div className="flex-1">
            <Label htmlFor="search" className="text-sm">Pesquisar</Label>
            <div className="relative mt-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                id="search"
                placeholder="Número da fatura, gestor ou OS..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="w-full sm:w-48">
            <Label htmlFor="status" className="text-sm">Estado</Label>
            <select
              id="status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md mt-1"
            >
              <option value="all">Todos</option>
              <option value="draft">Rascunho</option>
              <option value="issued">Emitida</option>
              <option value="paid">Paga</option>
              <option value="cancelled">Cancelada</option>
            </select>
          </div>
        </div>
      </div>

      {/* Invoice List */}
      {filteredInvoices.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Nenhuma fatura encontrada
            </h3>
            <p className="text-gray-600">
              {searchTerm || statusFilter !== 'all' 
                ? 'Tente ajustar os filtros de pesquisa' 
                : 'Comece criando a sua primeira fatura'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:gap-4">
          {filteredInvoices.map((invoice) => (
            <Card key={invoice.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 sm:gap-3 mb-3">
                      <h3 className="text-lg sm:text-xl font-semibold text-gray-900 truncate">
                        {invoice.invoiceNumber}
                      </h3>
                      {getStatusBadge(invoice.status)}
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                      <div className="flex items-center gap-2 text-gray-600">
                        <User className="w-4 h-4 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{invoice.managerFiscalName}</p>
                          <p className="text-xs text-gray-500">{invoice.managerNif}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="w-4 h-4 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{formatDate(invoice.issueDate)}</p>
                          <p className="text-xs text-gray-500">Data de Emissão</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 text-gray-600">
                        <Euro className="w-4 h-4 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{formatCurrency(invoice.total.toString())}</p>
                          <p className="text-xs text-gray-500 truncate">
                            {invoice.vatExemptionReason ? invoice.vatExemptionReason : `IVA ${invoice.vatRate}%`}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 justify-end sm:justify-start sm:ml-4">
                    {invoice.status === 'draft' && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        title="Editar Rascunho"
                        onClick={() => {
                          setEditingInvoice(invoice);
                          // Parse serviceOrderIds from invoice
                          const orderIds = JSON.parse(invoice.serviceOrderIds || '[]');
                          setSelectedServiceOrders(orderIds);
                          setSelectedManager(invoice.managerId);
                          setDocumentType(invoice.serie || 'FT');
                          setObservations(invoice.notes || '');
                          setIsEditDialogOpen(true);
                        }}
                        data-testid={`button-edit-invoice-${invoice.id}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    )}
                    <Button 
                      variant="outline" 
                      size="sm" 
                      title="Download PDF"
                      onClick={() => handleDownloadInvoice(invoice)}
                      data-testid={`button-download-invoice-${invoice.id}`}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    {invoice.status !== 'cancelled' && invoice.status !== 'paid' && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        title="Cancelar"
                        onClick={() => handleCancelInvoice(invoice)}
                        data-testid={`button-cancel-invoice-${invoice.id}`}
                        disabled={cancelInvoiceMutation.isPending}
                      >
                        <X className="w-4 h-4 text-red-600" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Invoice Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {documentType === 'FT' && 'Nova Fatura (FT) a partir de OS Aprovadas'}
              {documentType === 'FR' && 'Nova Fatura-Recibo (FR) a partir de OS Aprovadas'}
              {documentType === 'NC' && 'Nova Nota de Crédito (NC) a partir de OS Aprovadas'}
              {documentType === 'ND' && 'Nova Nota de Débito (ND) a partir de OS Aprovadas'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {approvedServiceOrders.length === 0 ? (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600">
                  Não há ordens de serviço aprovadas disponíveis para faturação
                </p>
              </div>
            ) : (
              <>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-800">
                    <strong>Instruções:</strong> Selecione uma ou mais ordens de serviço <strong>do mesmo gestor</strong> para gerar a fatura. 
                    A fatura será emitida para o gestor (manager) e as OS ficarão com status "Faturado".
                  </p>
                </div>

                {/* Service Orders grouped by Manager and Client */}
                <div className="space-y-4">
                  {Object.entries(serviceOrdersByManager).map(([managerId, data]) => (
                    <div key={managerId} className="border-2 border-gray-300 rounded-lg p-4">
                      <h3 className="font-semibold text-lg mb-1 text-gray-900">
                        Gestor: {data.managerName}
                      </h3>
                      <p className="text-sm text-gray-600 mb-4">
                        {data.managerFiscalName} • NIF: {data.managerNif}
                      </p>
                      
                      {/* Client Groups */}
                      <div className="space-y-3">
                        {Object.entries(data.clientGroups).map(([clientId, clientData]) => (
                          <div key={clientId} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                            <h4 className="font-medium text-md mb-2 text-gray-800">
                              Cliente: {clientData.clientName}
                            </h4>
                            <div className="space-y-2">
                              {clientData.serviceOrders.map((so) => (
                                <div 
                                  key={so.id} 
                                  className={`flex items-start gap-3 p-3 rounded border ${
                                    selectedServiceOrders.includes(so.id) 
                                      ? 'bg-blue-50 border-blue-300' 
                                      : 'bg-white border-gray-200'
                                  }`}
                                >
                                  <Checkbox
                                    checked={selectedServiceOrders.includes(so.id)}
                                    onCheckedChange={() => handleServiceOrderToggle(so.id, parseInt(managerId))}
                                    className="mt-1"
                                    data-testid={`checkbox-so-${so.id}`}
                                  />
                                  <div className="flex-1">
                                    <p className="text-sm font-medium text-gray-900">
                                      {generatePreviewDescription(so)}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                      Técnico: {so.technician?.name || 'N/A'} • Valor: {formatCurrency((so.adminValue || 0).toString())}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Preview */}
                {selectedServiceOrders.length > 0 && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Resumo da Fatura ({selectedServiceOrders.length} OS selecionada{selectedServiceOrders.length > 1 ? 's' : ''})
                    </h4>
                    <div className="text-sm text-gray-700 space-y-1">
                      {approvedServiceOrders
                        .filter(so => selectedServiceOrders.includes(so.id))
                        .map(so => (
                          <div key={so.id} className="flex justify-between">
                            <span>{generatePreviewDescription(so)}</span>
                            <span className="font-medium">{formatCurrency((so.adminValue || 0).toString())}</span>
                          </div>
                        ))
                      }
                      <div className="border-t pt-2 mt-2 flex justify-between font-semibold text-gray-900">
                        <span>Total:</span>
                        <span>
                          {formatCurrency(
                            approvedServiceOrders
                              .filter(so => selectedServiceOrders.includes(so.id))
                              .reduce((sum, so) => sum + (so.adminValue || 0), 0)
                              .toString()
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Document Type Selection */}
                <div className="space-y-2">
                  <Label htmlFor="document-type">Tipo de Documento</Label>
                  <Select value={documentType} onValueChange={setDocumentType}>
                    <SelectTrigger id="document-type" data-testid="select-document-type">
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FT">FT - Fatura</SelectItem>
                      <SelectItem value="FR">FR - Fatura-Recibo</SelectItem>
                      <SelectItem value="NC">NC - Nota de Crédito</SelectItem>
                      <SelectItem value="ND">ND - Nota de Débito</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Observations */}
                <div className="space-y-2">
                  <Label htmlFor="observations">Observações (opcional)</Label>
                  <Textarea
                    id="observations"
                    placeholder="Ex: Informações de pagamento, condições especiais, etc."
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                    rows={3}
                    data-testid="textarea-observations"
                  />
                  <p className="text-xs text-gray-500">
                    Informações adicionais que aparecerão na fatura (ex: IBAN, prazo de pagamento)
                  </p>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <Button 
                    onClick={() => handleCreateInvoice('draft')}
                    disabled={selectedServiceOrders.length === 0 || createInvoiceMutation.isPending}
                    variant="outline"
                    className="flex-1"
                    data-testid="button-create-draft"
                  >
                    {createInvoiceMutation.isPending ? 'Salvando...' : 'Criar como Rascunho'}
                  </Button>
                  <Button 
                    onClick={() => handleCreateInvoice('issued')}
                    disabled={selectedServiceOrders.length === 0 || createInvoiceMutation.isPending}
                    className="flex-1"
                    data-testid="button-create-invoice"
                  >
                    {createInvoiceMutation.isPending ? 'Criando...' : `Criar ${documentType}`}
                  </Button>
                  <Button 
                    variant="ghost" 
                    onClick={() => {
                      setIsCreateDialogOpen(false);
                      setSelectedServiceOrders([]);
                      setSelectedManager(null);
                      setObservations('');
                    }}
                    className="sm:flex-none"
                    data-testid="button-cancel-invoice"
                  >
                    Cancelar
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Invoice Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Rascunho de Fatura</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {editableServiceOrders.length === 0 ? (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600">
                  Carregando ordens de serviço...
                </p>
              </div>
            ) : (
              <>
                {/* Service Orders by Manager and Client */}
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {Object.entries(
                    editableServiceOrders.reduce((acc, so) => {
                      const managerId = so.managerId;
                      if (!acc[managerId]) {
                        acc[managerId] = {
                          managerName: so.managerName,
                          managerFiscalName: so.managerFiscalName,
                          managerNif: so.managerNif,
                          clientGroups: {}
                        };
                      }
                      
                      const clientId = so.client.id;
                      if (!acc[managerId].clientGroups[clientId]) {
                        acc[managerId].clientGroups[clientId] = {
                          clientName: so.client.name,
                          serviceOrders: []
                        };
                      }
                      
                      acc[managerId].clientGroups[clientId].serviceOrders.push(so);
                      return acc;
                    }, {} as Record<number, { 
                      managerName: string; 
                      managerFiscalName: string; 
                      managerNif: string; 
                      clientGroups: Record<number, { clientName: string; serviceOrders: ServiceOrder[] }> 
                    }>)
                  ).map(([managerId, data]) => (
                    <div key={managerId} className="border-2 border-gray-300 rounded-lg p-4">
                      <div className="mb-3">
                        <h3 className="font-semibold text-lg text-gray-900">Gestor: {data.managerName}</h3>
                        <p className="text-sm text-gray-600">{data.managerFiscalName} • NIF: {data.managerNif}</p>
                      </div>
                      
                      {/* Client Groups */}
                      <div className="space-y-3">
                        {Object.entries(data.clientGroups).map(([clientId, clientData]) => (
                          <div key={clientId} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                            <h4 className="font-medium text-md mb-2 text-gray-800">
                              Cliente: {clientData.clientName}
                            </h4>
                            <div className="space-y-2">
                              {clientData.serviceOrders.map((so) => (
                                <div 
                                  key={so.id}
                                  className={`flex items-center gap-3 p-3 rounded-lg border ${
                                    selectedServiceOrders.includes(so.id)
                                      ? 'bg-blue-50 border-blue-200'
                                      : 'bg-white border-gray-200'
                                  }`}
                                >
                                  <Checkbox
                                    checked={selectedServiceOrders.includes(so.id)}
                                    onCheckedChange={() => handleServiceOrderToggle(so.id, Number(managerId))}
                                    data-testid={`checkbox-edit-so-${so.id}`}
                                  />
                                  <div className="flex-1">
                                    <p className="text-sm font-medium text-gray-900">
                                      {generatePreviewDescription(so)}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                      Técnico: {so.technician?.name || 'N/A'} • Valor: {formatCurrency((so.adminValue || 0).toString())}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Preview */}
                {selectedServiceOrders.length > 0 && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Resumo da Fatura ({selectedServiceOrders.length} OS selecionada{selectedServiceOrders.length > 1 ? 's' : ''})
                    </h4>
                    <div className="text-sm text-gray-700 space-y-1">
                      {editableServiceOrders
                        .filter(so => selectedServiceOrders.includes(so.id))
                        .map(so => (
                          <div key={so.id} className="flex justify-between">
                            <span>{generatePreviewDescription(so)}</span>
                            <span className="font-medium">{formatCurrency((so.adminValue || 0).toString())}</span>
                          </div>
                        ))
                      }
                      <div className="border-t pt-2 mt-2 flex justify-between font-semibold text-gray-900">
                        <span>Total:</span>
                        <span>
                          {formatCurrency(
                            editableServiceOrders
                              .filter(so => selectedServiceOrders.includes(so.id))
                              .reduce((sum, so) => sum + (so.adminValue || 0), 0)
                              .toString()
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Document Type Selection */}
                <div className="space-y-2">
                  <Label htmlFor="edit-document-type">Tipo de Documento</Label>
                  <Select value={documentType} onValueChange={setDocumentType}>
                    <SelectTrigger id="edit-document-type" data-testid="select-edit-document-type">
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FT">FT - Fatura</SelectItem>
                      <SelectItem value="FR">FR - Fatura-Recibo</SelectItem>
                      <SelectItem value="NC">NC - Nota de Crédito</SelectItem>
                      <SelectItem value="ND">ND - Nota de Débito</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Observations */}
                <div className="space-y-2">
                  <Label htmlFor="edit-observations">Observações (opcional)</Label>
                  <Textarea
                    id="edit-observations"
                    placeholder="Ex: Informações de pagamento, condições especiais, etc."
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                    rows={3}
                    data-testid="textarea-edit-observations"
                  />
                  <p className="text-xs text-gray-500">
                    Informações adicionais que aparecerão na fatura (ex: IBAN, prazo de pagamento)
                  </p>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <Button 
                    onClick={() => handleUpdateInvoice('draft')}
                    disabled={selectedServiceOrders.length === 0 || updateInvoiceMutation.isPending}
                    variant="outline"
                    className="flex-1"
                    data-testid="button-update-draft"
                  >
                    {updateInvoiceMutation.isPending ? 'Salvando...' : 'Salvar como Rascunho'}
                  </Button>
                  <Button 
                    onClick={() => handleUpdateInvoice('issued')}
                    disabled={selectedServiceOrders.length === 0 || updateInvoiceMutation.isPending}
                    className="flex-1"
                    data-testid="button-issue-invoice"
                  >
                    {updateInvoiceMutation.isPending ? 'Emitindo...' : 'Emitir Fatura'}
                  </Button>
                  <Button 
                    variant="ghost" 
                    onClick={() => {
                      setIsEditDialogOpen(false);
                      setEditingInvoice(null);
                      setSelectedServiceOrders([]);
                      setSelectedManager(null);
                      setObservations('');
                    }}
                    className="sm:flex-none"
                    data-testid="button-cancel-edit"
                  >
                    Cancelar
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* SAF-T Export Dialog */}
      <Dialog open={isExportSaftDialogOpen} onOpenChange={setIsExportSaftDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Exportar SAF-T</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Selecione os filtros para exportar as faturas no formato SAF-T (PT) para o portal e-fatura.
            </p>

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="saft-start-date">Data Inicial</Label>
                <Input
                  id="saft-start-date"
                  type="date"
                  value={saftStartDate}
                  onChange={(e) => setSaftStartDate(e.target.value)}
                  data-testid="input-saft-start-date"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="saft-end-date">Data Final</Label>
                <Input
                  id="saft-end-date"
                  type="date"
                  value={saftEndDate}
                  onChange={(e) => setSaftEndDate(e.target.value)}
                  data-testid="input-saft-end-date"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div className="space-y-2">
              <Label htmlFor="saft-status">Estado</Label>
              <select
                id="saft-status"
                value={saftStatus}
                onChange={(e) => setSaftStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                data-testid="select-saft-status"
              >
                <option value="issued">Apenas Emitidas</option>
                <option value="all">Todas</option>
                <option value="draft">Rascunhos</option>
                <option value="paid">Pagas</option>
                <option value="cancelled">Canceladas</option>
              </select>
            </div>

            {/* Manager Filter */}
            <div className="space-y-2">
              <Label htmlFor="saft-manager">Gestor/Cliente (opcional)</Label>
              <select
                id="saft-manager"
                value={saftManagerId}
                onChange={(e) => setSaftManagerId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                data-testid="select-saft-manager"
              >
                <option value="">Todos os gestores</option>
                {managers.map((manager) => (
                  <option key={manager.id} value={manager.id}>
                    {manager.fiscalName}
                  </option>
                ))}
              </select>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <Button 
                onClick={handleExportSaft}
                className="flex-1"
                data-testid="button-confirm-saft-export"
              >
                <FileDown className="w-4 h-4 mr-2" />
                Exportar
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsExportSaftDialogOpen(false);
                  setSaftStartDate('');
                  setSaftEndDate('');
                  setSaftStatus('issued');
                  setSaftManagerId('');
                }}
                data-testid="button-cancel-saft-export"
              >
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Credit/Debit Note Dialog */}
      <Dialog open={isCreateCreditDebitDialogOpen} onOpenChange={setIsCreateCreditDebitDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {documentType === 'NC' ? 'Nova Nota de Crédito (NC)' : 'Nova Nota de Débito (ND)'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                <strong>{documentType === 'NC' ? 'Nota de Crédito' : 'Nota de Débito'}:</strong> 
                {documentType === 'NC' 
                  ? ' Documento para anular ou devolver valores de uma fatura já emitida. Selecione a fatura original abaixo.'
                  : ' Documento para corrigir valores a menos em uma fatura já emitida. Selecione a fatura original abaixo.'
                }
              </p>
            </div>

            {/* Invoice Selection */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Selecione a Fatura Original</Label>
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {invoices
                  .filter(inv => inv.status === 'issued' || inv.status === 'paid')
                  .map((invoice) => (
                    <div
                      key={invoice.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-all ${
                        selectedInvoiceForCredit?.id === invoice.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                      onClick={() => setSelectedInvoiceForCredit(invoice)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-gray-500" />
                            <span className="font-semibold">{invoice.invoiceNumber}</span>
                            <Badge variant={invoice.status === 'paid' ? 'default' : 'secondary'}>
                              {invoice.status === 'paid' ? 'Paga' : 'Emitida'}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">
                            {invoice.managerFiscalName} • NIF: {invoice.managerNif}
                          </p>
                          <p className="text-sm text-gray-500 mt-1">
                            Data: {format(new Date(invoice.issueDate), 'dd/MM/yyyy', { locale: ptBR })} • 
                            Valor: €{invoice.total.toFixed(2)}
                          </p>
                        </div>
                        {selectedInvoiceForCredit?.id === invoice.id && (
                          <div className="ml-3">
                            <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
                              <FileCheck className="w-3 h-3 text-white" />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
              {invoices.filter(inv => inv.status === 'issued' || inv.status === 'paid').length === 0 && (
                <div className="text-center py-8">
                  <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600">
                    Não há faturas emitidas ou pagas disponíveis
                  </p>
                </div>
              )}
            </div>

            {/* Reason/Observation */}
            {selectedInvoiceForCredit && (
              <div className="space-y-2">
                <Label htmlFor="credit-debit-reason">
                  Motivo {documentType === 'NC' ? 'da Anulação/Devolução' : 'da Correção'} *
                </Label>
                <Textarea
                  id="credit-debit-reason"
                  placeholder={documentType === 'NC' 
                    ? "Ex: Devolução de mercadoria, Anulação parcial, etc."
                    : "Ex: Correção de valor, Acréscimo de serviço, etc."
                  }
                  value={creditDebitReason}
                  onChange={(e) => setCreditDebitReason(e.target.value)}
                  rows={3}
                  data-testid="textarea-credit-debit-reason"
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <Button 
                onClick={() => {
                  if (!selectedInvoiceForCredit) {
                    toast({
                      title: "Erro",
                      description: "Selecione uma fatura",
                      variant: "destructive",
                    });
                    return;
                  }
                  if (!creditDebitReason.trim()) {
                    toast({
                      title: "Erro",
                      description: "Informe o motivo",
                      variant: "destructive",
                    });
                    return;
                  }
                  // TODO: Implementar criação de NC/ND
                  toast({
                    title: "Em desenvolvimento",
                    description: "Funcionalidade em desenvolvimento",
                  });
                }}
                disabled={!selectedInvoiceForCredit || !creditDebitReason.trim()}
                className="flex-1"
                data-testid="button-create-credit-debit"
              >
                Criar {documentType}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsCreateCreditDebitDialogOpen(false);
                  setSelectedInvoiceForCredit(null);
                  setCreditDebitReason('');
                }}
                className="sm:flex-none"
                data-testid="button-cancel-credit-debit"
              >
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
