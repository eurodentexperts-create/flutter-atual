import React, { useState, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { format, parseISO, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { ptBR, de, es } from "date-fns/locale";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  FileText,
  Download,
  Filter,
  Search,
  Calendar,
  User,
  Car,
  Euro,
  Package,
  ChevronLeft,
  ChevronRight,
  Eye,
  Printer,
  Share2,
  Settings2,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  BarChart2
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

// Tipos
interface ReportFilters {
  dateFrom: string;
  dateTo: string;
  technicianIds: string[];
  clientIds: string[];
  serviceTypes: string[];
  statuses: string[];
  searchTerm: string;
  minValue?: number;
  maxValue?: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
}

interface ServiceOrder {
  id: number;
  clientId: number;
  clientName: string;
  technicianId: number;
  technicianName: string;
  vehicle: string;
  plate: string;
  chassis: string;
  serviceType: string;
  serviceValue: number;
  adminValue?: number;
  status: string;
  date: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

interface ReportSummary {
  totalOrders: number;
  totalRevenue: number;
  avgOrderValue: number;
  completionRate: number;
  avgCompletionTime: number;
  topServiceType: string;
  topTechnician: string;
  topClient: string;
}

const STATUS_ICONS = {
  pending: <Clock className="h-4 w-4 text-yellow-500" />,
  in_progress: <AlertCircle className="h-4 w-4 text-blue-500" />,
  completed: <CheckCircle className="h-4 w-4 text-green-500" />,
  cancelled: <XCircle className="h-4 w-4 text-red-500" />,
  paid: <CheckCircle className="h-4 w-4 text-emerald-500" />,
  invoiced: <FileText className="h-4 w-4 text-purple-500" />,
};

const SERVICE_TYPE_COLORS = {
  amassado: "bg-blue-100 text-blue-800",
  granizo: "bg-green-100 text-green-800",
  outros: "bg-purple-100 text-purple-800",
};

export default function DetailedReports() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, i18n } = useTranslation();
  const isAdmin = user?.role === "administrator";
  const isTechnician = user?.role === "technician";
  const isManager = user?.role === "manager";

  const currentLocale = 
    i18n.language === "de" ? de : 
    i18n.language === "es" ? es : 
    ptBR;

  // Estados
  const [activeTab, setActiveTab] = useState("services");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [selectedOrders, setSelectedOrders] = useState<number[]>([]);
  const [expandedRows, setExpandedRows] = useState<number[]>([]);
  const [showFilters, setShowFilters] = useState(true);

  // Filtros
  const [filters, setFilters] = useState<ReportFilters>({
    dateFrom: format(startOfMonth(new Date()), "yyyy-MM-dd"),
    dateTo: format(endOfMonth(new Date()), "yyyy-MM-dd"),
    technicianIds: [],
    clientIds: [],
    serviceTypes: [],
    statuses: [],
    searchTerm: "",
    sortBy: "date",
    sortOrder: "desc",
  });

  // Query para técnicos
  const { data: technicians = [] } = useQuery({
    queryKey: ["/api/users"],
    queryFn: async () => {
      const token = localStorage.getItem("authToken");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      
      const response = await fetch("/api/users", { headers });
      if (!response.ok) throw new Error("Failed to fetch users");
      const users = await response.json();
      return users.filter((u: any) => u.role === "technician");
    },
    staleTime: 60000,
    enabled: !!user && (isAdmin || isManager),
  });

  // Query para clientes
  const { data: clients = [] } = useQuery<any[]>({
    queryKey: ["/api/clients"],
    staleTime: 60000,
    enabled: !!user,
  });

  // Query para ordens de serviço
  const { data: ordersData, isLoading, refetch } = useQuery({
    queryKey: ["/api/reports/service-orders", filters],
    queryFn: async () => {
      const params = new URLSearchParams({
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      });

      if (filters.technicianIds.length > 0) {
        filters.technicianIds.forEach(id => params.append("technicianId", id));
      }
      if (filters.clientIds.length > 0) {
        filters.clientIds.forEach(id => params.append("clientId", id));
      }
      if (filters.serviceTypes.length > 0) {
        filters.serviceTypes.forEach(type => params.append("serviceType", type));
      }
      if (filters.statuses.length > 0) {
        filters.statuses.forEach(status => params.append("status", status));
      }
      if (filters.searchTerm) {
        params.append("search", filters.searchTerm);
      }
      if (filters.minValue !== undefined) {
        params.append("minValue", filters.minValue.toString());
      }
      if (filters.maxValue !== undefined) {
        params.append("maxValue", filters.maxValue.toString());
      }

      const token = localStorage.getItem("authToken");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
        "Pragma": "no-cache",
      };
      
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/reports/service-orders?${params}`, { 
        headers,
        cache: 'no-store'
      });
      if (!response.ok) throw new Error("Failed to fetch orders");
      return response.json();
    },
    staleTime: 60000,
    enabled: !!user,
  });

  // Query para resumo
  const { data: summary } = useQuery<ReportSummary>({
    queryKey: ["/api/reports/summary", filters.dateFrom, filters.dateTo],
    queryFn: async () => {
      const params = new URLSearchParams({
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
      });

      const token = localStorage.getItem("authToken");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/reports/summary?${params}`, { headers });
      if (!response.ok) throw new Error("Failed to fetch summary");
      return response.json();
    },
    staleTime: 60000,
    enabled: !!user,
  });

  // Filtrar e paginar dados localmente
  const filteredOrders = useMemo(() => {
    if (!ordersData) return [];

    let filtered = [...ordersData];

    // Aplicar busca textual
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter((order: ServiceOrder) =>
        order.clientName?.toLowerCase().includes(searchLower) ||
        order.technicianName?.toLowerCase().includes(searchLower) ||
        order.vehicle?.toLowerCase().includes(searchLower) ||
        order.plate?.toLowerCase().includes(searchLower) ||
        order.description?.toLowerCase().includes(searchLower)
      );
    }

    // Para técnicos, filtrar apenas suas ordens
    if (isTechnician) {
      filtered = filtered.filter((order: ServiceOrder) => order.technicianId === user?.id);
    }

    return filtered;
  }, [ordersData, filters.searchTerm, isTechnician, user]);

  // Paginação
  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredOrders.slice(startIndex, endIndex);
  }, [filteredOrders, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);

  // Funções de manipulação
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedOrders(paginatedOrders.map(order => order.id));
    } else {
      setSelectedOrders([]);
    }
  };

  const handleSelectOrder = (orderId: number, checked: boolean) => {
    if (checked) {
      setSelectedOrders([...selectedOrders, orderId]);
    } else {
      setSelectedOrders(selectedOrders.filter(id => id !== orderId));
    }
  };

  const toggleRowExpansion = (orderId: number) => {
    if (expandedRows.includes(orderId)) {
      setExpandedRows(expandedRows.filter(id => id !== orderId));
    } else {
      setExpandedRows([...expandedRows, orderId]);
    }
  };

  // Exportar relatório
  const handleExport = async (format: "csv" | "excel" | "pdf") => {
    try {
      const exportData = selectedOrders.length > 0
        ? filteredOrders.filter(order => selectedOrders.includes(order.id))
        : filteredOrders;

      if (exportData.length === 0) {
        toast({
          title: t("reports.export.error"),
          description: t("reports.export.noData", "Nenhum dado para exportar"),
          variant: "destructive",
        });
        return;
      }

      if (format === "csv") {
        const csvContent = convertToCSV(exportData);
        downloadFile(csvContent, `report_${Date.now()}.csv`, "text/csv");
        toast({
          title: t("reports.export.success"),
          description: t("reports.export.csvSuccess"),
        });
      } else if (format === "excel") {
        convertToExcel(exportData);
        toast({
          title: t("reports.export.success"),
          description: t("reports.export.excelSuccess", "Excel exportado com sucesso"),
        });
      } else if (format === "pdf") {
        convertToPDF(exportData);
        toast({
          title: t("reports.export.success"),
          description: t("reports.export.pdfSuccess", "PDF exportado com sucesso"),
        });
      }
    } catch (error) {
      // Error handling: report export failed
      toast({
        title: t("reports.export.error"),
        description: t("reports.export.errorDesc"),
        variant: "destructive",
      });
    }
  };

  // Função auxiliar para CSV
  const convertToCSV = (data: ServiceOrder[]) => {
    const headers = [
      t("common.id", "ID"),
      t("common.date", "Data"),
      t("common.client", "Cliente"),
      t("common.technician", "Técnico"),
      t("serviceOrders.vehicle", "Veículo"),
      t("serviceOrders.plate", "Placa"),
      t("common.chassis", "Chassi"),
      t("serviceOrders.serviceType", "Tipo de Serviço"),
      t("common.status", "Status"),
      t("common.value", "Valor"),
      t("common.description", "Descrição")
    ];

    const rows = data.map(order => [
      order.id,
      order.date ? format(parseISO(order.date), "dd/MM/yyyy", { locale: currentLocale }) : '-',
      order.clientName || "-",
      order.technicianName || "-",
      order.vehicle || "-",
      order.plate || "-",
      order.chassis || "-",
      t(`serviceTypes.${order.serviceType}`, order.serviceType),
      t(`serviceOrders.status.${order.status}`, order.status),
      (() => {
        const value = isAdmin ? (order.adminValue || order.serviceValue) : order.serviceValue;
        return value !== undefined ? `€${value.toFixed(2)}` : '-';
      })(),
      order.description || ""
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n");

    return csvContent;
  };

  // Função auxiliar para Excel
  const convertToExcel = (data: ServiceOrder[]) => {
    const headers = [
      t("common.id", "ID"),
      t("common.date", "Data"),
      t("common.client", "Cliente"),
      t("common.technician", "Técnico"),
      t("serviceOrders.vehicle", "Veículo"),
      t("serviceOrders.plate", "Placa"),
      t("common.chassis", "Chassi"),
      t("serviceOrders.serviceType", "Tipo de Serviço"),
      t("common.status", "Status"),
      t("common.value", "Valor"),
      t("common.description", "Descrição")
    ];

    const rows = data.map(order => {
      const value = isAdmin ? (order.adminValue || order.serviceValue) : order.serviceValue;
      return [
        order.id,
        order.date ? format(parseISO(order.date), "dd/MM/yyyy", { locale: currentLocale }) : '-',
        order.clientName || "-",
        order.technicianName || "-",
        order.vehicle || "-",
        order.plate || "-",
        order.chassis || "-",
        t(`serviceTypes.${order.serviceType}`, order.serviceType),
        t(`serviceOrders.status.${order.status}`, order.status),
        value !== undefined ? value : '-',
        order.description || ""
      ];
    });

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    
    // Ajustar largura das colunas
    const colWidths = [
      { wch: 8 },  // ID
      { wch: 12 }, // Data
      { wch: 20 }, // Cliente
      { wch: 20 }, // Técnico
      { wch: 15 }, // Veículo
      { wch: 12 }, // Placa
      { wch: 20 }, // Chassi
      { wch: 18 }, // Tipo de Serviço
      { wch: 15 }, // Status
      { wch: 12 }, // Valor
      { wch: 30 }  // Descrição
    ];
    worksheet['!cols'] = colWidths;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, t("reports.detailed.title", "Relatórios"));
    
    const filename = `${t("reports.detailed.title", "relatorios")}_${format(new Date(), "yyyy-MM-dd_HHmmss")}.xlsx`;
    XLSX.writeFile(workbook, filename);
  };

  // Função auxiliar para PDF
  const convertToPDF = (data: ServiceOrder[]) => {
    const doc = new jsPDF();
    
    // Cabeçalho elegante com gradiente
    doc.setFillColor(25, 35, 55); // Azul escuro elegante
    doc.rect(0, 0, 210, 40, 'F');
    
    // Linha decorativa dourada
    doc.setFillColor(255, 193, 7); // Dourado
    doc.rect(0, 38, 210, 2, 'F');
    
    // Nome da empresa
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('EURO DENT EXPERTS', 10, 18);
    
    // Subtítulo
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(200, 210, 230);
    doc.text('Kfz-Service-Verwaltung', 10, 25);
    
    // Título do relatório
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text(t("reports.detailed.title", "Relatórios Detalhados"), 10, 34);
    
    // Informações do relatório em card
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(1, 48, 208, 16, 5, 5, 'F');
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(55, 65, 85);
    doc.text(`${t("common.date", "Data")}:`, 6, 56);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(75, 85, 105);
    doc.text(format(new Date(), "dd/MM/yyyy HH:mm", { locale: currentLocale }), 23, 56);
    
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(55, 65, 85);
    doc.text(`${t("common.items", "Items")}:`, 155, 56);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(75, 85, 105);
    doc.text(data.length.toString(), 175, 56);
    
    // Headers da tabela (sem Status)
    const headers = [
      "ID",
      t("common.date", "Data"),
      t("common.client", "Cliente"),
      t("common.technician", "Técnico"),
      t("serviceOrders.vehicle", "Veículo"),
      t("serviceOrders.plate", "Placa"),
      "Chassi",
      t("serviceOrders.serviceType", "Serviço"),
      t("common.value", "Valor")
    ];

    // Dados da tabela (sem Status)
    const rows = data.map(order => [
      order.id.toString(),
      order.date ? format(parseISO(order.date), "dd/MM/yyyy", { locale: currentLocale }) : '-',
      order.clientName || "-",
      order.technicianName || "-",
      order.vehicle || "-",
      order.plate || "-",
      order.chassis || "-",
      t(`serviceTypes.${order.serviceType}`, order.serviceType),
      (() => {
        const value = isAdmin ? (order.adminValue || order.serviceValue) : order.serviceValue;
        return value !== undefined ? `€${value.toFixed(2)}` : '-';
      })()
    ]);

    // Gerar tabela com design moderno usando largura total da página
    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 72,
      tableWidth: 'auto',
      styles: { 
        fontSize: 9,
        cellPadding: { top: 4, right: 2, bottom: 4, left: 2 },
        lineWidth: 0,
        textColor: [55, 65, 81],
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [59, 130, 246],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        halign: 'center',
        cellPadding: { top: 6, right: 2, bottom: 6, left: 2 },
        minCellHeight: 12,
        fontSize: 10,
        valign: 'middle',
      },
      alternateRowStyles: {
        fillColor: [240, 245, 250]
      },
      bodyStyles: {
        minCellHeight: 11,
      },
      columnStyles: {
        0: { halign: 'center', fontStyle: 'bold', textColor: [37, 99, 235], fontSize: 9 },  // ID
        1: { halign: 'center', fontSize: 9 },  // Data
        2: { fontSize: 9 },  // Cliente
        3: { fontSize: 9 },  // Técnico
        4: { fontSize: 9 },  // Veículo
        5: { halign: 'center', fontSize: 9 },  // Placa
        6: { halign: 'center', fontSize: 8 },  // Chassi
        7: { fontSize: 9 },  // Tipo de Serviço
        8: { cellWidth: 24, halign: 'right', fontStyle: 'bold', textColor: [16, 185, 129], fontSize: 10 }  // Valor (largura fixa)
      },
      margin: { left: 2, right: 2 },
    });

    // Total em card elegante
    const total = data.reduce((sum, order) => {
      const value = isAdmin ? (order.adminValue || order.serviceValue) : order.serviceValue;
      return sum + (value !== undefined ? value : 0);
    }, 0);
    
    const finalY = (doc as any).lastAutoTable.finalY || 72;
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Verificar se há espaço suficiente para o card do total (14mm de altura + 8mm de margem + 20mm de rodapé)
    if (finalY + 8 + 14 + 20 > pageHeight) {
      doc.addPage();
      const newY = 20;
      
      // Card do total na nova página
      doc.setFillColor(37, 99, 235);
      doc.roundedRect(1, newY, 208, 14, 5, 5, 'F');
      
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text(`${t("common.total", "Total")}: €${total.toFixed(2)}`, 6, newY + 9);
    } else {
      // Card do total na mesma página
      doc.setFillColor(37, 99, 235);
      doc.roundedRect(1, finalY + 8, 208, 14, 5, 5, 'F');
      
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text(`${t("common.total", "Total")}: €${total.toFixed(2)}`, 6, finalY + 17);
    }
    
    // Rodapé em todas as páginas
    const totalPages = (doc as any).internal.pages.length - 1;
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.setFont('helvetica', 'normal');
      doc.text('Euro Dent Experts | eurodentexperts.com', 105, pageHeight - 10, { align: 'center' });
      doc.text(`${t("common.page", "Página")} ${i} ${t("common.of", "de")} ${totalPages}`, 105, pageHeight - 5, { align: 'center' });
    }

    // Salvar
    const filename = `${t("reports.detailed.title", "relatorios")}_${format(new Date(), "yyyy-MM-dd_HHmmss")}.pdf`;
    doc.save(filename);
  };

  // Função auxiliar para download
  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  // Resetar filtros
  const handleResetFilters = () => {
    setFilters({
      dateFrom: format(startOfMonth(new Date()), "yyyy-MM-dd"),
      dateTo: format(endOfMonth(new Date()), "yyyy-MM-dd"),
      technicianIds: [],
      clientIds: [],
      serviceTypes: [],
      statuses: [],
      searchTerm: "",
      sortBy: "date",
      sortOrder: "desc",
    });
    setCurrentPage(1);
  };

  return (
    <div className="p-4 lg:p-6 space-y-6 pb-24 lg:pb-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground flex items-center gap-2">
            <FileText className="h-7 w-7 text-blue-600" />
            {t("reports.detailed.title", "Relatórios Detalhados")}
          </h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">
            {t("reports.detailed.subtitle", "Análise completa e exportação de dados")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className="gap-2"
          >
            <Filter className="h-4 w-4" />
            {showFilters ? t("common.hideFilters") : t("common.showFilters")}
          </Button>
          
          {selectedOrders.length > 0 && (
            <Badge variant="secondary" className="px-3 py-1">
              {selectedOrders.length} {t("common.selected")}
            </Badge>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <Package className="h-5 w-5 text-blue-500" />
                <TrendingUp className="h-4 w-4 text-green-500" />
              </div>
              <p className="text-2xl font-bold">{summary.totalOrders}</p>
              <p className="text-sm text-muted-foreground">{t("reports.summary.totalOrders")}</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <Euro className="h-5 w-5 text-green-500" />
                <TrendingUp className="h-4 w-4 text-green-500" />
              </div>
              <p className="text-2xl font-bold">
                {summary.totalRevenue !== undefined ? `€${summary.totalRevenue.toFixed(2)}` : '€0.00'}
              </p>
              <p className="text-sm text-muted-foreground">{t("reports.summary.totalRevenue")}</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <BarChart2 className="h-5 w-5 text-purple-500" />
                <Badge variant="outline">
                  {summary.avgOrderValue !== undefined ? `€${summary.avgOrderValue.toFixed(2)}` : '-'}
                </Badge>
              </div>
              <p className="text-2xl font-bold">{summary.completionRate}%</p>
              <p className="text-sm text-muted-foreground">{t("reports.summary.completionRate")}</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <Clock className="h-5 w-5 text-orange-500" />
                <Badge variant="outline">{summary.avgCompletionTime}d</Badge>
              </div>
              <p className="text-lg font-bold">{summary.topServiceType}</p>
              <p className="text-sm text-muted-foreground">{t("reports.summary.topService")}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters Panel */}
      <Collapsible open={showFilters} onOpenChange={setShowFilters}>
        <CollapsibleContent>
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">{t("reports.filters.title")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Date Range */}
                <div className="space-y-2 md:col-span-2 lg:col-span-1">
                  <Label>{t("reports.filters.dateRange")}</Label>
                  <div className="flex gap-2">
                    <Input
                      type="date"
                      value={filters.dateFrom}
                      onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                    />
                    <Input
                      type="date"
                      value={filters.dateTo}
                      onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                    />
                  </div>
                </div>

                {/* Technicians */}
                {(isAdmin || isManager) && (
                  <div className="space-y-2">
                    <Label>{t("reports.filters.technicians")}</Label>
                    <MultiSelect
                      options={technicians.map((tech: any) => ({
                        label: tech.name,
                        value: tech.id.toString(),
                      }))}
                      selected={filters.technicianIds}
                      onChange={(selected) => setFilters({ ...filters, technicianIds: selected })}
                      placeholder={t("reports.filters.selectTechnicians")}
                    />
                  </div>
                )}

                {/* Clients */}
                <div className="space-y-2">
                  <Label>{t("reports.filters.clients")}</Label>
                  <MultiSelect
                    options={clients.map((client: any) => ({
                      label: client.name,
                      value: client.id.toString(),
                    }))}
                    selected={filters.clientIds}
                    onChange={(selected) => setFilters({ ...filters, clientIds: selected })}
                    placeholder={t("reports.filters.selectClients")}
                  />
                </div>

                {/* Service Types */}
                <div className="space-y-2">
                  <Label>{t("reports.filters.serviceTypes")}</Label>
                  <MultiSelect
                    options={[
                      { label: t("serviceTypes.amassado"), value: "amassado" },
                      { label: t("serviceTypes.granizo"), value: "granizo" },
                      { label: t("serviceTypes.outros"), value: "outros" },
                    ]}
                    selected={filters.serviceTypes}
                    onChange={(selected) => setFilters({ ...filters, serviceTypes: selected })}
                    placeholder={t("reports.filters.selectTypes")}
                  />
                </div>

                {/* Status */}
                <div className="space-y-2">
                  <Label>{t("reports.filters.status")}</Label>
                  <MultiSelect
                    options={[
                      { label: t("status.pending"), value: "pending" },
                      { label: t("status.in_progress"), value: "in_progress" },
                      { label: t("status.completed"), value: "completed" },
                      { label: t("status.cancelled"), value: "cancelled" },
                      { label: t("status.paid"), value: "paid" },
                      { label: t("status.invoiced"), value: "invoiced" },
                    ]}
                    selected={filters.statuses}
                    onChange={(selected) => setFilters({ ...filters, statuses: selected })}
                    placeholder={t("reports.filters.selectStatus")}
                  />
                </div>

                {/* Value Range */}
                <div className="space-y-2 md:col-span-2 lg:col-span-1">
                  <Label>{t("reports.filters.valueRange")}</Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      placeholder={t("reports.filters.min")}
                      value={filters.minValue || ""}
                      onChange={(e) => setFilters({ ...filters, minValue: e.target.value ? Number(e.target.value) : undefined })}
                    />
                    <Input
                      type="number"
                      placeholder={t("reports.filters.max")}
                      value={filters.maxValue || ""}
                      onChange={(e) => setFilters({ ...filters, maxValue: e.target.value ? Number(e.target.value) : undefined })}
                    />
                  </div>
                </div>

                {/* Search */}
                <div className="space-y-2">
                  <Label>{t("reports.filters.search")}</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder={t("reports.filters.searchPlaceholder")}
                      value={filters.searchTerm}
                      onChange={(e) => setFilters({ ...filters, searchTerm: e.target.value })}
                      className="pl-10"
                    />
                  </div>
                </div>

                {/* Sort */}
                <div className="space-y-2">
                  <Label>{t("reports.filters.sortBy")}</Label>
                  <div className="flex gap-2">
                    <Select
                      value={filters.sortBy}
                      onValueChange={(value) => setFilters({ ...filters, sortBy: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="date">{t("reports.filters.date")}</SelectItem>
                        <SelectItem value="value">{t("reports.filters.value")}</SelectItem>
                        <SelectItem value="client">{t("reports.filters.client")}</SelectItem>
                        <SelectItem value="technician">{t("reports.filters.technician")}</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setFilters({ ...filters, sortOrder: filters.sortOrder === "asc" ? "desc" : "asc" })}
                    >
                      {filters.sortOrder === "asc" ? "↑" : "↓"}
                    </Button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={handleResetFilters}>
                  {t("common.reset")}
                </Button>
                <Button onClick={() => refetch()}>
                  {t("common.apply")}
                </Button>
              </div>
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>

      {/* Active Filters Info */}
      <Card className="border-0 shadow-sm bg-blue-50 dark:bg-blue-950">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="text-sm">
              {filteredOrders.length} {t("common.items")}
            </Badge>
            
            {filters.statuses.length === 0 ? (
              <Badge variant="outline" className="text-sm bg-green-100 text-green-800 border-green-300">
                📋 {t("reports.filters.allStatuses", "Todos os Status")}
              </Badge>
            ) : (
              <Badge variant="outline" className="text-sm">
                {t("reports.filters.status")}: {filters.statuses.length}
              </Badge>
            )}
            
            {filters.technicianIds.length > 0 && (
              <Badge variant="outline" className="text-sm">
                {t("reports.filters.technicians")}: {filters.technicianIds.length}
              </Badge>
            )}
            
            {filters.clientIds.length > 0 && (
              <Badge variant="outline" className="text-sm">
                {t("reports.filters.clients")}: {filters.clientIds.length}
              </Badge>
            )}
            
            {filters.serviceTypes.length > 0 && (
              <Badge variant="outline" className="text-sm">
                {t("reports.filters.serviceTypes")}: {filters.serviceTypes.length}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Export Actions */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Checkbox
                checked={selectedOrders.length === paginatedOrders.length && paginatedOrders.length > 0}
                onCheckedChange={handleSelectAll}
              />
              <span className="text-sm text-muted-foreground">
                {t("common.selectAll")} ({filteredOrders.length} {t("common.items")})
              </span>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExport("csv")}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExport("excel")}
                className="gap-2"
              >
                <FileText className="h-4 w-4" />
                Excel
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExport("pdf")}
                className="gap-2"
              >
                <Printer className="h-4 w-4" />
                PDF
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center h-96">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-96 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium text-muted-foreground">
                {t("reports.noData")}
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                {t("reports.noDataDesc")}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile View - Cards */}
              <div className="lg:hidden">
                <ScrollArea className="h-[600px]">
                  <div className="p-4 space-y-3">
                    {paginatedOrders.map((order) => (
                      <div
                        key={order.id}
                        className="border rounded-lg p-4 space-y-3 bg-card hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Checkbox
                              checked={selectedOrders.includes(order.id)}
                              onCheckedChange={(checked) => handleSelectOrder(order.id, !!checked)}
                              data-testid={`checkbox-order-${order.id}`}
                            />
                            <div className="flex-1">
                              <p className="font-semibold text-sm">
                                {order.date ? format(parseISO(order.date), "dd/MM/yyyy", { locale: currentLocale }) : '-'}
                              </p>
                              <p className="text-xs text-muted-foreground">#{order.id}</p>
                            </div>
                          </div>
                          <Badge className={SERVICE_TYPE_COLORS[order.serviceType as keyof typeof SERVICE_TYPE_COLORS] || "bg-gray-100"}>
                            {t(`serviceTypes.${order.serviceType}`)}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <p className="text-xs text-muted-foreground">{t("reports.table.client")}</p>
                            <p className="font-medium truncate">{order.clientName}</p>
                          </div>
                          {(isAdmin || isManager) && (
                            <div>
                              <p className="text-xs text-muted-foreground">{t("reports.table.technician")}</p>
                              <p className="font-medium truncate">{order.technicianName}</p>
                            </div>
                          )}
                          <div>
                            <p className="text-xs text-muted-foreground">{t("reports.table.vehicle")}</p>
                            <p className="font-medium truncate">{order.vehicle}</p>
                            <p className="text-xs text-muted-foreground">{order.plate}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">{t("reports.table.status")}</p>
                            <div className="flex items-center gap-1">
                              {STATUS_ICONS[order.status as keyof typeof STATUS_ICONS]}
                              <span className="text-xs">{t(`status.${order.status}`)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t">
                          <p className="text-lg font-bold text-green-600">
                            {(() => {
                              const value = isAdmin ? (order.adminValue || order.serviceValue) : order.serviceValue;
                              return value !== undefined ? `€${value.toFixed(2)}` : '-';
                            })()}
                          </p>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleRowExpansion(order.id)}
                            data-testid={`button-expand-${order.id}`}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            {expandedRows.includes(order.id) ? t("common.hide") : t("common.details")}
                          </Button>
                        </div>

                        {expandedRows.includes(order.id) && (
                          <div className="pt-3 border-t space-y-2">
                            <div className="grid grid-cols-2 gap-3 text-xs">
                              <div>
                                <p className="text-muted-foreground">{t("reports.details.created")}</p>
                                <p className="font-medium">
                                  {order.createdAt ? format(parseISO(order.createdAt), "dd/MM/yyyy HH:mm") : '-'}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">{t("reports.details.updated")}</p>
                                <p className="font-medium">
                                  {order.updatedAt ? format(parseISO(order.updatedAt), "dd/MM/yyyy HH:mm") : '-'}
                                </p>
                              </div>
                            </div>
                            {isAdmin && order.adminValue && order.serviceValue !== order.adminValue && (
                              <div>
                                <p className="text-xs text-muted-foreground">{t("reports.details.technicianValue")}</p>
                                <p className="text-sm font-medium">
                                  {order.serviceValue !== undefined ? `€${order.serviceValue.toFixed(2)}` : '-'}
                                </p>
                              </div>
                            )}
                            {order.description && (
                              <div>
                                <p className="text-xs text-muted-foreground">{t("reports.details.description")}</p>
                                <p className="text-sm">{order.description}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {/* Desktop View - Table */}
              <div className="hidden lg:block">
                <ScrollArea className="h-[600px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={selectedOrders.length === paginatedOrders.length && paginatedOrders.length > 0}
                            onCheckedChange={handleSelectAll}
                          />
                        </TableHead>
                        <TableHead>{t("reports.table.date")}</TableHead>
                        <TableHead>{t("reports.table.client")}</TableHead>
                        {(isAdmin || isManager) && (
                          <TableHead>{t("reports.table.technician")}</TableHead>
                        )}
                        <TableHead>{t("reports.table.vehicle")}</TableHead>
                        <TableHead>{t("reports.table.service")}</TableHead>
                        <TableHead>{t("reports.table.status")}</TableHead>
                        <TableHead className="text-right">{t("reports.table.value")}</TableHead>
                        <TableHead className="w-12"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedOrders.map((order) => [
                        <TableRow key={order.id} className="hover:bg-muted/50">
                          <TableCell>
                            <Checkbox
                              checked={selectedOrders.includes(order.id)}
                              onCheckedChange={(checked) => handleSelectOrder(order.id, !!checked)}
                            />
                          </TableCell>
                          <TableCell>
                            {order.date ? format(parseISO(order.date), "dd/MM/yyyy", { locale: currentLocale }) : '-'}
                          </TableCell>
                          <TableCell className="font-medium">{order.clientName}</TableCell>
                          {(isAdmin || isManager) && (
                            <TableCell>{order.technicianName}</TableCell>
                          )}
                          <TableCell>
                            <div>
                              <p className="font-medium">{order.vehicle}</p>
                              <p className="text-sm text-muted-foreground">{order.plate}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={SERVICE_TYPE_COLORS[order.serviceType as keyof typeof SERVICE_TYPE_COLORS] || "bg-gray-100"}>
                              {t(`serviceTypes.${order.serviceType}`)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              {STATUS_ICONS[order.status as keyof typeof STATUS_ICONS]}
                              <span className="text-sm">{t(`status.${order.status}`)}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-bold">
                            {(() => {
                              const value = isAdmin ? (order.adminValue || order.serviceValue) : order.serviceValue;
                              return value !== undefined ? `€${value.toFixed(2)}` : '-';
                            })()}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => toggleRowExpansion(order.id)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>,
                        expandedRows.includes(order.id) && (
                          <TableRow key={`${order.id}-expanded`}>
                            <TableCell colSpan={9} className="bg-muted/30">
                              <div className="p-4 space-y-2">
                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                  <div>
                                    <p className="text-sm font-medium text-muted-foreground">
                                      {t("reports.details.id")}
                                    </p>
                                    <p className="font-medium">#{order.id}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm font-medium text-muted-foreground">
                                      {t("reports.details.created")}
                                    </p>
                                    <p className="font-medium">
                                      {order.createdAt ? format(parseISO(order.createdAt), "dd/MM/yyyy HH:mm") : '-'}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-sm font-medium text-muted-foreground">
                                      {t("reports.details.updated")}
                                    </p>
                                    <p className="font-medium">
                                      {order.updatedAt ? format(parseISO(order.updatedAt), "dd/MM/yyyy HH:mm") : '-'}
                                    </p>
                                  </div>
                                  {isAdmin && order.adminValue && (
                                    <div>
                                      <p className="text-sm font-medium text-muted-foreground">
                                        {t("reports.details.technicianValue")}
                                      </p>
                                      <p className="font-medium">
                                        {order.serviceValue !== undefined ? `€${order.serviceValue.toFixed(2)}` : '-'}
                                      </p>
                                    </div>
                                  )}
                                </div>
                                {order.description && (
                                  <div>
                                    <p className="text-sm font-medium text-muted-foreground mb-1">
                                      {t("reports.details.description")}
                                    </p>
                                    <p className="text-sm">{order.description}</p>
                                  </div>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      ])}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between p-4 border-t">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {t("common.showing")} {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, filteredOrders.length)} {t("common.of")} {filteredOrders.length}
                  </span>
                  <Select
                    value={itemsPerPage.toString()}
                    onValueChange={(value) => {
                      setItemsPerPage(Number(value));
                      setCurrentPage(1);
                    }}
                  >
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                  >
                    ⟨⟨
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCurrentPage(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm">
                    {currentPage} / {totalPages || 1}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCurrentPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                  >
                    ⟩⟩
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}