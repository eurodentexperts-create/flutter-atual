import { useState, useEffect } from "react";
import { useRoute, Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ArrowLeft,
  FileText,
  Calendar,
  User,
  Car,
  Edit,
  DollarSign,
  Tag,
  Hash,
  Save,
  X,
  Trash2,
  Calculator,
  Loader2,
  Download,
  Share2,
  Copy,
  Check
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { insertBudgetSchema, type InsertBudget, type Client, type Budget } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { z } from "zod";
import { calculateOrcamentoTotals, type DanosVeiculo } from "@/lib/budget-calculations";
import { BudgetPDFGenerator } from "@/lib/pdf-generator";
import { useTranslation } from "react-i18next";
import { MultipleImageUpload } from "@/components/ui/multiple-image-upload";
import { useOfflineBudgets } from "@/hooks/use-offline-budgets";

type BudgetWithClient = Budget & { client: Client };

const formSchema = insertBudgetSchema.extend({
  date: z.string(),
  clientId: z.string().min(1, "Cliente é obrigatório"),
  totalValue: z.string().optional(),
  totalAW: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

// Grid data for vehicle parts - will be translated dynamically
const getVehicleParts = (t: any) => [
  [t('budgets.parts.leftMudguard'), t('budgets.parts.hood'), t('budgets.parts.rightMudguard')],
  [t('budgets.parts.leftColumn'), t('budgets.parts.roof'), t('budgets.parts.rightColumn')],
  [t('budgets.parts.leftFrontDoor'), "", t('budgets.parts.rightFrontDoor')],
  [t('budgets.parts.leftRearDoor'), t('budgets.parts.upperTrunk'), t('budgets.parts.rightRearDoor')],
  [t('budgets.parts.leftSide'), t('budgets.parts.lowerTrunk'), t('budgets.parts.rightSide')]
];

const damageTypes = [
  { value: 20, label: "20", color: "text-blue-600" },
  { value: 30, label: "30", color: "text-orange-600" },
  { value: 40, label: "40", color: "text-red-600" }
];

const getSpecialMaterials = (t: any) => [
  { key: "A", label: t('budgets.materials.aluminum'), percentage: 25 },
  { key: "K", label: t('budgets.materials.glue'), percentage: 30 },
  { key: "P", label: t('budgets.materials.paint'), percentage: 0 }
] as const;

function getStatusColor(status: string) {
  switch (status) {
    case "draft":
      return "bg-gray-100 text-gray-800";
    case "sent":
      return "bg-blue-100 text-blue-800";
    case "approved":
      return "bg-green-100 text-green-800";
    case "rejected":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

function getStatusLabel(status: string, t: any) {
  switch (status) {
    case "draft":
      return t('budgets.status.draft');
    case "sent":
      return t('budgets.status.sent');
    case "approved":
      return t('budgets.status.approved');
    case "rejected":
      return t('budgets.status.rejected');
    default:
      return t('budgets.status.unknown');
  }
}

export default function BudgetDetails() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [location, setLocation] = useLocation();
  const [match, params] = useRoute("/producao/orcamentos/:id");
  const id = params?.id;
  const { toast } = useToast();
  const { updateBudget: updateBudgetMutation, deleteBudget: deleteBudgetMutation } = useOfflineBudgets();
  const [isEditing, setIsEditing] = useState(false);
  const [vehicleDamageData, setVehicleDamageData] = useState<Record<string, any>>({});
  const [calculatedTotals, setCalculatedTotals] = useState({ totalAW: 0, totalCost: 0 });
  const [vehicleImage, setVehicleImage] = useState<string | null>(null);
  const [budgetImages, setBudgetImages] = useState<string[]>([]);
  const isManager = user?.role === 'manager';
  const [showPublicLinkDialog, setShowPublicLinkDialog] = useState(false);
  const [publicLink, setPublicLink] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);
  
  const { data: budget, isLoading, error } = useQuery<BudgetWithClient>({
    queryKey: ["/api/budgets", id],
    queryFn: async () => {
      const response = await apiRequest(`/api/budgets/${id}`, "GET");
      return response.json();
    },
    enabled: !!id,
    meta: {
      onError: (error: any) => {
        // Error handling: budget query failed
      }
    }
  });

  const { data: clients = [], isLoading: clientsLoading } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      date: "",
      clientId: "",
      vehicle: "",
      plate: "",
      chassis: "",
      totalValue: "",
      totalAW: "",
      status: "draft"
    },
  });

  // Update form when budget data is loaded
  useEffect(() => {
    if (budget) {
      console.log('[BudgetDetails] Budget data loaded:', {
        id: budget.id,
        hasVehicleImage: !!budget.vehicleImage,
        vehicleImageLength: budget.vehicleImage?.length,
        vehicleImagePreview: budget.vehicleImage?.substring(0, 50)
      });
      
      const budgetDate = budget.date ? new Date(budget.date).toISOString().split('T')[0] : "";
      form.reset({
        date: budgetDate,
        clientId: budget.clientId.toString(),
        vehicle: budget.vehicle,
        plate: budget.plate || "",
        chassis: budget.chassis || "",
        totalValue: budget.totalValue?.toString() || "0",
        totalAW: budget.totalAW?.toString() || "0",
        status: budget.status
      });
      
      // Carregar dados de danos sempre
      const damageData = budget.vehicleDamage ? JSON.parse(budget.vehicleDamage) : {};
      setVehicleDamageData(damageData);
      
      // Carregar imagem sempre se existir
      if (budget.vehicleImage) {
        console.log('[BudgetDetails] Setting vehicle image from budget');
        setVehicleImage(budget.vehicleImage);
      } else {
        console.log('[BudgetDetails] No vehicle image in budget data');
        setVehicleImage(null);
      }
      
      // Carregar imagens do orçamento
      if (budget.images) {
        try {
          const parsedImages = JSON.parse(budget.images);
          setBudgetImages(Array.isArray(parsedImages) ? parsedImages : []);
        } catch (error) {
          // Error handling: failed to parse budget images
          setBudgetImages([]);
        }
      } else {
        setBudgetImages([]);
      }
    }
  }, [budget, form]);

  // Recalculate totals when damage data changes
  useEffect(() => {
    const totals = calculateOrcamentoTotals(vehicleDamageData as DanosVeiculo);
    setCalculatedTotals(totals);
    
    if (isEditing) {
      form.setValue("totalValue", totals.totalCost.toString());
      form.setValue("totalAW", totals.totalAW.toString());
    }
  }, [vehicleDamageData, form, isEditing]);


  const updateDamage = (partKey: string, damageType: number, value: string) => {
    setVehicleDamageData(prev => ({
      ...prev,
      [partKey]: {
        ...prev[partKey],
        [damageType]: value === "" ? "" : value
      }
    }));
  };

  const updateSpecialMaterial = (partKey: string, materialKey: string, checked: boolean) => {
    setVehicleDamageData(prev => ({
      ...prev,
      [partKey]: {
        ...prev[partKey],
        materials: {
          ...prev[partKey]?.materials,
          [materialKey]: checked
        }
      }
    }));
  };

  const getPartKey = (rowIndex: number, colIndex: number) => 
    `part_${rowIndex}_${colIndex}`;
    
  // Adicionar a legenda dos materiais especiais após o grid de danos
  const renderMaterialsLegend = () => (
    <div className="mt-6 p-4 bg-gray-50 rounded-lg">
      <h4 className="font-medium mb-2">{t('budgets.specialMaterials')}</h4>
      <div className="text-sm space-y-1">
        {getSpecialMaterials(t).map((material) => (
          <div key={material.key}>
            <strong>({material.key})</strong> = {material.label}
          </div>
        ))}
      </div>
    </div>
  );

  const onSubmit = (data: FormData) => {
    if (!data.plate && !data.chassis) {
      toast({
        title: t('common.error'),
        description: t('budgets.plateOrChassisRequired'),
        variant: "destructive",
      });
      return;
    }

    const budgetData = {
      date: new Date(data.date),
      clientId: parseInt(data.clientId as string),
      vehicle: data.vehicle,
      plate: data.plate || null,
      chassis: data.chassis || null,
      vehicleDamage: JSON.stringify(vehicleDamageData),
      vehicleImage: vehicleImage,
      images: JSON.stringify(budgetImages),
      totalValue: data.totalValue ? parseFloat(data.totalValue) : undefined,
      totalAW: data.totalAW ? parseFloat(data.totalAW) : undefined,
      status: data.status || "draft"
    };

    updateBudgetMutation.mutate({ id: id as any, data: budgetData }, {
      onSuccess: () => {
        toast({
          title: t('common.success'),
          description: t('budgets.updateSuccess'),
        });
        setIsEditing(false);
      },
      onError: (error: Error) => {
        toast({
          title: t('common.error'),
          description: t('budgets.updateError'),
          variant: "destructive",
        });
      },
    });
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

  // Função para processar o upload de uma nova imagem
  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    try {
      const base64 = await convertToBase64(file);
      setVehicleImage(base64);
    } catch (error) {
      // Error handling: failed to convert image
      toast({
        title: "Erro",
        description: "Não foi possível processar a imagem. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = () => {
    if (confirm("Tem certeza que deseja excluir este orçamento?")) {
      deleteBudgetMutation.mutate(id as any, {
        onSuccess: () => {
          toast({
            title: t('common.success'),
            description: t('budgets.deleteSuccess'),
          });
          setLocation("/producao/orcamentos");
        },
        onError: (error: Error) => {
          toast({
            title: t('common.error'),
            description: t('budgets.deleteError'),
            variant: "destructive",
          });
        },
      });
    }
  };

  const handleGeneratePDF = async () => {
    if (!budget) return;
    
    try {
      console.log('[BudgetDetails] Generating PDF for budget:', {
        id: budget.id,
        hasVehicleImage: !!budget.vehicleImage,
        vehicleImageLength: budget.vehicleImage?.length,
        vehicleImagePreview: budget.vehicleImage?.substring(0, 50)
      });
      
      // Buscar company_settings para branding dinâmico no PDF
      let companySettings;
      try {
        const settingsResponse = await apiRequest('/api/company-settings', "GET");
        companySettings = await settingsResponse.json();
      } catch (error) {
        console.warn('[BudgetDetails] Could not fetch company settings, using defaults');
      }
      
      const pdfGenerator = new BudgetPDFGenerator(t, companySettings);
      await pdfGenerator.downloadPDF(budget);
      
      toast({
        title: t('budgets.pdfGenerated'),
        description: t('budgets.pdfGeneratedDesc'),
      });
    } catch (error) {
      // Error handling: failed to generate PDF
      console.error('[BudgetDetails] Failed to generate PDF:', error);
      toast({
        title: t('budgets.pdfError'),
        description: t('budgets.pdfErrorDesc'),
        variant: "destructive",
      });
    }
  };

  const handleGeneratePublicLink = async () => {
    if (!budget) return;
    
    try {
      const response = await apiRequest(`/api/budgets/${budget.id}/generate-public-link`, "POST");
      const data = await response.json();
      
      const fullUrl = `${window.location.origin}${data.publicUrl}`;
      setPublicLink(fullUrl);
      setShowPublicLinkDialog(true);
      setCopiedLink(false);
      
      toast({
        title: "Link gerado!",
        description: "Link público gerado com sucesso",
      });
    } catch (error) {
      console.error('Failed to generate public link:', error);
      toast({
        title: "Erro",
        description: "Não foi possível gerar o link público",
        variant: "destructive",
      });
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
      toast({
        title: "Copiado!",
        description: "Link copiado para a área de transferência",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível copiar o link",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 pb-24">
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">{t('budgets.loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 pb-24">
        <div className="text-center py-8">
          <p className="text-red-600">{t('budgets.loadError')}</p>
          <Link to="/producao/orcamentos">
            <Button variant="outline" className="mt-4">
              {t('budgets.backToBudgets')}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!budget) {
    return (
      <div className="p-4 pb-24">
        <div className="text-center py-8">
          <p className="text-gray-600">{t('budgets.notFound')}</p>
          <Link to="/producao/orcamentos">
            <Button variant="outline" className="mt-4">
              {t('budgets.backToBudgets')}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 pb-24">
      <div className="mb-6">
        {/* Header Row with Navigation and Actions */}
        <div className="flex items-center justify-between mb-4">
          <Link to="/producao/orcamentos">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsEditing(false)}
                >
                  <X className="h-4 w-4 mr-2" />
                  {t('common.cancel')}
                </Button>
                <Button 
                  size="sm" 
                  onClick={form.handleSubmit(onSubmit)}
                  disabled={updateBudgetMutation.isPending}
                >
                  {updateBudgetMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  {t('common.save')}
                </Button>
              </>
            ) : (
              <>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleGeneratePublicLink}
                  className="gap-2"
                >
                  <Share2 className="h-4 w-4" />
                  Compartilhar
                </Button>
                {!isManager && (
                  <>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={handleDelete}
                      disabled={deleteBudgetMutation.isPending}
                    >
                      {deleteBudgetMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4 mr-2" />
                      )}
                      {t('common.delete')}
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setIsEditing(true)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      {t('common.edit')}
                    </Button>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Title and Status Row */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {t('budgets.budgetTitle')} #{budget.id}
          </h1>
          <Badge className={getStatusColor(budget.status)}>
            {getStatusLabel(budget.status, t)}
          </Badge>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {t('budgets.basicInformation')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">{t('common.date')}</Label>
                <Input
                  id="date"
                  type="date"
                  disabled={!isEditing}
                  {...form.register("date")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="clientId">{t('common.client')}</Label>
                <Select 
                  value={form.watch("clientId")} 
                  onValueChange={(value) => form.setValue("clientId", value)}
                  disabled={!isEditing}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t('budgets.selectClient')} />
                  </SelectTrigger>
                  <SelectContent>
                    {!clientsLoading && clients.map((client: Client) => (
                      <SelectItem key={client.id} value={client.id.toString()}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="vehicle">{t('common.vehicle')}</Label>
                <Input
                  id="vehicle"
                  placeholder={t('budgets.vehiclePlaceholder')}
                  disabled={!isEditing}
                  {...form.register("vehicle")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="plate">{t('common.plate')}</Label>
                <Input
                  id="plate"
                  placeholder="ABC-1234"
                  disabled={!isEditing}
                  {...form.register("plate")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="chassis">{t('common.chassis')}</Label>
                <Input
                  id="chassis"
                  placeholder={t('budgets.chassisPlaceholder')}
                  disabled={!isEditing}
                  {...form.register("chassis")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">{t('common.status')}</Label>
                <Select 
                  value={form.watch("status")} 
                  onValueChange={(value) => form.setValue("status", value)}
                  disabled={!isEditing}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">{t('budgets.status.draft')}</SelectItem>
                    <SelectItem value="sent">{t('budgets.status.sent')}</SelectItem>
                    <SelectItem value="approved">{t('budgets.status.approved')}</SelectItem>
                    <SelectItem value="rejected">{t('budgets.status.rejected')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Vehicle Damage Grid */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Car className="h-5 w-5" />
              {t('budgets.vehicleDamage')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2 md:gap-4">
              {getVehicleParts(t).map((row, rowIndex) => 
                row.map((part, colIndex) => {
                  if (!part) {
                    return (
                      <div key={`${rowIndex}-${colIndex}`} className="relative flex items-center justify-center min-h-[180px] md:min-h-[200px] bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                        {vehicleImage ? (
                          <>
                            <img
                              src={vehicleImage}
                              alt={t('budgets.vehicleImage')}
                              className="w-full h-full object-cover rounded-lg"
                              style={{ maxWidth: '100%', maxHeight: '100%' }}
                            />
                            {isEditing && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setVehicleImage(null)}
                                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 transition-colors"
                                >
                                  ×
                                </button>
                                <div className="absolute bottom-1 right-1">
                                  <label htmlFor="vehicle-image-edit" className="cursor-pointer flex items-center justify-center bg-blue-500 text-white rounded-full p-1 hover:bg-blue-600 transition-colors">
                                    <Edit className="h-4 w-4" />
                                    <input
                                      id="vehicle-image-edit"
                                      type="file"
                                      accept="image/*"
                                      onChange={handleImageUpload}
                                      className="hidden"
                                    />
                                  </label>
                                </div>
                              </>
                            )}
                          </>
                        ) : (
                          isEditing ? (
                            <label htmlFor="vehicle-image-upload" className="cursor-pointer text-center text-gray-400 w-full h-full flex flex-col items-center justify-center">
                              <Car className="h-12 w-12 md:h-16 md:w-16 mx-auto mb-2" />
                              <p className="text-xs md:text-sm">Clique para adicionar</p>
                              <p className="text-xs md:text-sm">imagem do veículo</p>
                              <input
                                id="vehicle-image-upload"
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                className="hidden"
                              />
                            </label>
                          ) : (
                            <Car className="h-12 w-12 md:h-16 md:w-16 mx-auto mb-2 text-gray-300" />
                          )
                        )}
                      </div>
                    );
                  }

                  const partKey = getPartKey(rowIndex, colIndex);
                  const partData = vehicleDamageData[partKey] || {};

                  return (
                    <div key={partKey} className="border rounded-lg p-2 md:p-3 space-y-2 md:space-y-3 min-h-[180px] md:min-h-[200px]">
                      <h4 className="font-medium text-xs md:text-sm text-center leading-tight">{part}</h4>
                      
                      {/* Damage input fields */}
                      <div className="space-y-1 md:space-y-2">
                        {damageTypes.map((type) => (
                          <div key={type.value} className="flex items-center gap-1 md:gap-2">
                            <span className={`text-xs md:text-sm font-medium w-8 md:w-10 ${type.color}`}>{type.label}</span>
                            <Input
                              type="text"
                              value={partData[type.value] || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                updateDamage(partKey, type.value, value);
                              }}
                              className="h-11 md:h-12 text-center text-base md:text-lg flex-1 min-w-[60px] md:min-w-[70px]"
                              placeholder={t('budgets.damagePlaceholder')}
                              disabled={!isEditing}
                            />
                          </div>
                        ))}
                      </div>

                      {/* Special materials checkboxes */}
                      <div className="flex justify-center gap-1 md:gap-3 pt-1 md:pt-2 border-t">
                        {getSpecialMaterials(t).map((material) => (
                          <div key={material.key} className="flex items-center space-x-0.5 md:space-x-1">
                            <Checkbox
                              id={`${partKey}-${material.key}`}
                              checked={partData.materials?.[material.key] || false}
                              onCheckedChange={(checked) => 
                                updateSpecialMaterial(partKey, material.key, checked as boolean)
                              }
                              className="h-3 w-3 md:h-4 md:w-4"
                              disabled={!isEditing}
                            />
                            <Label 
                              htmlFor={`${partKey}-${material.key}`}
                              className="text-xs font-bold"
                            >
                              {material.key}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            {renderMaterialsLegend()}
          </CardContent>
        </Card>

        {/* Materials Legend */}
        <Card>
          <CardContent className="pt-6">
            <h4 className="font-semibold text-gray-900 mb-3">{t('budgets.specialMaterials')}</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              {getSpecialMaterials(t).map((material) => (
                <div key={material.key} className="flex items-center gap-2">
                  <span className="font-medium">({material.key})</span>
                  <span>{material.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Budget Images */}
        <MultipleImageUpload
          images={budgetImages}
          onImagesChange={setBudgetImages}
          maxImages={30}
          readOnly={!isEditing}
          title={isEditing ? t('budgets.budgetImages') : t('budgets.images')}
        />

        {/* Calculated Totals - Hidden for managers */}
        {!isManager && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                {t('budgets.approximateCalculation')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-blue-50 p-4 rounded-lg text-center">
                  <h3 className="text-lg font-semibold text-blue-700 mb-2">{t('budgets.totalAW')}</h3>
                  <p className="text-3xl font-bold text-blue-900">{calculatedTotals.totalAW}</p>
                </div>
                
                <div className="bg-green-50 p-4 rounded-lg text-center">
                  <h3 className="text-lg font-semibold text-green-700 mb-2">{t('budgets.totalValue')}</h3>
                  <p className="text-3xl font-bold text-green-900">€{calculatedTotals.totalCost.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </form>

      {/* Public Link Dialog */}
      <Dialog open={showPublicLinkDialog} onOpenChange={setShowPublicLinkDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Share2 className="h-5 w-5" />
              Link Público de Compartilhamento
            </DialogTitle>
            <DialogDescription>
              Compartilhe este link para que outras pessoas possam visualizar o orçamento sem fazer login. 
              O link não exibe informações financeiras (valores e AW).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center gap-2">
              <Input
                value={publicLink}
                readOnly
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleCopyLink}
                className="flex-shrink-0"
              >
                {copiedLink ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
            <div className="text-sm text-muted-foreground space-y-2">
              <p className="font-semibold">✅ O que é compartilhado:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Informações do cliente e veículo</li>
                <li>Grid completo de danos do veículo com fotos</li>
                <li>Imagens do orçamento</li>
                <li>Status do orçamento</li>
              </ul>
              <p className="font-semibold mt-3">❌ O que NÃO é compartilhado:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Valores totais</li>
                <li>AW (Arbeitswert)</li>
                <li>Informações financeiras</li>
              </ul>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowPublicLinkDialog(false)}
            >
              Fechar
            </Button>
            <Button
              type="button"
              onClick={handleCopyLink}
              className="gap-2"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4" />
                  Copiado!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copiar Link
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}