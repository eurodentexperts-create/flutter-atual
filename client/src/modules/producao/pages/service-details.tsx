import { useRoute, useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, MapPin, Calendar, Car, FileText, Euro, User as UserIcon, Phone, Hash, Edit, Trash2, Clock, History, ChevronLeft, ChevronRight, X, ZoomIn, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { type ServiceOrder, type Client, type User as UserType, type InsertServiceOrder } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "react-i18next";
import { 
  statusLabels, 
  statusColors, 
  serviceTypeColors,
  canChangeStatus, 
  getAvailableStatuses,
  type ServiceOrderStatus,
  type UserRole 
} from "@/lib/service-order-status";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";

type ServiceOrderWithDetails = ServiceOrder & {
  client: Client;
  technician: UserType;
};

const serviceTypeLabels = {
  amassado: "serviceOrders.types.damaged",
  granizo: "serviceOrders.types.hail", 
  outros: "serviceOrders.types.others"
};

const getVehiclePartsOptions = (t: any) => [
  { value: "leftMudguard", label: t('vehicleParts.leftMudguard') },
  { value: "hood", label: t('vehicleParts.hood') },
  { value: "rightMudguard", label: t('vehicleParts.rightMudguard') },
  { value: "leftColumn", label: t('vehicleParts.leftColumn') },
  { value: "roof", label: t('vehicleParts.roof') },
  { value: "rightColumn", label: t('vehicleParts.rightColumn') },
  { value: "leftFrontDoor", label: t('vehicleParts.leftFrontDoor') },
  { value: "rightFrontDoor", label: t('vehicleParts.rightFrontDoor') },
  { value: "leftRearDoor", label: t('vehicleParts.leftRearDoor') },
  { value: "upperTrunk", label: t('vehicleParts.upperTrunk') },
  { value: "rightRearDoor", label: t('vehicleParts.rightRearDoor') },
  { value: "leftSide", label: t('vehicleParts.leftSide') },
  { value: "lowerTrunk", label: t('vehicleParts.lowerTrunk') },
  { value: "rightSide", label: t('vehicleParts.rightSide') },
];



export default function ServiceDetails() {
  // Using absolute paths
  const [match, params] = useRoute("/producao/servicos/:id");
  const id = params?.id;
  const { toast } = useToast();
  const { user } = useAuth();
  const { t } = useTranslation();
  
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editFormData, setEditFormData] = useState<Partial<InsertServiceOrder>>({});
  const [editImages, setEditImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [editWorkedParts, setEditWorkedParts] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);
  
  const { data: serviceOrder, isLoading } = useQuery({
    queryKey: ['/api/service-orders', id],
    queryFn: async () => {
      const response = await apiRequest(`/api/service-orders/${id}`, "GET");
      return response.json();
    },
    enabled: !!id,
  });

  const { data: clients = [] } = useQuery<any[]>({
    queryKey: ['/api/clients'],
    enabled: showEditDialog,
  });

  const { data: technicians = [] } = useQuery<UserType[]>({
    queryKey: ['/api/users/technicians'],
    queryFn: async () => {
      const response = await apiRequest('/api/users', "GET");
      const users = await response.json();
      return users.filter((user: UserType) => user.role === 'technician' || user.role === 'administrator');
    },
    enabled: showEditDialog,
  });


  // Parse images se for string JSON
  let parsedImages: string[] = [];
  if (serviceOrder?.images) {
    try {
      if (typeof serviceOrder.images === 'string') {
        // Remove escape characters if present
        let cleanImageString = serviceOrder.images;
        if (cleanImageString.startsWith('"') && cleanImageString.endsWith('"')) {
          cleanImageString = cleanImageString.slice(1, -1);
        }
        // Parse the JSON string with proper unescaping
        const parsed = JSON.parse(cleanImageString.replace(/\\"/g, '"'));
        parsedImages = Array.isArray(parsed) ? parsed : [];
      } else if (Array.isArray(serviceOrder.images)) {
        parsedImages = serviceOrder.images;
      }
    } catch (error) {
      // Error handling: failed to parse images
      parsedImages = [];
    }
  }

  // Parse workedParts se for string JSON
  let parsedWorkedParts: string[] = [];
  if (serviceOrder?.workedParts) {
    try {
      if (typeof serviceOrder.workedParts === 'string') {
        // Remove escape characters if present
        let cleanWorkedPartsString = serviceOrder.workedParts;
        if (cleanWorkedPartsString.startsWith('"') && cleanWorkedPartsString.endsWith('"')) {
          cleanWorkedPartsString = cleanWorkedPartsString.slice(1, -1);
        }
        // Parse the JSON string with proper unescaping
        const parsed = JSON.parse(cleanWorkedPartsString.replace(/\\"/g, '"'));
        parsedWorkedParts = Array.isArray(parsed) ? parsed : [];
      } else if (Array.isArray(serviceOrder.workedParts)) {
        parsedWorkedParts = serviceOrder.workedParts;
      }
    } catch (error) {
      // Error handling: failed to parse worked parts
      parsedWorkedParts = [];
    }
  }

  // Navegação por teclado na galeria
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!selectedImage || parsedImages.length <= 1) return;

      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          if (currentImageIndex > 0) {
            const newIndex = currentImageIndex - 1;
            setCurrentImageIndex(newIndex);
            setSelectedImage(parsedImages[newIndex]);
          }
          break;
        case 'ArrowRight':
          event.preventDefault();
          if (currentImageIndex < parsedImages.length - 1) {
            const newIndex = currentImageIndex + 1;
            setCurrentImageIndex(newIndex);
            setSelectedImage(parsedImages[newIndex]);
          }
          break;
        case 'Escape':
          event.preventDefault();
          setSelectedImage(null);
          break;
      }
    };

    if (selectedImage) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [selectedImage, currentImageIndex, parsedImages]);

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(`/api/service-orders/${id}`, 'DELETE');
    },
    onSuccess: () => {
      toast({
        title: t('serviceOrders.deleted'),
        description: t('serviceOrders.deleted'),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/service-orders'] });
      window.location.href = '/producao/servicos';
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: error.message || t('errors.deleteServiceOrder'),
        variant: "destructive",
      });
    },
  });

  const editMutation = useMutation({
    mutationFn: async (data: Partial<InsertServiceOrder>) => {
      // Combinar imagens existentes com novas
      const allImages = [...editImages];
      
      // Converter novas imagens para base64
      for (const file of newImages) {
        const base64 = await convertToBase64(file);
        allImages.push(base64);
      }
      
      const updateData = {
        ...data,
        images: JSON.stringify(allImages),
        workedParts: editWorkedParts.length > 0 ? JSON.stringify(editWorkedParts) : null
      };
      
      const response = await apiRequest(`/api/service-orders/${id}`, 'PUT', updateData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('serviceOrders.updated'),
        description: t('serviceOrders.updated'),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/service-orders'] });
      setShowEditDialog(false);
      setNewImages([]);
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: error.message || t('errors.updateServiceOrder'),
        variant: "destructive",
      });
    },
  });

  // Mutation para alterar status da ordem de serviço
  const statusMutation = useMutation({
    mutationFn: async (newStatus: ServiceOrderStatus) => {
      const response = await apiRequest(`/api/service-orders/${id}`, 'PUT', {
        status: newStatus
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('serviceOrders.statusChanged'),
        description: t('serviceOrders.statusChanged'),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/service-orders'] });
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: error.message || t('errors.updateStatus'),
        variant: "destructive",
      });
    },
  });

  // Função para alterar status
  const handleStatusChange = (newStatus: ServiceOrderStatus) => {
    if (!serviceOrder || !user) return;
    
    const currentStatus = serviceOrder.status as ServiceOrderStatus;
    const userRole = user.role as UserRole;
    
    if (canChangeStatus(currentStatus, newStatus, userRole)) {
      statusMutation.mutate(newStatus);
    } else {
      toast({
        title: t('errors.forbidden'),
        description: t('errors.noPermissionStatus'),
        variant: "destructive",
      });
    }
  };

  // Função para converter arquivo para base64
  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleEdit = () => {
    setEditFormData({
      clientId: serviceOrder.clientId,
      technicianId: serviceOrder.technicianId,
      vehicle: serviceOrder.vehicle,
      plate: serviceOrder.plate,
      chassis: serviceOrder.chassis,
      serviceType: serviceOrder.serviceType,
      awCount: serviceOrder.awCount,
      serviceValue: serviceOrder.serviceValue,
      adminValue: serviceOrder.adminValue,
      status: serviceOrder.status,
    });
    
    // Carregar imagens existentes
    setEditImages(parsedImages);
    setNewImages([]);
    
    // Carregar workedParts existentes
    setEditWorkedParts(parsedWorkedParts);
    
    setShowEditDialog(true);
  };

  const handleRemoveExistingImage = (index: number) => {
    setEditImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddNewImages = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const newFileArray = Array.from(files);
      setNewImages(prev => [...prev, ...newFileArray]);
    }
  };

  const handleRemoveNewImage = (index: number) => {
    setNewImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation for worked parts when service type is "amassado"
    if (editFormData.serviceType === 'amassado' && editWorkedParts.length === 0) {
      toast({
        title: t('common.error'),
        description: t('services.selectWorkedParts'),
        variant: "destructive",
      });
      return;
    }
    
    editMutation.mutate(editFormData);
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-4 pb-24">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded"></div>
          <div className="h-32 bg-muted rounded-xl"></div>
          <div className="h-20 bg-muted rounded-xl"></div>
          <div className="h-20 bg-muted rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (!serviceOrder) {
    return (
      <div className="p-4 pb-24">
        <div className="flex items-center space-x-3 mb-6">
          <Link to="/producao/servicos">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t('common.back')}
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="p-8 text-center">
            <div className="text-muted-foreground">{t('serviceOrders.notFound')}</div>
          </CardContent>
        </Card>
      </div>
    );
  }



  return (
    <div className="p-4 space-y-6 pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <Link to="/producao/servicos">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t('common.back')}
          </Button>
        </Link>
        
        {/* Action Buttons - Hidden for managers */}
        {user?.role !== 'manager' && (
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            <Button variant="outline" size="sm" onClick={handleEdit} className="flex-1 sm:flex-none">
              <Edit className="h-4 w-4 mr-2" />
              {t('common.edit')}
            </Button>
            <Button 
              variant="destructive" 
              size="sm"
              onClick={() => setShowDeleteDialog(true)}
              disabled={deleteMutation.isPending}
              className="flex-1 sm:flex-none"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {t('common.delete')}
            </Button>
          </div>
        )}
      </div>

      {/* Service Order Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5" />
              <span>OS #{serviceOrder.id}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className={statusColors[serviceOrder.status as ServiceOrderStatus]}>
                {t(statusLabels[serviceOrder.status as ServiceOrderStatus])}
              </Badge>
              
              {/* Seletor de Status - só aparece se o usuário pode alterar */}
              {user && getAvailableStatuses(serviceOrder.status as ServiceOrderStatus, user.role as UserRole).length > 0 && (
                <Select 
                  value={serviceOrder.status} 
                  onValueChange={(value) => handleStatusChange(value as ServiceOrderStatus)}
                  disabled={statusMutation.isPending}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder={t('serviceOrders.changeStatus')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={serviceOrder.status}>
                      {t(statusLabels[serviceOrder.status as ServiceOrderStatus])} ({t('common.current')})
                    </SelectItem>
                    {getAvailableStatuses(serviceOrder.status as ServiceOrderStatus, user.role as UserRole).map((status) => (
                      <SelectItem key={status} value={status}>
                        {t(statusLabels[status])}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>{new Date(serviceOrder.date).toLocaleDateString('pt-BR')}</span>
          </div>
          <div className="flex items-center space-x-2 text-muted-foreground">
            <Badge className={serviceTypeColors[serviceOrder.serviceType as keyof typeof serviceTypeColors]}>
              {t(serviceTypeLabels[serviceOrder.serviceType as keyof typeof serviceTypeLabels])}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Client Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <UserIcon className="h-5 w-5" />
            <span>{t('common.client')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <h4 className="font-semibold text-lg">{serviceOrder.client.name}</h4>
          </div>
          <div className="flex items-center space-x-2 text-muted-foreground">
            <MapPin className="h-4 w-4" />
            <span>{serviceOrder.client.location}</span>
          </div>
        </CardContent>
      </Card>

      {/* Vehicle Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Car className="h-5 w-5" />
            <span>{t('common.vehicle')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-3">
            <div>
              <span className="font-medium text-foreground">{t('serviceOrders.vehicle')}:</span>
              <span className="ml-2">{serviceOrder.vehicle}</span>
            </div>
            {serviceOrder.plate && (
              <div>
                <span className="font-medium text-foreground">{t('common.plate')}:</span>
                <span className="ml-2">{serviceOrder.plate}</span>
              </div>
            )}
            {serviceOrder.chassis && (
              <div>
                <span className="font-medium text-foreground">{t('common.chassis')}:</span>
                <span className="ml-2">{serviceOrder.chassis}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Service Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>{t('serviceOrders.serviceDetails')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <div className="flex items-center justify-between">
              <span className="font-medium text-foreground">{t('common.serviceValue')}:</span>
              <div className="flex items-center space-x-1">
                <Euro className="h-4 w-4 text-green-600" />
                <span className="font-semibold text-lg text-green-600">{serviceOrder.serviceValue}</span>
              </div>
            </div>
            
            {serviceOrder.adminValue && user?.role !== 'technician' && (
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">{t('common.adminValue')}:</span>
                <div className="flex items-center space-x-1">
                  <Euro className="h-4 w-4 text-blue-600" />
                  <span className="font-semibold text-lg text-blue-600">{serviceOrder.adminValue}</span>
                </div>
              </div>
            )}

            <Separator />

            <div>
              <span className="font-medium text-foreground">{t('serviceOrders.responsibleTechnician')}:</span>
              <div className="mt-2 flex items-center space-x-2">
                <UserIcon className="h-4 w-4 text-muted-foreground" />
                <span>{serviceOrder.technician.name}</span>
              </div>
            </div>

            <div>
              <span className="font-medium text-foreground">{t('common.serviceType')}:</span>
              <div className="mt-2">
                <Badge className={serviceTypeColors[serviceOrder.serviceType as keyof typeof serviceTypeColors]}>
                  {t(serviceTypeLabels[serviceOrder.serviceType as keyof typeof serviceTypeLabels])}
                </Badge>
              </div>
            </div>

            <div>
              <span className="font-medium text-foreground">{t('serviceOrders.createdAt')}:</span>
              <div className="mt-2 flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>{new Date(serviceOrder.createdAt).toLocaleDateString('pt-BR')} às {new Date(serviceOrder.createdAt).toLocaleTimeString('pt-BR')}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Worked Parts Section - Only for "amassado" service type */}
      {serviceOrder.serviceType === 'amassado' && parsedWorkedParts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Car className="h-5 w-5" />
              <span>{t('services.workedParts')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {parsedWorkedParts.map((part: string, index: number) => (
                <Badge 
                  key={index} 
                  variant="outline"
                  className="bg-blue-50 text-blue-700 border-blue-200"
                >
                  {t(`vehicleParts.${part}`)}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Images Section */}
      {parsedImages.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText className="h-5 w-5" />
              <span>{t('serviceOrders.images')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {parsedImages.map((image: string, index: number) => (
                <div 
                  key={index} 
                  className="relative group cursor-pointer"
                  onClick={() => {
                    setSelectedImage(image);
                    setCurrentImageIndex(index);
                  }}
                >
                  <img
                    src={image}
                    alt={`${t('serviceOrders.imageAlt')} ${index + 1}`}
                    className="w-full h-48 object-cover rounded-lg border border-border transition-transform hover:scale-105"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                    }}
                  />
                  <div className="absolute bottom-2 left-2 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded pointer-events-none">
                    {index + 1}/{parsedImages.length}
                  </div>
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 rounded-lg flex items-center justify-center pointer-events-none">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center space-y-1">
                      <ZoomIn className="h-8 w-8 text-white" />
                      <span className="text-white text-sm font-medium">
                        {t('serviceOrders.enlargeImage')}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}


      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('serviceOrders.editOrder')}</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-client">{t('common.client')}</Label>
              <select
                id="edit-client"
                className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                value={editFormData.clientId || ""}
                onChange={(e) => setEditFormData({...editFormData, clientId: parseInt(e.target.value)})}
                required
              >
                <option value="">{t('common.selectClient')}</option>
                {clients.map((client: any) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-technician">{t('services.responsibleTechnician')}</Label>
              {user?.role === 'administrator' ? (
                <select
                  id="edit-technician"
                  className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  value={editFormData.technicianId || ""}
                  onChange={(e) => setEditFormData({...editFormData, technicianId: parseInt(e.target.value)})}
                  required
                >
                  <option value="">{t('services.selectTechnician')}</option>
                  {technicians.map((tech) => (
                    <option key={tech.id} value={tech.id}>
                      {tech.name}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  id="edit-technician"
                  type="text"
                  value={serviceOrder?.technician?.name || ""}
                  disabled
                  className="bg-muted"
                />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-vehicle">{t('common.vehicle')}</Label>
              <Input
                id="edit-vehicle"
                type="text"
                placeholder={t('services.vehiclePlaceholder')}
                value={editFormData.vehicle || ""}
                onChange={(e) => setEditFormData({...editFormData, vehicle: e.target.value})}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-plate">{t('common.plate')}</Label>
              <Input
                id="edit-plate"
                type="text"
                placeholder={t('services.platePlaceholder')}
                value={editFormData.plate || ""}
                onChange={(e) => setEditFormData({...editFormData, plate: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-chassis">{t('common.chassis')}</Label>
              <Input
                id="edit-chassis"
                type="text"
                placeholder={t('services.chassisPlaceholder')}
                value={editFormData.chassis || ""}
                onChange={(e) => setEditFormData({...editFormData, chassis: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-serviceType">{t('common.serviceType')}</Label>
              <select
                id="edit-serviceType"
                className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                value={editFormData.serviceType || ""}
                onChange={(e) => setEditFormData({...editFormData, serviceType: e.target.value as any})}
                required
              >
                <option value="">{t('services.selectServiceType')}</option>
                <option value="amassado">{t('serviceOrders.serviceTypes.amassado')}</option>
                <option value="granizo">{t('serviceOrders.serviceTypes.granizo')}</option>
                <option value="outros">{t('serviceOrders.serviceTypes.outros')}</option>
              </select>
            </div>

            {editFormData.serviceType === 'amassado' && (
              <div className="space-y-2">
                <Label htmlFor="edit-workedParts">{t('services.workedParts')} *</Label>
                <MultiSelect
                  options={getVehiclePartsOptions(t)}
                  selected={editWorkedParts}
                  onChange={(values) => setEditWorkedParts(values)}
                  placeholder={t('services.selectWorkedParts')}
                />
              </div>
            )}

            {editFormData.serviceType === 'granizo' && user?.role === 'administrator' && (
              <div className="space-y-2">
                <Label htmlFor="edit-awCount">AW (Granizo)</Label>
                <Input
                  id="edit-awCount"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Número de AW"
                  value={editFormData.awCount || ""}
                  onChange={(e) => {
                    const awValue = parseFloat(e.target.value);
                    if (!isNaN(awValue) && awValue > 0) {
                      const calculatedAdminValue = awValue * 3.5;
                      const afterTax = calculatedAdminValue * 0.73;
                      const technicianValue = afterTax * 0.4;
                      const roundedTechValue = Math.ceil(technicianValue * 10) / 10;
                      
                      setEditFormData({
                        ...editFormData,
                        awCount: awValue,
                        adminValue: calculatedAdminValue,
                        serviceValue: roundedTechValue,
                      });
                    } else {
                      setEditFormData({...editFormData, awCount: awValue});
                    }
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  O preço será calculado automaticamente: Adm = AW × 3.5 | Técnico = (Adm - 27%) × 40%
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="edit-serviceValue">{t('common.serviceValue')} (€)</Label>
              <Input
                id="edit-serviceValue"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={editFormData.serviceValue || ""}
                onChange={(e) => setEditFormData({...editFormData, serviceValue: Number(e.target.value)})}
                disabled={user?.role === 'technician'}
                required
              />
              {user?.role === 'technician' && (
                <p className="text-xs text-muted-foreground">{t('serviceOrders.technicianCannotEditPrice')}</p>
              )}
            </div>

            {user?.role !== 'technician' && (
              <div className="space-y-2">
                <Label htmlFor="edit-adminValue">{t('common.adminValue')} (€)</Label>
                <Input
                  id="edit-adminValue"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={editFormData.adminValue || ""}
                  onChange={(e) => setEditFormData({...editFormData, adminValue: Number(e.target.value)})}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="edit-status">{t('common.status')}</Label>
              <select
                id="edit-status"
                className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                value={editFormData.status || ""}
                onChange={(e) => setEditFormData({...editFormData, status: e.target.value as any})}
                required
              >
                <option value="pending">{t('serviceOrders.status.pending')}</option>
                <option value="in_progress">{t('serviceOrders.status.in_progress')}</option>
                <option value="completed">{t('serviceOrders.status.completed')}</option>
              </select>
            </div>

            {/* Images Section */}
            <div className="space-y-3">
              <Label>{t('serviceOrders.images')}</Label>
              
              {/* Existing Images */}
              {editImages.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">{t('serviceOrders.currentImages')}:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {editImages.map((image, index) => (
                      <div key={index} className="relative">
                        <img
                          src={image}
                          alt={`${t('serviceOrders.imageAlt')} ${index + 1}`}
                          className="w-full h-24 object-cover rounded border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-1 right-1 h-6 w-6 p-0"
                          onClick={() => handleRemoveExistingImage(index)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* New Images */}
              {newImages.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">{t('serviceOrders.newImagesToAdd')}:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {newImages.map((file, index) => (
                      <div key={index} className="relative">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`${t('serviceOrders.newImage')} ${index + 1}`}
                          className="w-full h-24 object-cover rounded border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-1 right-1 h-6 w-6 p-0"
                          onClick={() => handleRemoveNewImage(index)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Add Images */}
              <div>
                <div className="relative">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleAddNewImages}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    id="image-upload"
                  />
                  <label
                    htmlFor="image-upload"
                    className="flex items-center justify-center w-full px-3 py-2 border border-input rounded-md bg-white hover:bg-muted cursor-pointer transition-colors"
                  >
                    <span className="text-foreground">{t('serviceOrders.chooseFiles')}</span>
                  </label>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {t('serviceOrders.selectImagesToAdd')}
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowEditDialog(false)}
                disabled={editMutation.isPending}
              >
                {t('common.cancel')}
              </Button>
              <Button 
                type="submit" 
                disabled={editMutation.isPending}
              >
                {editMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editMutation.isPending ? t('common.saving') : t('common.saveChanges')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      {showDeleteDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold mb-4">{t('common.confirmDelete')}</h3>
            <p className="text-muted-foreground mb-6">
              {t('serviceOrders.confirmDeleteMessage')}
            </p>
            <div className="flex justify-end space-x-3">
              <Button 
                variant="outline" 
                onClick={() => setShowDeleteDialog(false)}
                disabled={deleteMutation.isPending}
              >
                {t('common.cancel')}
              </Button>
              <Button 
                variant="destructive" 
                onClick={() => {
                  deleteMutation.mutate();
                  setShowDeleteDialog(false);
                }}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {deleteMutation.isPending ? t('common.deleting') : t('common.delete')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Visualização de Imagem com Galeria */}
      <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
        <DialogContent className="max-w-7xl max-h-[95vh] p-2">
          <DialogHeader className="relative">
            <DialogTitle className="text-center">
              {t('serviceOrders.imageGallery')} ({currentImageIndex + 1} {t('common.of')} {parsedImages.length})
            </DialogTitle>
            <DialogDescription className="sr-only">
              {t('serviceOrders.imageGalleryDescription')}
            </DialogDescription>
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-8 w-8 p-0"
              onClick={() => setSelectedImage(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </DialogHeader>
          
          <div className="relative flex items-center justify-center min-h-[70vh]">
            {/* Botão anterior */}
            {parsedImages.length > 1 && currentImageIndex > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute left-2 top-1/2 transform -translate-y-1/2 z-10 bg-black bg-opacity-50 hover:bg-opacity-70 text-white rounded-full h-10 w-10 p-0"
                onClick={() => {
                  const newIndex = currentImageIndex - 1;
                  setCurrentImageIndex(newIndex);
                  setSelectedImage(parsedImages[newIndex]);
                }}
              >
                <ChevronLeft className="h-6 w-6" />
              </Button>
            )}

            {/* Imagem principal */}
            <img
              src={selectedImage || ''}
              alt={`${t('serviceOrders.imageAlt')} ${currentImageIndex + 1} ${t('serviceOrders.ofService')}`}
              className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-lg"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.alt = t('errors.imageLoadError');
                target.className = 'text-red-500 p-4 text-center';
              }}
            />

            {/* Botão próximo */}
            {parsedImages.length > 1 && currentImageIndex < parsedImages.length - 1 && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 z-10 bg-black bg-opacity-50 hover:bg-opacity-70 text-white rounded-full h-10 w-10 p-0"
                onClick={() => {
                  const newIndex = currentImageIndex + 1;
                  setCurrentImageIndex(newIndex);
                  setSelectedImage(parsedImages[newIndex]);
                }}
              >
                <ChevronRight className="h-6 w-6" />
              </Button>
            )}
          </div>

          {/* Thumbnails para navegação rápida */}
          {parsedImages.length > 1 && (
            <div className="flex justify-center space-x-2 mt-4 overflow-x-auto pb-2">
              {parsedImages.map((image: string, index: number) => (
                <button
                  key={index}
                  onClick={() => {
                    setCurrentImageIndex(index);
                    setSelectedImage(image);
                  }}
                  className={`flex-shrink-0 w-16 h-16 rounded border-2 overflow-hidden ${
                    index === currentImageIndex 
                      ? 'border-blue-500 ring-2 ring-blue-200' 
                      : 'border-input hover:border-muted-foreground'
                  }`}
                >
                  <img
                    src={image}
                    alt={`Thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="text-center text-sm text-muted-foreground mt-2">
            {parsedImages.length > 1 ? (
              <>Use as setas do teclado, clique nos thumbnails ou nos botões para navegar</>
            ) : (
              <>Clique no X ou pressione ESC para fechar</>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}