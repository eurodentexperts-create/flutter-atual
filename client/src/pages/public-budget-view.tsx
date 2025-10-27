import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PublicBudget {
  id: number;
  date: Date;
  vehicle: string;
  plate?: string | null;
  chassis?: string | null;
  vehicleDamage?: string | null;
  vehicleImage?: string | null;
  images?: string | null;
  status: string;
  client?: {
    id: number;
    name: string;
    location: string;
  };
}

interface DamageData {
  [key: string]: {
    '20'?: number;
    '30'?: number;
    '40'?: number;
    materials?: {
      A?: boolean;
      K?: boolean;
      P?: boolean;
    };
  };
}

const vehiclePartsGrid = [
  ["Para-lama Esq.", "Capô", "Para-lama Dir."],
  ["Coluna Esq.", "Teto", "Coluna Dir."],
  ["Porta Diant. Esq.", "", "Porta Diant. Dir."],
  ["Porta Tras. Esq.", "Tampa Mala S", "Porta Tras. Dir."],
  ["Lateral Esq.", "Tampa Mala I", "Lateral Dir."]
];

const damageTypes = [
  { value: '20', label: '20mm', color: 'bg-blue-500' },
  { value: '30', label: '30mm', color: 'bg-orange-500' },
  { value: '40', label: '40mm', color: 'bg-red-500' }
];

const specialMaterials = [
  { key: 'A', label: 'Alumínio (+25%)' },
  { key: 'K', label: 'Cola (+30%)' },
  { key: 'P', label: 'Pintura' }
];

