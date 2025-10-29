import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, FileText, ChevronLeft, ChevronRight, X, Globe } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { BudgetPDFGenerator } from "@/lib/pdf-generator";
import { usePublicTranslation, type Language, translations } from "@/lib/public-translations";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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

// Vehicle parts keys (same as in database and PDF generator)
const vehiclePartsKeys = [
  ["pLamaE", "capo", "pLamaD"],
  ["colunaE", "teto", "colunaD"],
  ["pDiantE", "", "pDiantD"],
  ["pTrasE", "pMalasS", "pTrasD"],
  ["lateralE", "pMalasI", "lateralD"]
];

const damageTypes = [
  { value: '20', label: '20mm', color: 'bg-blue-500' },
  { value: '30', label: '30mm', color: 'bg-orange-500' },
  { value: '40', label: '40mm', color: 'bg-red-500' }
];

export default function PublicBudgetView() {
  const { token } = useParams();
  const [budget, setBudget] = useState<PublicBudget | null>(null);
  const [damageData, setDamageData] = useState<DamageData>({});
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const { toast } = useToast();
  const { t, language, changeLanguage, availableLanguages } = usePublicTranslation();

  useEffect(() => {
    fetchBudget();
  }, [token]);

  const fetchBudget = async () => {
    try {
      const response = await fetch(`/api/public/budget/${token}`);
      if (!response.ok) {
        throw new Error(t('error.notFound'));
      }
      const data = await response.json();
      setBudget(data);

      if (data.vehicleDamage) {
        try {
          setDamageData(JSON.parse(data.vehicleDamage));
        } catch (e) {
          console.error('Error parsing vehicle damage:', e);
        }
      }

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
      setError(err instanceof Error ? err.message : t('error.notFound'));
    } finally {
      setLoading(false);
    }
  };

  const downloadAllImages = async () => {
    if (images.length === 0) return;

    toast({
      title: t('toast.downloadStarted'),
      description: t('toast.downloadingImages', { count: images.length }),
    });

    for (let i = 0; i < images.length; i++) {
      try {
        const response = await fetch(images[i]);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `orcamento_${budget?.id}_imagem_${i + 1}.jpg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        await new Promise(resolve => setTimeout(resolve, 300));
      } catch (error) {
        console.error(`Error downloading image ${i + 1}:`, error);
      }
    }
  };

  const handleDownloadPDF = async () => {
    if (!budget) return;
    
    try {
      // Use translations for the current language
      const currentTranslations = translations[language];
      const tFunc = (key: string) => currentTranslations[key] || key;

      const publicBudgetData = {
        ...budget,
        totalValue: undefined,
        totalAW: undefined,
      };

      const pdfGenerator = new BudgetPDFGenerator(tFunc);
      await pdfGenerator.downloadPDF(publicBudgetData as any);

      toast({
        title: t('toast.pdfGenerated'),
        description: t('toast.pdfSuccess'),
      });
    } catch (error) {
      console.error('[PUBLIC] Failed to generate PDF:', error);
      toast({
        title: t('toast.pdfError'),
        description: t('toast.pdfErrorDesc'),
        variant: "destructive",
      });
    }
  };

  const openImageModal = (index: number) => {
    setSelectedImageIndex(index);
  };

  const closeImageModal = () => {
    setSelectedImageIndex(null);
  };

  const nextImage = () => {
    if (selectedImageIndex !== null && selectedImageIndex < images.length - 1) {
      setSelectedImageIndex(selectedImageIndex + 1);
    }
  };

  const previousImage = () => {
    if (selectedImageIndex !== null && selectedImageIndex > 0) {
      setSelectedImageIndex(selectedImageIndex - 1);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">{t('loading.budget')}</p>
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
            {t('error.notFound')}
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            {error || t('error.invalidLink')}
          </p>
        </Card>
      </div>
    );
  }

  const languageNames: Record<Language, string> = {
    pt: 'Português',
    de: 'Deutsch',
    es: 'Español'
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <div className="bg-[#192337] text-white shadow-lg">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-3xl font-bold">{t('header.company')}</h1>
              <p className="text-sm text-slate-300">{t('header.subtitle')}</p>
            </div>
            <div className="flex items-center gap-3">
              {/* Language Selector */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="gap-2 bg-white/10 hover:bg-white/20 text-white border-white/20"
                    data-testid="button-language-selector"
                  >
                    <Globe className="w-4 h-4" />
                    <span className="hidden sm:inline">{languageNames[language]}</span>
                    <span className="sm:hidden">{language.toUpperCase()}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {availableLanguages.map((lang) => (
                    <DropdownMenuItem
                      key={lang}
                      onClick={() => changeLanguage(lang)}
                      className={language === lang ? 'bg-slate-100 dark:bg-slate-800' : ''}
                      data-testid={`menu-item-language-${lang}`}
                    >
                      {languageNames[lang]}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                onClick={handleDownloadPDF}
                className="gap-2 bg-white hover:bg-slate-100 text-[#192337] font-semibold"
                data-testid="button-download-pdf"
              >
                <FileText className="w-4 h-4" />
                <span className="hidden sm:inline">{t('header.downloadPDF')}</span>
                <span className="sm:hidden">PDF</span>
              </Button>

              {images.length > 0 && (
                <Button
                  onClick={downloadAllImages}
                  variant="outline"
                  className="gap-2 bg-white/10 hover:bg-white/20 text-white border-white/20"
                  data-testid="button-download-all-images"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">{t('header.downloadAllImages')}</span>
                  <span className="sm:hidden">{t('header.downloadAllImages')}</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Budget Details Card */}
        <Card className="p-6 mb-6 bg-white dark:bg-slate-800 shadow-lg">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
                {t('budget.client')}: {budget.client?.name}
              </h2>
              <div className="space-y-2 text-slate-600 dark:text-slate-300">
                <p>
                  <span className="font-medium">{t('budget.date')}:</span>{' '}
                  {new Date(budget.date).toLocaleDateString(language === 'pt' ? 'pt-BR' : language === 'de' ? 'de-DE' : 'es-ES')}
                </p>
                <p>
                  <span className="font-medium">{t('budget.vehicle')}:</span> {budget.vehicle}
                </p>
                {budget.plate && (
                  <p>
                    <span className="font-medium">{t('budget.plate')}:</span> {budget.plate}
                  </p>
                )}
                {budget.chassis && (
                  <p>
                    <span className="font-medium">{t('budget.chassis')}:</span> {budget.chassis}
                  </p>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Vehicle Damage Grid */}
        {Object.keys(damageData).length > 0 && (
          <Card className="p-6 mb-6 bg-white dark:bg-slate-800 shadow-lg overflow-x-auto">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
              {t('damage.title')}
            </h3>

            {/* Legend */}
            <div className="flex flex-wrap gap-4 mb-6">
              {damageTypes.map((type) => (
                <div key={type.value} className="flex items-center gap-2">
                  <div className={`w-4 h-4 rounded ${type.color}`}></div>
                  <span className="text-sm text-slate-600 dark:text-slate-300">{type.label}</span>
                </div>
              ))}
            </div>

            {/* Vehicle Damage Table */}
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse border border-slate-300 dark:border-slate-600">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-700">
                    <th className="border border-slate-300 dark:border-slate-600 px-4 py-2 text-left text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {/* Empty header for part names */}
                    </th>
                    <th className="border border-slate-300 dark:border-slate-600 px-4 py-2 text-center text-sm font-semibold text-slate-700 dark:text-slate-200">
                      20mm
                    </th>
                    <th className="border border-slate-300 dark:border-slate-600 px-4 py-2 text-center text-sm font-semibold text-slate-700 dark:text-slate-200">
                      30mm
                    </th>
                    <th className="border border-slate-300 dark:border-slate-600 px-4 py-2 text-center text-sm font-semibold text-slate-700 dark:text-slate-200">
                      40mm
                    </th>
                    <th className="border border-slate-300 dark:border-slate-600 px-4 py-2 text-center text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {t('damage.specialMaterials')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {vehiclePartsKeys.flatMap((row, rowIndex) => 
                    row.map((partKey, colIndex) => {
                      if (!partKey) return null; // Skip empty cells (vehicle image position)
                      
                      const damageKey = `part_${rowIndex}_${colIndex}`;
                      const partData = damageData[damageKey];
                      const hasDamage = partData && (partData['20'] || partData['30'] || partData['40'] || partData.materials);
                      
                      if (!hasDamage) return null;
                      
                      return (
                        <tr key={damageKey} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                          <td className="border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t(`parts.${partKey}`)}
                          </td>
                        <td className="border border-slate-300 dark:border-slate-600 px-4 py-2 text-center text-sm text-slate-600 dark:text-slate-400">
                          {partData['20'] ? (
                            <span className="inline-flex items-center px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded font-medium">
                              {partData['20']}
                            </span>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-600">-</span>
                          )}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-600 px-4 py-2 text-center text-sm text-slate-600 dark:text-slate-400">
                          {partData['30'] ? (
                            <span className="inline-flex items-center px-2 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 rounded font-medium">
                              {partData['30']}
                            </span>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-600">-</span>
                          )}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-600 px-4 py-2 text-center text-sm text-slate-600 dark:text-slate-400">
                          {partData['40'] ? (
                            <span className="inline-flex items-center px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded font-medium">
                              {partData['40']}
                            </span>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-600">-</span>
                          )}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-600 px-4 py-2 text-center text-sm">
                          <div className="flex gap-1 justify-center flex-wrap">
                            {partData.materials?.A && (
                              <span className="inline-flex items-center px-2 py-1 bg-slate-600 text-white text-xs rounded font-medium">
                                A
                              </span>
                            )}
                            {partData.materials?.K && (
                              <span className="inline-flex items-center px-2 py-1 bg-slate-600 text-white text-xs rounded font-medium">
                                K
                              </span>
                            )}
                            {partData.materials?.P && (
                              <span className="inline-flex items-center px-2 py-1 bg-slate-600 text-white text-xs rounded font-medium">
                                P
                              </span>
                            )}
                            {(!partData.materials || (!partData.materials.A && !partData.materials.K && !partData.materials.P)) && (
                              <span className="text-slate-400 dark:text-slate-600">-</span>
                            )}
                          </div>
                        </td>
                        </tr>
                      );
                    })
                  ).filter(Boolean)}
                </tbody>
              </table>
            </div>

            {/* Special Materials Legend */}
            {Object.values(damageData).some(part => part.materials) && (
              <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 uppercase">
                  {t('damage.specialMaterials')}:
                </p>
                <div className="flex flex-wrap gap-4 text-sm text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-2">
                    <span className="inline-flex items-center px-2 py-1 bg-slate-600 text-white text-xs rounded font-medium">A</span>
                    = {t('damage.aluminum')} (+25%)
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="inline-flex items-center px-2 py-1 bg-slate-600 text-white text-xs rounded font-medium">K</span>
                    = {t('damage.glue')} (+30%)
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="inline-flex items-center px-2 py-1 bg-slate-600 text-white text-xs rounded font-medium">P</span>
                    = {t('damage.paint')}
                  </span>
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Images Gallery */}
        {images.length > 0 && (
          <Card className="p-6 bg-white dark:bg-slate-800 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                {t('images.title')} ({images.length} {t('images.count')})
              </h3>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {images.map((imageUrl, index) => (
                <div
                  key={index}
                  className="relative aspect-square rounded-lg overflow-hidden cursor-pointer group border-2 border-slate-200 dark:border-slate-700 hover:border-primary transition-all"
                  onClick={() => openImageModal(index)}
                  data-testid={`image-thumbnail-${index}`}
                >
                  <img
                    src={imageUrl}
                    alt={`${t('images.title')} ${index + 1}`}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center">
                    <span className="text-white font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                      {index + 1}/{images.length}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {images.length === 0 && (
          <Card className="p-8 bg-white dark:bg-slate-800 shadow-lg text-center">
            <p className="text-slate-500 dark:text-slate-400">{t('images.noImages')}</p>
          </Card>
        )}
      </div>

      {/* Image Modal */}
      {selectedImageIndex !== null && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={closeImageModal}
          data-testid="image-modal"
        >
          <button
            onClick={closeImageModal}
            className="absolute top-4 right-4 text-white hover:text-slate-300 transition-colors"
            data-testid="button-close-modal"
          >
            <X className="w-8 h-8" />
          </button>

          <div className="relative max-w-6xl w-full h-full flex items-center justify-center">
            <img
              src={images[selectedImageIndex]}
              alt={`${t('images.title')} ${selectedImageIndex + 1}`}
              className="max-h-full max-w-full object-contain"
              onClick={(e) => e.stopPropagation()}
            />

            {selectedImageIndex > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  previousImage();
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 text-white p-3 rounded-full transition-all"
                data-testid="button-previous-image"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            {selectedImageIndex < images.length - 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  nextImage();
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 text-white p-3 rounded-full transition-all"
                data-testid="button-next-image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-4 py-2 rounded-full text-sm">
              {selectedImageIndex + 1} / {images.length}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
