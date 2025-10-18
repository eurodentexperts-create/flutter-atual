import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Car, Calculator } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { insertBudgetSchema, type InsertBudget, type Client } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { calculateOrcamentoTotals, type DanosVeiculo } from "@/lib/budget-calculations";
import { useTranslation } from 'react-i18next';
import { MultipleImageUpload } from "@/components/ui/multiple-image-upload";
import { useOfflineBudgets } from "@/hooks/use-offline-budgets";
import { useOfflineMode } from "@/hooks/use-offline-mode";

interface AddBudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const formSchema = insertBudgetSchema.extend({
  date: z.string(),
  clientId: z.string().min(1, "Cliente é obrigatório"),
  totalValue: z.string().optional(),
  totalAW: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

// Grid data for vehicle parts - will be translated in component
const vehiclePartsKeys = [
  ["pLamaE", "capo", "pLamaD"],
  ["colunaE", "teto", "colunaD"],
  ["pDiantE", "", "pDiantD"],
  ["pTrasE", "pMalasS", "pTrasD"],
  ["lateralE", "pMalasI", "lateralD"]
];

const damageTypes = [
  { value: 20, label: "20", color: "text-blue-600" },
  { value: 30, label: "30", color: "text-orange-600" },
  { value: 40, label: "40", color: "text-red-600" }
];
const specialMaterials = [
  { key: "A", percentage: 25 },
  { key: "K", percentage: 30 },
  { key: "P", percentage: 0 }
] as const;

export function AddBudgetModal({ isOpen, onClose }: AddBudgetModalProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { isOffline } = useOfflineMode();
  const { createBudget: createBudgetMutation } = useOfflineBudgets();
  const [vehicleDamageData, setVehicleDamageData] = useState<Record<string, any>>({});
  const [calculatedTotals, setCalculatedTotals] = useState({ totalAW: 0, totalCost: 0 });
  const [vehicleImage, setVehicleImage] = useState<string | null>(null);
  const [budgetImages, setBudgetImages] = useState<string[]>([]);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      clientId: "",
      vehicle: "",
      plate: "",
      chassis: "",
      totalValue: "",
      totalAW: "",
      status: "draft"
    },
  });

  // Recalcular totais sempre que os danos mudarem
  useEffect(() => {
    const totals = calculateOrcamentoTotals(vehicleDamageData as DanosVeiculo);
    setCalculatedTotals(totals);
    
    // Atualizar os campos do formulário com os valores calculados
    form.setValue("totalValue", totals.totalCost.toString());
    form.setValue("totalAW", totals.totalAW.toString());
  }, [vehicleDamageData, form]);

  // Reset form and data when modal is closed
  useEffect(() => {
    if (!isOpen) {
      form.reset({
        date: new Date().toISOString().split('T')[0],
        clientId: "",
        vehicle: "",
        plate: "",
        chassis: "",
        totalValue: "",
        totalAW: "",
        status: "draft"
      });
      setVehicleDamageData({});
      setVehicleImage(null);
      setBudgetImages([]);
      setCalculatedTotals({ totalAW: 0, totalCost: 0 });
    }
  }, [isOpen, form]);

  const { data: clients = [], isLoading: clientsLoading } = useQuery({
    queryKey: ["/api/clients"],
  });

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

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validar tipo de arquivo
      if (!file.type.startsWith('image/')) {
        toast({
          title: t('budgets.form.error'),
          description: t('budgets.form.invalidImage'),
          variant: "destructive",
        });
        return;
      }

      // Validar tamanho do arquivo (máximo 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: t('budgets.form.error'),
          description: t('budgets.form.imageTooLarge'),
          variant: "destructive",
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        setVehicleImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setVehicleImage(null);
  };

  const onSubmit = (data: FormData) => {
    // Validate required fields
    if (!data.clientId) {
      toast({
        title: t('budgets.form.error'),
        description: t('budgets.form.clientRequired'),
        variant: "destructive",
      });
      return;
    }

    if (!data.vehicle) {
      toast({
        title: t('budgets.form.error'), 
        description: t('budgets.form.vehicleRequired'),
        variant: "destructive",
      });
      return;
    }

    // Validate that either plate or chassis is provided
    if (!data.plate && !data.chassis) {
      toast({
        title: t('budgets.form.error'),
        description: t('budgets.form.plateOrChassisRequired'),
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

    createBudgetMutation.mutate(budgetData, {
      onSuccess: () => {
        toast({
          title: t('budgets.form.success'),
          description: isOffline 
            ? t('budgets.createdOffline') || t('budgets.created') + ' (offline)' 
            : t('budgets.created'),
        });
        onClose();
        form.reset();
        setVehicleDamageData({});
        setVehicleImage(null);
        setBudgetImages([]);
      },
      onError: (error: Error) => {
        toast({
          title: t('budgets.form.error'),
          description: t('budgets.form.errorTryAgain'),
          variant: "destructive",
        });
      },
    });
  };

  const getPartKey = (rowIndex: number, colIndex: number) => 
    `part_${rowIndex}_${colIndex}`;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('budgets.form.newBudget')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="date">{t('budgets.date')} *</Label>
              <Input
                id="date"
                type="date"
                {...form.register("date")}
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="clientId">{t('budgets.client')} *</Label>
              <select
                {...form.register("clientId", { required: t('budgets.form.clientRequired') })}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1"
              >
                <option value="">{t('budgets.form.selectClient')}</option>
                {!clientsLoading && Array.isArray(clients) && clients.map((client: Client) => (
                  <option key={client.id} value={client.id.toString()}>
                    {client.name}
                  </option>
                ))}
              </select>
              {form.formState.errors.clientId && (
                <p className="text-sm text-red-500 mt-1">
                  {form.formState.errors.clientId.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="vehicle">{t('budgets.vehicle')} *</Label>
              <Input
                id="vehicle"
                {...form.register("vehicle", { required: t('budgets.form.vehicleRequired') })}
                placeholder={t('budgets.form.vehiclePlaceholder')}
                className="mt-1"
              />
              {form.formState.errors.vehicle && (
                <p className="text-sm text-red-500 mt-1">
                  {form.formState.errors.vehicle.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="plate">{t('budgets.plate')}</Label>
              <Input
                id="plate"
                {...form.register("plate")}
                placeholder={t('budgets.form.platePlaceholder')}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="chassis">{t('budgets.chassis')}</Label>
              <Input
                id="chassis"
                {...form.register("chassis")}
                placeholder={t('budgets.form.chassisPlaceholder')}
                className="mt-1"
              />
            </div>
          </div>

          {/* Vehicle Damage Grid */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Car className="h-5 w-5" />
                {t('budgets.form.vehicleDamageTitle')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2 md:gap-4">
                {vehiclePartsKeys.map((row, rowIndex) => 
                  row.map((partKey, colIndex) => {
                    if (!partKey) {
                      return (
                        <div key={`${rowIndex}-${colIndex}`} className="relative flex items-center justify-center min-h-[180px] md:min-h-[200px] bg-muted rounded-lg border-2 border-dashed border-border hover:border-muted-foreground transition-colors">
                          {vehicleImage ? (
                            <>
                              <img
                                src={vehicleImage}
                                alt={t('budgets.vehicle')}
                                className="w-full h-full object-cover rounded-lg"
                                style={{ maxWidth: '100%', maxHeight: '100%' }}
                              />
                              <button
                                type="button"
                                onClick={removeImage}
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 transition-colors"
                              >
                                ×
                              </button>
                            </>
                          ) : (
                            <label htmlFor="vehicle-image" className="cursor-pointer text-center text-muted-foreground w-full h-full flex flex-col items-center justify-center">
                              <Car className="h-12 w-12 md:h-16 md:w-16 mx-auto mb-2" />
                              <p className="text-xs md:text-sm">{t('budgets.form.addVehicleImage')}</p>
                              <p className="text-xs md:text-sm">{t('budgets.form.vehicleImageSubtext')}</p>
                              <input
                                id="vehicle-image"
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      );
                    }

                    const currentPartKey = getPartKey(rowIndex, colIndex);
                    const partData = vehicleDamageData[currentPartKey] || {};

                    return (
                      <div key={currentPartKey} className="border rounded-lg p-2 md:p-3 space-y-2 md:space-y-3 min-h-[180px] md:min-h-[200px]">
                        <h4 className="font-medium text-xs md:text-sm text-center leading-tight">{t(`budgets.vehicleParts.${partKey}`)}</h4>
                        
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
                                  updateDamage(currentPartKey, type.value, value);
                                }}
                                className="h-11 md:h-12 text-center text-base md:text-lg flex-1 min-w-[60px] md:min-w-[70px]"
                                placeholder="0 ou texto"
                              />
                            </div>
                          ))}
                        </div>

                        {/* Special materials checkboxes */}
                        <div className="flex justify-center gap-1 md:gap-3 pt-1 md:pt-2 border-t">
                          {specialMaterials.map((material) => (
                            <div key={material.key} className="flex items-center space-x-0.5 md:space-x-1">
                              <Checkbox
                                id={`${currentPartKey}-${material.key}`}
                                checked={partData.materials?.[material.key] || false}
                                onCheckedChange={(checked) => 
                                  updateSpecialMaterial(currentPartKey, material.key, checked as boolean)
                                }
                                className="h-3 w-3 md:h-4 md:w-4"
                              />
                              <Label 
                                htmlFor={`${currentPartKey}-${material.key}`}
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

              {/* Special Materials Legend */}
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium mb-2">{t('budgets.form.specialMaterials')}</h4>
                <div className="text-sm space-y-1">
                  <div>
                    <strong>(A)</strong> = {t('budgets.form.aluminum')}
                  </div>
                  <div>
                    <strong>(K)</strong> = {t('budgets.form.glue')}
                  </div>
                  <div>
                    <strong>(P)</strong> = {t('budgets.form.paint')}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Multiple Images Upload */}
          <MultipleImageUpload
            images={budgetImages}
            onImagesChange={setBudgetImages}
            maxImages={30}
            title={t('budgets.form.budgetImages')}
          />

          {/* Calculated Totals */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                {t('budgets.form.approximateCalculation')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <Label className="text-sm font-medium text-blue-700">{t('budgets.form.awHours')}</Label>
                  <div className="text-2xl font-bold text-blue-900 mt-1">
                    {calculatedTotals.totalAW}
                  </div>
                </div>
                
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <Label className="text-sm font-medium text-green-700">{t('budgets.form.totalCost')}</Label>
                  <div className="text-2xl font-bold text-green-900 mt-1">
                    €{calculatedTotals.totalCost.toFixed(2)}
                  </div>
                </div>
              </div>
              

            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={createBudgetMutation.isPending}
            >
              {createBudgetMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t('budgets.form.submitting')}
                </>
              ) : (
                t('budgets.form.submit')
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}