import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { 
  Search, 
  Filter, 
  X, 
  ChevronDown, 
  Star,
  Save,
  ArrowUpDown,
  Calendar
} from "lucide-react";
import { type Client, type User } from "@shared/schema";
import { type ServiceOrderStatus } from "@/lib/service-order-status";

export interface FilterState {
  search: string;
  status: string;
  client: string;
  technician: string;
  serviceType: string;
  dateFrom: string;
  dateTo: string;
  valueFrom: string;
  valueTo: string;
}

export interface SortState {
  field: string;
  direction: 'asc' | 'desc';
}

interface SavedFilter {
  id: string;
  name: string;
  filters: FilterState;
  isFavorite: boolean;
}

interface AdvancedFiltersProps {
  filters: FilterState;
  sorting: SortState;
  clients: Client[];
  technicians: User[];
  onFiltersChange: (filters: FilterState) => void;
  onSortingChange: (sorting: SortState) => void;
  activeFiltersCount: number;
}

export function AdvancedFilters({
  filters,
  sorting,
  clients,
  technicians,
  onFiltersChange,
  onSortingChange,
  activeFiltersCount
}: AdvancedFiltersProps) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>([]);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [newFilterName, setNewFilterName] = useState("");

  // Carregar filtros salvos do localStorage
  useEffect(() => {
    const saved = localStorage.getItem('gsa-saved-filters');
    if (saved) {
      setSavedFilters(JSON.parse(saved));
    }
  }, []);

  // Salvar filtros no localStorage
  const saveSavedFilters = (filters: SavedFilter[]) => {
    localStorage.setItem('gsa-saved-filters', JSON.stringify(filters));
    setSavedFilters(filters);
  };

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const handleSortChange = (field: string) => {
    const newDirection = sorting.field === field && sorting.direction === 'asc' ? 'desc' : 'asc';
    onSortingChange({ field, direction: newDirection });
  };

  const clearAllFilters = () => {
    onFiltersChange({
      search: '',
      status: 'all',
      client: 'all',
      technician: 'all',
      serviceType: 'all',
      dateFrom: '',
      dateTo: '',
      valueFrom: '',
      valueTo: ''
    });
  };

  const saveCurrentFilter = () => {
    if (!newFilterName.trim()) return;
    
    const newFilter: SavedFilter = {
      id: Date.now().toString(),
      name: newFilterName.trim(),
      filters: { ...filters },
      isFavorite: false
    };
    
    saveSavedFilters([...savedFilters, newFilter]);
    setNewFilterName("");
    setShowSaveDialog(false);
  };

  const loadSavedFilter = (savedFilter: SavedFilter) => {
    onFiltersChange(savedFilter.filters);
    setIsExpanded(false);
  };

  const toggleFavorite = (filterId: string) => {
    const updated = savedFilters.map(filter =>
      filter.id === filterId ? { ...filter, isFavorite: !filter.isFavorite } : filter
    );
    saveSavedFilters(updated);
  };

  const deleteSavedFilter = (filterId: string) => {
    const updated = savedFilters.filter(filter => filter.id !== filterId);
    saveSavedFilters(updated);
  };

  const sortOptions = [
    { value: 'date', label: t('filters.sortBy.date') },
    { value: 'client', label: t('filters.sortBy.client') },
    { value: 'technician', label: t('filters.sortBy.technician') },
    { value: 'status', label: t('filters.sortBy.status') },
    { value: 'serviceValue', label: t('filters.sortBy.value') },
    { value: 'vehicle', label: t('filters.sortBy.vehicle') }
  ];

  const favoriteFilters = savedFilters.filter(f => f.isFavorite);

  return (
    <div className="space-y-4">
      {/* Barra de busca e filtros rápidos */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Campo de busca */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <Input
            placeholder={t('filters.searchPlaceholder')}
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="pl-10 pr-4"
          />
        </div>

        {/* Botão de filtros avançados */}
        <Button
          variant="outline"
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2"
        >
          <Filter className="h-4 w-4" />
          {t('filters.advanced')}
          {activeFiltersCount > 0 && (
            <Badge variant="secondary" className="ml-1">
              {activeFiltersCount}
            </Badge>
          )}
          <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
        </Button>

        {/* Botão limpar filtros */}
        {activeFiltersCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="flex items-center gap-2"
          >
            <X className="h-4 w-4" />
            {t('filters.clear')}
          </Button>
        )}
      </div>

      {/* Filtros favoritos */}
      {favoriteFilters.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {favoriteFilters.map((filter) => (
            <Button
              key={filter.id}
              variant="outline"
              size="sm"
              onClick={() => loadSavedFilter(filter)}
              className="flex items-center gap-1"
            >
              <Star className="h-3 w-3 fill-current text-yellow-500" />
              {filter.name}
            </Button>
          ))}
        </div>
      )}

      {/* Painel de filtros avançados */}
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleContent>
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{t('filters.advancedFilters')}</CardTitle>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowSaveDialog(true)}
                    className="flex items-center gap-1"
                  >
                    <Save className="h-3 w-3" />
                    {t('filters.save')}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Primeira linha - Filtros básicos */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>{t('filters.status')}</Label>
                  <Select value={filters.status} onValueChange={(value) => handleFilterChange('status', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t('services.allOrders')}</SelectItem>
                      <SelectItem value="in_progress">{t('services.inProgress')}</SelectItem>
                      <SelectItem value="completed">{t('services.completed')}</SelectItem>
                      <SelectItem value="pending_approval">{t('services.pendingApproval')}</SelectItem>
                      <SelectItem value="approved">{t('services.approved')}</SelectItem>
                      <SelectItem value="invoiced">{t('services.invoiced')}</SelectItem>
                      <SelectItem value="paid">{t('services.paid')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t('filters.client')}</Label>
                  <Select value={filters.client} onValueChange={(value) => handleFilterChange('client', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t('services.allClients')}</SelectItem>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id.toString()}>
                          {client.name} - {client.location}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t('filters.technician')}</Label>
                  <Select value={filters.technician} onValueChange={(value) => handleFilterChange('technician', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t('filters.allTechnicians')}</SelectItem>
                      {technicians.map((tech) => (
                        <SelectItem key={tech.id} value={tech.id.toString()}>
                          {tech.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Segunda linha - Tipo de serviço e datas */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>{t('filters.serviceType')}</Label>
                  <Select value={filters.serviceType} onValueChange={(value) => handleFilterChange('serviceType', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t('filters.allTypes')}</SelectItem>
                      <SelectItem value="amassado">{t('services.serviceTypes.amassado')}</SelectItem>
                      <SelectItem value="granizo">{t('services.serviceTypes.granizo')}</SelectItem>
                      <SelectItem value="outros">{t('services.serviceTypes.outros')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t('filters.dateFrom')}</Label>
                  <Input
                    type="date"
                    value={filters.dateFrom}
                    onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t('filters.dateTo')}</Label>
                  <Input
                    type="date"
                    value={filters.dateTo}
                    onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                  />
                </div>
              </div>

              {/* Terceira linha - Valores */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('filters.valueFrom')}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0,00"
                    value={filters.valueFrom}
                    onChange={(e) => handleFilterChange('valueFrom', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t('filters.valueTo')}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0,00"
                    value={filters.valueTo}
                    onChange={(e) => handleFilterChange('valueTo', e.target.value)}
                  />
                </div>
              </div>

              {/* Seção de ordenação */}
              <div className="border-t pt-4">
                <Label className="text-sm font-medium mb-3 block">{t('filters.sorting')}</Label>
                <div className="flex flex-wrap gap-2">
                  {sortOptions.map((option) => (
                    <Button
                      key={option.value}
                      variant={sorting.field === option.value ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleSortChange(option.value)}
                      className="flex items-center gap-1"
                    >
                      <ArrowUpDown className="h-3 w-3" />
                      {option.label}
                      {sorting.field === option.value && (
                        <span className="text-xs">
                          {sorting.direction === 'asc' ? '↑' : '↓'}
                        </span>
                      )}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Filtros salvos */}
              {savedFilters.length > 0 && (
                <div className="border-t pt-4">
                  <Label className="text-sm font-medium mb-3 block">{t('filters.savedFilters')}</Label>
                  <div className="space-y-2">
                    {savedFilters.map((filter) => (
                      <div key={filter.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleFavorite(filter.id)}
                            className="p-1 h-auto"
                          >
                            <Star className={`h-3 w-3 ${filter.isFavorite ? 'fill-current text-yellow-500' : 'text-gray-400'}`} />
                          </Button>
                          <span className="text-sm font-medium">{filter.name}</span>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => loadSavedFilter(filter)}
                            className="text-xs"
                          >
                            {t('filters.apply')}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteSavedFilter(filter.id)}
                            className="text-xs text-red-500"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>

      {/* Dialog para salvar filtro */}
      {showSaveDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>{t('filters.saveFilter')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>{t('filters.filterName')}</Label>
                <Input
                  value={newFilterName}
                  onChange={(e) => setNewFilterName(e.target.value)}
                  placeholder={t('filters.filterNamePlaceholder')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') saveCurrentFilter();
                    if (e.key === 'Escape') setShowSaveDialog(false);
                  }}
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowSaveDialog(false)}>
                  {t('common.cancel')}
                </Button>
                <Button onClick={saveCurrentFilter} disabled={!newFilterName.trim()}>
                  {t('filters.save')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}