import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Search, Users, Wrench, Calculator, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Client {
  id: number;
  name: string;
  location: string;
  contact?: string;
}

interface ServiceOrder {
  id: number;
  clientId: number;
  vehicle: string;
  plate?: string;
  chassis?: string;
  client: {
    name: string;
  };
}

interface Budget {
  id: number;
  clientId: number;
  vehicle: string;
  plate?: string;
  chassis?: string;
  client: {
    name: string;
  };
}

interface GlobalSearchProps {
  trigger?: React.ReactNode;
}

// Função para normalizar texto (remover acentos e caracteres especiais)
const normalizeText = (text: string): string => {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove acentos
    .replace(/[^a-z0-9\s]/g, ""); // Remove caracteres especiais
};

// Função para verificar se o texto contém a busca (mais flexível)
const matchesSearch = (text: string, search: string): boolean => {
  const normalizedText = normalizeText(text);
  const normalizedSearch = normalizeText(search);
  
  // Busca exata
  if (normalizedText.includes(normalizedSearch)) {
    return true;
  }
  
  // Busca por palavras separadas
  const searchWords = normalizedSearch.split(/\s+/).filter(w => w.length > 0);
  const textWords = normalizedText.split(/\s+/);
  
  // Verifica se cada palavra da busca existe em alguma palavra do texto
  return searchWords.every(searchWord => 
    textWords.some(textWord => textWord.includes(searchWord))
  );
};

// Função para calcular relevância (score)
const calculateRelevance = (text: string, search: string): number => {
  const normalizedText = normalizeText(text);
  const normalizedSearch = normalizeText(search);
  
  // Começa com o termo de busca = mais relevante
  if (normalizedText.startsWith(normalizedSearch)) {
    return 100;
  }
  
  // Contém o termo exato
  if (normalizedText.includes(normalizedSearch)) {
    return 50;
  }
  
  // Busca por palavras
  const searchWords = normalizedSearch.split(/\s+/).filter(w => w.length > 0);
  const textWords = normalizedText.split(/\s+/);
  let score = 0;
  
  searchWords.forEach(searchWord => {
    textWords.forEach(textWord => {
      if (textWord.startsWith(searchWord)) {
        score += 30;
      } else if (textWord.includes(searchWord)) {
        score += 10;
      }
    });
  });
  
  return score;
};

