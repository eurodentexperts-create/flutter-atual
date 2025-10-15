import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { format, parseISO, subDays, startOfDay, endOfDay } from "date-fns";
import { ptBR, de } from "date-fns/locale";
import {
  Activity,
  Clock,
  User,
  Filter,
  Calendar,
  Search,
  FileText,
  Package,
  CreditCard,
  Users,
  Car,
  Euro,
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  RefreshCw,
  Download,
  ChevronLeft,
  ChevronRight,
  Eye,
  Settings,
  Database,
  Key,
  Edit,
  Trash,
  Plus
} from "lucide-react";


interface AuditLog {
  id: number;
  entityType: string;
  entityId: number;
  action: string;
  userId: number;
  userName?: string;
  userRole?: string;
  changes: any;
  description: string;
  metadata?: any;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

interface AuditSummary {
  totalLogs: number;
  todayLogs: number;
  weekLogs: number;
  topUsers: Array<{ userId: number; userName: string; count: number }>;
  topActions: Array<{ action: string; count: number }>;
  topEntities: Array<{ entityType: string; count: number }>;
  criticalActions: number;
  recentAlerts: AuditLog[];
}

const ENTITY_ICONS = {
  service_order: <Car className="h-4 w-4" />,
  budget: <Euro className="h-4 w-4" />,
  client: <User className="h-4 w-4" />,
  user: <Users className="h-4 w-4" />,
  payment_request: <CreditCard className="h-4 w-4" />,
  financial_record: <FileText className="h-4 w-4" />,
  system: <Settings className="h-4 w-4" />,
  auth: <Key className="h-4 w-4" />,
  database: <Database className="h-4 w-4" />,
};

const ACTION_COLORS = {
  created: { bg: "bg-green-100", text: "text-green-800", icon: <Plus className="h-3 w-3" /> },
  updated: { bg: "bg-blue-100", text: "text-blue-800", icon: <Edit className="h-3 w-3" /> },
  deleted: { bg: "bg-red-100", text: "text-red-800", icon: <Trash className="h-3 w-3" /> },
  status_changed: { bg: "bg-yellow-100", text: "text-yellow-800", icon: <RefreshCw className="h-3 w-3" /> },
  approved: { bg: "bg-emerald-100", text: "text-emerald-800", icon: <CheckCircle className="h-3 w-3" /> },
  rejected: { bg: "bg-rose-100", text: "text-rose-800", icon: <XCircle className="h-3 w-3" /> },
  login: { bg: "bg-indigo-100", text: "text-indigo-800", icon: <Key className="h-3 w-3" /> },
  logout: { bg: "bg-gray-100", text: "text-gray-800", icon: <Key className="h-3 w-3" /> },
  permission_changed: { bg: "bg-purple-100", text: "text-purple-800", icon: <Shield className="h-3 w-3" /> },
};

const CRITICAL_ACTIONS = ["deleted", "permission_changed", "user_disabled", "database_reset"];

const getTranslatedDescription = (log: AuditLog, t: any): string => {
  const entityName = t(`entities.${log.entityType}`, log.entityType);
  const actionName = t(`actions.${log.action}`, log.action);
  
  return `${entityName} #${log.entityId} ${actionName.toLowerCase()}`;
};

export default function AuditTrail() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, i18n } = useTranslation();
  const isAdmin = user?.role === "administrator";

  const currentLocale = i18n.language === "de" ? de : ptBR;

  // Estados
  const [activeTab, setActiveTab] = useState("timeline");
  const [selectedPeriod, setSelectedPeriod] = useState("today");
  const [entityFilter, setEntityFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [userFilter, setUserFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [showOnlyCritical, setShowOnlyCritical] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Calcular período (memoizado para evitar recalcular a cada render)
  const { dateFrom, dateTo } = useMemo(() => {
    const now = new Date();
    let dateFrom, dateTo;

    switch (selectedPeriod) {
      case "today":
        dateFrom = startOfDay(now);
        dateTo = endOfDay(now);
        break;
      case "yesterday":
        dateFrom = startOfDay(subDays(now, 1));
        dateTo = endOfDay(subDays(now, 1));
        break;
      case "week":
        dateFrom = subDays(now, 7);
        dateTo = now;
        break;
      case "month":
        dateFrom = subDays(now, 30);
        dateTo = now;
        break;
      case "all":
        dateFrom = new Date(2020, 0, 1);
        dateTo = now;
        break;
      default:
        dateFrom = startOfDay(now);
        dateTo = endOfDay(now);
    }

    return {
      dateFrom: format(dateFrom, "yyyy-MM-dd'T'HH:mm:ss"),
      dateTo: format(dateTo, "yyyy-MM-dd'T'HH:mm:ss"),
    };
  }, [selectedPeriod]);

  // Query para logs de auditoria
  const { data: auditLogs = [], isLoading, refetch } = useQuery<AuditLog[]>({
    queryKey: ["/api/audit-logs", dateFrom, dateTo, entityFilter, actionFilter, userFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        dateFrom,
        dateTo,
      });

      if (entityFilter !== "all") params.append("entityType", entityFilter);
      if (actionFilter !== "all") params.append("action", actionFilter);
      if (userFilter !== "all") params.append("userId", userFilter);

      const token = localStorage.getItem("authToken");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/audit-logs?${params}`, { headers });
      if (!response.ok) throw new Error("Failed to fetch audit logs");
      return response.json();
    },
    staleTime: 30000, // 30 segundos de cache
    enabled: !!user && isAdmin,
  });

  // Query para resumo
  const { data: summary } = useQuery<AuditSummary>({
    queryKey: ["/api/audit-logs/summary", dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams({
        dateFrom,
        dateTo,
      });

      const token = localStorage.getItem("authToken");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/audit-logs/summary?${params}`, { headers });
      if (!response.ok) throw new Error("Failed to fetch summary");
      return response.json();
    },
    staleTime: 30000,
    enabled: !!user && isAdmin,
  });

  // Query para usuários (para filtro)
  const { data: users = [] } = useQuery<any[]>({
    queryKey: ["/api/users"],
    staleTime: 60000,
    enabled: !!user && isAdmin,
  });

  // Filtrar logs localmente
  const filteredLogs = useMemo(() => {
    let filtered = [...auditLogs];

    // Filtro de busca
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (log) =>
          log.description?.toLowerCase().includes(searchLower) ||
          log.userName?.toLowerCase().includes(searchLower) ||
          log.entityType?.toLowerCase().includes(searchLower)
      );
    }

    // Filtro de ações críticas
    if (showOnlyCritical) {
      filtered = filtered.filter((log) =>
        CRITICAL_ACTIONS.includes(log.action)
      );
    }

    return filtered;
  }, [auditLogs, searchTerm, showOnlyCritical]);

  // Paginação
  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredLogs.slice(startIndex, endIndex);
  }, [filteredLogs, currentPage]);

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);

  // Agrupar logs por data para timeline
  const groupedLogs = useMemo(() => {
    const groups: { [key: string]: AuditLog[] } = {};
    
    filteredLogs.forEach((log) => {
      const date = format(parseISO(log.createdAt), "yyyy-MM-dd");
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(log);
    });

    return Object.entries(groups)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, logs]) => ({
        date,
        logs: logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      }));
  }, [filteredLogs]);

  // Função para obter cor do dot baseado na ação
  const getDotColor = (action: string) => {
    if (CRITICAL_ACTIONS.includes(action)) return "destructive";
    if (action.includes("approved")) return "success";
    if (action.includes("created")) return "default";
    if (action.includes("updated")) return "secondary";
    return "outline";
  };

  // Função para formatar mudanças
  const formatChanges = (changes: any) => {
    if (!changes) return null;
    
    try {
      const changesObj = typeof changes === "string" ? JSON.parse(changes) : changes;
      return Object.entries(changesObj).map(([key, value]) => (
        <div key={key} className="text-xs">
          <span className="font-medium">{key}:</span>{" "}
          <span className="text-muted-foreground">{JSON.stringify(value)}</span>
        </div>
      ));
    } catch {
      return null;
    }
  };

  // Função para exportar logs
  const handleExport = () => {
    try {
      const csvContent = [
        ["Date", "User", "Action", "Entity", "Description", "IP Address"],
        ...filteredLogs.map((log) => [
          format(parseISO(log.createdAt), "dd/MM/yyyy HH:mm:ss"),
          log.userName || "Unknown",
          log.action,
          log.entityType,
          log.description,
          log.ipAddress || "N/A",
        ]),
      ]
        .map((row) => row.map((cell) => `"${cell}"`).join(","))
        .join("\n");

      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `audit_logs_${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: t("audit.export.success"),
        description: t("audit.export.successDesc"),
      });
    } catch (error) {
      toast({
        title: t("audit.export.error"),
        description: t("audit.export.errorDesc"),
        variant: "destructive",
      });
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <Shield className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-lg font-medium text-muted-foreground">
          {t("audit.accessDenied")}
        </p>
        <p className="text-sm text-muted-foreground mt-2">
          {t("audit.accessDeniedDesc")}
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 space-y-6 pb-24 lg:pb-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground flex items-center gap-2">
            <Activity className="h-7 w-7 text-blue-600" />
            {t("audit.title", "Trilha de Auditoria")}
          </h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">
            {t("audit.subtitle", "Histórico completo de atividades do sistema")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Período Selector */}
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">{t("audit.periods.today")}</SelectItem>
              <SelectItem value="yesterday">{t("audit.periods.yesterday")}</SelectItem>
              <SelectItem value="week">{t("audit.periods.week")}</SelectItem>
              <SelectItem value="month">{t("audit.periods.month")}</SelectItem>
              <SelectItem value="all">{t("audit.periods.all")}</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            {t("common.refresh")}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            {t("common.export")}
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <Activity className="h-5 w-5 text-blue-500" />
                <Badge variant="secondary">{summary.totalLogs}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{t("audit.summary.total")}</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <Clock className="h-5 w-5 text-green-500" />
                <Badge variant="secondary">{summary.todayLogs}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{t("audit.summary.today")}</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <Calendar className="h-5 w-5 text-purple-500" />
                <Badge variant="secondary">{summary.weekLogs}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{t("audit.summary.thisWeek")}</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                <Badge variant="destructive">{summary.criticalActions}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{t("audit.summary.critical")}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="h-5 w-5" />
            {t("audit.filters.title")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={t("audit.filters.searchPlaceholder")}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <Select value={entityFilter} onValueChange={setEntityFilter}>
              <SelectTrigger>
                <SelectValue placeholder={t("audit.filters.entity")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("audit.filters.allEntities")}</SelectItem>
                <SelectItem value="service_order">{t("entities.service_order")}</SelectItem>
                <SelectItem value="budget">{t("entities.budget")}</SelectItem>
                <SelectItem value="client">{t("entities.client")}</SelectItem>
                <SelectItem value="user">{t("entities.user")}</SelectItem>
                <SelectItem value="payment_request">{t("entities.payment_request")}</SelectItem>
                <SelectItem value="financial_record">{t("entities.financial_record")}</SelectItem>
              </SelectContent>
            </Select>

            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger>
                <SelectValue placeholder={t("audit.filters.action")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("audit.filters.allActions")}</SelectItem>
                <SelectItem value="created">{t("actions.created")}</SelectItem>
                <SelectItem value="updated">{t("actions.updated")}</SelectItem>
                <SelectItem value="deleted">{t("actions.deleted")}</SelectItem>
                <SelectItem value="status_changed">{t("actions.status_changed")}</SelectItem>
                <SelectItem value="approved">{t("actions.approved")}</SelectItem>
                <SelectItem value="rejected">{t("actions.rejected")}</SelectItem>
              </SelectContent>
            </Select>

            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger>
                <SelectValue placeholder={t("audit.filters.user")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("audit.filters.allUsers")}</SelectItem>
                {users.map((u: any) => (
                  <SelectItem key={u.id} value={u.id.toString()}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-4 mt-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showOnlyCritical}
                onChange={(e) => setShowOnlyCritical(e.target.checked)}
                className="rounded border-gray-300"
              />
              <span className="text-sm text-muted-foreground">
                {t("audit.filters.onlyCritical")}
              </span>
            </label>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEntityFilter("all");
                setActionFilter("all");
                setUserFilter("all");
                setSearchTerm("");
                setShowOnlyCritical(false);
              }}
            >
              {t("common.clearFilters")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="timeline">{t("audit.tabs.timeline")}</TabsTrigger>
          <TabsTrigger value="list">{t("audit.tabs.list")}</TabsTrigger>
          <TabsTrigger value="analytics">{t("audit.tabs.analytics")}</TabsTrigger>
        </TabsList>

        {/* Timeline View */}
        <TabsContent value="timeline">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              {isLoading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : groupedLogs.length === 0 ? (
                <div className="text-center py-12">
                  <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">{t("audit.noLogs")}</p>
                </div>
              ) : (
                <ScrollArea className="h-[600px] pr-4">
                  {groupedLogs.map(({ date, logs }) => (
                    <div key={date} className="mb-8">
                      <h3 className="text-sm font-medium text-muted-foreground mb-4">
                        {format(parseISO(date), "dd 'de' MMMM, yyyy", { locale: currentLocale })}
                      </h3>
                      <div className="space-y-4 border-l-2 border-muted pl-6 ml-3">
                        {logs.map((log) => (
                          <div key={log.id} className="relative">
                            <div className={`absolute -left-8 w-4 h-4 rounded-full border-2 border-background
                              ${ACTION_COLORS[log.action as keyof typeof ACTION_COLORS]?.bg || "bg-gray-100"}`} />
                            
                            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                              <CardContent className="p-4">
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-3">
                                    <Avatar className="h-8 w-8">
                                      <AvatarFallback>
                                        {log.userName?.charAt(0) || "U"}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="font-medium text-sm">{log.userName || "Unknown User"}</p>
                                      <p className="text-xs text-muted-foreground">
                                        {format(parseISO(log.createdAt), "HH:mm:ss")}
                                      </p>
                                    </div>
                                  </div>
                                  
                                  <div className="flex items-center gap-2">
                                    {ENTITY_ICONS[log.entityType as keyof typeof ENTITY_ICONS] || <FileText className="h-4 w-4" />}
                                    <Badge
                                      className={`${ACTION_COLORS[log.action as keyof typeof ACTION_COLORS]?.bg} ${ACTION_COLORS[log.action as keyof typeof ACTION_COLORS]?.text}`}
                                    >
                                      {ACTION_COLORS[log.action as keyof typeof ACTION_COLORS]?.icon}
                                      {t(`actions.${log.action}`, log.action)}
                                    </Badge>
                                  </div>
                                </div>
                                
                                <p className="text-sm text-foreground mb-2">
                                  {getTranslatedDescription(log, t)}
                                </p>
                                
                                {log.changes && (
                                  <div className="bg-muted/50 rounded p-2 mt-2">
                                    <p className="text-xs font-medium mb-1">{t("audit.changes")}:</p>
                                    {formatChanges(log.changes)}
                                  </div>
                                )}
                                
                                {log.ipAddress && (
                                  <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                                    <span>IP: {log.ipAddress}</span>
                                    {log.userAgent && <span>{log.userAgent.split(" ")[0]}</span>}
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* List View */}
        <TabsContent value="list">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-0">
              <ScrollArea className="h-[600px]">
                <table className="w-full">
                  <thead className="border-b sticky top-0 bg-background">
                    <tr>
                      <th className="text-left p-4 font-medium text-sm">{t("audit.table.date")}</th>
                      <th className="text-left p-4 font-medium text-sm">{t("audit.table.user")}</th>
                      <th className="text-left p-4 font-medium text-sm">{t("audit.table.action")}</th>
                      <th className="text-left p-4 font-medium text-sm">{t("audit.table.entity")}</th>
                      <th className="text-left p-4 font-medium text-sm">{t("audit.table.description")}</th>
                      <th className="text-left p-4 font-medium text-sm">{t("audit.table.ip")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedLogs.map((log) => (
                      <tr key={log.id} className="border-b hover:bg-muted/50">
                        <td className="p-4 text-sm">
                          {format(parseISO(log.createdAt), "dd/MM/yyyy HH:mm:ss")}
                        </td>
                        <td className="p-4 text-sm font-medium">{log.userName || "Unknown"}</td>
                        <td className="p-4">
                          <Badge
                            className={`${ACTION_COLORS[log.action as keyof typeof ACTION_COLORS]?.bg} ${ACTION_COLORS[log.action as keyof typeof ACTION_COLORS]?.text}`}
                          >
                            {t(`actions.${log.action}`, log.action)}
                          </Badge>
                        </td>
                        <td className="p-4 text-sm">
                          <div className="flex items-center gap-2">
                            {ENTITY_ICONS[log.entityType as keyof typeof ENTITY_ICONS]}
                            {t(`entities.${log.entityType}`, log.entityType)}
                          </div>
                        </td>
                        <td className="p-4 text-sm">{getTranslatedDescription(log, t)}</td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {log.ipAddress || "N/A"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ScrollArea>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between p-4 border-t">
                  <span className="text-sm text-muted-foreground">
                    {t("common.showing")} {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, filteredLogs.length)} {t("common.of")} {filteredLogs.length}
                  </span>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm">
                      {currentPage} / {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setCurrentPage(currentPage + 1)}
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

        {/* Analytics View */}
        <TabsContent value="analytics">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Top Users */}
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600" />
                  {t("audit.analytics.topUsers")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {summary?.topUsers?.slice(0, 5).map((u, index) => (
                    <div key={u.userId} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback>{u.userName?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium">{u.userName}</span>
                      </div>
                      <Badge variant="secondary">{u.count}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Top Actions */}
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Activity className="h-5 w-5 text-green-600" />
                  {t("audit.analytics.topActions")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {summary?.topActions?.slice(0, 5).map((action) => (
                    <div key={action.action} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge
                          className={`${ACTION_COLORS[action.action as keyof typeof ACTION_COLORS]?.bg} ${ACTION_COLORS[action.action as keyof typeof ACTION_COLORS]?.text}`}
                        >
                          {t(`actions.${action.action}`, action.action)}
                        </Badge>
                      </div>
                      <span className="text-sm font-medium">{action.count}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Top Entities */}
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Package className="h-5 w-5 text-purple-600" />
                  {t("audit.analytics.topEntities")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {summary?.topEntities?.slice(0, 5).map((entity) => (
                    <div key={entity.entityType} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {ENTITY_ICONS[entity.entityType as keyof typeof ENTITY_ICONS]}
                        <span className="text-sm font-medium">
                          {t(`entities.${entity.entityType}`, entity.entityType)}
                        </span>
                      </div>
                      <Badge variant="secondary">{entity.count}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Critical Actions */}
            {summary?.recentAlerts && summary.recentAlerts.length > 0 && (
              <Card className="border-0 shadow-sm lg:col-span-3">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-orange-600" />
                    {t("audit.analytics.recentAlerts")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {summary.recentAlerts.slice(0, 5).map((alert) => (
                      <div key={alert.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <AlertTriangle className="h-5 w-5 text-orange-600" />
                          <div>
                            <p className="text-sm font-medium">{alert.description}</p>
                            <p className="text-xs text-muted-foreground">
                              {alert.userName} - {format(parseISO(alert.createdAt), "dd/MM/yyyy HH:mm")}
                            </p>
                          </div>
                        </div>
                        <Badge variant="destructive">
                          {t(`actions.${alert.action}`, alert.action)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}