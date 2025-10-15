import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { type InsertClient } from "@shared/schema";

interface AddClientModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AddClientModal({ isOpen, onClose }: AddClientModalProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [formData, setFormData] = useState<InsertClient>({
    name: "",
    location: "",
  });

  const createClientMutation = useMutation({
    mutationFn: async (data: InsertClient) => {
      const res = await apiRequest("/api/clients", "POST", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/clients'] });
      toast({
        title: t('common.success'),
        description: t('clients.created'),
      });
      setFormData({ name: "", location: "" });
      onClose();
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: t('clients.creationFailed'),
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createClientMutation.mutate(formData);
  };

  const handleChange = (field: keyof InsertClient, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('clients.newClient')}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">{t('common.name')} *</Label>
            <Input
              id="name"
              type="text"
              placeholder={t('clients.namePlaceholder')}
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="location">{t('common.location')} *</Label>
            <Input
              id="location"
              type="text"
              placeholder={t('clients.locationPlaceholder')}
              value={formData.location}
              onChange={(e) => handleChange("location", e.target.value)}
              required
            />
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
              disabled={createClientMutation.isPending}
            >
{createClientMutation.isPending ? t('common.creating') : t('clients.createClient')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
