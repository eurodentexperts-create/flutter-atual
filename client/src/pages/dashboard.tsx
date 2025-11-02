import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { TrendingUp, Users, Wrench, Euro, ClipboardList, CheckCircle, Calendar, Bell, Clock, User, MapPin, Target, Star, Activity } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { useTranslation } from "react-i18next";
import { formatCurrency } from "@/lib/currency";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addDays, format, isAfter, isBefore, startOfDay, isToday, isTomorrow, isThisWeek, startOfWeek, endOfWeek } from "date-fns";
import { pt } from "date-fns/locale";
import { useState, useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";

interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalRevenue: number;
  avgTicket: number;
  serviceTypes: {
    amassado: number;
    granizo: number;
    outros: number;
  };
  // Dados específicos do técnico
  myOrders?: number;
  myRevenue?: number;
  completedThisWeek?: number;
}

// Função removida - agora usamos dados reais da API

const COLORS = ['#3B82F6', '#10B981', '#F59E0B'];

// Componente para Dashboard do Técnico
function TechnicianDashboard({ user, stats, schedules, myOrders, revenueData, isLoadingRevenue, revenuePeriod, setRevenuePeriod }: any) {
  const { t } = useTranslation();
  const [showValues, setShowValues] = useState(() => {
    // Recuperar preferência do localStorage
    const stored = localStorage.getItem('gsa-privacy-mode');
    return stored ? JSON.parse(stored) : true;
  });
  
  // Salvar preferência no localStorage quando alterar
  useEffect(() => {
    localStorage.setItem('gsa-privacy-mode', JSON.stringify(showValues));
  }, [showValues]);
  
  // Dados específicos do técnico
  const totalOrders = stats?.myOrders || 0;
  const myRevenue = stats?.myRevenue || 0;
  const completedThisWeek = stats?.completedThisWeek || 0;
  
  // Calcular estatísticas adicionais a partir das ordens
  const pendingOrders = myOrders?.filter((o: any) => o.status === 'in_progress').length || 0;
  const completedOrders = myOrders?.filter((o: any) => o.status === 'completed').length || 0;
  
  // Calcular receita apenas das ordens concluídas
  const completedRevenue = myOrders?.filter((o: any) => o.status === 'completed')
    .reduce((sum: number, order: any) => sum + (order.serviceValue || 0), 0) || 0;
  
  const avgTicket = completedOrders > 0 ? completedRevenue / completedOrders : 0;
  
  // Tipos de serviço
  const serviceTypes = myOrders?.reduce((acc: any, order: any) => {
    acc[order.serviceType] = (acc[order.serviceType] || 0) + 1;
    return acc;
  }, {}) || {};
  
  const serviceTypesData = [
    { name: t('serviceOrders.serviceTypes.amassado'), value: serviceTypes.amassado || 0 },
    { name: t('serviceOrders.serviceTypes.granizo'), value: serviceTypes.granizo || 0 },
    { name: t('serviceOrders.serviceTypes.outros'), value: serviceTypes.outros || 0 },
  ].filter(item => item.value > 0);
  
  // Top clientes
  const clientStats = myOrders?.reduce((acc: any, order: any) => {
    const clientName = order.client?.name || 'Desconhecido';
    if (!acc[clientName]) {
      acc[clientName] = { name: clientName, count: 0, revenue: 0 };
    }
    acc[clientName].count += 1;
    acc[clientName].revenue += order.serviceValue || 0;
    return acc;
  }, {}) || {};
  
  const topClients = Object.values(clientStats)
    .sort((a: any, b: any) => b.count - a.count)
    .slice(0, 5);
  
  // Ordens recentes (últimas 5)
  const recentOrders = myOrders?.slice(0, 5) || [];
  
  // Função para mascarar valores
  const formatValue = (value: number) => {
    if (!showValues) return "••••••";
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR'
    }).format(value);
  };
  
  // Agendamentos organizados por período
  const today = new Date();
  const startOfCurrentWeek = startOfWeek(today, { weekStartsOn: 0 }); // Domingo
  const endOfCurrentWeek = endOfWeek(today, { weekStartsOn: 0 }); // Sábado
  
  const todaySchedules = schedules?.filter((s: any) => isToday(new Date(s.date))) || [];
  const tomorrowSchedules = schedules?.filter((s: any) => isTomorrow(new Date(s.date))) || [];
  const weekSchedules = schedules?.filter((s: any) => {
    const scheduleDate = new Date(s.date);
    return scheduleDate >= startOfCurrentWeek && scheduleDate <= endOfCurrentWeek;
  }) || [];
  
  // Dashboard schedule data validation (week: sunday to saturday)
  
  const periodLabels = {
    full_day: t('dashboard.periods.fullDay'),
    morning: t('dashboard.periods.morning'), 
    afternoon: t('dashboard.periods.afternoon')
  };

  const statusLabels = {
    scheduled: t('scheduling.status.scheduled'),
    completed: t('scheduling.status.completed'),
    cancelled: t('scheduling.status.cancelled')
  };

  return (
    <div className="space-y-6">
      {/* Boas-vindas personalizada para técnico */}
      <Card className="gradient-primary text-white border-0">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <User className="h-6 w-6" />
              <h2 className="text-xl font-bold">{t('dashboard.personalGreeting', { name: user?.name })}</h2>
            </div>
            <button
              onClick={() => setShowValues(!showValues)}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
              title={showValues ? t('dashboard.hideValues') : t('dashboard.showValues')}
            >
              {showValues ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>
          <p className="opacity-90 mb-2">{t('dashboard.technicianActivities')}</p>
          <div className="flex items-center gap-4 text-sm opacity-90">
            <span>📅 {todaySchedules.length} {t('dashboard.appointmentsToday')}</span>
            <span>✅ {completedThisWeek} {t('dashboard.completedThisWeek')}</span>
          </div>
        </CardContent>
      </Card>

      {/* Lembretes urgentes */}
      {todaySchedules.length > 0 && (
        <Alert className="border-blue-200 bg-blue-50 text-blue-800">
          <Clock className="h-4 w-4" />
          <AlertDescription>
            <div className="font-semibold mb-2">{t('dashboard.todaysAppointments')}</div>
            <div className="space-y-1">
              {todaySchedules.map((schedule: any) => (
                <div key={schedule.id} className="flex items-center gap-2 text-sm">
                  <Badge variant="outline" className="text-xs">
                    {periodLabels[schedule.period as keyof typeof periodLabels]}
                  </Badge>
                  <span className="font-medium">{schedule.client.name}</span>
                  <span>- {schedule.client.location}</span>
                </div>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Cards de performance pessoal - otimizado para desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 lg:gap-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="h-4 w-4 text-blue-500" />
              <span className="text-sm font-medium">Total</span>
            </div>
            <p className="text-2xl font-bold">{totalOrders}</p>
            <p className="text-xs text-muted-foreground">Ordens</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm font-medium">Concluídos</span>
            </div>
            <p className="text-2xl font-bold">{completedOrders}</p>
            <p className="text-xs text-muted-foreground">{totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0}% do total</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-yellow-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-4 w-4 text-yellow-500" />
              <span className="text-sm font-medium">Em Progresso</span>
            </div>
            <p className="text-2xl font-bold">{pendingOrders}</p>
            <p className="text-xs text-muted-foreground">Ativos</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Euro className="h-4 w-4 text-emerald-500" />
              <span className="text-sm font-medium">Receita Total</span>
            </div>
            <p className="text-2xl font-bold">{formatValue(myRevenue)}</p>
            <p className="text-xs text-muted-foreground">Gerado</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Star className="h-4 w-4 text-purple-500" />
              <span className="text-sm font-medium">Ticket Médio</span>
            </div>
            <p className="text-2xl font-bold">{formatValue(avgTicket)}</p>
            <p className="text-xs text-muted-foreground">Por serviço</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-orange-500" />
              <span className="text-sm font-medium">Esta Semana</span>
            </div>
            <p className="text-2xl font-bold">{completedThisWeek}</p>
            <p className="text-xs text-muted-foreground">Finalizados</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de evolução e distribuição */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Gráfico de evolução de produtividade */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  {t('dashboard.myProductivity')}
                </CardTitle>
                <CardDescription>{t('dashboard.revenueEvolution')}</CardDescription>
              </div>
              <Select value={revenuePeriod} onValueChange={setRevenuePeriod}>
                <SelectTrigger className="w-full sm:w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">{t('dashboard.periods.sevenDays')}</SelectItem>
                  <SelectItem value="15">{t('dashboard.periods.fifteenDays')}</SelectItem>
                  <SelectItem value="30">{t('dashboard.periods.thirtyDays')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {isLoadingRevenue ? (
                <div className="flex items-center justify-center h-full">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={Array.isArray(revenueData) ? revenueData : []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="day" 
                      tickFormatter={(value) => {
                        const dayCodes = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
                        if (dayCodes.includes(value)) {
                          return t(`common.days.short.${value}`);
                        }
                        return value;
                      }}
                    />
                    <YAxis />
                    <Tooltip 
                      formatter={(value, name, props: any) => [
                        formatCurrency(Number(value)), 
                        t('dashboard.revenue'),
                        `${props?.payload?.orders || 0} ${t('dashboard.ordersText')}`
                      ]}
                      labelFormatter={(label) => {
                        const dayCodes = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
                        if (dayCodes.includes(label)) {
                          return t(`common.days.short.${label}`);
                        }
                        return label;
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="value" 
                      stroke="#3B82F6" 
                      strokeWidth={3}
                      dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Distribuição de tipos de serviço */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wrench className="h-5 w-5" />
              {t('dashboard.serviceDistribution')}
            </CardTitle>
            <CardDescription>Tipos de serviços realizados</CardDescription>
          </CardHeader>
          <CardContent>
            {serviceTypesData.length > 0 ? (
              <>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={serviceTypesData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {serviceTypesData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-4">
                  {serviceTypesData.map((item: any, index: number) => (
                    <div key={item.name} className="text-center">
                      <div 
                        className="w-4 h-4 rounded-full mx-auto mb-1" 
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <div className="text-sm font-medium">{item.value}</div>
                      <div className="text-xs text-muted-foreground">{item.name}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-48 flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <Wrench className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Nenhum serviço realizado ainda</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Clientes e Ordens Recentes */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Top Clientes */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Top Clientes
            </CardTitle>
            <CardDescription>Clientes mais atendidos</CardDescription>
          </CardHeader>
          <CardContent>
            {topClients.length > 0 ? (
              <div className="space-y-3">
                {topClients.map((client: any, index: number) => (
                  <div key={client.name} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium">{client.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {client.count} {client.count === 1 ? 'serviço' : 'serviços'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-green-600">{formatValue(client.revenue)}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nenhum cliente atendido ainda</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Ordens Recentes */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Ordens Recentes
            </CardTitle>
            <CardDescription>Últimos serviços registrados</CardDescription>
          </CardHeader>
          <CardContent>
            {recentOrders.length > 0 ? (
              <div className="space-y-3">
                {recentOrders.map((order: any) => (
                  <div key={order.id} className="flex items-center gap-3 p-3 border rounded-lg">
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                      <ClipboardList className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium">{order.vehicle}</div>
                      <div className="text-sm text-muted-foreground">
                        {order.client?.name} • {t(`serviceOrders.serviceTypes.${order.serviceType}`)}
                      </div>
                    </div>
                    <Badge variant={order.status === 'completed' ? 'default' : 'secondary'}>
                      {t(`serviceOrders.status.${order.status}`)}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nenhuma ordem registrada</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Agenda da semana */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            {t('dashboard.myWeeklySchedule')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {weekSchedules.length > 0 ? (
              weekSchedules.map((schedule: any) => {
                const scheduleDate = new Date(schedule.date);
                const isToday = new Date().toDateString() === scheduleDate.toDateString();
                
                return (
                  <div key={schedule.id} className={`p-3 rounded-lg border ${isToday ? 'bg-blue-50 border-blue-200' : 'bg-gray-50'}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="text-center">
                          <div className="text-xs text-muted-foreground">
                            {format(scheduleDate, "EEE", { locale: pt })}
                          </div>
                          <div className="font-bold">
                            {format(scheduleDate, "dd")}
                          </div>
                        </div>
                        <div>
                          <div className="font-medium">{schedule.client?.name || 'Cliente não definido'}</div>
                          <div className="text-sm text-muted-foreground">
                            {schedule.client?.location || 'Local não definido'} • {schedule.serviceType || 'Serviço não definido'}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={isToday ? "default" : "secondary"}>
                          {periodLabels[schedule.period as keyof typeof periodLabels]}
                        </Badge>
                        <div className="text-xs text-muted-foreground mt-1">
                          {statusLabels[schedule.status as keyof typeof statusLabels] || schedule.status}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>{t('dashboard.noSchedulesThisWeek')}</p>
                <div className="text-xs mt-2">
                  {schedules?.length > 0 ? 
                    `${schedules.length} agendamentos encontrados. Semana: ${startOfCurrentWeek.toLocaleDateString()} - ${endOfCurrentWeek.toLocaleDateString()}` : 
                    'Nenhum agendamento encontrado'
                  }
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Componente para Dashboard do Administrador
function AdminDashboard({ stats, revenueData, serviceTypesData, recentOrders, revenuePeriod, setRevenuePeriod, isLoadingRevenue }: any) {
  const { t } = useTranslation();
  const [showValues, setShowValues] = useState(() => {
    // Recuperar preferência do localStorage
    const stored = localStorage.getItem('gsa-privacy-mode');
    return stored ? JSON.parse(stored) : true;
  });
  
  // Salvar preferência no localStorage quando alterar
  useEffect(() => {
    localStorage.setItem('gsa-privacy-mode', JSON.stringify(showValues));
  }, [showValues]);
  
  // Função para mascarar valores
  const formatValue = (value: number) => {
    if (!showValues) return "••••••";
    return formatCurrency(value);
  };
  
  return (
    <div className="space-y-6">
      {/* Boas-vindas para administrador */}
      <Card className="gradient-primary text-white border-0">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <Activity className="h-6 w-6" />
              <h2 className="text-xl font-bold">{t('dashboard.systemOverview')}</h2>
            </div>
            <button
              onClick={() => setShowValues(!showValues)}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
              title={showValues ? t('dashboard.hideValues') : t('dashboard.showValues')}
            >
              {showValues ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>
          <p className="opacity-90 mb-2">{t('dashboard.globalReportsAndMetrics')}</p>
          <div className="flex items-center gap-4 text-sm opacity-90">
            <span>📊 {stats?.totalOrders || 0} {t('dashboard.totalOrdersText')}</span>
            <span>💰 {formatValue(stats?.totalRevenue || 0)} {t('dashboard.revenueText')}</span>
          </div>
        </CardContent>
      </Card>

      {/* Cards de métricas globais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <ClipboardList className="h-5 w-5 text-blue-500" />
              <TrendingUp className="h-4 w-4 text-green-500" />
            </div>
            <p className="text-2xl font-bold">{stats?.totalOrders || 0}</p>
            <p className="text-sm text-muted-foreground">{t('dashboard.totalOrders')}</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Euro className="h-5 w-5 text-green-500" />
              <TrendingUp className="h-4 w-4 text-green-500" />
            </div>
            <p className="text-2xl font-bold">{formatValue(stats?.totalRevenue || 0)}</p>
            <p className="text-sm text-muted-foreground">{t('dashboard.totalRevenue')}</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <CheckCircle className="h-5 w-5 text-purple-500" />
              <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                {stats?.totalOrders > 0 ? Math.round((stats?.completedOrders / stats?.totalOrders) * 100) : 0}%
              </span>
            </div>
            <p className="text-2xl font-bold">{stats?.completedOrders || 0}</p>
            <p className="text-sm text-muted-foreground">{t('dashboard.completedOrders')}</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="h-5 w-5 text-orange-500" />
              <Star className="h-4 w-4 text-orange-500" />
            </div>
            <p className="text-2xl font-bold">{formatValue(stats?.avgTicket || 0)}</p>
            <p className="text-sm text-muted-foreground">{t('dashboard.averageTicket')}</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de receita */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>{t('dashboard.revenueEvolution')}</CardTitle>
              <CardDescription>{t('dashboard.temporalAnalysis')}</CardDescription>
            </div>
            <Select value={revenuePeriod} onValueChange={setRevenuePeriod}>
              <SelectTrigger className="w-full sm:w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">{t('dashboard.periods.sevenDays')}</SelectItem>
                <SelectItem value="15">{t('dashboard.periods.fifteenDays')}</SelectItem>
                <SelectItem value="30">{t('dashboard.periods.thirtyDays')}</SelectItem>
                <SelectItem value="monthly">{t('dashboard.periods.monthly')}</SelectItem>
                <SelectItem value="yearly">{t('dashboard.periods.yearly')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            {isLoadingRevenue ? (
              <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={Array.isArray(revenueData) ? revenueData : []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="day" 
                    tickFormatter={(value) => {
                      const dayCodes = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
                      const monthCodes = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
                      
                      if (dayCodes.includes(value)) {
                        return t(`common.days.short.${value}`);
                      } else if (monthCodes.includes(value)) {
                        return t(`common.months.short.${value}`);
                      }
                      return value;
                    }}
                  />
                  <YAxis />
                  <Tooltip 
                    formatter={(value, name, props: any) => [
                      formatCurrency(Number(value)), 
                      t('dashboard.revenue'),
                      `${props?.payload?.orders || 0} ${t('dashboard.ordersText')}`
                    ]}
                    labelFormatter={(label) => {
                      const dayCodes = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
                      const monthCodes = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
                      
                      if (dayCodes.includes(label)) {
                        return t(`common.days.short.${label}`);
                      } else if (monthCodes.includes(label)) {
                        return t(`common.months.short.${label}`);
                      }
                      return label;
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="value" 
                    stroke="#3B82F6" 
                    strokeWidth={3}
                    dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Distribuição de serviços */}
      <Card>
        <CardHeader>
          <CardTitle>{t('dashboard.serviceDistribution')}</CardTitle>
          <CardDescription>{t('dashboard.mostRequestedServices')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={serviceTypesData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {serviceTypesData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={['#3B82F6', '#10B981', '#F59E0B'][index % 3]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-4">
            {serviceTypesData.map((item: any, index: number) => (
              <div key={item.name} className="text-center">
                <div 
                  className="w-4 h-4 rounded-full mx-auto mb-1" 
                  style={{ backgroundColor: ['#3B82F6', '#10B981', '#F59E0B'][index % 3] }}
                />
                <div className="text-sm font-medium">{item.value}</div>
                <div className="text-xs text-muted-foreground">{item.name}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Atividade recente */}
      <Card>
        <CardHeader>
          <CardTitle>{t('dashboard.recentSystemActivity')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentOrders && recentOrders.length > 0 ? (
              recentOrders.map((order: any) => (
                <div key={order.id} className="flex items-center gap-3 p-3 border rounded-lg">
                  <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                    <ClipboardList className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="font-medium">{order.vehicle} - {order.client}</div>
                    <div className="text-sm text-muted-foreground">
                      {t(`serviceOrders.serviceTypes.${order.serviceType}`)} • {t(`serviceOrders.status.${order.status}`)}
                    </div>
                  </div>
                  <Badge variant="outline">
                    {new Date(order.createdAt).toLocaleDateString('pt-BR')}
                  </Badge>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>{t('dashboard.noRecentActivity')}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const isManager = user?.role === 'manager';
  const [revenuePeriod, setRevenuePeriod] = useState('7');
  
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['/api/dashboard-stats'],
    staleTime: 60000, // Cache por 60 segundos
    refetchOnWindowFocus: true, // Atualiza quando usuário volta para a aba
  });

  // Buscar dados reais de receita para o gráfico
  const { data: revenueData, isLoading: isLoadingRevenue } = useQuery({
    queryKey: [`/api/dashboard-revenue-data?period=${revenuePeriod}`],
    enabled: user?.role !== 'manager', // Só buscar se não for gestor
    staleTime: 0, // Sem cache para ver mudanças imediatas
    gcTime: 0,
    refetchInterval: false // Desabilitar refresh automático para ver mudanças manuais
  });

  // Buscar ordens de serviço recentes para atividade
  const { data: recentOrders } = useQuery({
    queryKey: ['/api/service-orders'],
    select: (data: any[]) => data.slice(0, 3).map(order => ({
      id: order.id,
      vehicle: order.vehicle,
      client: order.client?.name,
      status: order.status,
      createdAt: order.createdAt,
      serviceType: order.serviceType
    })),
  });

  // Buscar agendamentos para técnicos
  const { data: schedules } = useQuery({
    queryKey: ['/api/schedules'],
    enabled: user?.role === 'technician',
    select: (data: any[]) => {
      return data.filter(schedule => 
        schedule.technicianId === user?.id && 
        schedule.status !== 'cancelled'
      );
    },
    gcTime: 0
  });

  // Buscar todas as ordens do técnico para dashboard rico
  const { data: myOrders } = useQuery({
    queryKey: ['/api/service-orders'],
    enabled: user?.role === 'technician',
    staleTime: 60000,
  });

  if (isLoading) {
    return (
      <div className="p-4 space-y-6 pb-24">
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-gray-200 rounded-xl"></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="h-24 bg-gray-200 rounded-xl"></div>
            <div className="h-24 bg-gray-200 rounded-xl"></div>
          </div>
        </div>
      </div>
    );
  }

  const serviceTypesData = stats ? [
    { name: t('dashboard.serviceTypes.beule'), value: stats.serviceTypes.amassado },
    { name: t('dashboard.serviceTypes.hagel'), value: stats.serviceTypes.granizo },
    { name: t('dashboard.serviceTypes.andere'), value: stats.serviceTypes.outros },
  ] : [];

  return (
    <div className="p-4 lg:p-0 pb-24 lg:pb-0 bg-background animate-fade-in">
      {/* Dashboard personalizado por função */}
      {user?.role === 'technician' ? (
        <TechnicianDashboard 
          user={user} 
          stats={stats} 
          schedules={schedules}
          myOrders={myOrders}
          revenueData={revenueData}
          isLoadingRevenue={isLoadingRevenue}
          revenuePeriod={revenuePeriod}
          setRevenuePeriod={setRevenuePeriod}
        />
      ) : (
        <AdminDashboard 
          stats={stats}
          revenueData={revenueData}
          serviceTypesData={serviceTypesData}
          recentOrders={recentOrders}
          revenuePeriod={revenuePeriod}
          setRevenuePeriod={setRevenuePeriod}
          isLoadingRevenue={isLoadingRevenue}
        />
      )}
    </div>
  );
}
