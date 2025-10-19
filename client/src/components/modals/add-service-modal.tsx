import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageCapture } from "@/components/ui/image-capture";
import { MultiSelect } from "@/components/ui/multi-select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useOfflineServiceOrders } from "@/hooks/use-offline-service-orders";
import { X } from "lucide-react";
import { type InsertServiceOrder, type Client, type User } from "@shared/schema";

interface AddServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Vehicle parts options (same as budget form)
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

export function AddServiceModal({ isOpen, onClose }: AddServiceModalProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { user } = useAuth();
  const { createServiceOrder, isOffline } = useOfflineServiceOrders();
  const [formData, setFormData] = useState({
    clientId: undefined as number | undefined,
    technicianId: undefined as number | undefined,
    vehicle: "",
    plate: "",
    chassis: "",
    serviceType: "",
    workedParts: [] as string[],
    awCount: "",
    serviceValue: "",
    adminValue: "",
    date: new Date(),
  });
  const [selectedImages, setSelectedImages] = useState<File[]>([]);

  // Queries - must be defined before useEffects that use them
  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ['/api/clients'],
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ['/api/users'],
    enabled: user?.role === 'administrator',
  });

  // Set default technician when modal opens or user changes
  useEffect(() => {
    if (isOpen && user?.id) {
      setFormData(prev => ({ ...prev, technicianId: user.id }));
    }
  }, [isOpen, user?.id]);

  // Calculate prices based on AW count for granizo service type
  useEffect(() => {
    if (formData.serviceType === 'granizo' && formData.awCount && formData.awCount !== "") {
      const awValue = parseFloat(formData.awCount);
      if (!isNaN(awValue) && awValue > 0) {
        // Calculate admin value: AW × 3.5
        const calculatedAdminValue = awValue * 3.5;
        
        // Calculate technician value: (adminValue - 27%) × 40%
        const afterTax = calculatedAdminValue * 0.73; // Remove 27%
        const technicianValue = afterTax * 0.4; // 40% for technician
        
        // Round up to next decimal (0.1): e.g., 87.64 -> 87.70
        const roundedTechValue = Math.ceil(technicianValue * 10) / 10;
        
        setFormData(prev => ({
          ...prev,
          adminValue: calculatedAdminValue.toFixed(2),
          serviceValue: roundedTechValue.toFixed(2),
        }));
      }
    }
  }, [formData.awCount, formData.serviceType]);

  // Reset form and images when modal is closed
  useEffect(() => {
    if (!isOpen) {
      setFormData({
        clientId: undefined,
        technicianId: undefined,
        vehicle: "",
        plate: "",
        chassis: "",
        serviceType: "",
        workedParts: [],
        awCount: "",
        serviceValue: "",
        adminValue: "",
        date: new Date(),
      });
      setSelectedImages([]);
    }
  }, [isOpen]);

  const handleImagesSelected = (files: File[]) => {
    setSelectedImages(prev => [...prev, ...files]);
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSuccess = () => {
    toast({
      title: t('common.success'),
      description: isOffline ? t('services.serviceOrderCreatedOffline') : t('services.serviceOrderCreated'),
    });
    setFormData({
      clientId: undefined,
      technicianId: undefined,
      vehicle: "",
      plate: "",
      chassis: "",
      serviceType: "",
      workedParts: [],
      awCount: "",
      serviceValue: "",
      adminValue: "",
      date: new Date(),
    });
    setSelectedImages([]);
    onClose();
  };

  const handleError = (error: Error) => {
    toast({
      title: t('common.error'),
      description: error.message,
      variant: "destructive",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('[AddServiceModal] handleSubmit called');
    console.log('[AddServiceModal] isOffline:', isOffline);
    console.log('[AddServiceModal] Form data:', formData);
    console.log('[AddServiceModal] Selected images count:', selectedImages.length);
    
    // Validation
    if (!formData.clientId) {
      toast({
        title: t('common.error'),
        description: t('common.selectClient'),
        variant: "destructive",
      });
      return;
    }

    if (!formData.vehicle || !formData.serviceType || formData.serviceValue === "") {
      toast({
        title: t('common.error'),
        description: t('services.fillRequiredFields'),
        variant: "destructive",
      });
      return;
    }
    
    // Validate serviceValue is a valid number
    const parsedServiceValue = parseFloat(formData.serviceValue as string);
    if (isNaN(parsedServiceValue) || parsedServiceValue < 0) {
      toast({
        title: t('common.error'),
        description: "Por favor, insira um valor de serviço válido (número maior ou igual a 0)",
        variant: "destructive",
      });
      return;
    }

    if (!formData.plate && !formData.chassis) {
      toast({
        title: t('common.error'),
        description: t('services.fillPlateOrChassis'),
        variant: "destructive",
      });
      return;
    }

    // Validation for worked parts when service type is "amassado"
    if (formData.serviceType === 'amassado' && formData.workedParts.length === 0) {
      toast({
        title: t('common.error'),
        description: t('services.selectWorkedParts'),
        variant: "destructive",
      });
      return;
    }
    
    // Validation for minimum image count
    if (selectedImages.length < 1) {
      toast({
        title: t('common.error'),
        description: t('services.addAtLeastOneImage'),
        variant: "destructive",
      });
      return;
    }

    // Convert images to base64 for storage
    console.log('[AddServiceModal] Converting', selectedImages.length, 'images to base64');
    const imageUrls: string[] = [];
    
    try {
      for (let i = 0; i < selectedImages.length; i++) {
        const file = selectedImages[i];
        console.log(`[AddServiceModal] Converting image ${i + 1}/${selectedImages.length}:`, file.name, file.size, 'bytes');
        
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          const timeout = setTimeout(() => {
            reader.abort();
            reject(new Error(`Image conversion timeout after 10s: ${file.name}`));
          }, 10000); // 10 second timeout per image
          
          reader.onload = () => {
            clearTimeout(timeout);
            resolve(reader.result as string);
          };
          
          reader.onerror = () => {
            clearTimeout(timeout);
            reject(new Error(`Failed to read image: ${file.name}`));
          };
          
          reader.readAsDataURL(file);
        });
        
        imageUrls.push(base64);
        console.log(`[AddServiceModal] ✓ Image ${i + 1}/${selectedImages.length} converted`);
      }
      console.log('[AddServiceModal] All images converted successfully');
    } catch (error) {
      console.error('[AddServiceModal] Image conversion failed:', error);
      toast({
        title: t('common.error'),
        description: `Erro ao processar imagens: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        variant: "destructive",
      });
      return;
    }

    // Parse adminValue if provided and validate
    let parsedAdminValue: number | undefined = undefined;
    if (formData.adminValue && formData.adminValue !== "") {
      parsedAdminValue = parseFloat(formData.adminValue as string);
      if (isNaN(parsedAdminValue) || parsedAdminValue < 0) {
        toast({
          title: t('common.error'),
          description: "Por favor, insira um valor administrativo válido (número maior ou igual a 0)",
          variant: "destructive",
        });
        return;
      }
    }
    
    // Parse awCount if provided
    let parsedAwCount: number | undefined = undefined;
    if (formData.awCount && formData.awCount !== "") {
      parsedAwCount = parseFloat(formData.awCount as string);
    }

    const finalTechnicianId = formData.technicianId || user?.id;
    if (!finalTechnicianId) {
      toast({
        title: t('common.error'),
        description: t('services.selectTechnician'),
        variant: "destructive",
      });
      return;
    }

    const mutationData = {
      clientId: formData.clientId,
      technicianId: finalTechnicianId,
      vehicle: formData.vehicle,
      plate: formData.plate,
      chassis: formData.chassis,
      serviceType: formData.serviceType,
      date: formData.date,
      awCount: parsedAwCount,
      serviceValue: parsedServiceValue,
      adminValue: parsedAdminValue,
      images: JSON.stringify(imageUrls),
      workedParts: formData.workedParts.length > 0 ? JSON.stringify(formData.workedParts) : null,
    };

    console.log('[AddServiceModal] Calling createServiceOrder.mutate');
    console.log('[AddServiceModal] Mutation data:', {
      ...mutationData,
      images: `[${imageUrls.length} images, total ${JSON.stringify(imageUrls).length} chars]`
    });

    try {
      createServiceOrder.mutate(mutationData, {
        onSuccess: (data) => {
          console.log('[AddServiceModal] Mutation SUCCESS:', data);
          handleSuccess();
        },
        onError: (error) => {
          console.error('[AddServiceModal] Mutation ERROR:', error);
          handleError(error as Error);
        }
      });
      console.log('[AddServiceModal] Mutation called - waiting for result');
    } catch (error) {
      console.error('[AddServiceModal] Mutation threw exception:', error);
      toast({
        title: t('common.error'),
        description: error instanceof Error ? error.message : 'Erro desconhecido ao criar ordem',
        variant: "destructive",
      });
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('services.newServiceOrder')}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="clientId">{t('common.client')} *</Label>
            <select
              id="clientId"
              className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              value={formData.clientId || ""}
              onChange={(e) => handleChange("clientId", parseInt(e.target.value))}
              required
            >
              <option value="">{t('common.selectClient')}</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="vehicle">{t('common.vehicle')} *</Label>
            <Input
              id="vehicle"
              type="text"
              placeholder={t('services.vehiclePlaceholder')}
              value={formData.vehicle}
              onChange={(e) => handleChange("vehicle", e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="plate">{t('common.plate')}</Label>
              <Input
                id="plate"
                type="text"
                placeholder={t('services.platePlaceholder')}
                value={formData.plate || ""}
                onChange={(e) => handleChange("plate", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="chassis">{t('common.chassis')}</Label>
              <Input
                id="chassis"
                type="text"
                placeholder={t('services.chassisPlaceholder')}
                value={formData.chassis || ""}
                onChange={(e) => handleChange("chassis", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">{t('common.date')}</Label>
            <Input
              id="date"
              type="date"
              value={formData.date instanceof Date ? formData.date.toISOString().split('T')[0] : ""}
              onChange={(e) => handleChange("date", new Date(e.target.value))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="serviceType">{t('common.serviceType')} *</Label>
            <select
              id="serviceType"
              className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              value={formData.serviceType}
              onChange={(e) => handleChange("serviceType", e.target.value)}
              required
            >
              <option value="">{t('services.selectServiceType')}</option>
              <option value="amassado">{t('services.serviceTypes.amassado')}</option>
              <option value="granizo">{t('services.serviceTypes.granizo')}</option>
              <option value="outros">{t('services.serviceTypes.outros')}</option>
            </select>
          </div>

          {formData.serviceType === 'amassado' && (
            <div className="space-y-2">
              <Label htmlFor="workedParts">{t('services.workedParts')} *</Label>
              <MultiSelect
                options={getVehiclePartsOptions(t)}
                selected={formData.workedParts}
                onChange={(values) => handleChange("workedParts", values)}
                placeholder={t('services.selectWorkedParts')}
              />
            </div>
          )}

          {formData.serviceType === 'granizo' && user?.role === 'administrator' && (
            <div className="space-y-2">
              <Label htmlFor="awCount">AW (Granizo)</Label>
              <Input
                id="awCount"
                type="number"
                step="0.01"
                min="0"
                placeholder="Número de AW"
                value={formData.awCount}
                onChange={(e) => handleChange("awCount", e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                O preço será calculado automaticamente: Adm = AW × 3.5 | Técnico = (Adm - 27%) × 40%
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="technicianId">{t('services.responsibleTechnician')} *</Label>
            {user?.role === 'administrator' ? (
              <select
                id="technicianId"
                className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                value={formData.technicianId || ""}
                onChange={(e) => handleChange("technicianId", parseInt(e.target.value))}
                required
              >
                <option value="">{t('services.selectTechnician')}</option>
                {users.filter(u => u.role === 'technician' || u.role === 'administrator').map((tech) => (
                  <option key={tech.id} value={tech.id}>
                    {tech.name} {tech.id === user?.id ? t('services.you') : ""}
                  </option>
                ))}
              </select>
            ) : (
              <Input
                id="technicianId"
                type="text"
                value={user?.name || ""}
                disabled
                className="bg-muted"
              />
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="serviceValue">{t('common.serviceValue')} (€) *</Label>
            <Input
              id="serviceValue"
              type="number"
              step="0.01"
              placeholder={t('services.servicePlaceholder')}
              value={formData.serviceValue}
              onChange={(e) => handleChange("serviceValue", e.target.value)}
              required
            />
          </div>

          {user?.role === 'administrator' && (
            <div className="space-y-2">
              <Label htmlFor="adminValue">{t('common.adminValue')} (€)</Label>
              <Input
                id="adminValue"
                type="number"
                step="0.01"
                placeholder={t('services.adminPlaceholder')}
                value={formData.adminValue || ""}
                onChange={(e) => handleChange("adminValue", e.target.value)}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>{t('services.imagesUpTo')}</Label>
            <div className="space-y-3">
              {/* Componente de captura de imagens */}
              <ImageCapture
                onImagesSelected={handleImagesSelected}
                maxImages={15}
                currentCount={selectedImages.length}
                accept="image/*"
              />

              {/* Preview das imagens */}
              {selectedImages.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {selectedImages.map((file, index) => (
                    <div key={index} className="relative">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-20 object-cover rounded-lg border"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex space-x-3 pt-4">
            <Button 
              type="button"
              variant="outline"
              className="flex-1"
              onClick={onClose}
            >
              {t('common.cancel')}
            </Button>
            <Button 
              type="submit"
              className="flex-1"
              disabled={createServiceOrder.isPending}
            >
              {createServiceOrder.isPending ? t('services.creating') : t('services.createSO')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