export function GlobalSearch({ trigger }: GlobalSearchProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [, navigate] = useLocation();
  const { t } = useTranslation();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const { data: clients = [], isLoading: loadingClients } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
    enabled: open,
  });

  const { data: serviceOrders = [], isLoading: loadingOrders } = useQuery<ServiceOrder[]>({
    queryKey: ["/api/service-orders"],
    enabled: open,
  });

  const { data: budgets = [], isLoading: loadingBudgets } = useQuery<Budget[]>({
    queryKey: ["/api/budgets"],
    enabled: open,
  });

  const isLoading = loadingClients || loadingOrders || loadingBudgets;

  const filterClients = useCallback(() => {
    if (!debouncedSearch) return [];
    
    return clients
      .filter((client) => {
        return (
          matchesSearch(client.name, debouncedSearch) ||
          matchesSearch(client.location, debouncedSearch) ||
          (client.contact && matchesSearch(client.contact, debouncedSearch))
        );
      })
      .map(client => ({
        ...client,
        relevance: Math.max(
          calculateRelevance(client.name, debouncedSearch),
          calculateRelevance(client.location, debouncedSearch),
          client.contact ? calculateRelevance(client.contact, debouncedSearch) : 0
        )
      }))
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 5);
  }, [clients, debouncedSearch]);

  const filterServiceOrders = useCallback(() => {
    if (!debouncedSearch) return [];
    
    return serviceOrders
      .filter((order) => {
        return (
          order.id.toString().includes(debouncedSearch) ||
          matchesSearch(order.client.name, debouncedSearch) ||
          matchesSearch(order.vehicle, debouncedSearch) ||
          (order.plate && matchesSearch(order.plate, debouncedSearch)) ||
          (order.chassis && matchesSearch(order.chassis, debouncedSearch))
        );
      })
      .map(order => ({
        ...order,
        relevance: Math.max(
          order.id.toString().includes(debouncedSearch) ? 100 : 0,
          calculateRelevance(order.client.name, debouncedSearch),
          calculateRelevance(order.vehicle, debouncedSearch),
          order.plate ? calculateRelevance(order.plate, debouncedSearch) : 0,
          order.chassis ? calculateRelevance(order.chassis, debouncedSearch) : 0
        )
      }))
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 5);
  }, [serviceOrders, debouncedSearch]);

  const filterBudgets = useCallback(() => {
    if (!debouncedSearch) return [];
    
    return budgets
      .filter((budget) => {
        return (
          budget.id.toString().includes(debouncedSearch) ||
          matchesSearch(budget.client.name, debouncedSearch) ||
          matchesSearch(budget.vehicle, debouncedSearch) ||
          (budget.plate && matchesSearch(budget.plate, debouncedSearch)) ||
          (budget.chassis && matchesSearch(budget.chassis, debouncedSearch))
        );
      })
      .map(budget => ({
        ...budget,
        relevance: Math.max(
          budget.id.toString().includes(debouncedSearch) ? 100 : 0,
          calculateRelevance(budget.client.name, debouncedSearch),
          calculateRelevance(budget.vehicle, debouncedSearch),
          budget.plate ? calculateRelevance(budget.plate, debouncedSearch) : 0,
          budget.chassis ? calculateRelevance(budget.chassis, debouncedSearch) : 0
        )
      }))
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 5);
  }, [budgets, debouncedSearch]);

  const filteredClients = filterClients();
  const filteredOrders = filterServiceOrders();
  const filteredBudgets = filterBudgets();

  const hasResults = filteredClients.length > 0 || filteredOrders.length > 0 || filteredBudgets.length > 0;

  const handleSelect = (type: 'client' | 'service-order' | 'budget', id: number) => {
    setOpen(false);
    setSearch("");
    
    if (type === 'client') {
      navigate(`/producao/clientes/${id}`);
    } else if (type === 'service-order') {
      navigate(`/producao/servicos/${id}`);
    } else if (type === 'budget') {
      navigate(`/producao/orcamentos/${id}`);
    }
  };

  return (
    <>
      {trigger ? (
        <div onClick={() => setOpen(true)} data-testid="global-search-trigger">
          {trigger}
        </div>
      ) : (
        <Button
          variant="outline"
          className="relative justify-start text-sm text-muted-foreground w-10 h-10 p-0 sm:w-auto sm:px-3 sm:pr-12 lg:w-72"
          onClick={() => setOpen(true)}
          data-testid="button-global-search"
        >
          <Search className="h-4 w-4 sm:mr-2 flex-shrink-0" />
          <span className="hidden sm:inline-flex flex-1 min-w-0 truncate">{t('globalSearch.placeholder')}</span>
          <kbd className="pointer-events-none absolute right-1.5 top-1.5 hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
            <span className="text-xs">⌘</span>K
          </kbd>
        </Button>
      )}

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder={t('globalSearch.placeholder')}
          value={search}
          onValueChange={setSearch}
          data-testid="input-global-search"
        />
        <CommandList className="max-h-[400px]">
          {isLoading && debouncedSearch && (
            <div className="flex items-center justify-center py-6" data-testid="global-search-loading">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}

          {!isLoading && debouncedSearch && !hasResults && (
            <CommandEmpty data-testid="global-search-no-results">
              {t('globalSearch.noResults')}
            </CommandEmpty>
          )}

          {!debouncedSearch && (
            <div className="py-6 text-center text-sm text-muted-foreground" data-testid="global-search-empty-state">
              {t('globalSearch.startTyping')}
            </div>
          )}

          {!isLoading && debouncedSearch && hasResults && (
            <>
              {filteredClients.length > 0 && (
                <>
                  <CommandGroup heading={t('globalSearch.clients')} data-testid="global-search-group-clients">
                    {filteredClients.map((client) => (
                      <CommandItem
                        key={`client-${client.id}`}
                        value={`${client.name} ${client.location} ${client.id}`}
                        onSelect={() => handleSelect('client', client.id)}
                        data-testid={`global-search-result-client-${client.id}`}
                      >
                        <Users className="mr-2 h-4 w-4" />
                        <div className="flex flex-col">
                          <span className="font-medium">{client.name}</span>
                          <span className="text-xs text-muted-foreground">{client.location}</span>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                  <CommandSeparator />
                </>
              )}

              {filteredOrders.length > 0 && (
                <>
                  <CommandGroup heading={t('globalSearch.serviceOrders')} data-testid="global-search-group-service-orders">
                    {filteredOrders.map((order) => (
                      <CommandItem
                        key={`order-${order.id}`}
                        value={`${order.id} ${order.client.name} ${order.vehicle} ${order.plate || ''}`}
                        onSelect={() => handleSelect('service-order', order.id)}
                        data-testid={`global-search-result-service-order-${order.id}`}
                      >
                        <Wrench className="mr-2 h-4 w-4" />
                        <div className="flex flex-col">
                          <span className="font-medium">
                            OS #{order.id} - {order.vehicle}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {order.client.name} {order.plate && `• ${order.plate}`}
                          </span>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                  <CommandSeparator />
                </>
              )}

              {filteredBudgets.length > 0 && (
                <CommandGroup heading={t('globalSearch.budgets')} data-testid="global-search-group-budgets">
                  {filteredBudgets.map((budget) => (
                    <CommandItem
                      key={`budget-${budget.id}`}
                      value={`${budget.id} ${budget.client.name} ${budget.vehicle} ${budget.plate || ''}`}
                      onSelect={() => handleSelect('budget', budget.id)}
                      data-testid={`global-search-result-budget-${budget.id}`}
                    >
                      <Calculator className="mr-2 h-4 w-4" />
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {t('globalSearch.budget')} #{budget.id} - {budget.vehicle}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {budget.client.name} {budget.plate && `• ${budget.plate}`}
                        </span>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
