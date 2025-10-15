import { useState, useCallback, useRef } from "react";
import { Upload, X, Image as ImageIcon, Loader2, Camera, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from 'react-i18next';
import { usePlatform } from "@/hooks/use-platform";
import { useCamera } from "@/hooks/use-camera";
import { getApiUrl } from "@/lib/api-config";

interface MultipleImageUploadProps {
  images: string[];
  onImagesChange: (images: string[]) => void;
  maxImages?: number;
  title?: string;
  readOnly?: boolean;
}

export function MultipleImageUpload({ 
  images, 
  onImagesChange, 
  maxImages = 30,
  title,
  readOnly = false
}: MultipleImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const { toast } = useToast();
  const { t } = useTranslation();
  const { isNative } = usePlatform();
  const { capturePhoto } = useCamera();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const uploadToCloudinary = async (file: File): Promise<string> => {
    // Call backend endpoint to handle the upload with proper credentials
    const formData = new FormData();
    formData.append('image', file);
    formData.append('folder', 'gsa_budgets');
    
    try {
      // Get auth token for mobile authentication
      const token = localStorage.getItem('authToken');
      const headers: Record<string, string> = {};
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(getApiUrl('/api/upload-image'), {
        method: 'POST',
        headers,
        body: formData,
        credentials: 'include', // Include session cookies for web authentication
      });

      if (!response.ok) {
        const errorText = await response.text();
        
        if (response.status === 401) {
          throw new Error('Usuário não autenticado. Faça login novamente.');
        }
        
        try {
          const errorData = JSON.parse(errorText);
          if (errorData.message) {
            throw new Error(errorData.message);
          }
        } catch (parseError) {
          throw new Error(`Upload failed (${response.status}): ${errorText}`);
        }
        
        throw new Error(`Upload failed with status ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.url) {
        throw new Error('Response missing image URL');
      }
      
      return data.url;
    } catch (error) {
      // Error handling: image upload failed
      throw error;
    }
  };

  const handleCameraCapture = async () => {
    if (isNative) {
      if (images.length >= maxImages) {
        toast({
          title: "Limite de imagens excedido",
          description: `Você pode adicionar no máximo ${maxImages} imagens.`,
          variant: "destructive",
        });
        return;
      }

      setUploading(true);
      
      try {
        const photo = await capturePhoto('camera');
        
        if (!photo || !photo.dataUrl) {
          throw new Error('Falha ao capturar foto');
        }

        const blob = await fetch(photo.dataUrl).then(r => r.blob());
        const file = new File([blob], `camera-${Date.now()}.${photo.format}`, { 
          type: `image/${photo.format}` 
        });
        
        const uploadedUrl = await uploadToCloudinary(file);
        onImagesChange([...images, uploadedUrl]);
        
        toast({
          title: "Sucesso",
          description: "Foto capturada e adicionada com sucesso!",
        });
      } catch (error) {
        toast({
          title: "Erro ao capturar foto",
          description: error instanceof Error ? error.message : "Tente novamente.",
          variant: "destructive",
        });
      } finally {
        setUploading(false);
      }
    } else {
      if (cameraInputRef.current) {
        cameraInputRef.current.click();
      }
    }
  };

  const handleGallerySelect = async () => {
    if (isNative) {
      if (images.length >= maxImages) {
        toast({
          title: "Limite de imagens excedido",
          description: `Você pode adicionar no máximo ${maxImages} imagens.`,
          variant: "destructive",
        });
        return;
      }

      setUploading(true);
      
      try {
        const photo = await capturePhoto('gallery');
        
        if (!photo || !photo.dataUrl) {
          throw new Error('Falha ao selecionar foto');
        }

        const blob = await fetch(photo.dataUrl).then(r => r.blob());
        const file = new File([blob], `gallery-${Date.now()}.${photo.format}`, { 
          type: `image/${photo.format}` 
        });
        
        const uploadedUrl = await uploadToCloudinary(file);
        onImagesChange([...images, uploadedUrl]);
        
        toast({
          title: "Sucesso",
          description: "Foto selecionada e adicionada com sucesso!",
        });
      } catch (error) {
        toast({
          title: "Erro ao selecionar foto",
          description: error instanceof Error ? error.message : "Tente novamente.",
          variant: "destructive",
        });
      } finally {
        setUploading(false);
      }
    } else {
      if (fileInputRef.current) {
        fileInputRef.current.click();
      }
    }
  };

  const handleFileSelect = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    if (files.length === 0) return;
    
    if (images.length + files.length > maxImages) {
      toast({
        title: "Limite de imagens excedido",
        description: `Você pode adicionar no máximo ${maxImages} imagens. Atualmente você tem ${images.length} imagens.`,
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    
    try {
      const uploadPromises = files.map(file => uploadToCloudinary(file));
      const uploadedUrls = await Promise.all(uploadPromises);
      
      onImagesChange([...images, ...uploadedUrls]);
      
      toast({
        title: "Sucesso",
        description: `${uploadedUrls.length} imagem(ns) adicionada(s) com sucesso!`,
      });
    } catch (error) {
      // Error handling: failed to upload multiple images
      toast({
        title: "Erro no upload",
        description: "Falha ao processar uma ou mais imagens. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      // Reset input values
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  }, [images, maxImages, onImagesChange, toast]);

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    onImagesChange(newImages);
  };

  const openImagePreview = (imageUrl: string) => {
    setSelectedImage(imageUrl);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-medium">
            {title || t('budget.budgetImages')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Upload Buttons */}
          {!readOnly && (
            <div className="space-y-4">
              <div className="flex gap-3 justify-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGallerySelect}
                  disabled={uploading || images.length >= maxImages}
                  className="flex items-center gap-2"
                >
                  <Upload className="h-4 w-4" />
                  Galeria
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCameraCapture}
                  disabled={uploading || images.length >= maxImages}
                  className="flex items-center gap-2"
                >
                  <Camera className="h-4 w-4" />
                  Câmera
                </Button>
              </div>

              {uploading && (
                <div className="flex flex-col items-center py-4">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-500 mb-2" />
                  <span className="text-sm text-gray-500">Processando imagens...</span>
                </div>
              )}

              <div className="text-center text-xs text-gray-400">
                {images.length}/{maxImages} imagens | PNG, JPG, JPEG até 10MB cada
              </div>

              {/* Hidden file inputs */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileSelect}
                disabled={uploading || images.length >= maxImages}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileSelect}
                disabled={uploading || images.length >= maxImages}
                className="hidden"
              />
            </div>
          )}

          {/* Images Grid */}
          {images.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {images.map((imageUrl, index) => (
                <div key={index} className="relative group">
                  <div className="aspect-square rounded-lg overflow-hidden border-2 border-gray-200 cursor-pointer">
                    <img
                      src={imageUrl}
                      alt={`Imagem ${index + 1}`}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                      onClick={() => openImagePreview(imageUrl)}
                    />
                  </div>
                  
                  {/* View button overlay */}
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="absolute top-2 left-2 h-8 w-8 p-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => openImagePreview(imageUrl)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>

                  {/* Remove button */}
                  {!readOnly && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute top-2 right-2 h-8 w-8 p-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removeImage(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}

          {images.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <ImageIcon className="h-12 w-12 mx-auto mb-2 text-gray-300" />
              <span className="text-sm">Nenhuma imagem adicionada</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Image Preview Modal */}
      <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle>Visualização da Imagem</DialogTitle>
          </DialogHeader>
          <div className="p-6 pt-2">
            {selectedImage && (
              <div className="relative max-h-[70vh] overflow-hidden rounded-lg">
                <img
                  src={selectedImage}
                  alt="Imagem ampliada"
                  className="w-full h-auto max-h-full object-contain"
                />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}