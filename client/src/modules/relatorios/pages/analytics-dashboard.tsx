import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MultiSelect } from "@/components/ui/multi-select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "react-i18next";
import { format, subDays, startOfMonth, endOfMonth, parseISO, startOfWeek, endOfWeek } from "date-fns";
import { ptBR, de } from "date-fns/locale";
import {
  TrendingUp,
  TrendingDown,
  Users,
  Car,
  Euro,
  BarChart3,
  Activity,
  Calendar,
  Clock,
  Award,
  Target,
  Zap,
  ChevronUp,
  ChevronDown,
  RefreshCw,
  Download,
  Filter,
  FileDown,
  FileSpreadsheet
} from "lucide-react";
import { exportToPDF, exportToExcel } from "@/lib/report-export";
import { useToast } from "@/hooks/use-toast";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Area,
  AreaChart,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from "recharts";

// Cores para gráficos
const CHART_COLORS = {
  primary: "#3B82F6",
  success: "#10B981",
  warning: "#F59E0B",
  danger: "#EF4444",
  purple: "#8B5CF6",
  pink: "#EC4899",
  indigo: "#6366F1",
  teal: "#14B8A6",
};

const GRADIENT_COLORS = [
  { start: "#3B82F6", end: "#1E40AF" },
  { start: "#10B981", end: "#047857" },
  { start: "#F59E0B", end: "#D97706" },
  { start: "#8B5CF6", end: "#6D28D9" },
];

interface KPIMetric {
  label: string;
  value: number | string;
  change: number;
  trend: "up" | "down" | "neutral";
  icon: React.ReactNode;
  color: string;
}

interface ServiceOrderSummary {
  total: number;
  completed: number;
  pending: number;
  cancelled: number;
  revenue: number;
  avgServiceTime: number;
  topServiceType: string;
  clientSatisfaction: number;
}

