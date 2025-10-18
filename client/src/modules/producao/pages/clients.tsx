import { useState, useMemo, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, MapPin, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { AddClientModal } from "@/components/modals/add-client-modal";
import { useAuth } from "@/hooks/use-auth";
import { useOfflineClients } from "@/hooks/use-offline-clients";
import { usePagination } from "@/hooks/use-pagination";
import { DataPagination } from "@/components/data-pagination";
import { SyncStatusBadge } from "@/components/sync/SyncStatusBadge";

export default function Clients() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const { user } = useAuth();
  const { t } = useTranslation();
  const { clients, isLoading } = useOfflineClients();
  
  // Hook de paginação
  const { page, limit, setPage } = usePagination(1, 20);

  const filteredClients = useMemo(() => {
    return clients.filter((client: any) =>
      client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client.location.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [clients, searchQuery]);

  // Aplicar paginação nos resultados filtrados
  const paginatedClients = useMemo(() => {
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    return filteredClients.slice(startIndex, endIndex);
  }, [filteredClients, page, limit]);

  const totalPages = Math.ceil(filteredClients.length / limit);

  // Track previous search query to detect real changes
  const prevSearchRef = useRef<string>('');
  
  // Reset pagination ONLY when search actually changes
  useEffect(() => {
    if (prevSearchRef.current && prevSearchRef.current !== searchQuery) {
      setPage(1);
    }
    prevSearchRef.current = searchQuery;
  }, [searchQuery]); // setPage is stable, no need to include

  if (isLoading) {
    return (
      <div className="p-4 space-y-4">
        <div className="animate-pulse space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-0 space-y-4 lg:space-y-6">
      {/* Sync Status Badge */}
      <div className="flex justify-end">
        <SyncStatusBadge />
      </div>

      {/* Search and Add Button */}
      <div className="flex items-center space-x-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            type="text"
            placeholder={t('clients.searchClients')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-clients"
          />
        </div>
        {user?.role !== 'manager' && (
          <Button onClick={() => setIsAddModalOpen(true)} size="icon" data-testid="button-add-client">
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Clients List */}
      {filteredClients.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <div className="text-muted-foreground">
              {searchQuery ? t('clients.noClientsFound') : t('clients.noClientsRegistered')}
            </div>
            {!searchQuery && user?.role !== 'manager' && (
              <Button 
                onClick={() => setIsAddModalOpen(true)}
                className="mt-4"
                variant="outline"
              >
                {t('clients.addFirstClient')}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 lg:gap-6">
          {paginatedClients.map((client: any) => {
            const isLocalOnly = client._isSynced === false;
            
            return isLocalOnly ? (
              <Card key={client.id} className="opacity-75">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-foreground">{client.name}</h4>
                        <span className="text-xs bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 px-2 py-0.5 rounded">
                          {t('common.notSynced')}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1 flex items-center">
                        <MapPin className="h-3 w-3 mr-1" />
                        {client.location}
                      </p>
                      <div className="flex items-center space-x-4 mt-2">
                        <span className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded">
                          {t('clients.clientSince')} {new Date(client.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Link key={client.id} to={`/producao/clientes/${client.id}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-foreground">{client.name}</h4>
                        <p className="text-sm text-muted-foreground mt-1 flex items-center">
                          <MapPin className="h-3 w-3 mr-1" />
                          {client.location}
                        </p>
                        <div className="flex items-center space-x-4 mt-2">
                          <span className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded">
                            {t('clients.clientSince')} {new Date(client.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* Paginação */}
      {filteredClients.length > 0 && (
        <DataPagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
          showInfo
          totalItems={filteredClients.length}
        />
      )}

      <AddClientModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />
    </div>
  );
}