export default function PublicBudgetView() {
  const { token } = useParams();
  const [budget, setBudget] = useState<PublicBudget | null>(null);
  const [damageData, setDamageData] = useState<DamageData>({});
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchBudget();
  }, [token]);

  const fetchBudget = async () => {
    try {
      const response = await fetch(`/api/public/budget/${token}`);
      if (!response.ok) {
        throw new Error('Orçamento não encontrado');
      }
      const data = await response.json();
      setBudget(data);

      // Parse vehicle damage
      if (data.vehicleDamage) {
        try {
          setDamageData(JSON.parse(data.vehicleDamage));
        } catch (e) {
          console.error('Error parsing vehicle damage:', e);
        }
      }

      // Parse images
      if (data.images) {
        try {
          const parsedImages = JSON.parse(data.images);
          console.log('[PUBLIC] Parsed images:', parsedImages.length);
          setImages(parsedImages);
        } catch (e) {
          console.error('Error parsing images:', e);
        }
      } else {
        console.log('[PUBLIC] No images field in response');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar orçamento');
    } finally {
      setLoading(false);
    }
  };

  const downloadImage = async (imageUrl: string, index: number) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `orcamento_${budget?.id}_imagem_${index + 1}.jpg`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({
        title: "Download iniciado",
        description: `Imagem ${index + 1} baixada com sucesso`,
      });
    } catch (error) {
      toast({
        title: "Erro ao baixar",
        description: "Não foi possível baixar a imagem",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Carregando orçamento...</p>
        </div>
      </div>
    );
  }

  if (error || !budget) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center">
          <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-4xl">❌</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Orçamento não encontrado
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            {error || 'Link inválido ou expirado'}
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <div className="bg-[#192337] text-white shadow-lg">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">EURO DENT</h1>
              <p className="text-sm text-slate-300">EXPERTS</p>
            </div>
            <div className="text-right">
              <div className="text-sm text-slate-300 mb-1">ORÇAMENTO</div>
              <div className="text-2xl font-bold">#{budget.id.toString().padStart(3, '0')}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Client and Vehicle Info */}
        <Card className="p-6 mb-6 bg-white/95 dark:bg-slate-800/95 backdrop-blur shadow-lg">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                Cliente
              </div>
              <div className="text-lg font-semibold text-slate-900 dark:text-white">
                {budget.client?.name || 'Cliente'}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                Data
              </div>
              <div className="text-lg font-semibold text-slate-900 dark:text-white">
                {new Date(budget.date).toLocaleDateString('pt-BR')}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                Veículo
              </div>
              <div className="text-lg font-semibold text-slate-900 dark:text-white">
                {budget.vehicle}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                Placa
              </div>
              <div className="text-lg font-semibold text-slate-900 dark:text-white">
                {budget.plate || 'Não informado'}
              </div>
            </div>
            {budget.chassis && (
              <div className="md:col-span-2">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                  Chassi
                </div>
                <div className="text-lg font-semibold text-slate-900 dark:text-white">
                  {budget.chassis}
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Vehicle Damage Grid */}
        <Card className="p-6 mb-6 bg-white/95 dark:bg-slate-800/95 backdrop-blur shadow-lg">
          <div className="mb-4">
            <div className="h-1 w-full bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full mb-3"></div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              MAPA DE DANOS DO VEÍCULO
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {vehiclePartsGrid.map((row, rowIndex) =>
              row.map((part, colIndex) => {
                const partKey = `part_${rowIndex}_${colIndex}`;
                const partData = damageData[partKey] || {};

                if (!part) {
                  // Center cell - vehicle image
                  return (
                    <div
                      key={`${rowIndex}-${colIndex}`}
                      className="aspect-square bg-slate-100 dark:bg-slate-700 rounded-lg border-2 border-slate-300 dark:border-slate-600 overflow-hidden flex items-center justify-center"
                    >
                      {budget.vehicleImage ? (
                        <img
                          src={budget.vehicleImage}
                          alt="Veículo"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500 text-sm">VEÍCULO</span>
                      )}
                    </div>
                  );
                }

                return (
                  <div
                    key={`${rowIndex}-${colIndex}`}
                    className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-3 shadow-sm"
                  >
                    {/* Part name */}
                    <div className="bg-slate-100 dark:bg-slate-700 rounded-t px-2 py-1 -mx-3 -mt-3 mb-2">
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                        {part}
                      </div>
                      <div className="h-0.5 bg-[#192337] dark:bg-slate-500 mt-1"></div>
                    </div>

                    {/* Damage inputs */}
                    <div className="space-y-1 mb-3">
                      {damageTypes.map((damage) => {
                        const value = (partData as any)[damage.value] || 0;
                        return (
                          <div key={damage.value} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-1">
                              <div className={`w-2 h-2 rounded-full ${damage.color}`}></div>
                              <span className="text-slate-600 dark:text-slate-400">{damage.label}:</span>
                            </div>
                            <div
                              className={`px-2 py-0.5 rounded ${
                                value > 0
                                  ? 'bg-blue-50 dark:bg-blue-900/30 border border-blue-300 dark:border-blue-700 text-blue-900 dark:text-blue-200 font-semibold'
                                  : 'bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              {value}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Material badges */}
                    <div className="flex gap-1 justify-between">
                      {specialMaterials.map((material) => {
                        const isSelected = (partData.materials as any)?.[material.key] || false;
                        return (
                          <div
                            key={material.key}
                            className={`w-7 h-5 rounded flex items-center justify-center text-xs font-semibold ${
                              isSelected
                                ? 'bg-yellow-400 text-slate-900 border-2 border-yellow-500'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500 border border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {material.key}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Materials Legend */}
          <div className="mt-6 bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4 border border-slate-200 dark:border-slate-600">
            <div className="h-0.5 bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full mb-3"></div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
              MATERIAIS ESPECIAIS
            </h3>
            <div className="flex flex-wrap gap-4">
              {specialMaterials.map((material) => (
                <div key={material.key} className="flex items-center gap-2">
                  <div className="w-6 h-5 bg-yellow-400 rounded flex items-center justify-center text-xs font-bold text-slate-900">
                    {material.key}
                  </div>
                  <span className="text-sm text-slate-700 dark:text-slate-300">
                    = {material.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Images */}
        {images.length > 0 ? (
          <Card className="p-6 mb-6 bg-white/95 dark:bg-slate-800/95 backdrop-blur shadow-lg">
            <div className="mb-4">
              <div className="h-1 w-full bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full mb-3"></div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                IMAGENS DO ORÇAMENTO
              </h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {images.map((imageUrl, index) => (
                <div key={index} className="relative group">
                  <img
                    src={imageUrl}
                    alt={`Imagem ${index + 1}`}
                    className="w-full aspect-square object-cover rounded-lg shadow-md"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => downloadImage(imageUrl, index)}
                      className="gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Baixar
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => window.open(imageUrl, '_blank')}
                      className="gap-2"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Abrir
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <Card className="p-6 mb-6 bg-white/95 dark:bg-slate-800/95 backdrop-blur shadow-lg border-dashed border-2">
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">📷</span>
              </div>
              <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Sem imagens
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Este orçamento não possui imagens anexadas
              </p>
            </div>
          </Card>
        )}

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
          <p>Este é um link público de visualização</p>
          <p className="mt-1">Euro Dent Experts © {new Date().getFullYear()}</p>
        </div>
      </div>
    </div>
  );
}
