import { useRoute, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, MapPin, Calendar, Car, FileText, Euro, User as UserIcon } from "lucide-react";
import { useEffect } from "react";
import { Link } from "wouter";
import { type Client, type ServiceOrder, type User as UserType } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { useTranslation } from "react-i18next";
import { serviceTypeColors, statusColors } from "@/lib/service-order-status";

type ServiceOrderWithDetails = ServiceOrder & {
  client: Client;
  technician: UserType;
};

export default function ClientDetails() {
  // Using absolute paths
  const [match, params] = useRoute("/producao/clientes/:id");
  const id = params?.id;
  const { user } = useAuth();
  const { t } = useTranslation();
  
  
  const { data: client, isLoading: clientLoading } = useQuery({
    queryKey: ['/api/clients', id],
    queryFn: async () => {
      const response = await apiRequest(`/api/clients/${id}`, "GET");
      return response.json();
    },
    enabled: !!id,
  });

  const { data: serviceOrders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['/api/service-orders', 'client', id],
    queryFn: async () => {
      const response = await apiRequest(`/api/service-orders/client/${id}`, "GET");
      return response.json();
    },
    enabled: !!id,
  });

  if (clientLoading || ordersLoading) {
    return (
      <div className="p-4 space-y-4 pb-24">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded"></div>
          <div className="h-32 bg-gray-200 rounded-xl"></div>
          <div className="h-20 bg-gray-200 rounded-xl"></div>
          <div className="h-20 bg-gray-200 rounded-xl"></div>
          <div className="h-20 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="p-4 pb-24">
        <div className="flex items-center space-x-3 mb-6">
          <Link to="/producao/clientes">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t('common.back')}
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="p-8 text-center">
            <div className="text-gray-500">{t('clients.notFound')}</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Calcular estatísticas
  const ordersArray = Array.isArray(serviceOrders) ? serviceOrders : [];
  const totalOrders = ordersArray.length;
  const completedOrders = ordersArray.filter((order: any) => order.status === 'completed').length;
  // Pending orders = orders NOT in final states (completed, invoiced, paid)
  const pendingOrders = ordersArray.filter((order: any) => 
    !['completed', 'invoiced', 'paid'].includes(order.status)
  ).length;
  
  // Para administradores, usar preço administrativo quando disponível
  const getOrderValue = (order: any) => {
    if (user?.role === 'administrator' && order.adminValue) {
      return parseFloat(order.adminValue.toString());
    }
    return parseFloat(order.serviceValue.toString());
  };
  
  const totalRevenue = ordersArray
    .filter((order: any) => order.status === 'completed')
    .reduce((sum: number, order: any) => sum + getOrderValue(order), 0);

  return (
    <div className="p-4 space-y-6 pb-24">
      {/* Header */}
      <div className="flex items-center space-x-3">
        <Link to="/producao/clientes">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t('common.back')}
          </Button>
        </Link>
      </div>

      {/* Client Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <UserIcon className="h-5 w-5" />
            <span>{client.name}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2 text-gray-600">
            <MapPin className="h-4 w-4" />
            <span>{client.location}</span>
          </div>
          <div className="flex items-center space-x-2 text-gray-600">
            <Calendar className="h-4 w-4" />
            <span>{t('clients.clientSince')} {new Date(client.createdAt).toLocaleDateString('pt-BR')}</span>
          </div>
        </CardContent>
      </Card>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{totalOrders}</div>
            <div className="text-sm text-gray-500">{t('clients.totalOrders')}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">€{totalRevenue.toFixed(2)}</div>
            <div className="text-sm text-gray-500">{t('clients.totalRevenue')}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{completedOrders}</div>
            <div className="text-sm text-gray-500">{t('clients.completed')}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">{pendingOrders}</div>
            <div className="text-sm text-gray-500">{t('clients.pending')}</div>
          </CardContent>
        </Card>
      </div>

      {/* Service History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>{t('clients.serviceHistory')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {ordersArray.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {t('clients.noServiceFound')}
            </div>
          ) : (
            <div className="space-y-4">
              {ordersArray
                .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map((order: any) => (
                <div key={order.id} className="border rounded-lg p-4 space-y-3">
                  {/* Order Header */}
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <Car className="h-4 w-4 text-gray-500" />
                        <span className="font-medium">{order.vehicle}</span>
                        {order.plate && (
                          <span className="text-sm text-gray-500">- {order.plate}</span>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-500">
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(order.date).toLocaleDateString('pt-BR')}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center space-x-1">
                        <Euro className="h-4 w-4 text-green-600" />
                        <span className="font-semibold text-lg">
                          {user?.role === 'administrator' && order.adminValue ? order.adminValue : order.serviceValue}
                        </span>
                      </div>
                      {user?.role === 'administrator' && order.adminValue && (
                        <div className="text-xs text-gray-500 mt-1">
                          {t('clients.baseValue')}: €{order.serviceValue}
                        </div>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {/* Order Details */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Badge className={serviceTypeColors[order.serviceType as keyof typeof serviceTypeColors]}>
                        {t(`serviceOrders.serviceTypes.${order.serviceType}`)}
                      </Badge>
                      <Badge className={statusColors[order.status as keyof typeof statusColors]}>
                        {t(`serviceOrders.status.${order.status}`)}
                      </Badge>
                    </div>
                  </div>

                  {/* Technician */}
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <UserIcon className="h-3 w-3" />
                    <span>{t('common.technician')}: {order.technician?.name || 'N/A'}</span>
                  </div>

                  {/* Additional Details */}
                  {order.chassis && (
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">{t('common.chassis')}:</span> {order.chassis}
                    </div>
                  )}

                  {order.adminValue && (
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">{t('common.adminValue')}:</span> €{order.adminValue}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}