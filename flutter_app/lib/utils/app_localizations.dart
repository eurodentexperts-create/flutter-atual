import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';

class AppLocalizations {
  AppLocalizations(this.locale);

  final Locale locale;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  static final Map<String, Map<String, String>> _localizedValues = {
    'pt_BR': {
      // Navigation
      'title': 'Euro Dent Experts',
      'dashboard': 'Dashboard',
      'clients': 'Clientes',
      'service_orders': 'Ordens de Serviço',
      'budgets': 'Orçamentos',
      'invoices': 'Faturas',
      'financial': 'Financeiro',
      
      // Service Orders - List
      'search_placeholder': 'Buscar (placa, chassi, cliente, veículo)...',
      'filters': 'Filtros',
      'clear_filters': 'Limpar filtros',
      'advanced_filters': 'Filtros Avançados',
      'sorting': 'Ordenação',
      'all': 'Todos',
      'no_service_orders': 'Nenhuma ordem de serviço',
      'no_orders_found': 'Nenhuma ordem encontrada com os filtros aplicados',
      'page_of': 'Página %s de %s (%s itens)',
      
      // Service Orders - Filters
      'filter_status': 'Status',
      'filter_client': 'Cliente',
      'filter_technician': 'Técnico',
      'filter_service_type': 'Tipo de Serviço',
      'filter_date_from': 'Data De',
      'filter_date_to': 'Data Até',
      'filter_value_min': 'Valor Mínimo (€)',
      'filter_value_max': 'Valor Máximo (€)',
      
      // Service Orders - Statuses
      'status_in_progress': 'Em Andamento',
      'status_completed': 'Concluído',
      'status_pending_approval': 'Aguardando Aprovação',
      'status_approved': 'Aprovado',
      'status_invoiced': 'Faturado',
      'status_paid': 'Pago',
      
      // Service Orders - Service Types
      'service_type_amassado': 'Amassado',
      'service_type_granizo': 'Granizo',
      'service_type_outros': 'Outros',
      
      // Service Orders - Details
      'service_order_details': 'Detalhes da Ordem de Serviço',
      'edit': 'Editar',
      'delete': 'Excluir',
      'change_status': 'Alterar Status',
      'current_status': 'Status Atual',
      'vehicle_info': 'Informações do Veículo',
      'service_info': 'Informações do Serviço',
      'people': 'Pessoas',
      'notes': 'Observações',
      'images': 'Imagens',
      'vehicle': 'Veículo',
      'plate': 'Placa',
      'chassis': 'Chassis',
      'date': 'Data',
      'service_type': 'Tipo de Serviço',
      'base_value': 'Valor Base',
      'admin_value': 'Valor Admin',
      'aw_count': 'AW Count',
      'client': 'Cliente',
      'technician': 'Técnico',
      
      // Service Orders - Actions
      'add_service_order': 'Adicionar Ordem de Serviço',
      'edit_service_order': 'Editar Ordem de Serviço',
      'delete_service_order': 'Excluir Ordem de Serviço',
      'confirm_delete': 'Confirmar Exclusão',
      'delete_confirmation_message': 'Tem certeza que deseja excluir esta ordem de serviço? Esta ação não pode ser desfeita.',
      'save': 'Salvar',
      'cancel': 'Cancelar',
      'save_changes': 'Salvar Alterações',
      
      // Messages
      'success': 'Sucesso',
      'error': 'Erro',
      'loading': 'Carregando...',
      'no_data': 'Sem dados',
      'try_again': 'Tentar Novamente',
      'service_order_deleted': 'Ordem de serviço excluída com sucesso',
      'service_order_updated': 'Ordem de serviço atualizada com sucesso',
      'status_updated': 'Status atualizado com sucesso',
      'error_loading': 'Erro ao carregar dados',
      'error_deleting': 'Erro ao excluir',
      'error_updating': 'Erro ao atualizar',
      
      // Form validation
      'required_field': 'Campo obrigatório',
      'invalid_value': 'Valor inválido',
    },
    'de_DE': {
      // Navigation
      'title': 'Euro Dent Experts',
      'dashboard': 'Dashboard',
      'clients': 'Kunden',
      'service_orders': 'Aufträge',
      'budgets': 'Angebote',
      'invoices': 'Rechnungen',
      'financial': 'Finanzen',
      
      // Service Orders - List
      'search_placeholder': 'Suchen (Kennzeichen, Fahrgestellnummer, Kunde, Fahrzeug)...',
      'filters': 'Filter',
      'clear_filters': 'Filter löschen',
      'advanced_filters': 'Erweiterte Filter',
      'sorting': 'Sortierung',
      'all': 'Alle',
      'no_service_orders': 'Keine Aufträge',
      'no_orders_found': 'Keine Aufträge mit den angewendeten Filtern gefunden',
      'page_of': 'Seite %s von %s (%s Artikel)',
      
      // Service Orders - Filters
      'filter_status': 'Status',
      'filter_client': 'Kunde',
      'filter_technician': 'Techniker',
      'filter_service_type': 'Servicetyp',
      'filter_date_from': 'Datum Von',
      'filter_date_to': 'Datum Bis',
      'filter_value_min': 'Mindestwert (€)',
      'filter_value_max': 'Höchstwert (€)',
      
      // Service Orders - Statuses
      'status_in_progress': 'In Bearbeitung',
      'status_completed': 'Abgeschlossen',
      'status_pending_approval': 'Wartet auf Genehmigung',
      'status_approved': 'Genehmigt',
      'status_invoiced': 'Berechnet',
      'status_paid': 'Bezahlt',
      
      // Service Orders - Service Types
      'service_type_amassado': 'Dellenentfernung',
      'service_type_granizo': 'Hagelschaden',
      'service_type_outros': 'Andere',
      
      // Service Orders - Details
      'service_order_details': 'Auftragsdetails',
      'edit': 'Bearbeiten',
      'delete': 'Löschen',
      'change_status': 'Status ändern',
      'current_status': 'Aktueller Status',
      'vehicle_info': 'Fahrzeuginformationen',
      'service_info': 'Serviceinformationen',
      'people': 'Personen',
      'notes': 'Notizen',
      'images': 'Bilder',
      'vehicle': 'Fahrzeug',
      'plate': 'Kennzeichen',
      'chassis': 'Fahrgestellnummer',
      'date': 'Datum',
      'service_type': 'Servicetyp',
      'base_value': 'Basiswert',
      'admin_value': 'Admin-Wert',
      'aw_count': 'AW Anzahl',
      'client': 'Kunde',
      'technician': 'Techniker',
      
      // Service Orders - Actions
      'add_service_order': 'Auftrag hinzufügen',
      'edit_service_order': 'Auftrag bearbeiten',
      'delete_service_order': 'Auftrag löschen',
      'confirm_delete': 'Löschen bestätigen',
      'delete_confirmation_message': 'Sind Sie sicher, dass Sie diesen Auftrag löschen möchten? Diese Aktion kann nicht rückgängig gemacht werden.',
      'save': 'Speichern',
      'cancel': 'Abbrechen',
      'save_changes': 'Änderungen speichern',
      
      // Messages
      'success': 'Erfolg',
      'error': 'Fehler',
      'loading': 'Laden...',
      'no_data': 'Keine Daten',
      'try_again': 'Erneut versuchen',
      'service_order_deleted': 'Auftrag erfolgreich gelöscht',
      'service_order_updated': 'Auftrag erfolgreich aktualisiert',
      'status_updated': 'Status erfolgreich aktualisiert',
      'error_loading': 'Fehler beim Laden der Daten',
      'error_deleting': 'Fehler beim Löschen',
      'error_updating': 'Fehler beim Aktualisieren',
      
      // Form validation
      'required_field': 'Pflichtfeld',
      'invalid_value': 'Ungültiger Wert',
    },
    'es_ES': {
      // Navigation
      'title': 'Euro Dent Experts',
      'dashboard': 'Panel',
      'clients': 'Clientes',
      'service_orders': 'Órdenes de Servicio',
      'budgets': 'Presupuestos',
      'invoices': 'Facturas',
      'financial': 'Financiero',
      
      // Service Orders - List
      'search_placeholder': 'Buscar (matrícula, chasis, cliente, vehículo)...',
      'filters': 'Filtros',
      'clear_filters': 'Limpiar filtros',
      'advanced_filters': 'Filtros Avanzados',
      'sorting': 'Ordenación',
      'all': 'Todos',
      'no_service_orders': 'No hay órdenes de servicio',
      'no_orders_found': 'No se encontraron órdenes con los filtros aplicados',
      'page_of': 'Página %s de %s (%s elementos)',
      
      // Service Orders - Filters
      'filter_status': 'Estado',
      'filter_client': 'Cliente',
      'filter_technician': 'Técnico',
      'filter_service_type': 'Tipo de Servicio',
      'filter_date_from': 'Fecha Desde',
      'filter_date_to': 'Fecha Hasta',
      'filter_value_min': 'Valor Mínimo (€)',
      'filter_value_max': 'Valor Máximo (€)',
      
      // Service Orders - Statuses
      'status_in_progress': 'En Progreso',
      'status_completed': 'Completado',
      'status_pending_approval': 'Pendiente de Aprobación',
      'status_approved': 'Aprobado',
      'status_invoiced': 'Facturado',
      'status_paid': 'Pagado',
      
      // Service Orders - Service Types
      'service_type_amassado': 'Abolladura',
      'service_type_granizo': 'Granizo',
      'service_type_outros': 'Otros',
      
      // Service Orders - Details
      'service_order_details': 'Detalles de la Orden de Servicio',
      'edit': 'Editar',
      'delete': 'Eliminar',
      'change_status': 'Cambiar Estado',
      'current_status': 'Estado Actual',
      'vehicle_info': 'Información del Vehículo',
      'service_info': 'Información del Servicio',
      'people': 'Personas',
      'notes': 'Notas',
      'images': 'Imágenes',
      'vehicle': 'Vehículo',
      'plate': 'Matrícula',
      'chassis': 'Chasis',
      'date': 'Fecha',
      'service_type': 'Tipo de Servicio',
      'base_value': 'Valor Base',
      'admin_value': 'Valor Admin',
      'aw_count': 'Conteo AW',
      'client': 'Cliente',
      'technician': 'Técnico',
      
      // Service Orders - Actions
      'add_service_order': 'Añadir Orden de Servicio',
      'edit_service_order': 'Editar Orden de Servicio',
      'delete_service_order': 'Eliminar Orden de Servicio',
      'confirm_delete': 'Confirmar Eliminación',
      'delete_confirmation_message': '¿Está seguro de que desea eliminar esta orden de servicio? Esta acción no se puede deshacer.',
      'save': 'Guardar',
      'cancel': 'Cancelar',
      'save_changes': 'Guardar Cambios',
      
      // Messages
      'success': 'Éxito',
      'error': 'Error',
      'loading': 'Cargando...',
      'no_data': 'Sin datos',
      'try_again': 'Intentar de Nuevo',
      'service_order_deleted': 'Orden de servicio eliminada con éxito',
      'service_order_updated': 'Orden de servicio actualizada con éxito',
      'status_updated': 'Estado actualizado con éxito',
      'error_loading': 'Error al cargar datos',
      'error_deleting': 'Error al eliminar',
      'error_updating': 'Error al actualizar',
      
      // Form validation
      'required_field': 'Campo obligatorio',
      'invalid_value': 'Valor inválido',
    },
  };

  String translate(String key) {
    final languageCode = '${locale.languageCode}_${locale.countryCode}';
    return _localizedValues[languageCode]?[key] ?? key;
  }
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  bool isSupported(Locale locale) {
    return ['pt', 'de', 'es'].contains(locale.languageCode);
  }

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(AppLocalizations(locale));
  }

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}
