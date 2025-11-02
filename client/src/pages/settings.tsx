import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Settings as SettingsIcon, User, Users, Shield, Key, Trash2, Edit, Plus, UserCheck, Database, Download, Building2, Eye } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { type User as UserType, type InsertUser, type Client, type CompanySettings, type InsertCompanySettings } from "@shared/schema";

interface UserWithClientAccess extends Omit<UserType, 'clientAccess'> {
  clientAccess?: number[];
}

export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  
  // Estados para formulários
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    username: user?.username || '',
  });
  
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  
  const [userForm, setUserForm] = useState<Partial<InsertUser>>({
    name: '',
    username: '',
    password: '',
    role: 'technician',
  });
  
  const [managerForm, setManagerForm] = useState<Partial<InsertUser> & { clientIds: number[] }>({
    name: '',
    username: '',
    password: '',
    role: 'manager',
    clientIds: [],
    fiscalName: '',
    nif: '',
    fiscalAddress: '',
    postalCode: '',
    city: '',
    country: 'PT',
    invoiceEmail: '',
  });
  
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isManagerModalOpen, setIsManagerModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserWithClientAccess | null>(null);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [isEditManagerModalOpen, setIsEditManagerModalOpen] = useState(false);
  const [isViewManagerModalOpen, setIsViewManagerModalOpen] = useState(false);
  const [isEditingManager, setIsEditingManager] = useState(false);
  const [selectedManager, setSelectedManager] = useState<UserWithClientAccess | null>(null);

  const [companyForm, setCompanyForm] = useState<Partial<InsertCompanySettings>>({
    companyName: '',
    tradeName: '',
    nif: '',
    cae: '',
    fiscalAddress: '',
    postalCode: '',
    city: '',
    country: 'PT',
    email: '',
    phone: '',
    website: '',
    invoicePrefix: '',
    defaultVatRate: 0,
    vatExemptionReason: 'Art.º 40º do CIVA',
    atcudValidationCodeFT: '',
    atcudSeriesFT: 'GSA-FT2025',
    atcudValidationCodeFR: '',
    atcudSeriesFR: 'GSA-FR2025',
    atcudValidationCodeNC: '',
    atcudSeriesNC: 'GSA-NC2025',
    atcudValidationCodeND: '',
    atcudSeriesND: 'GSA-ND2025',
    bankName: '',
    iban: '',
  });


  // Queries
  const { data: users = [], isLoading: usersLoading, error: usersError } = useQuery<UserWithClientAccess[]>({
    queryKey: ['/api/users'],
    queryFn: async () => {
      const response = await apiRequest('/api/users', "GET");
      const usersData = await response.json();
      return usersData.map((u: any) => {
        let clientAccess = [];
        try {
          if (u.clientAccess && u.clientAccess !== 'client_access') {
            clientAccess = typeof u.clientAccess === 'string' ? JSON.parse(u.clientAccess) : u.clientAccess;
          }
        } catch (error) {
          // Error handling: clientAccess parsing failed, using empty array
          clientAccess = [];
        }
        return {
          ...u,
          clientAccess
        };
      });
    },
  });

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ['/api/clients'],
    enabled: isManagerModalOpen || isEditManagerModalOpen || isViewManagerModalOpen,
  });

  const { data: backups = [], isLoading: backupsLoading } = useQuery<Array<{ filename: string; date: string; size: number }>>({
    queryKey: ['/api/backups'],
    enabled: user?.role === 'administrator',
  });

  const { data: companySettings, isLoading: companyLoading } = useQuery<CompanySettings | undefined>({
    queryKey: ['/api/company-settings'],
    enabled: user?.role === 'administrator',
  });

  // Mutations
  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name: string; username: string }) => {
      const response = await apiRequest('/api/users/profile', 'PUT', data);
      return response.json();
    },
    onSuccess: (updatedUser) => {
      // Atualiza o cache diretamente com os dados retornados
      queryClient.setQueryData(['/api/user'], updatedUser);
      
      // Atualiza o formulário com os dados retornados
      setProfileForm({
        name: updatedUser.name || '',
        username: updatedUser.username || '',
      });
      
      toast({
        title: "Perfil atualizado",
        description: "Suas informações foram atualizadas com sucesso",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao atualizar perfil",
        variant: "destructive",
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      const response = await apiRequest('/api/users/change-password', 'PUT', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Senha alterada",
        description: "Sua senha foi alterada com sucesso",
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao alterar senha",
        variant: "destructive",
      });
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: InsertUser) => {
      const response = await apiRequest('/api/users', 'POST', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Usuário criado",
        description: "Usuário criado com sucesso",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      setIsUserModalOpen(false);
      setUserForm({ name: '', username: '', password: '', role: 'technician' });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao criar usuário",
        variant: "destructive",
      });
    },
  });

  const createManagerMutation = useMutation({
    mutationFn: async (data: InsertUser & { clientAccess: string }) => {
      const response = await apiRequest('/api/users', 'POST', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Gestor criado",
        description: "Gestor criado com sucesso",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      setIsManagerModalOpen(false);
      setManagerForm({ 
        name: '', 
        username: '', 
        password: '', 
        role: 'manager', 
        clientIds: [],
        fiscalName: '',
        nif: '',
        fiscalAddress: '',
        postalCode: '',
        city: '',
        country: 'PT',
        invoiceEmail: ''
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao criar gestor",
        variant: "destructive",
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      await apiRequest(`/api/users/${userId}`, 'DELETE');
    },
    onSuccess: () => {
      toast({
        title: "Usuário excluído",
        description: "Usuário excluído com sucesso",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao excluir usuário",
        variant: "destructive",
      });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const response = await apiRequest(`/api/users/${id}`, 'PUT', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Usuário atualizado",
        description: "Usuário atualizado com sucesso",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      setIsEditUserModalOpen(false);
      setIsEditManagerModalOpen(false);
      setEditingUser(null);
      setUserForm({ name: '', username: '', password: '', role: 'technician' });
      setManagerForm({ 
        name: '', 
        username: '', 
        password: '', 
        role: 'manager', 
        clientIds: [],
        fiscalName: '',
        nif: '',
        fiscalAddress: '',
        postalCode: '',
        city: '',
        country: 'PT',
        invoiceEmail: ''
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao atualizar usuário",
        variant: "destructive",
      });
    },
  });

  const createBackupMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('/api/backups', 'POST');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('backup.created'),
        description: t('backup.createdSuccess'),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/backups'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message || t('backup.createError'),
        variant: "destructive",
      });
    },
  });

  const updateCompanySettingsMutation = useMutation({
    mutationFn: async (data: Partial<InsertCompanySettings>) => {
      const response = await apiRequest('/api/company-settings', 'POST', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Configurações salvas",
        description: "As configurações da empresa foram atualizadas com sucesso",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/company-settings'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao salvar configurações",
        variant: "destructive",
      });
    },
  });

  // useEffect para popular form quando companySettings chegar
  useEffect(() => {
    if (companySettings) {
      setCompanyForm({
        companyName: companySettings.companyName || '',
        tradeName: companySettings.tradeName || '',
        nif: companySettings.nif || '',
        cae: companySettings.cae || '',
        fiscalAddress: companySettings.fiscalAddress || '',
        postalCode: companySettings.postalCode || '',
        city: companySettings.city || '',
        country: companySettings.country || 'PT',
        email: companySettings.email || '',
        phone: companySettings.phone || '',
        website: companySettings.website || '',
        invoicePrefix: companySettings.invoicePrefix || '',
        defaultVatRate: companySettings.defaultVatRate ?? 0,
        vatExemptionReason: companySettings.vatExemptionReason || 'Art.º 40º do CIVA',
        atcudValidationCodeFT: companySettings.atcudValidationCodeFT || '',
        atcudSeriesFT: companySettings.atcudSeriesFT || 'GSA-FT2025',
        atcudValidationCodeFR: companySettings.atcudValidationCodeFR || '',
        atcudSeriesFR: companySettings.atcudSeriesFR || 'GSA-FR2025',
        atcudValidationCodeNC: companySettings.atcudValidationCodeNC || '',
        atcudSeriesNC: companySettings.atcudSeriesNC || 'GSA-NC2025',
        atcudValidationCodeND: companySettings.atcudValidationCodeND || '',
        atcudSeriesND: companySettings.atcudSeriesND || 'GSA-ND2025',
        bankName: companySettings.bankName || '',
        iban: companySettings.iban || '',
      });
    }
  }, [companySettings]);

  // Helper functions
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const handleDownloadBackup = async (filename: string) => {
    try {
      // Get auth token for authorization
      const token = localStorage.getItem('accessToken');
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/backups/${filename}`, {
        headers
      });
      if (!response.ok) throw new Error('Failed to download backup');
      
      const blob = await response.blob();
      
      // Web-only download: create temporary link and trigger download
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: t('backup.downloadStarted'),
        description: `Backup: ${filename}`,
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: t('backup.downloadError'),
        variant: "destructive",
      });
    }
  };

  // Handlers
  const handleUpdateProfile = () => {
    if (!profileForm.name || !profileForm.username) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos",
        variant: "destructive",
      });
      return;
    }
    updateProfileMutation.mutate(profileForm);
  };

  const handleChangePassword = () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos",
        variant: "destructive",
      });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({
        title: "Erro",
        description: "As senhas não coincidem",
        variant: "destructive",
      });
      return;
    }

    changePasswordMutation.mutate({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });
  };

  const handleCreateUser = () => {
    if (!userForm.name || !userForm.username || !userForm.password || !userForm.role) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos",
        variant: "destructive",
      });
      return;
    }
    createUserMutation.mutate(userForm as InsertUser);
  };

  const handleCreateManager = () => {
    if (!managerForm.name || !managerForm.username || !managerForm.password || 
        !managerForm.fiscalName || !managerForm.nif || !managerForm.fiscalAddress || 
        !managerForm.postalCode || !managerForm.city || !managerForm.country || 
        !managerForm.invoiceEmail) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos obrigatórios (incluindo dados fiscais)",
        variant: "destructive",
      });
      return;
    }

    const userData = {
      ...managerForm,
      clientAccess: JSON.stringify(managerForm.clientIds),
    };
    delete (userData as any).clientIds;
    
    createManagerMutation.mutate(userData as InsertUser & { clientAccess: string });
  };

  const handleClientToggle = (clientId: number, checked: boolean) => {
    setManagerForm(prev => ({
      ...prev,
      clientIds: checked 
        ? [...prev.clientIds, clientId]
        : prev.clientIds.filter(id => id !== clientId)
    }));
  };

  const handleEditUser = (user: UserWithClientAccess) => {
    setEditingUser(user);
    if (user.role === 'manager') {
      setManagerForm({
        name: user.name,
        username: user.username,
        password: '',
        role: user.role,
        clientIds: user.clientAccess || [],
        fiscalName: user.fiscalName || '',
        nif: user.nif || '',
        fiscalAddress: user.fiscalAddress || '',
        postalCode: user.postalCode || '',
        city: user.city || '',
        country: user.country || 'PT',
        invoiceEmail: user.invoiceEmail || '',
      });
      setIsEditManagerModalOpen(true);
    } else {
      setUserForm({
        name: user.name,
        username: user.username,
        password: '',
        role: user.role,
      });
      setIsEditUserModalOpen(true);
    }
  };

  const handleUpdateUser = () => {
    if (!editingUser) return;

    if (!userForm.name || !userForm.username) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos obrigatórios",
        variant: "destructive",
      });
      return;
    }

    const updateData: Partial<InsertUser> = {
      name: userForm.name,
      username: userForm.username,
      role: userForm.role,
    };

    // Só inclui a senha se foi fornecida
    if (userForm.password && userForm.password.trim() !== '') {
      updateData.password = userForm.password;
    }

    updateUserMutation.mutate({ id: editingUser.id, data: updateData });
  };

  const handleUpdateManager = () => {
    if (!editingUser) return;

    if (!managerForm.name || !managerForm.username || 
        !managerForm.fiscalName || !managerForm.nif || !managerForm.fiscalAddress || 
        !managerForm.postalCode || !managerForm.city || !managerForm.country || 
        !managerForm.invoiceEmail) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos obrigatórios (incluindo dados fiscais)",
        variant: "destructive",
      });
      return;
    }

    const updateData: Partial<InsertUser> = {
      name: managerForm.name,
      username: managerForm.username,
      role: managerForm.role,
      clientAccess: JSON.stringify(managerForm.clientIds) || undefined,
      fiscalName: managerForm.fiscalName,
      nif: managerForm.nif,
      fiscalAddress: managerForm.fiscalAddress,
      postalCode: managerForm.postalCode,
      city: managerForm.city,
      country: managerForm.country,
      invoiceEmail: managerForm.invoiceEmail,
    };

    // Só inclui a senha se foi fornecida
    if (managerForm.password && managerForm.password.trim() !== '') {
      updateData.password = managerForm.password;
    }

    updateUserMutation.mutate({ id: editingUser.id, data: updateData });
  };

  const handleViewManager = (manager: UserWithClientAccess) => {
    setSelectedManager(manager);
    setManagerForm({
      name: manager.name,
      username: manager.username,
      password: '',
      role: manager.role,
      clientIds: manager.clientAccess || [],
      fiscalName: manager.fiscalName || '',
      nif: manager.nif || '',
      fiscalAddress: manager.fiscalAddress || '',
      postalCode: manager.postalCode || '',
      city: manager.city || '',
      country: manager.country || 'PT',
      invoiceEmail: manager.invoiceEmail || '',
    });
    setIsEditingManager(false);
    setIsViewManagerModalOpen(true);
  };

  const handleSaveManager = () => {
    if (!selectedManager) return;

    if (!managerForm.name || !managerForm.username || 
        !managerForm.fiscalName || !managerForm.nif || !managerForm.fiscalAddress || 
        !managerForm.postalCode || !managerForm.city || !managerForm.country || 
        !managerForm.invoiceEmail) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos obrigatórios",
        variant: "destructive",
      });
      return;
    }

    const updateData: Partial<InsertUser> = {
      name: managerForm.name,
      username: managerForm.username,
      role: managerForm.role,
      clientAccess: JSON.stringify(managerForm.clientIds) || undefined,
      fiscalName: managerForm.fiscalName,
      nif: managerForm.nif,
      fiscalAddress: managerForm.fiscalAddress,
      postalCode: managerForm.postalCode,
      city: managerForm.city,
      country: managerForm.country,
      invoiceEmail: managerForm.invoiceEmail,
    };

    if (managerForm.password && managerForm.password.trim() !== '') {
      updateData.password = managerForm.password;
    }

    updateUserMutation.mutate({ id: selectedManager.id, data: updateData });
    setIsViewManagerModalOpen(false);
    setIsEditingManager(false);
    setSelectedManager(null);
  };

  const handleDeleteUser = (userId: number) => {
    if (window.confirm('Tem certeza que deseja excluir este usuário?')) {
      deleteUserMutation.mutate(userId);
    }
  };

  const handleUpdateCompanySettings = () => {
    if (!companyForm.companyName || !companyForm.nif || !companyForm.fiscalAddress || !companyForm.city || !companyForm.country) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos obrigatórios (Nome, NIF, Morada Fiscal, Cidade, País)",
        variant: "destructive",
      });
      return;
    }
    updateCompanySettingsMutation.mutate(companyForm);
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'administrator': return 'Administrador';
      case 'technician': return 'Técnico';
      case 'manager': return 'Gestor';
      default: return role;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'administrator': return 'bg-red-100 text-red-800';
      case 'technician': return 'bg-blue-100 text-blue-800';
      case 'manager': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Técnicos e gestores têm acesso limitado apenas ao perfil
  const isTechnician = user?.role === 'technician';
  const isManager = user?.role === 'manager';
  const isAdmin = user?.role === 'administrator';
  const hasLimitedAccess = isTechnician || isManager;

  return (
    <div className="p-4 space-y-6 pb-24 bg-background">
      {/* Header */}
      <div className="flex items-center space-x-3">
        <SettingsIcon className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-bold text-foreground">Configurações</h1>
          <p className="text-sm text-muted-foreground">Gerencie seu perfil e usuários do sistema</p>
        </div>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className={`grid w-full ${hasLimitedAccess ? 'grid-cols-1' : isAdmin ? 'grid-cols-5' : 'grid-cols-3'}`}>
          <TabsTrigger value="profile">Meu Perfil</TabsTrigger>
          {!hasLimitedAccess && <TabsTrigger value="users">Usuários</TabsTrigger>}
          {!hasLimitedAccess && <TabsTrigger value="managers">Gestores</TabsTrigger>}
          {isAdmin && <TabsTrigger value="company">Empresa</TabsTrigger>}
          {isAdmin && <TabsTrigger value="backup">{t('backup.title')}</TabsTrigger>}
        </TabsList>

        {/* Aba Meu Perfil */}
        <TabsContent value="profile" className="space-y-6">
          {/* Informações Básicas */}
          <Card className="modern-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <User className="h-5 w-5" />
                <span>Informações Básicas</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              
              <div>
                <Label htmlFor="username">Usuário</Label>
                <Input
                  id="username"
                  value={profileForm.username}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, username: e.target.value }))}
                />
              </div>
              
              <Button 
                onClick={handleUpdateProfile}
                disabled={updateProfileMutation.isPending}
                className="w-full"
              >
                {updateProfileMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
            </CardContent>
          </Card>

          {/* Alterar Senha */}
          <Card className="modern-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Key className="h-5 w-5" />
                <span>Alterar Senha</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="currentPassword">Senha Atual</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                />
              </div>
              
              <div>
                <Label htmlFor="newPassword">Nova Senha</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                />
              </div>
              
              <div>
                <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                />
              </div>
              
              <Button 
                onClick={handleChangePassword}
                disabled={changePasswordMutation.isPending}
                className="w-full"
              >
                {changePasswordMutation.isPending ? 'Alterando...' : 'Alterar Senha'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Aba Usuários - Apenas para admins */}
        {!isTechnician && (
          <TabsContent value="users" className="space-y-6">
            <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Administradores e Técnicos</h3>
            <Dialog open={isUserModalOpen} onOpenChange={setIsUserModalOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Usuário
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Criar Novo Usuário</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="userName">Nome</Label>
                    <Input
                      id="userName"
                      value={userForm.name}
                      onChange={(e) => setUserForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="userUsername">Usuário</Label>
                    <Input
                      id="userUsername"
                      value={userForm.username}
                      onChange={(e) => setUserForm(prev => ({ ...prev, username: e.target.value }))}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="userPassword">Senha</Label>
                    <Input
                      id="userPassword"
                      type="password"
                      value={userForm.password}
                      onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="userRole">Função</Label>
                    <Select value={userForm.role} onValueChange={(value) => setUserForm(prev => ({ ...prev, role: value }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="administrator">Administrador</SelectItem>
                        <SelectItem value="technician">Técnico</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button 
                      onClick={handleCreateUser} 
                      disabled={createUserMutation.isPending}
                      className="flex-1"
                    >
                      {createUserMutation.isPending ? 'Criando...' : 'Criar Usuário'}
                    </Button>
                    <Button variant="outline" onClick={() => setIsUserModalOpen(false)} className="flex-1">
                      Cancelar
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-3">
            {usersLoading ? (
              <Card className="modern-card">
                <CardContent className="p-8 text-center">
                  <p className="text-muted-foreground">Carregando usuários...</p>
                </CardContent>
              </Card>
            ) : usersError ? (
              <Card className="modern-card">
                <CardContent className="p-8 text-center">
                  <p className="text-red-600">Erro ao carregar usuários: {usersError.message}</p>
                </CardContent>
              </Card>
            ) : users.filter(u => u.role !== 'manager').length === 0 ? (
              <Card className="modern-card">
                <CardContent className="p-8 text-center">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Nenhum usuário encontrado</h3>
                  <p className="text-muted-foreground">
                    Clique em "Novo Usuário" para adicionar administradores ou técnicos.
                  </p>
                </CardContent>
              </Card>
            ) : (
              users.filter(u => u.role !== 'manager').map((user) => (
                <Card key={user.id} className="modern-card">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center space-x-2 mb-1">
                          <h4 className="font-semibold">{user.name}</h4>
                          <Badge className={getRoleColor(user.role)}>
                            {getRoleLabel(user.role)}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">@{user.username}</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleEditUser(user)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleDeleteUser(user.id)}
                          disabled={deleteUserMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
          </TabsContent>
        )}

        {/* Aba Gestores - Apenas para admins */}
        {!isTechnician && (
          <TabsContent value="managers" className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Gestores</h3>
            <Dialog open={isManagerModalOpen} onOpenChange={setIsManagerModalOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Gestor
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Criar Novo Gestor</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="managerName">Nome</Label>
                    <Input
                      id="managerName"
                      value={managerForm.name}
                      onChange={(e) => setManagerForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="managerUsername">Usuário</Label>
                    <Input
                      id="managerUsername"
                      value={managerForm.username}
                      onChange={(e) => setManagerForm(prev => ({ ...prev, username: e.target.value }))}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="managerPassword">Senha</Label>
                    <Input
                      id="managerPassword"
                      type="password"
                      value={managerForm.password}
                      onChange={(e) => setManagerForm(prev => ({ ...prev, password: e.target.value }))}
                    />
                  </div>
                  
                  <div className="border-t pt-4 mt-4">
                    <h4 className="font-medium mb-3">Dados Fiscais</h4>
                    
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="fiscalName">Razão Social / Nome Fiscal *</Label>
                        <Input
                          id="fiscalName"
                          value={managerForm.fiscalName || ''}
                          onChange={(e) => setManagerForm(prev => ({ ...prev, fiscalName: e.target.value }))}
                          placeholder="Nome completo para faturação"
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="nif">NIF / VAT *</Label>
                        <Input
                          id="nif"
                          value={managerForm.nif || ''}
                          onChange={(e) => setManagerForm(prev => ({ ...prev, nif: e.target.value }))}
                          placeholder="Número de identificação fiscal"
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="fiscalAddress">Morada Fiscal *</Label>
                        <Input
                          id="fiscalAddress"
                          value={managerForm.fiscalAddress || ''}
                          onChange={(e) => setManagerForm(prev => ({ ...prev, fiscalAddress: e.target.value }))}
                          placeholder="Rua, número, andar, etc."
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="postalCode">Código Postal *</Label>
                          <Input
                            id="postalCode"
                            value={managerForm.postalCode || ''}
                            onChange={(e) => setManagerForm(prev => ({ ...prev, postalCode: e.target.value }))}
                            placeholder="0000-000"
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor="city">Cidade *</Label>
                          <Input
                            id="city"
                            value={managerForm.city || ''}
                            onChange={(e) => setManagerForm(prev => ({ ...prev, city: e.target.value }))}
                            placeholder="Cidade"
                          />
                        </div>
                      </div>
                      
                      <div>
                        <Label htmlFor="country">País *</Label>
                        <Select
                          value={managerForm.country || 'PT'}
                          onValueChange={(value) => setManagerForm(prev => ({ ...prev, country: value }))}
                        >
                          <SelectTrigger id="country">
                            <SelectValue placeholder="Selecione o país" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PT">Portugal</SelectItem>
                            <SelectItem value="DE">Alemanha</SelectItem>
                            <SelectItem value="ES">Espanha</SelectItem>
                            <SelectItem value="FR">França</SelectItem>
                            <SelectItem value="IT">Itália</SelectItem>
                            <SelectItem value="CH">Suíça</SelectItem>
                            <SelectItem value="BE">Bélgica</SelectItem>
                            <SelectItem value="NL">Holanda</SelectItem>
                            <SelectItem value="AT">Áustria</SelectItem>
                            <SelectItem value="LU">Luxemburgo</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="invoiceEmail">Email para Faturas *</Label>
                        <Input
                          id="invoiceEmail"
                          type="email"
                          value={managerForm.invoiceEmail || ''}
                          onChange={(e) => setManagerForm(prev => ({ ...prev, invoiceEmail: e.target.value }))}
                          placeholder="email@exemplo.com"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="border-t pt-4">
                    <Label>Acesso aos Clientes</Label>
                    <div className="mt-2 space-y-2 max-h-48 overflow-y-auto border rounded-lg p-3">
                      {clients.map((client) => (
                        <div key={client.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`client-${client.id}`}
                            checked={managerForm.clientIds.includes(client.id)}
                            onCheckedChange={(checked) => handleClientToggle(client.id, checked as boolean)}
                          />
                          <Label htmlFor={`client-${client.id}`} className="text-sm">
                            {client.name} - {client.location}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button 
                      onClick={handleCreateManager} 
                      disabled={createManagerMutation.isPending}
                      className="flex-1"
                    >
                      {createManagerMutation.isPending ? 'Criando...' : 'Criar Gestor'}
                    </Button>
                    <Button variant="outline" onClick={() => setIsManagerModalOpen(false)} className="flex-1">
                      Cancelar
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-3">
            {users.filter(u => u.role === 'manager').map((manager) => (
              <Card key={manager.id} className="modern-card">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                        <User className="h-5 w-5 text-green-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold">{manager.name}</h4>
                        <p className="text-sm text-muted-foreground">@{manager.username}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleViewManager(manager)}
                        data-testid={`button-view-manager-${manager.id}`}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        Visualizar
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleDeleteUser(manager.id)}
                        disabled={deleteUserMutation.isPending}
                        data-testid={`button-delete-manager-${manager.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Modal de Visualização/Edição de Gestor */}
          <Dialog open={isViewManagerModalOpen} onOpenChange={(open) => {
            setIsViewManagerModalOpen(open);
            if (!open) {
              setIsEditingManager(false);
              setSelectedManager(null);
            }
          }}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between">
                  <span>{isEditingManager ? 'Editar Gestor' : 'Detalhes do Gestor'}</span>
                  {!isEditingManager && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditingManager(true)}
                      data-testid="button-enable-edit-manager"
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Editar
                    </Button>
                  )}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                {/* Dados de Acesso */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-sm text-muted-foreground">Dados de Acesso</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="view-name">Nome *</Label>
                      <Input
                        id="view-name"
                        value={managerForm.name || ''}
                        onChange={(e) => setManagerForm(prev => ({ ...prev, name: e.target.value }))}
                        disabled={!isEditingManager}
                        data-testid="input-view-manager-name"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="view-username">Username *</Label>
                      <Input
                        id="view-username"
                        value={managerForm.username || ''}
                        onChange={(e) => setManagerForm(prev => ({ ...prev, username: e.target.value }))}
                        disabled={!isEditingManager}
                        data-testid="input-view-manager-username"
                      />
                    </div>
                  </div>

                  {isEditingManager && (
                    <div>
                      <Label htmlFor="view-password">Nova Senha (deixe vazio para manter)</Label>
                      <Input
                        id="view-password"
                        type="password"
                        value={managerForm.password || ''}
                        onChange={(e) => setManagerForm(prev => ({ ...prev, password: e.target.value }))}
                        placeholder="Digite uma nova senha ou deixe vazio"
                        data-testid="input-view-manager-password"
                      />
                    </div>
                  )}
                </div>

                {/* Dados Fiscais */}
                <div className="space-y-4 border-t pt-4">
                  <h3 className="font-semibold text-sm text-muted-foreground">Dados Fiscais</h3>
                  
                  <div>
                    <Label htmlFor="view-fiscalName">Nome Fiscal *</Label>
                    <Input
                      id="view-fiscalName"
                      value={managerForm.fiscalName || ''}
                      onChange={(e) => setManagerForm(prev => ({ ...prev, fiscalName: e.target.value }))}
                      disabled={!isEditingManager}
                      data-testid="input-view-manager-fiscal-name"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="view-nif">NIF *</Label>
                    <Input
                      id="view-nif"
                      value={managerForm.nif || ''}
                      onChange={(e) => setManagerForm(prev => ({ ...prev, nif: e.target.value }))}
                      disabled={!isEditingManager}
                      data-testid="input-view-manager-nif"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="view-fiscalAddress">Morada Fiscal *</Label>
                    <Input
                      id="view-fiscalAddress"
                      value={managerForm.fiscalAddress || ''}
                      onChange={(e) => setManagerForm(prev => ({ ...prev, fiscalAddress: e.target.value }))}
                      disabled={!isEditingManager}
                      data-testid="input-view-manager-fiscal-address"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="view-postalCode">Código Postal *</Label>
                      <Input
                        id="view-postalCode"
                        value={managerForm.postalCode || ''}
                        onChange={(e) => setManagerForm(prev => ({ ...prev, postalCode: e.target.value }))}
                        disabled={!isEditingManager}
                        data-testid="input-view-manager-postal-code"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="view-city">Cidade *</Label>
                      <Input
                        id="view-city"
                        value={managerForm.city || ''}
                        onChange={(e) => setManagerForm(prev => ({ ...prev, city: e.target.value }))}
                        disabled={!isEditingManager}
                        data-testid="input-view-manager-city"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="view-country">País *</Label>
                    <Select
                      value={managerForm.country || 'PT'}
                      onValueChange={(value) => setManagerForm(prev => ({ ...prev, country: value }))}
                      disabled={!isEditingManager}
                    >
                      <SelectTrigger id="view-country" data-testid="select-view-manager-country">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PT">Portugal</SelectItem>
                        <SelectItem value="DE">Alemanha</SelectItem>
                        <SelectItem value="ES">Espanha</SelectItem>
                        <SelectItem value="FR">França</SelectItem>
                        <SelectItem value="IT">Itália</SelectItem>
                        <SelectItem value="CH">Suíça</SelectItem>
                        <SelectItem value="BE">Bélgica</SelectItem>
                        <SelectItem value="NL">Holanda</SelectItem>
                        <SelectItem value="AT">Áustria</SelectItem>
                        <SelectItem value="LU">Luxemburgo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="view-invoiceEmail">Email para Faturas *</Label>
                    <Input
                      id="view-invoiceEmail"
                      type="email"
                      value={managerForm.invoiceEmail || ''}
                      onChange={(e) => setManagerForm(prev => ({ ...prev, invoiceEmail: e.target.value }))}
                      disabled={!isEditingManager}
                      data-testid="input-view-manager-invoice-email"
                    />
                  </div>
                </div>

                {/* Acesso aos Clientes */}
                <div className="border-t pt-4">
                  <h3 className="font-semibold text-sm text-muted-foreground mb-3">Acesso aos Clientes</h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-3">
                    {clients.map((client) => (
                      <div key={client.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`view-client-${client.id}`}
                          checked={managerForm.clientIds.includes(client.id)}
                          onCheckedChange={(checked) => {
                            if (isEditingManager) {
                              handleClientToggle(client.id, checked as boolean);
                            }
                          }}
                          disabled={!isEditingManager}
                        />
                        <Label htmlFor={`view-client-${client.id}`} className="text-sm">
                          {client.name} - {client.location}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Botões de Ação */}
                <div className="flex gap-2 border-t pt-4">
                  {isEditingManager ? (
                    <>
                      <Button 
                        onClick={handleSaveManager}
                        disabled={updateUserMutation.isPending}
                        className="flex-1"
                        data-testid="button-save-manager"
                      >
                        {updateUserMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => setIsEditingManager(false)}
                        className="flex-1"
                        data-testid="button-cancel-edit-manager"
                      >
                        Cancelar
                      </Button>
                    </>
                  ) : (
                    <Button 
                      variant="outline" 
                      onClick={() => setIsViewManagerModalOpen(false)}
                      className="flex-1"
                      data-testid="button-close-view-manager"
                    >
                      Fechar
                    </Button>
                  )}
                </div>
              </div>
            </DialogContent>
          </Dialog>
          </TabsContent>
        )}

        {/* Aba Empresa - Apenas para administradores */}
        {isAdmin && (
          <TabsContent value="company" className="space-y-6">
            <Card className="modern-card">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Building2 className="h-5 w-5" />
                  <span>Dados da Empresa</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="companyName">Nome da Empresa (Razão Social) *</Label>
                    <Input
                      id="companyName"
                      value={companyForm.companyName}
                      onChange={(e) => setCompanyForm(prev => ({ ...prev, companyName: e.target.value }))}
                      placeholder="Euro Dent Experts Unipessoal Lda"
                      data-testid="input-company-name"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="tradeName">Nome Comercial</Label>
                    <Input
                      id="tradeName"
                      value={companyForm.tradeName || ''}
                      onChange={(e) => setCompanyForm(prev => ({ ...prev, tradeName: e.target.value }))}
                      placeholder="Euro Dent Experts"
                      data-testid="input-trade-name"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="companyNif">NIF *</Label>
                    <Input
                      id="companyNif"
                      value={companyForm.nif}
                      onChange={(e) => setCompanyForm(prev => ({ ...prev, nif: e.target.value }))}
                      placeholder="123456789"
                      data-testid="input-company-nif"
                    />
                  </div>

                  <div>
                    <Label htmlFor="companyCae">CAE</Label>
                    <Input
                      id="companyCae"
                      value={companyForm.cae || ''}
                      onChange={(e) => setCompanyForm(prev => ({ ...prev, cae: e.target.value }))}
                      placeholder="45200"
                      data-testid="input-company-cae"
                    />
                  </div>

                  <div>
                    <Label htmlFor="companyEmail">Email</Label>
                    <Input
                      id="companyEmail"
                      type="email"
                      value={companyForm.email || ''}
                      onChange={(e) => setCompanyForm(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="contato@eurodentexperts.com"
                      data-testid="input-company-email"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="companyFiscalAddress">Morada Fiscal *</Label>
                  <Input
                    id="companyFiscalAddress"
                    value={companyForm.fiscalAddress}
                    onChange={(e) => setCompanyForm(prev => ({ ...prev, fiscalAddress: e.target.value }))}
                    placeholder="Rua Exemplo, 123"
                    data-testid="input-company-fiscal-address"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="companyPostalCode">Código Postal</Label>
                    <Input
                      id="companyPostalCode"
                      value={companyForm.postalCode || ''}
                      onChange={(e) => setCompanyForm(prev => ({ ...prev, postalCode: e.target.value }))}
                      placeholder="1000-001"
                      data-testid="input-company-postal-code"
                    />
                  </div>

                  <div>
                    <Label htmlFor="companyCity">Cidade *</Label>
                    <Input
                      id="companyCity"
                      value={companyForm.city}
                      onChange={(e) => setCompanyForm(prev => ({ ...prev, city: e.target.value }))}
                      placeholder="Lisboa"
                      data-testid="input-company-city"
                    />
                  </div>

                  <div>
                    <Label htmlFor="companyCountry">País *</Label>
                    <Select 
                      value={companyForm.country || 'PT'} 
                      onValueChange={(value) => setCompanyForm(prev => ({ ...prev, country: value }))}
                    >
                      <SelectTrigger data-testid="select-company-country">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PT">Portugal</SelectItem>
                        <SelectItem value="DE">Alemanha</SelectItem>
                        <SelectItem value="ES">Espanha</SelectItem>
                        <SelectItem value="FR">França</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="companyPhone">Telefone</Label>
                    <Input
                      id="companyPhone"
                      value={companyForm.phone || ''}
                      onChange={(e) => setCompanyForm(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="+351 123 456 789"
                      data-testid="input-company-phone"
                    />
                  </div>

                  <div>
                    <Label htmlFor="companyWebsite">Website</Label>
                    <Input
                      id="companyWebsite"
                      value={companyForm.website || ''}
                      onChange={(e) => setCompanyForm(prev => ({ ...prev, website: e.target.value }))}
                      placeholder="www.eurodentexperts.com"
                      data-testid="input-company-website"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <h4 className="font-medium mb-4">Configurações de Faturação</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="vatExemptionReason">Motivo de Isenção de IVA</Label>
                      <Input
                        id="vatExemptionReason"
                        value={companyForm.vatExemptionReason || ''}
                        onChange={(e) => setCompanyForm(prev => ({ ...prev, vatExemptionReason: e.target.value }))}
                        placeholder="Art.º 40º do CIVA"
                        data-testid="input-vat-exemption-reason"
                      />
                    </div>

                    <div>
                      <Label htmlFor="invoicePrefix">Prefixo de Faturação (opcional)</Label>
                      <Input
                        id="invoicePrefix"
                        value={companyForm.invoicePrefix || ''}
                        onChange={(e) => setCompanyForm(prev => ({ ...prev, invoicePrefix: e.target.value }))}
                        placeholder="Deixe em branco se não usar"
                        data-testid="input-invoice-prefix"
                      />
                      <p className="text-xs text-gray-500 mt-1">Exemplo: "LOJA1" resultará em "LOJA1 FT 2025/001"</p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <h4 className="font-medium mb-4">Códigos ATCUD (Autoridade Tributária)</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    Insira os códigos de validação ATCUD obtidos no Portal das Finanças para cada tipo de documento
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="atcudFT">Código ATCUD - Faturas (FT)</Label>
                      <Input
                        id="atcudFT"
                        value={companyForm.atcudValidationCodeFT || ''}
                        onChange={(e) => setCompanyForm(prev => ({ ...prev, atcudValidationCodeFT: e.target.value }))}
                        placeholder="Ex: ABCD1234"
                        data-testid="input-atcud-ft"
                      />
                      <p className="text-xs text-gray-500 mt-1">Série: {companyForm.atcudSeriesFT || 'GSA-FT2025'}</p>
                    </div>

                    <div>
                      <Label htmlFor="atcudFR">Código ATCUD - Faturas-Recibo (FR)</Label>
                      <Input
                        id="atcudFR"
                        value={companyForm.atcudValidationCodeFR || ''}
                        onChange={(e) => setCompanyForm(prev => ({ ...prev, atcudValidationCodeFR: e.target.value }))}
                        placeholder="Ex: EFGH5678"
                        data-testid="input-atcud-fr"
                      />
                      <p className="text-xs text-gray-500 mt-1">Série: {companyForm.atcudSeriesFR || 'GSA-FR2025'}</p>
                    </div>

                    <div>
                      <Label htmlFor="atcudNC">Código ATCUD - Notas de Crédito (NC)</Label>
                      <Input
                        id="atcudNC"
                        value={companyForm.atcudValidationCodeNC || ''}
                        onChange={(e) => setCompanyForm(prev => ({ ...prev, atcudValidationCodeNC: e.target.value }))}
                        placeholder="Ex: IJKL9012"
                        data-testid="input-atcud-nc"
                      />
                      <p className="text-xs text-gray-500 mt-1">Série: {companyForm.atcudSeriesNC || 'GSA-NC2025'}</p>
                    </div>

                    <div>
                      <Label htmlFor="atcudND">Código ATCUD - Notas de Débito (ND)</Label>
                      <Input
                        id="atcudND"
                        value={companyForm.atcudValidationCodeND || ''}
                        onChange={(e) => setCompanyForm(prev => ({ ...prev, atcudValidationCodeND: e.target.value }))}
                        placeholder="Ex: MNOP3456"
                        data-testid="input-atcud-nd"
                      />
                      <p className="text-xs text-gray-500 mt-1">Série: {companyForm.atcudSeriesND || 'GSA-ND2025'}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <h4 className="font-medium mb-4">Dados Bancários (opcional)</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="bankName">Nome do Banco</Label>
                      <Input
                        id="bankName"
                        value={companyForm.bankName || ''}
                        onChange={(e) => setCompanyForm(prev => ({ ...prev, bankName: e.target.value }))}
                        placeholder="Banco Exemplo"
                        data-testid="input-bank-name"
                      />
                    </div>

                    <div>
                      <Label htmlFor="iban">IBAN</Label>
                      <Input
                        id="iban"
                        value={companyForm.iban || ''}
                        onChange={(e) => setCompanyForm(prev => ({ ...prev, iban: e.target.value }))}
                        placeholder="PT50 0000 0000 0000 0000 0000 0"
                        data-testid="input-iban"
                      />
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={handleUpdateCompanySettings}
                  disabled={updateCompanySettingsMutation.isPending || companyLoading}
                  className="w-full mt-4"
                  data-testid="button-save-company-settings"
                >
                  {updateCompanySettingsMutation.isPending ? 'Salvando...' : 'Salvar Configurações da Empresa'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Aba Backup - Apenas para administradores */}
        {isAdmin && (
          <TabsContent value="backup" className="space-y-6">
            <Card className="modern-card">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Database className="h-5 w-5" />
                  <span>{t('backup.automaticBackup')}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{t('backup.automaticDaily')}</p>
                    <p className="text-xs text-muted-foreground" data-testid="text-next-backup-time">
                      {t('backup.nextBackup')}
                    </p>
                  </div>
                  <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                    Ativo
                  </Badge>
                </div>

                <Button 
                  onClick={() => createBackupMutation.mutate()}
                  disabled={createBackupMutation.isPending}
                  className="w-full"
                  data-testid="button-create-backup"
                >
                  {createBackupMutation.isPending ? t('backup.creating') : t('backup.createManual')}
                </Button>
              </CardContent>
            </Card>

            <Card className="modern-card">
              <CardHeader>
                <CardTitle>{t('backup.availableBackups')}</CardTitle>
              </CardHeader>
              <CardContent>
                {backupsLoading ? (
                  <div className="text-center py-4 text-muted-foreground">
                    {t('backup.loading')}
                  </div>
                ) : backups.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Database className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>{t('backup.noBackups')}</p>
                    <p className="text-xs">{t('backup.createFirst')}</p>
                  </div>
                ) : (
                  <div className="space-y-2" data-testid="list-backups">
                    {backups.map((backup) => (
                      <div 
                        key={backup.filename}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent transition-colors"
                      >
                        <div className="flex-1">
                          <p className="text-sm font-medium">{backup.filename}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(backup.date)} • {formatFileSize(backup.size)}
                          </p>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleDownloadBackup(backup.filename)}
                          data-testid={`button-download-backup-${backup.filename}`}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Modal para editar usuários */}
      <Dialog open={isEditUserModalOpen} onOpenChange={setIsEditUserModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Usuário</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="editUserName">Nome</Label>
              <Input
                id="editUserName"
                value={userForm.name}
                onChange={(e) => setUserForm(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            
            <div>
              <Label htmlFor="editUserUsername">Usuário</Label>
              <Input
                id="editUserUsername"
                value={userForm.username}
                onChange={(e) => setUserForm(prev => ({ ...prev, username: e.target.value }))}
              />
            </div>
            
            <div>
              <Label htmlFor="editUserPassword">Nova Senha (deixe em branco para manter a atual)</Label>
              <Input
                id="editUserPassword"
                type="password"
                value={userForm.password}
                onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                placeholder="Digite uma nova senha ou deixe em branco"
              />
            </div>
            
            <div>
              <Label htmlFor="editUserRole">Função</Label>
              <Select value={userForm.role} onValueChange={(value) => setUserForm(prev => ({ ...prev, role: value as any }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="administrator">Administrador</SelectItem>
                  <SelectItem value="technician">Técnico</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex space-x-2">
              <Button 
                onClick={handleUpdateUser}
                disabled={updateUserMutation.isPending}
                className="flex-1"
              >
                {updateUserMutation.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
              <Button variant="outline" onClick={() => setIsEditUserModalOpen(false)} className="flex-1">
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal para editar gestores */}
      <Dialog open={isEditManagerModalOpen} onOpenChange={setIsEditManagerModalOpen}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Gestor</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="editManagerName">Nome</Label>
              <Input
                id="editManagerName"
                value={managerForm.name}
                onChange={(e) => setManagerForm(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            
            <div>
              <Label htmlFor="editManagerUsername">Usuário</Label>
              <Input
                id="editManagerUsername"
                value={managerForm.username}
                onChange={(e) => setManagerForm(prev => ({ ...prev, username: e.target.value }))}
              />
            </div>
            
            <div>
              <Label htmlFor="editManagerPassword">Nova Senha (deixe em branco para manter a atual)</Label>
              <Input
                id="editManagerPassword"
                type="password"
                value={managerForm.password}
                onChange={(e) => setManagerForm(prev => ({ ...prev, password: e.target.value }))}
                placeholder="Digite uma nova senha ou deixe em branco"
              />
            </div>
            
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">Dados Fiscais</h4>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="editFiscalName">Razão Social / Nome Fiscal *</Label>
                  <Input
                    id="editFiscalName"
                    value={managerForm.fiscalName || ''}
                    onChange={(e) => setManagerForm(prev => ({ ...prev, fiscalName: e.target.value }))}
                    placeholder="Nome completo para faturação"
                  />
                </div>
                
                <div>
                  <Label htmlFor="editNif">NIF / VAT *</Label>
                  <Input
                    id="editNif"
                    value={managerForm.nif || ''}
                    onChange={(e) => setManagerForm(prev => ({ ...prev, nif: e.target.value }))}
                    placeholder="Número de identificação fiscal"
                  />
                </div>
                
                <div>
                  <Label htmlFor="editFiscalAddress">Morada Fiscal *</Label>
                  <Input
                    id="editFiscalAddress"
                    value={managerForm.fiscalAddress || ''}
                    onChange={(e) => setManagerForm(prev => ({ ...prev, fiscalAddress: e.target.value }))}
                    placeholder="Rua, número, andar, etc."
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="editPostalCode">Código Postal *</Label>
                    <Input
                      id="editPostalCode"
                      value={managerForm.postalCode || ''}
                      onChange={(e) => setManagerForm(prev => ({ ...prev, postalCode: e.target.value }))}
                      placeholder="0000-000"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="editCity">Cidade *</Label>
                    <Input
                      id="editCity"
                      value={managerForm.city || ''}
                      onChange={(e) => setManagerForm(prev => ({ ...prev, city: e.target.value }))}
                      placeholder="Cidade"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="editCountry">País *</Label>
                  <Select
                    value={managerForm.country || 'PT'}
                    onValueChange={(value) => setManagerForm(prev => ({ ...prev, country: value }))}
                  >
                    <SelectTrigger id="editCountry">
                      <SelectValue placeholder="Selecione o país" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PT">Portugal</SelectItem>
                      <SelectItem value="DE">Alemanha</SelectItem>
                      <SelectItem value="ES">Espanha</SelectItem>
                      <SelectItem value="FR">França</SelectItem>
                      <SelectItem value="IT">Itália</SelectItem>
                      <SelectItem value="CH">Suíça</SelectItem>
                      <SelectItem value="BE">Bélgica</SelectItem>
                      <SelectItem value="NL">Holanda</SelectItem>
                      <SelectItem value="AT">Áustria</SelectItem>
                      <SelectItem value="LU">Luxemburgo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="editInvoiceEmail">Email para Faturas *</Label>
                  <Input
                    id="editInvoiceEmail"
                    type="email"
                    value={managerForm.invoiceEmail || ''}
                    onChange={(e) => setManagerForm(prev => ({ ...prev, invoiceEmail: e.target.value }))}
                    placeholder="email@exemplo.com"
                  />
                </div>
              </div>
            </div>
            
            <div className="border-t pt-4">
              <Label>Acesso aos Clientes</Label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {clients.map((client) => (
                  <div key={client.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`edit-client-${client.id}`}
                      checked={managerForm.clientIds.includes(client.id)}
                      onCheckedChange={(checked) => handleClientToggle(client.id, checked as boolean)}
                    />
                    <Label htmlFor={`edit-client-${client.id}`} className="text-sm">
                      {client.name} - {client.location}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="flex space-x-2">
              <Button 
                onClick={handleUpdateManager}
                disabled={updateUserMutation.isPending}
                className="flex-1"
              >
                {updateUserMutation.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
              <Button variant="outline" onClick={() => setIsEditManagerModalOpen(false)} className="flex-1">
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}