export default function AnalyticsDashboard() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const isAdmin = user?.role === "administrator";
  const isTechnician = user?.role === "technician";
  const isManager = user?.role === "manager";

  const currentLocale = i18n.language === "de" ? de : ptBR;

  // Estados para período selecionado
  const [selectedPeriod, setSelectedPeriod] = useState("month");
  const [refreshing, setRefreshing] = useState(false);
  
  // Estados para filtros
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilters, setStatusFilters] = useState<string[]>([]);
  const [customDateFrom, setCustomDateFrom] = useState("");
  const [customDateTo, setCustomDateTo] = useState("");

  // Calcular datas baseadas no período
  const getDateRange = () => {
    // Se há datas personalizadas, usa elas
    if (customDateFrom && customDateTo) {
      return {
        dateFrom: customDateFrom,
        dateTo: customDateTo,
      };
    }

    const today = new Date();
    let dateFrom, dateTo;

    switch (selectedPeriod) {
      case "week":
        dateFrom = startOfWeek(today, { locale: currentLocale });
        dateTo = endOfWeek(today, { locale: currentLocale });
        break;
      case "month":
        dateFrom = startOfMonth(today);
        dateTo = endOfMonth(today);
        break;
      case "quarter":
        dateFrom = startOfMonth(subDays(today, 90));
        dateTo = today;
        break;
      case "year":
        dateFrom = new Date(today.getFullYear(), 0, 1);
        dateTo = new Date(today.getFullYear(), 11, 31);
        break;
      default:
        dateFrom = startOfMonth(today);
        dateTo = endOfMonth(today);
    }

    return {
      dateFrom: format(dateFrom, "yyyy-MM-dd"),
      dateTo: format(dateTo, "yyyy-MM-dd"),
    };
  };

  const { dateFrom, dateTo } = getDateRange();

  // Query para dados do dashboard
  const { data: dashboardData, isLoading, refetch } = useQuery({
    queryKey: ["/api/reports/dashboard", dateFrom, dateTo, statusFilters],
    queryFn: async () => {
      const params = new URLSearchParams({
        dateFrom,
        dateTo,
      });
      
      // Adicionar filtros de status
      if (statusFilters.length > 0) {
        statusFilters.forEach(status => params.append("status", status));
      }

      const token = localStorage.getItem("authToken");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/reports/dashboard?${params}`, { headers });
      if (!response.ok) throw new Error("Failed to fetch dashboard data");
      return response.json();
    },
    staleTime: 60000, // Cache por 60 segundos
    enabled: !!user,
  });

  // Query para performance dos técnicos
  const { data: technicianPerformance } = useQuery({
    queryKey: ["/api/reports/technicians-performance", dateFrom, dateTo, statusFilters],
    queryFn: async () => {
      const params = new URLSearchParams({
        dateFrom,
        dateTo,
      });
      
      // Adicionar filtros de status
      if (statusFilters.length > 0) {
        statusFilters.forEach(status => params.append("status", status));
      }

      const token = localStorage.getItem("authToken");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/reports/technicians-performance?${params}`, { headers });
      if (!response.ok) throw new Error("Failed to fetch technician performance");
      return response.json();
    },
    staleTime: 60000,
    enabled: !!user && (isAdmin || isManager),
  });

  // Query para análise de tendências
  const { data: trendsData } = useQuery({
    queryKey: ["/api/reports/trends", dateFrom, dateTo, statusFilters],
    queryFn: async () => {
      const params = new URLSearchParams({
        dateFrom,
        dateTo,
      });
      
      // Adicionar filtros de status
      if (statusFilters.length > 0) {
        statusFilters.forEach(status => params.append("status", status));
      }

      const token = localStorage.getItem("authToken");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/reports/trends?${params}`, { headers });
      if (!response.ok) throw new Error("Failed to fetch trends");
      return response.json();
    },
    staleTime: 60000,
    enabled: !!user,
  });

  // Calcular KPIs
  const kpis = useMemo<KPIMetric[]>(() => {
    if (!dashboardData) return [];

    const lastPeriodRevenue = dashboardData.lastPeriodRevenue || 0;
    const currentRevenue = dashboardData.totalRevenue || 0;
    const revenueChange = lastPeriodRevenue > 0 
      ? Number((((currentRevenue - lastPeriodRevenue) / lastPeriodRevenue) * 100).toFixed(2))
      : 0;

    const lastPeriodOrders = dashboardData.lastPeriodOrders || 0;
    const currentOrders = dashboardData.totalOrders || 0;
    const ordersChange = lastPeriodOrders > 0
      ? Number((((currentOrders - lastPeriodOrders) / lastPeriodOrders) * 100).toFixed(2))
      : 0;

    return [
      {
        label: t("analytics.kpis.totalRevenue"),
        value: `€${currentRevenue.toFixed(2)}`,
        change: revenueChange,
        trend: revenueChange > 0 ? "up" : revenueChange < 0 ? "down" : "neutral",
        icon: <Euro className="h-5 w-5" />,
        color: "blue",
      },
      {
        label: t("analytics.kpis.totalOrders"),
        value: currentOrders,
        change: ordersChange,
        trend: ordersChange > 0 ? "up" : ordersChange < 0 ? "down" : "neutral",
        icon: <Car className="h-5 w-5" />,
        color: "green",
      },
      {
        label: t("analytics.kpis.avgOrderValue"),
        value: currentOrders > 0 ? `€${(currentRevenue / currentOrders).toFixed(2)}` : "€0",
        change: Number((dashboardData.avgOrderValueChange || 0).toFixed(2)),
        trend: dashboardData.avgOrderValueChange > 0 ? "up" : "down",
        icon: <Target className="h-5 w-5" />,
        color: "purple",
      },
      {
        label: t("analytics.kpis.completionRate"),
        value: `${(dashboardData.completionRate || 0).toFixed(2)}%`,
        change: Number((dashboardData.completionRateChange || 0).toFixed(2)),
        trend: dashboardData.completionRateChange > 0 ? "up" : "down",
        icon: <Award className="h-5 w-5" />,
        color: "yellow",
      },
    ];
  }, [dashboardData, t]);

  // Função para refresh manual
  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setTimeout(() => setRefreshing(false), 1000);
  };

  // Função para exportar para PDF
  const handleExportPDF = async () => {
    // Verificar se há dados disponíveis
    if (!dashboardData) {
      toast({
        title: t("common.error"),
        description: t("reports.export.noData", "Nenhum dado disponível para exportar"),
        variant: "destructive",
      });
      return;
    }

    try {
      // Mostrar toast de progresso
      toast({
        title: t("common.processing", "Processando..."),
        description: t("reports.export.preparing", "Preparando exportação..."),
      });

      // Preparar dados no formato esperado pela função exportAnalyticsToPDF
      const exportData = {
        summary: {
          totalOrders: dashboardData.totalOrders || 0,
          totalRevenue: dashboardData.totalRevenue || 0,
          avgOrderValue: dashboardData.avgOrderValue || 0,
          completionRate: dashboardData.completionRate || 0
        },
        orders: [] // Analytics dashboard não exibe ordens individuais
      };

      // IDs dos elementos a serem capturados
      const elementsToCapture = [
        'analytics-kpis',
        'analytics-area-chart',
        'analytics-radar-chart',
        'analytics-top-technicians',
        'analytics-top-clients',
        'analytics-popular-services',
        'analytics-quick-stats'
      ];

      // Aguardar um momento para garantir que os gráficos estejam completamente renderizados
      console.log('[Analytics Export] Aguardando renderização dos elementos...');
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Verificar se os elementos existem e estão visíveis
      let visibleElements = 0;
      for (const id of elementsToCapture) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().width > 0) {
          visibleElements++;
        }
      }
      console.log(`[Analytics Export] Elementos visíveis: ${visibleElements}/${elementsToCapture.length}`);

      // Chamar função de exportação (aguardar conclusão)
      await exportToPDF({
        title: t("analytics.title", "Analytics Dashboard"),
        data: exportData as any,
        type: 'analytics',
        t,
        filters: {
          dateFrom,
          dateTo
        },
        captureElements: elementsToCapture
      });

      toast({
        title: t("common.success"),
        description: t("reports.exportSuccess", "Relatório exportado com sucesso"),
      });
    } catch (error) {
      console.error("Error exporting PDF:", error);
      toast({
        title: t("common.error"),
        description: t("reports.exportError", "Erro ao exportar relatório"),
        variant: "destructive",
      });
    }
  };

  // Preparar dados para gráfico de área
  const areaChartData = useMemo(() => {
    if (!trendsData?.dailyRevenue) return [];
    
    return trendsData.dailyRevenue.map((item: any) => ({
      date: format(parseISO(item.date), "dd/MM", { locale: currentLocale }),
      revenue: item.revenue,
      orders: item.orders,
      avgValue: item.orders > 0 ? item.revenue / item.orders : 0,
    }));
  }, [trendsData, currentLocale]);

  // Preparar dados para gráfico de radar (performance)
  const radarData = useMemo(() => {
    if (!technicianPerformance?.metrics) return [];
    
    return technicianPerformance.metrics.map((metric: any) => ({
      metric: t(`analytics.radarMetrics.${metric.name}`, metric.name),
      value: metric.value,
      fullMark: 100,
    }));
  }, [technicianPerformance, t]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 space-y-6 pb-24 lg:pb-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-blue-600" />
            {t("analytics.title", "Analytics Dashboard")}
          </h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">
            {t("analytics.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Seletor de período */}
          <div className="flex gap-1 bg-muted rounded-lg p-1">
            {["week", "month", "quarter", "year"].map((period) => (
              <Button
                key={period}
                variant={selectedPeriod === period ? "default" : "ghost"}
                size="sm"
                onClick={() => setSelectedPeriod(period)}
                className="px-3"
              >
                {t(`analytics.periods.${period}`, period)}
              </Button>
            ))}
          </div>

          {/* Botão de refresh */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            {t("common.refresh", "Atualizar")}
          </Button>

          {/* Botão de export */}
          <Button variant="outline" size="sm" onClick={handleExportPDF} className="gap-2">
            <Download className="h-4 w-4" />
            {t("common.export", "Exportar")}
          </Button>
          
          {/* Botão de filtros */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className="gap-2"
          >
            <Filter className="h-4 w-4" />
            {showFilters ? t("common.hideFilters") : t("common.showFilters")}
          </Button>
        </div>
      </div>

      {/* Filters Panel */}
      <Collapsible open={showFilters} onOpenChange={setShowFilters}>
        <CollapsibleContent>
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{t("reports.filters.title")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Date Range */}
                <div className="space-y-2">
                  <Label>{t("reports.filters.dateRange")}</Label>
                  <div className="flex gap-2">
                    <Input
                      type="date"
                      value={customDateFrom}
                      onChange={(e) => setCustomDateFrom(e.target.value)}
                      placeholder={t("reports.filters.dateFrom")}
                    />
                    <Input
                      type="date"
                      value={customDateTo}
                      onChange={(e) => setCustomDateTo(e.target.value)}
                      placeholder={t("reports.filters.dateTo")}
                    />
                  </div>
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
                    selected={statusFilters}
                    onChange={(selected) => setStatusFilters(selected)}
                    placeholder={t("reports.filters.selectStatus")}
                  />
                </div>

                {/* Actions */}
                <div className="space-y-2 flex items-end">
                  <div className="flex gap-2 w-full">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setStatusFilters([]);
                        setCustomDateFrom("");
                        setCustomDateTo("");
                        setSelectedPeriod("month");
                      }}
                      className="flex-1"
                    >
                      {t("common.reset")}
                    </Button>
                    <Button onClick={() => refetch()} className="flex-1">
                      {t("common.apply")}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>

      {/* Active Filters Info */}
      {(statusFilters.length > 0 || customDateFrom || customDateTo) && (
        <Card className="border-0 shadow-sm bg-blue-50 dark:bg-blue-950">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-2">
              {statusFilters.length === 0 ? (
                <Badge variant="outline" className="text-sm bg-green-100 text-green-800 border-green-300">
                  📋 {t("reports.filters.allStatuses", "Todos os Status")}
                </Badge>
              ) : (
                <Badge variant="outline" className="text-sm">
                  {t("reports.filters.status")}: {statusFilters.length}
                </Badge>
              )}
              
              {(customDateFrom || customDateTo) && (
                <Badge variant="outline" className="text-sm">
                  📅 {t("reports.filters.dateRange")}: {customDateFrom || "..."} - {customDateTo || "..."}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* KPI Cards */}
      <div id="analytics-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, index) => (
          <Card key={index} className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div className={`p-2 rounded-lg bg-${kpi.color}-100`}>
                  {kpi.icon}
                </div>
                <Badge
                  variant={kpi.trend === "up" ? "default" : kpi.trend === "down" ? "destructive" : "secondary"}
                  className="flex items-center gap-1"
                >
                  {kpi.trend === "up" ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : kpi.trend === "down" ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : null}
                  {Math.abs(kpi.change).toFixed(1)}%
                </Badge>
              </div>
              <div>
                <p className="text-2xl lg:text-3xl font-bold text-foreground">
                  {kpi.value}
                </p>
                <p className="text-sm text-muted-foreground mt-1">{kpi.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de Área - Tendências */}
        <Card id="analytics-area-chart" className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              {t("analytics.charts.trends")}
            </CardTitle>
            <CardDescription>
              {t("analytics.charts.trendsDesc")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={areaChartData}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.8}/>
                      <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke={CHART_COLORS.primary}
                    fillOpacity={1}
                    fill="url(#colorRevenue)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Gráfico de Performance - Radar */}
        {(isAdmin || isManager) && radarData.length > 0 && (
          <Card id="analytics-radar-chart" className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-yellow-600" />
                {t("analytics.charts.performance", "Performance Metrics")}
              </CardTitle>
              <CardDescription>
                {t("analytics.charts.performanceDesc", "Análise multidimensional de performance")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[350px] md:h-[400px] lg:h-[450px] -mx-4 md:mx-0">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart 
                    data={radarData} 
                    margin={{ top: 20, right: 40, bottom: 20, left: 40 }}
                  >
                    <PolarGrid stroke="#e0e0e0" />
                    <PolarAngleAxis 
                      dataKey="metric"
                      tick={{ fill: '#666', fontSize: 12 }}
                      tickLine={false}
                    />
                    <PolarRadiusAxis 
                      angle={90} 
                      domain={[0, 100]}
                      tick={{ fill: '#999', fontSize: 11 }}
                    />
                    <Radar
                      name={t("analytics.charts.performance", "Performance")}
                      dataKey="value"
                      stroke={CHART_COLORS.purple}
                      fill={CHART_COLORS.purple}
                      fillOpacity={0.6}
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Rankings e Top Performers */}
      {(isAdmin || isManager) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Top Técnicos */}
          <Card id="analytics-top-technicians" className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Users className="h-5 w-5 text-green-600" />
                {t("analytics.rankings.topTechnicians", "Top Técnicos")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {technicianPerformance?.topTechnicians?.slice(0, 5).map((tech: any, index: number) => (
                  <div key={tech.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold
                        ${index === 0 ? "bg-yellow-500" : index === 1 ? "bg-gray-400" : index === 2 ? "bg-orange-600" : "bg-blue-500"}`}>
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{tech.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {tech.completedOrders} {t("analytics.orders", "ordens")}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-sm">€{tech.revenue.toFixed(2)}</p>
                      <Progress value={tech.performanceScore} className="w-16 h-2 mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Top Clientes */}
          <Card id="analytics-top-clients" className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Award className="h-5 w-5 text-purple-600" />
                {t("analytics.rankings.topClients", "Top Clientes")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {dashboardData?.topClients?.slice(0, 5).map((client: any, index: number) => (
                  <div key={client.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold
                        ${index === 0 ? "bg-yellow-500" : index === 1 ? "bg-gray-400" : index === 2 ? "bg-orange-600" : "bg-purple-500"}`}>
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{client.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {client.totalOrders} {t("analytics.orders", "pedidos")}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-sm">€{client.totalSpent.toFixed(2)}</p>
                      <Badge variant="secondary" className="text-xs">
                        {client.location}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Serviços Mais Populares */}
          <Card id="analytics-popular-services" className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Activity className="h-5 w-5 text-orange-600" />
                {t("analytics.rankings.popularServices", "Serviços Populares")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {dashboardData?.popularServices?.map((service: any, index: number) => (
                  <div key={service.type} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <p className="font-medium text-sm">{service.name}</p>
                      <Badge variant="outline">{service.count}</Badge>
                    </div>
                    <Progress 
                      value={service.percentage} 
                      className="h-2"
                      style={{
                        background: `linear-gradient(90deg, ${GRADIENT_COLORS[index]?.start} 0%, ${GRADIENT_COLORS[index]?.end} 100%)`
                      }}
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Quick Stats */}
      <Card id="analytics-quick-stats" className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-indigo-600" />
            {t("analytics.quickStats.title", "Estatísticas Rápidas")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-blue-600">
                {dashboardData?.stats?.avgCompletionTime || "0"}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {t("analytics.quickStats.avgTime", "Tempo médio (dias)")}
              </p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-green-600">
                {dashboardData?.stats?.returnRate || "0"}%
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {t("analytics.quickStats.returnRate", "Taxa de retorno")}
              </p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-purple-600">
                {dashboardData?.stats?.newClients || "0"}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {t("analytics.quickStats.newClients", "Novos clientes")}
              </p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-orange-600">
                {dashboardData?.stats?.productivity || "0"}%
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {t("analytics.quickStats.productivity", "Produtividade")}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}