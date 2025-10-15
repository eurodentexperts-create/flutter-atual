import { useState, useRef } from "react";
import { Camera, Upload, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

interface ImageCaptureProps {
  onImagesSelected: (files: File[]) => void;
  maxImages?: number;
  currentCount?: number;
  accept?: string;
}

export function ImageCapture({ 
  onImagesSelected, 
  maxImages = 15, 
  currentCount = 0,
  accept = "image/*"
}: ImageCaptureProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelection = (files: FileList | null, source: string) => {
    if (!files) return;

    const fileArray = Array.from(files);
    
    if (currentCount + fileArray.length > maxImages) {
      toast({
        title: t('imageLimit'),
        description: t('maxImagesAllowed', { max: maxImages }),
        variant: "destructive",
      });
      return;
    }

    // Validar tipo de arquivo
    const validFiles = fileArray.filter(file => {
      if (!file.type.startsWith('image/')) {
        toast({
          title: t('invalidFile'),
          description: t('invalidImageFile', { fileName: file.name }),
          variant: "destructive",
        });
        return false;
      }
      return true;
    });

    if (validFiles.length > 0) {
      onImagesSelected(validFiles);
    }
  };

  const openCamera = () => {
    if (cameraInputRef.current) {
      cameraInputRef.current.click();
    }
  };

  const openGallery = () => {
    if (galleryInputRef.current) {
      galleryInputRef.current.click();
    }
  };

  return (
    <div className="space-y-3">
      {/* Inputs ocultos */}
      <input
        ref={cameraInputRef}
        type="file"
        accept={accept}
        capture="environment"
        onChange={(e) => handleFileSelection(e.target.files, 'camera')}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept={accept}
        multiple
        onChange={(e) => handleFileSelection(e.target.files, 'gallery')}
        className="hidden"
      />

      {/* Botões de ação */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={openCamera}
          className="flex flex-col items-center p-4 h-auto space-y-2 border-2 border-dashed hover:border-primary transition-colors"
          disabled={currentCount >= maxImages}
        >
          <Camera className="h-6 w-6 text-gray-500" />
          <div className="text-center">
            <p className="text-sm font-medium">{t('serviceOrders.camera')}</p>
            <p className="text-xs text-gray-500">{t('serviceOrders.takePhoto')}</p>
          </div>
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={openGallery}
          className="flex flex-col items-center p-4 h-auto space-y-2 border-2 border-dashed hover:border-primary transition-colors"
          disabled={currentCount >= maxImages}
        >
          <Image className="h-6 w-6 text-gray-500" />
          <div className="text-center">
            <p className="text-sm font-medium">{t('serviceOrders.gallery')}</p>
            <p className="text-xs text-gray-500">{t('serviceOrders.choosePhotos')}</p>
          </div>
        </Button>
      </div>

      {/* Informações */}
      <div className="text-center text-xs text-gray-500">
        {t('serviceOrders.imagesAdded', { current: currentCount, max: maxImages })}
      </div>
    </div>
  );
}