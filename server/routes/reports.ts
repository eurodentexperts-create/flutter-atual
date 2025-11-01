import { Request as ExpressRequest, Response } from "express";
import { Express } from "express";
import { storageFacade } from "../storage-facade";
import { format, parseISO, differenceInDays, eachDayOfInterval, addDays } from 'date-fns';
import { parseClientAccess } from "../utils/parse-client-access";
import { log as logger } from "../utils/logger";

// Estendendo o tipo Request para incluir propriedades de autenticação
interface Request extends ExpressRequest {
  isAuthenticated(): boolean;
  user?: any;
}

export function registerReportRoutes(app: Express) {
  // Rota para obter dados de ordens de serviço para relatórios
  app.get("/api/reports/service-orders", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const { dateFrom, dateTo, technicianId, clientId, serviceType, status } = req.query;
      
      // Recuperar todas as ordens de serviço
      let serviceOrders: any[];
      
      if (req.user!.role === 'technician') {
        // Técnicos só podem ver suas próprias ordens
        serviceOrders = await storageFacade.getServiceOrdersByTechnician(req.user!.id);
      } else if (req.user!.role === 'manager') {
        // Gerentes só podem ver ordens de clientes vinculados a eles
        serviceOrders = await storageFacade.getAllServiceOrders(); 
        
        // Filtrar apenas clientes vinculados ao gestor
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error });
        }
        
        serviceOrders = serviceOrders.filter(order => allowedClientIds.includes(order.clientId));
      } else {
        // Admins veem tudo
        serviceOrders = await storageFacade.getAllServiceOrders();
      }
      
      // Aplicar filtros
      if (dateFrom) {
        const fromDate = parseISO(dateFrom as string);
        serviceOrders = serviceOrders.filter(order => new Date(order.date) >= fromDate);
      }
      
      if (dateTo) {
        const toDate = parseISO(dateTo as string);
        toDate.setHours(23, 59, 59, 999); // Fim do dia
        serviceOrders = serviceOrders.filter(order => new Date(order.date) <= toDate);
      }
      
      if (technicianId && technicianId !== 'all') {
        serviceOrders = serviceOrders.filter(order => order.technicianId === parseInt(technicianId as string));
      }
      
      // Handle multiple clientIds
      const clientIds = req.query.clientId;
      if (clientIds) {
        const clientIdArray = Array.isArray(clientIds) ? clientIds : [clientIds];
        const parsedClientIds = clientIdArray.map(id => parseInt(id as string)).filter(id => !isNaN(id));
        if (parsedClientIds.length > 0) {
          serviceOrders = serviceOrders.filter(order => parsedClientIds.includes(order.clientId));
        }
      }
      
      if (serviceType && serviceType !== 'all') {
        serviceOrders = serviceOrders.filter(order => order.serviceType === serviceType);
      }
      
      // Handle multiple statuses
      const statuses = req.query.status;
      if (statuses) {
        const statusArray = Array.isArray(statuses) ? statuses : [statuses];
        const validStatuses = statusArray.filter(status => status && status !== 'all');
        if (validStatuses.length > 0) {
          serviceOrders = serviceOrders.filter(order => validStatuses.includes(order.status));
        }
      }
      
      // Mapear dados para incluir nomes de cliente e técnico
      const mappedOrders = serviceOrders.map(order => ({
        id: order.id,
        clientId: order.clientId,
        clientName: order.client?.name || '',
        technicianId: order.technicianId,
        technicianName: order.technician?.name || '',
        vehicle: order.vehicle,
        plate: order.plate,
        chassis: order.chassis,
        serviceType: order.serviceType,
        // Ocultar valores financeiros para gestores
        serviceValue: req.user!.role === 'manager' ? undefined : order.serviceValue,
        adminValue: req.user!.role === 'manager' ? undefined : order.adminValue,
        status: order.status,
        date: new Date(order.date).toISOString(),
        images: order.images,
        createdAt: new Date(order.createdAt).toISOString()
      }));
      
      res.json(mappedOrders);
    } catch (error) {
      logger.error('Erro ao recuperar ordens de serviço para relatório', { error });
      res.status(500).json({ message: 'Erro ao gerar relatório de ordens de serviço' });
    }
  });

  // Rota para relatório de receita
  app.get("/api/reports/revenue", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Apenas admins podem ver relatórios financeiros completos
    if (req.user!.role !== 'administrator') {
      return res.sendStatus(403);
    }
    
    try {
      const { dateFrom, dateTo } = req.query;
      
      // Validar e converter as datas
      let fromDate = dateFrom ? parseISO(dateFrom as string) : new Date();
      fromDate.setHours(0, 0, 0, 0);
      
      let toDate = dateTo ? parseISO(dateTo as string) : new Date();
      toDate.setHours(23, 59, 59, 999);
      
      // Obter todas as ordens de serviço concluídas (completed, invoiced, paid)
      const serviceOrders = await storageFacade.getAllServiceOrders();
      const completedOrders = serviceOrders.filter(order => 
        (order.status === 'completed' || order.status === 'invoiced' || order.status === 'paid') && 
        new Date(order.date) >= fromDate && 
        new Date(order.date) <= toDate
      );
      
      // Obter todos os registros financeiros
      const financialRecords = await storageFacade.getAllFinancialRecords();
      const filteredRecords = financialRecords.filter(record => 
        new Date(record.date) >= fromDate && 
        new Date(record.date) <= toDate
      );
      
      // Calcular receita por dia
      const days = differenceInDays(toDate, fromDate) + 1;
      
      // Se o período for grande, agrupar por mês em vez de por dia
      const groupByMonth = days > 31;
      
      if (groupByMonth) {
        // Agrupar por mês
        const monthlyData: { [key: string]: { revenue: number, expenses: number, profit: number, displayDate: string } } = {};
        
        // Processar ordens de serviço
        completedOrders.forEach(order => {
          const date = new Date(order.date);
          const monthKey = format(date, 'yyyy-MM');
          const displayDate = format(date, 'MMM yyyy');
          
          if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = { 
              revenue: 0, 
              expenses: 0, 
              profit: 0,
              displayDate
            };
          }
          
          // Usar valor administrativo se disponível, caso contrário valor de serviço
          const value = order.adminValue ?? order.serviceValue ?? 0;
          monthlyData[monthKey].revenue += value;
        });
        
        // Processar registros financeiros
        filteredRecords.forEach(record => {
          const date = new Date(record.date);
          const monthKey = format(date, 'yyyy-MM');
          
          if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = { 
              revenue: 0, 
              expenses: 0, 
              profit: 0,
              displayDate: format(date, 'MMM yyyy')
            };
          }
          
          if (record.type === 'income') {
            monthlyData[monthKey].revenue += record.amount;
          } else {
            monthlyData[monthKey].expenses += record.amount;
          }
        });
        
        // Calcular lucro
        Object.keys(monthlyData).forEach(key => {
          monthlyData[key].profit = monthlyData[key].revenue - monthlyData[key].expenses;
        });
        
        // Converter objeto em array ordenado por mês
        const result = Object.entries(monthlyData)
          .map(([date, data]) => ({
            date,
            displayDate: data.displayDate,
            revenue: data.revenue,
            expenses: data.expenses,
            profit: data.profit
          }))
          .sort((a, b) => a.date.localeCompare(b.date));
        
        res.json(result);
      } else {
        // Dados diários
        const dailyData: { [key: string]: { revenue: number, expenses: number, profit: number, displayDate: string } } = {};
        
        // Inicializar todos os dias no intervalo
        const dateRange = eachDayOfInterval({ start: fromDate, end: toDate });
        dateRange.forEach(date => {
          const dateKey = format(date, 'yyyy-MM-dd');
          dailyData[dateKey] = { 
            revenue: 0, 
            expenses: 0, 
            profit: 0,
            displayDate: format(date, 'dd/MM')
          };
        });
        
        // Processar ordens de serviço
        completedOrders.forEach(order => {
          const date = new Date(order.date);
          const dateKey = format(date, 'yyyy-MM-dd');
          
          // Usar valor administrativo se disponível, caso contrário valor de serviço
          const value = order.adminValue ?? order.serviceValue ?? 0;
          if (dailyData[dateKey]) {
            dailyData[dateKey].revenue += value;
          }
        });
        
        // Processar registros financeiros
        filteredRecords.forEach(record => {
          const date = new Date(record.date);
          const dateKey = format(date, 'yyyy-MM-dd');
          
          if (dailyData[dateKey]) {
            if (record.type === 'income') {
              dailyData[dateKey].revenue += record.amount;
            } else {
              dailyData[dateKey].expenses += record.amount;
            }
          }
        });
        
        // Calcular lucro
        Object.keys(dailyData).forEach(key => {
          dailyData[key].profit = dailyData[key].revenue - dailyData[key].expenses;
        });
        
        // Converter objeto em array ordenado por data
        const result = Object.entries(dailyData)
          .map(([date, data]) => ({
            date,
            displayDate: data.displayDate,
            revenue: data.revenue,
            expenses: data.expenses,
            profit: data.profit
          }))
          .sort((a, b) => a.date.localeCompare(b.date));
        
        res.json(result);
      }
    } catch (error) {
      logger.error('Erro ao gerar relatório de receita:', { error });
      res.status(500).json({ message: 'Erro ao gerar relatório de receita' });
    }
  });

  // Rota para relatório de técnicos
  app.get("/api/reports/technicians", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const { dateFrom, dateTo } = req.query;
      
      // Validar e converter as datas
      let fromDate = dateFrom ? parseISO(dateFrom as string) : new Date();
      fromDate.setHours(0, 0, 0, 0);
      
      let toDate = dateTo ? parseISO(dateTo as string) : new Date();
      toDate.setHours(23, 59, 59, 999);
      
      // Obter todos os usuários técnicos
      let users = await storageFacade.getAllUsers();
      const technicians = users.filter(user => user.role === 'technician');
      
      // Obter todas as ordens de serviço
      let serviceOrders = await storageFacade.getAllServiceOrders();
      
      // Filtrar por data
      serviceOrders = serviceOrders.filter(order => 
        new Date(order.date) >= fromDate && 
        new Date(order.date) <= toDate
      );
      
      // Se for um técnico, mostrar apenas seus próprios dados
      if (req.user!.role === 'technician') {
        const techData = technicians.filter(tech => tech.id === req.user!.id).map(tech => {
          // Filtrar ordens do técnico
          const techOrders = serviceOrders.filter(order => order.technicianId === tech.id);
          const completedOrders = techOrders.filter(order => order.status === 'completed' || order.status === 'invoiced' || order.status === 'paid');
          
          // Calcular total de receita (valor do técnico)
          const totalRevenue = completedOrders.reduce((sum, order) => sum + (order.serviceValue ?? 0), 0);
          
          // Contar por tipo de serviço
          const serviceTypes = {
            amassado: techOrders.filter(order => order.serviceType === 'amassado').length,
            granizo: techOrders.filter(order => order.serviceType === 'granizo').length,
            outros: techOrders.filter(order => order.serviceType === 'outros').length,
          };
          
          return {
            technicianId: tech.id,
            technicianName: tech.name,
            totalOrders: techOrders.length,
            completedOrders: completedOrders.length,
            totalRevenue,
            serviceTypes
          };
        });
        
        res.json(techData);
      } else if (req.user!.role === 'administrator') {
        // Administradores veem dados de todos os técnicos
        const techData = technicians.map(tech => {
          // Filtrar ordens do técnico
          const techOrders = serviceOrders.filter(order => order.technicianId === tech.id);
          const completedOrders = techOrders.filter(order => order.status === 'completed' || order.status === 'invoiced' || order.status === 'paid');
          
          // Calcular total de receita (valor administrativo se disponível)
          const totalRevenue = completedOrders.reduce((sum, order) => sum + (order.adminValue ?? order.serviceValue ?? 0), 0);
          
          // Contar por tipo de serviço
          const serviceTypes = {
            amassado: techOrders.filter(order => order.serviceType === 'amassado').length,
            granizo: techOrders.filter(order => order.serviceType === 'granizo').length,
            outros: techOrders.filter(order => order.serviceType === 'outros').length,
          };
          
          return {
            technicianId: tech.id,
            technicianName: tech.name,
            totalOrders: techOrders.length,
            completedOrders: completedOrders.length,
            totalRevenue,
            serviceTypes
          };
        });
        
        res.json(techData);
      } else if (req.user!.role === 'manager') {
        // Gerentes só veem técnicos relacionados a clientes atribuídos a eles
        // Recuperar os IDs de clientes permitidos para este gestor
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error });
        }
        
        // Filtrar ordens apenas para clientes permitidos
        const filteredOrders = serviceOrders.filter(order => 
          allowedClientIds.includes(order.clientId)
        );
        
        // Identificar técnicos que trabalham com esses clientes
        const technicianIds = Array.from(new Set(filteredOrders.map(order => order.technicianId)));
        
        // Preparar dados apenas para esses técnicos
        const techData = technicians
          .filter(tech => technicianIds.includes(tech.id))
          .map(tech => {
            // Filtrar ordens do técnico
            const techOrders = filteredOrders.filter(order => order.technicianId === tech.id);
            const completedOrders = techOrders.filter(order => order.status === 'completed' || order.status === 'invoiced' || order.status === 'paid');
            
            // Ocultar valores financeiros para gerentes
            const totalRevenue = 0; // Gerentes não veem valores financeiros
            
            // Contar por tipo de serviço
            const serviceTypes = {
              amassado: techOrders.filter(order => order.serviceType === 'amassado').length,
              granizo: techOrders.filter(order => order.serviceType === 'granizo').length,
              outros: techOrders.filter(order => order.serviceType === 'outros').length,
            };
            
            return {
              technicianId: tech.id,
              technicianName: tech.name,
              totalOrders: techOrders.length,
              completedOrders: completedOrders.length,
              totalRevenue,
              serviceTypes
            };
          });
        
        res.json(techData);
      } else {
        // Outros perfis não têm acesso
        res.sendStatus(403);
      }
    } catch (error) {
      logger.error('Erro ao gerar relatório de técnicos:', { error });
      res.status(500).json({ message: 'Erro ao gerar relatório de técnicos' });
    }
  });

  // Rota para exportar relatórios em PDF ou Excel
  app.get("/api/reports/export", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const { format, reportType, dateFrom, dateTo, technicianId, serviceType, status } = req.query;
      
      // Validar permissões - relatórios financeiros só para admins
      if (reportType === 'revenue' && req.user!.role !== 'administrator') {
        return res.sendStatus(403);
      }
      
      // Criar JSON com os dados de relatório
      const reportData = {
        type: reportType,
        dateRange: {
          from: dateFrom,
          to: dateTo
        },
        filters: {
          technicianId,
          serviceType,
          status
        },
        userRole: req.user!.role,
        format
      };
      
      // Enviar dados para o cliente, que fará o processamento do lado do cliente
      res.json(reportData);
    } catch (error) {
      console.error('Erro ao exportar relatório:', { error });
      res.status(500).json({ message: 'Erro ao exportar relatório' });
    }
  });

  // Rota para dashboard analytics
  app.get("/api/reports/dashboard", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Desabilitar cache HTTP para evitar 304 Not Modified
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    
    try {
      const { dateFrom, dateTo } = req.query;
      
      // Validar e converter as datas (se não fornecidas ou vazias, não aplica filtro)
      let fromDate: Date | null = null;
      let toDate: Date | null = null;
      
      if (dateFrom && dateFrom !== '') {
        fromDate = parseISO(dateFrom as string);
        fromDate.setHours(0, 0, 0, 0);
      }
      
      if (dateTo && dateTo !== '') {
        toDate = parseISO(dateTo as string);
        toDate.setHours(23, 59, 59, 999);
      }
      
      // Calcular período anterior (mesma duração) - só se houver filtro de data
      let lastPeriodStart: Date | null = null;
      let lastPeriodEnd: Date | null = null;
      
      if (fromDate && toDate) {
        const periodDuration = differenceInDays(toDate, fromDate);
        lastPeriodEnd = new Date(fromDate);
        lastPeriodEnd.setDate(lastPeriodEnd.getDate() - 1);
        lastPeriodEnd.setHours(23, 59, 59, 999);
        
        lastPeriodStart = new Date(lastPeriodEnd);
        lastPeriodStart.setDate(lastPeriodStart.getDate() - periodDuration);
        lastPeriodStart.setHours(0, 0, 0, 0);
      }
      
      // Obter todas as ordens de serviço
      let serviceOrders = await storageFacade.getAllServiceOrders();
      
      // Aplicar filtros baseados em role
      if (req.user!.role === 'technician') {
        serviceOrders = serviceOrders.filter(order => order.technicianId === req.user!.id);
      } else if (req.user!.role === 'manager') {
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error });
        }
        serviceOrders = serviceOrders.filter(order => allowedClientIds.includes(order.clientId));
      }
      
      // Filtrar ordens do período atual (se houver filtro de data)
      const currentPeriodOrders = fromDate && toDate 
        ? serviceOrders.filter(order => {
            const orderDate = new Date(order.date);
            return orderDate >= fromDate && orderDate <= toDate;
          })
        : serviceOrders; // Se não houver filtro, usa todas as ordens
      
      const currentPeriodCompleted = currentPeriodOrders.filter(order => 
        order.status === 'completed' || order.status === 'invoiced' || order.status === 'paid'
      );
      
      // Filtrar ordens do período anterior (se houver)
      const lastPeriodOrders = lastPeriodStart && lastPeriodEnd
        ? serviceOrders.filter(order => {
            const orderDate = new Date(order.date);
            return orderDate >= lastPeriodStart && orderDate <= lastPeriodEnd;
          })
        : [];
      
      const lastPeriodCompleted = lastPeriodOrders.filter(order => 
        order.status === 'completed' || order.status === 'invoiced' || order.status === 'paid'
      );
      
      // Calcular receita (usar adminValue para admins, serviceValue para técnicos, zero para gestores)
      const useAdminValue = req.user!.role === 'administrator';
      const isManager = req.user!.role === 'manager';
      
      const totalRevenue = isManager ? 0 : currentPeriodCompleted.reduce((sum, order) => {
        const value = useAdminValue ? (order.adminValue ?? order.serviceValue ?? 0) : (order.serviceValue ?? 0);
        return sum + value;
      }, 0);
      
      const lastPeriodRevenue = isManager ? 0 : lastPeriodCompleted.reduce((sum, order) => {
        return sum + (useAdminValue ? (order.adminValue ?? order.serviceValue ?? 0) : (order.serviceValue ?? 0));
      }, 0);
      
      // Calcular valor médio por ordem
      const avgOrderValue = isManager ? 0 : (currentPeriodCompleted.length > 0 ? totalRevenue / currentPeriodCompleted.length : 0);
      const lastAvgOrderValue = isManager ? 0 : (lastPeriodCompleted.length > 0 ? lastPeriodRevenue / lastPeriodCompleted.length : 0);
      const avgOrderValueChange = isManager ? 0 : (lastAvgOrderValue > 0 
        ? parseFloat((((avgOrderValue - lastAvgOrderValue) / lastAvgOrderValue) * 100).toFixed(2))
        : 0);
      
      // Calcular taxa de conclusão
      const completionRate = currentPeriodOrders.length > 0 
        ? parseFloat(((currentPeriodCompleted.length / currentPeriodOrders.length) * 100).toFixed(2))
        : 0;
      
      const lastCompletionRate = lastPeriodOrders.length > 0 
        ? parseFloat(((lastPeriodCompleted.length / lastPeriodOrders.length) * 100).toFixed(2))
        : 0;
      
      const completionRateChange = parseFloat((completionRate - lastCompletionRate).toFixed(2));
      
      // Calcular estatísticas adicionais
      // 1. Tempo médio de conclusão (em dias)
      let avgCompletionTime = 0;
      if (currentPeriodCompleted.length > 0) {
        const completionTimes = currentPeriodCompleted.map(order => {
          const orderDate = new Date(order.date);
          const createdDate = new Date(order.createdAt);
          return differenceInDays(orderDate, createdDate);
        });
        avgCompletionTime = Math.round(completionTimes.reduce((sum, time) => sum + time, 0) / completionTimes.length);
      }
      
      // 2. Novos clientes no período (se houver filtro de data)
      const allClients = await storageFacade.getAllClients();
      const newClients = fromDate && toDate 
        ? allClients.filter(client => {
            const clientCreated = new Date(client.createdAt);
            return clientCreated >= fromDate && clientCreated <= toDate;
          }).length
        : 0; // Sem filtro de data, não calcula novos clientes
      
      // 3. Taxa de retorno (clientes com mais de uma ordem)
      const clientOrderCounts = new Map<number, number>();
      currentPeriodOrders.forEach(order => {
        clientOrderCounts.set(order.clientId, (clientOrderCounts.get(order.clientId) || 0) + 1);
      });
      const returningClients = Array.from(clientOrderCounts.values()).filter(count => count > 1).length;
      const returnRate = clientOrderCounts.size > 0 ? parseFloat(((returningClients / clientOrderCounts.size) * 100).toFixed(2)) : 0;
      
      // 4. Produtividade (taxa de conclusão ponderada)
      const productivity = completionRate;
      
      // 5. Top Clientes (por valor total gasto)
      const clientStats = new Map<number, { name: string, totalSpent: number, totalOrders: number, location: string }>();
      
      // FIX N+1: Use eager-loaded client data from order.client instead of array.find()
      for (const order of currentPeriodCompleted) {
        const client = order.client;
        if (client) {
          const value = isManager ? 0 : (useAdminValue ? (order.adminValue ?? order.serviceValue ?? 0) : (order.serviceValue ?? 0));
          const existing = clientStats.get(order.clientId);
          
          if (existing) {
            existing.totalSpent += value;
            existing.totalOrders += 1;
          } else {
            clientStats.set(order.clientId, {
              name: client.name,
              totalSpent: value,
              totalOrders: 1,
              location: client.location || 'N/A'
            });
          }
        }
      }
      
      const topClients = Array.from(clientStats.entries())
        .map(([id, stats]) => ({ id, ...stats }))
        .sort((a, b) => b.totalSpent - a.totalSpent)
        .slice(0, 5);
      
      // 6. Serviços Populares
      const serviceTypeCounts = new Map<string, number>();
      currentPeriodOrders.forEach(order => {
        const type = order.serviceType || 'outros';
        serviceTypeCounts.set(type, (serviceTypeCounts.get(type) || 0) + 1);
      });
      
      const totalServices = currentPeriodOrders.length || 1;
      const popularServices = Array.from(serviceTypeCounts.entries())
        .map(([type, count]) => ({
          type,
          name: type === 'amassado' ? 'Reparação de Amassados' : 
                type === 'granizo' ? 'Danos por Granizo' : 
                'Outros Serviços',
          count,
          percentage: parseFloat(((count / totalServices) * 100).toFixed(2))
        }))
        .sort((a, b) => b.count - a.count);
      
      res.json({
        totalRevenue,
        lastPeriodRevenue,
        totalOrders: currentPeriodOrders.length,
        lastPeriodOrders: lastPeriodOrders.length,
        avgOrderValue: parseFloat(avgOrderValue.toFixed(2)),
        avgOrderValueChange: parseFloat(avgOrderValueChange.toFixed(2)),
        completionRate,
        completionRateChange,
        stats: {
          avgCompletionTime,
          returnRate,
          newClients,
          productivity
        },
        topClients,
        popularServices
      });
    } catch (error) {
      logger.error('Erro ao gerar dashboard analytics:', { error });
      res.status(500).json({ message: 'Erro ao gerar dashboard analytics' });
    }
  });

  // Rota para análise de tendências
  app.get("/api/reports/trends", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Desabilitar cache HTTP para evitar 304 Not Modified
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    
    try {
      const { dateFrom, dateTo } = req.query;
      
      // Validar e converter as datas
      let fromDate = dateFrom ? parseISO(dateFrom as string) : new Date();
      fromDate.setHours(0, 0, 0, 0);
      
      let toDate = dateTo ? parseISO(dateTo as string) : new Date();
      toDate.setHours(23, 59, 59, 999);
      
      // Obter todas as ordens de serviço
      let serviceOrders = await storageFacade.getAllServiceOrders();
      
      // Aplicar filtros baseados em role
      if (req.user!.role === 'technician') {
        serviceOrders = serviceOrders.filter(order => order.technicianId === req.user!.id);
      } else if (req.user!.role === 'manager') {
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error });
        }
        serviceOrders = serviceOrders.filter(order => allowedClientIds.includes(order.clientId));
      }
      
      // Filtrar por período
      const completedOrders = serviceOrders.filter(order => {
        const orderDate = new Date(order.date);
        return (order.status === 'completed' || order.status === 'paid') && orderDate >= fromDate && orderDate <= toDate;
      });
      
      // Agrupar por dia
      const dailyData: { [key: string]: { revenue: number, orders: number } } = {};
      
      // Inicializar todos os dias no intervalo
      const dateRange = eachDayOfInterval({ start: fromDate, end: toDate });
      dateRange.forEach(date => {
        const dateKey = format(date, 'yyyy-MM-dd');
        dailyData[dateKey] = { revenue: 0, orders: 0 };
      });
      
      // Usar adminValue para admins, serviceValue para técnicos, zero para gestores
      const useAdminValue = req.user!.role === 'administrator';
      const isManager = req.user!.role === 'manager';
      
      // Processar ordens concluídas
      completedOrders.forEach(order => {
        const dateKey = format(new Date(order.date), 'yyyy-MM-dd');
        if (dailyData[dateKey]) {
          // Gestores não veem valores financeiros, apenas contagem de ordens
          if (!isManager) {
            dailyData[dateKey].revenue += useAdminValue ? (order.adminValue ?? order.serviceValue ?? 0) : (order.serviceValue ?? 0);
          }
          dailyData[dateKey].orders += 1;
        }
      });
      
      // Converter para array
      const dailyRevenue = Object.entries(dailyData)
        .map(([date, data]) => ({
          date,
          revenue: isManager ? 0 : data.revenue,
          orders: data.orders
        }))
        .sort((a, b) => a.date.localeCompare(b.date));
      
      res.json({ dailyRevenue });
    } catch (error) {
      logger.error('Erro ao gerar análise de tendências:', { error });
      res.status(500).json({ message: 'Erro ao gerar análise de tendências' });
    }
  });

  // Rota para performance de técnicos
  app.get("/api/reports/technicians-performance", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Desabilitar cache HTTP para evitar 304 Not Modified
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    
    try {
      const { dateFrom, dateTo } = req.query;
      
      // Validar e converter as datas
      let fromDate = dateFrom ? parseISO(dateFrom as string) : new Date();
      fromDate.setHours(0, 0, 0, 0);
      
      let toDate = dateTo ? parseISO(dateTo as string) : new Date();
      toDate.setHours(23, 59, 59, 999);
      
      // Obter todas as ordens de serviço
      let serviceOrders = await storageFacade.getAllServiceOrders();
      
      // Aplicar filtros baseados em role
      if (req.user!.role === 'technician') {
        serviceOrders = serviceOrders.filter(order => order.technicianId === req.user!.id);
      } else if (req.user!.role === 'manager') {
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error });
        }
        serviceOrders = serviceOrders.filter(order => allowedClientIds.includes(order.clientId));
      }
      
      // Filtrar por período
      const periodOrders = serviceOrders.filter(order => {
        const orderDate = new Date(order.date);
        return orderDate >= fromDate && orderDate <= toDate;
      });
      
      const completedOrders = periodOrders.filter(order => 
        order.status === 'completed' || order.status === 'invoiced' || order.status === 'paid'
      );
      
      // Usar adminValue para admins, serviceValue para técnicos, zero para gestores
      const useAdminValue = req.user!.role === 'administrator';
      const isManager = req.user!.role === 'manager';
      
      // Calcular métricas
      const totalRevenue = isManager ? 0 : completedOrders.reduce((sum, order) => {
        return sum + (useAdminValue ? (order.adminValue ?? order.serviceValue ?? 0) : (order.serviceValue ?? 0));
      }, 0);
      
      const totalOrders = periodOrders.length;
      const completedOrdersCount = completedOrders.length;
      const pendingOrders = periodOrders.filter(order => order.status === 'pending').length;
      const cancelledOrders = periodOrders.filter(order => order.status === 'cancelled').length;
      
      const completionRate = totalOrders > 0 ? (completedOrdersCount / totalOrders) * 100 : 0;
      const avgOrderValue = isManager ? 0 : (completedOrdersCount > 0 ? totalRevenue / completedOrdersCount : 0);
      
      // Contar por tipo de serviço
      const amassadoCount = periodOrders.filter(order => order.serviceType === 'amassado').length;
      const granizoCount = periodOrders.filter(order => order.serviceType === 'granizo').length;
      const outrosCount = periodOrders.filter(order => order.serviceType === 'outros').length;
      
      const metrics = [
        { name: "Total Orders", value: totalOrders },
        { name: "Completed Orders", value: completedOrdersCount },
        { name: "Pending Orders", value: pendingOrders },
        { name: "Cancelled Orders", value: cancelledOrders },
        { name: "Completion Rate", value: parseFloat(completionRate.toFixed(2)) },
        { name: "Average Order Value", value: parseFloat(avgOrderValue.toFixed(2)) },
        { name: "Total Revenue", value: parseFloat(totalRevenue.toFixed(2)) },
        { name: "Dent Repairs", value: amassadoCount },
        { name: "Hail Damage", value: granizoCount },
        { name: "Other Services", value: outrosCount }
      ];
      
      // Calcular Top Técnicos (para admins e managers)
      let topTechnicians: any[] = [];
      if (req.user!.role === 'administrator' || req.user!.role === 'manager') {
        const users = await storageFacade.getAllUsers();
        const technicians = users.filter(user => user.role === 'technician');
        
        const technicianStats = technicians.map(tech => {
          const techOrders = periodOrders.filter(order => order.technicianId === tech.id);
          const techCompleted = completedOrders.filter(order => order.technicianId === tech.id);
          
          const techRevenue = isManager ? 0 : techCompleted.reduce((sum, order) => {
            return sum + (useAdminValue ? (order.adminValue ?? order.serviceValue ?? 0) : (order.serviceValue ?? 0));
          }, 0);
          
          const techCompletionRate = techOrders.length > 0 ? (techCompleted.length / techOrders.length) * 100 : 0;
          
          return {
            id: tech.id,
            name: tech.name,
            completedOrders: techCompleted.length,
            revenue: techRevenue,
            performanceScore: parseFloat(techCompletionRate.toFixed(2))
          };
        });
        
        topTechnicians = technicianStats
          .sort((a, b) => b.revenue - a.revenue)
          .slice(0, 5);
      }
      
      res.json({ metrics, topTechnicians });
    } catch (error) {
      logger.error('Erro ao gerar performance de técnicos:', { error });
      res.status(500).json({ message: 'Erro ao gerar performance de técnicos' });
    }
  });

  // Rota para resumo de relatórios (compatível com Flutter)
  app.get("/api/reports/summary", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Desabilitar cache HTTP para evitar 304 Not Modified
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    
    try {
      const { period, startDate, endDate, dateFrom, dateTo } = req.query;
      
      // Calcular datas com base no período
      let fromDate: Date | null = null;
      let toDate: Date | null = null;
      
      // Prioridade: dateFrom/dateTo (web) > startDate/endDate (flutter) > period
      if (dateFrom && dateFrom !== '' && dateTo && dateTo !== '') {
        fromDate = parseISO(dateFrom as string);
        fromDate.setHours(0, 0, 0, 0);
        toDate = parseISO(dateTo as string);
        toDate.setHours(23, 59, 59, 999);
      } else if (startDate && startDate !== '' && endDate && endDate !== '') {
        // Usar datas customizadas se fornecidas (Flutter)
        fromDate = parseISO(startDate as string);
        fromDate.setHours(0, 0, 0, 0);
        toDate = parseISO(endDate as string);
        toDate.setHours(23, 59, 59, 999);
      } else if (period && period !== 'all') {
        // Calcular com base no período
        toDate = new Date();
        toDate.setHours(23, 59, 59, 999);
        fromDate = new Date();
        fromDate.setHours(0, 0, 0, 0);
        
        switch (period) {
          case 'week':
            fromDate.setDate(fromDate.getDate() - 7);
            break;
          case 'month':
            fromDate.setMonth(fromDate.getMonth() - 1);
            break;
          case 'quarter':
            fromDate.setMonth(fromDate.getMonth() - 3);
            break;
          case 'year':
            fromDate.setFullYear(fromDate.getFullYear() - 1);
            break;
          case 'day':
            // Último dia (hoje)
            break;
        }
      }
      // Se nenhum filtro foi aplicado, fromDate e toDate ficam null = retorna tudo
      
      // Obter todas as ordens de serviço
      let serviceOrders = await storageFacade.getAllServiceOrders();
      
      // Aplicar filtros baseados em role
      if (req.user!.role === 'technician') {
        serviceOrders = serviceOrders.filter(order => order.technicianId === req.user!.id);
      } else if (req.user!.role === 'manager') {
        let allowedClientIds: number[] = [];
        try {
          if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
            allowedClientIds = parseClientAccess(req.user!.clientAccess);
          }
        } catch (error) {
          logger.warn('Error parsing clientAccess for manager', { error });
        }
        serviceOrders = serviceOrders.filter(order => allowedClientIds.includes(order.clientId));
      }
      
      // Filtrar ordens do período (se houver filtro de data)
      const periodOrders = fromDate && toDate
        ? serviceOrders.filter(order => {
            const orderDate = new Date(order.date);
            return orderDate >= fromDate && orderDate <= toDate;
          })
        : serviceOrders; // Se não houver filtro, usa todas as ordens
      
      const completedOrders = periodOrders.filter(order => 
        order.status === 'completed' || order.status === 'invoiced' || order.status === 'paid'
      );
      
      // Calcular receita (usar adminValue para admins, serviceValue para técnicos, zero para gestores)
      const useAdminValue = req.user!.role === 'administrator';
      const isManager = req.user!.role === 'manager';
      
      const totalRevenue = isManager ? 0 : completedOrders.reduce((sum, order) => {
        const value = useAdminValue ? (order.adminValue ?? order.serviceValue ?? 0) : (order.serviceValue ?? 0);
        return sum + value;
      }, 0);
      
      // Calcular valor médio por ordem
      const avgOrderValue = isManager ? 0 : (completedOrders.length > 0 ? totalRevenue / completedOrders.length : 0);
      
      // Calcular taxa de conclusão
      const completionRate = periodOrders.length > 0 
        ? parseFloat(((completedOrders.length / periodOrders.length) * 100).toFixed(2))
        : 0;
      
      // Calcular tempo médio de conclusão (em dias)
      let avgCompletionTime = 0;
      if (completedOrders.length > 0) {
        const completionTimes = completedOrders.map(order => {
          const orderDate = new Date(order.date);
          const createdDate = new Date(order.createdAt);
          return differenceInDays(orderDate, createdDate);
        });
        avgCompletionTime = Math.round(completionTimes.reduce((sum, time) => sum + time, 0) / completionTimes.length);
      }
      
      // Encontrar tipo de serviço mais popular
      const serviceTypeCounts = new Map<string, number>();
      periodOrders.forEach(order => {
        const type = order.serviceType || 'outros';
        serviceTypeCounts.set(type, (serviceTypeCounts.get(type) || 0) + 1);
      });
      
      let topServiceType: string | null = null;
      let maxServiceCount = 0;
      serviceTypeCounts.forEach((count, type) => {
        if (count > maxServiceCount) {
          maxServiceCount = count;
          topServiceType = type;
        }
      });
      
      // Encontrar técnico com mais ordens concluídas (se não for técnico)
      let topTechnician: string | null = null;
      if (req.user!.role !== 'technician' && completedOrders.length > 0) {
        const technicianCounts = new Map<number, { name: string, count: number }>();
        
        for (const order of completedOrders) {
          if (order.technician?.name) {
            const existing = technicianCounts.get(order.technicianId);
            if (existing) {
              existing.count += 1;
            } else {
              technicianCounts.set(order.technicianId, { name: order.technician.name, count: 1 });
            }
          }
        }
        
        let maxTechCount = 0;
        technicianCounts.forEach((data) => {
          if (data.count > maxTechCount) {
            maxTechCount = data.count;
            topTechnician = data.name;
          }
        });
      }
      
      // Encontrar cliente com mais ordens
      let topClient: string | null = null;
      if (periodOrders.length > 0) {
        const clientCounts = new Map<number, { name: string, count: number }>();
        
        for (const order of periodOrders) {
          if (order.client?.name) {
            const existing = clientCounts.get(order.clientId);
            if (existing) {
              existing.count += 1;
            } else {
              clientCounts.set(order.clientId, { name: order.client.name, count: 1 });
            }
          }
        }
        
        let maxClientCount = 0;
        clientCounts.forEach((data) => {
          if (data.count > maxClientCount) {
            maxClientCount = data.count;
            topClient = data.name;
          }
        });
      }
      
      res.json({
        totalOrders: periodOrders.length,
        totalRevenue: parseFloat(totalRevenue.toFixed(2)),
        avgOrderValue: parseFloat(avgOrderValue.toFixed(2)),
        completionRate,
        avgCompletionTime,
        topServiceType,
        topTechnician,
        topClient
      });
    } catch (error) {
      logger.error('Erro ao gerar resumo de relatórios:', { error });
      res.status(500).json({ message: 'Erro ao gerar resumo de relatórios' });
    }
  });
}