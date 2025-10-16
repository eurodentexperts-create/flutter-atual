import { useState } from 'react';
import { downloadFile } from '@/plugins/capacitor';
import { useToast } from './use-toast';

export function useDownload() {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const download = async (blob: Blob, fileName: string, successMessage?: string) => {
    setIsDownloading(true);
    
    try {
      const success = await downloadFile({ blob, fileName });
      
      if (success) {
        toast({
          title: "Download concluído",
          description: successMessage || `Arquivo ${fileName} salvo com sucesso`,
        });
        return true;
      } else {
        throw new Error('Falha ao salvar arquivo');
      }
    } catch (error) {
      toast({
        title: "Erro ao baixar",
        description: error instanceof Error ? error.message : "Erro ao salvar arquivo",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsDownloading(false);
    }
  };

  return {
    download,
    isDownloading,
  };
}
