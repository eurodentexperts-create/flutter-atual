import { useState } from 'react';
import { useToast } from './use-toast';

export function useDownload() {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const download = async (blob: Blob, fileName: string, successMessage?: string) => {
    setIsDownloading(true);
    
    try {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 100);
      
      toast({
        title: "Download concluído",
        description: successMessage || `Arquivo ${fileName} salvo com sucesso`,
      });
      return true;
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
