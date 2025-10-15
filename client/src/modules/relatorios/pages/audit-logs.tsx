import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Clock, User, Activity, Filter, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface AuditLog {
  id: number;
  entityType: string;
  entityId: number;
  action: string;
  userId: number;
  changes: string | null;
  description: string;
  createdAt: string;
  userName?: string;
}

export function AuditLogsPage() {
  const { t, i18n } = useTranslation();
  const [entityFilter, setEntityFilter] = useState<string>("all");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");

  const { data: auditLogs = [], isLoading } = useQuery<AuditLog[]>({
    queryKey: ["/api/audit-logs"],
    staleTime: 30000,
  });

  const filteredLogs = auditLogs.filter((log) => {
    const matchesEntity = entityFilter === "all" || log.entityType === entityFilter;
    const matchesAction = actionFilter === "all" || log.action === actionFilter;
    const matchesSearch = searchTerm === "" || 
      log.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.userName && log.userName.toLowerCase().includes(searchTerm.toLowerCase()));
    
    return matchesEntity && matchesAction && matchesSearch;
  });

  const getActionBadge = (action: string) => {
    const colors = {
      created: "bg-green-100 text-green-800",
      updated: "bg-blue-100 text-blue-800",
      deleted: "bg-red-100 text-red-800",
      status_changed: "bg-yellow-100 text-yellow-800",
      approved: "bg-emerald-100 text-emerald-800",
      rejected: "bg-rose-100 text-rose-800",
    };
    
    return colors[action as keyof typeof colors] || "bg-gray-100 text-gray-800";
  };

  const getEntityIcon = (entityType: string) => {
    const icons = {
      service_order: "🔧",
      budget: "💰", 
      client: "👤",
      user: "👥",
      payment_request: "💳",
      financial_record: "📊",
    };
    
    return icons[entityType as keyof typeof icons] || "📝";
  };

  const getEntityName = (entityType: string) => {
    const names = {
      service_order: t("entities.service_order"),
      budget: t("entities.budget"),
      client: t("entities.client"), 
      user: t("entities.user"),
      payment_request: t("entities.payment_request"),
      financial_record: t("entities.financial_record"),
    };
    
    return names[entityType as keyof typeof names] || entityType;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat(i18n.language || 'pt-BR', {
      day: '2-digit',
      month: '2-digit', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('reports.audit.title')}</h1>
          <p className="text-gray-600 mt-2">
            {t('reports.audit.description')}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Activity className="h-8 w-8 text-blue-600" />
          <Badge variant="secondary" className="text-sm">
{filteredLogs.length} {t('reports.audit.records')}
          </Badge>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
<span>{t('common.filters')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">{t('common.search')}</label>
              <Input
                placeholder={t('reports.audit.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div>
              <label className="text-sm font-medium mb-2 block">{t('reports.audit.entityType')}</label>
              <Select value={entityFilter} onValueChange={setEntityFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('common.all')}</SelectItem>
                  <SelectItem value="service_order">{t('entities.service_order')}</SelectItem>
                  <SelectItem value="budget">{t('entities.budget')}</SelectItem>
                  <SelectItem value="client">{t('entities.client')}</SelectItem>
                  <SelectItem value="user">{t('entities.user')}</SelectItem>
                  <SelectItem value="payment_request">{t('entities.payment_request')}</SelectItem>
                  <SelectItem value="financial_record">{t('entities.financial_record')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">{t('reports.audit.action')}</label>
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('reports.audit.allActions')}</SelectItem>
                  <SelectItem value="created">{t('actions.created')}</SelectItem>
                  <SelectItem value="updated">{t('actions.updated')}</SelectItem>
                  <SelectItem value="deleted">{t('actions.deleted')}</SelectItem>
                  <SelectItem value="status_changed">{t('actions.status_changed')}</SelectItem>
                  <SelectItem value="approved">{t('actions.approved')}</SelectItem>
                  <SelectItem value="rejected">{t('actions.rejected')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button 
                variant="outline" 
                onClick={() => {
                  setEntityFilter("all");
                  setActionFilter("all");
                  setSearchTerm("");
                }}
                className="w-full"
              >
{t('common.clear')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Logs */}
      <div className="space-y-4">
        {filteredLogs.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Activity className="h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-500 text-lg">{t('reports.audit.noRecords')}</p>
              <p className="text-gray-400 text-sm">
                {t('reports.audit.adjustFilters')}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredLogs.map((log) => (
            <Card key={log.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4 flex-1">
                    <div className="text-2xl">
                      {getEntityIcon(log.entityType)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge className={getActionBadge(log.action)}>
                          {log.action === 'created' && t('actions.created')}
                          {log.action === 'updated' && t('actions.updated')}
                          {log.action === 'deleted' && t('actions.deleted')}
                          {log.action === 'status_changed' && t('actions.status_changed')}
                          {log.action === 'approved' && t('actions.approved')}
                          {log.action === 'rejected' && t('actions.rejected')}
                          {!['created', 'updated', 'deleted', 'status_changed', 'approved', 'rejected'].includes(log.action) && log.action}
                        </Badge>
                        
                        <Badge variant="outline">
                          {getEntityName(log.entityType)} #{log.entityId}
                        </Badge>
                      </div>
                      
                      <p className="text-gray-900 font-medium mb-1">
                        {log.description}
                      </p>
                      
                      <div className="flex items-center text-sm text-gray-600 space-x-4">
                        <div className="flex items-center space-x-1">
                          <User className="h-4 w-4" />
                          <span>{log.userName || `${t('entities.user')} #${log.userId}`}</span>
                        </div>
                        
                        <div className="flex items-center space-x-1">
                          <Clock className="h-4 w-4" />
                          <span>{formatDate(log.createdAt)}</span>
                        </div>
                      </div>
                      
                      {log.changes && (
                        <details className="mt-3">
                          <summary className="text-sm text-blue-600 cursor-pointer hover:text-blue-800">
                            Ver detalhes das alterações
                          </summary>
                          <div className="mt-2 p-3 bg-gray-50 rounded text-xs">
                            <pre className="whitespace-pre-wrap text-gray-700">
                              {JSON.stringify(JSON.parse(log.changes), null, 2)}
                            </pre>
                          </div>
                        </details>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {filteredLogs.length > 0 && (
        <div className="text-center py-4">
          <p className="text-sm text-gray-500">
            Mostrando {filteredLogs.length} de {auditLogs.length} registros
          </p>
        </div>
      )}
    </div>
  );
}