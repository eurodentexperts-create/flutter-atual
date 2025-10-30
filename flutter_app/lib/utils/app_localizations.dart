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
      // Generic - Common Actions
      'cancel': 'Cancelar',
      'save': 'Salvar',
      'edit': 'Editar',
      'delete': 'Excluir',
      'error': 'Erro',
      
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
      'select_date': 'Selecionar data',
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
      
      // Scheduling
      'scheduling_title': 'Sistema de Agendamento',
      'scheduling_subtitle': 'Gerencie os agendamentos dos técnicos',
      'scheduling_new_schedule': 'Novo Agendamento',
      'scheduling_create_schedule': 'Criar Agendamento',
      'scheduling_no_schedules': 'Nenhum agendamento',
      'scheduling_schedules_for_date': 'Agendamentos para',
      'scheduling_loading': 'Carregando...',
      'scheduling_creating': 'Criando...',
      'scheduling_created_success': 'Agendamento criado com sucesso!',
      'scheduling_cancelled_success': 'Agendamento cancelado com sucesso!',
      'scheduling_status_updated_success': 'Status atualizado com sucesso!',
      'scheduling_create_error': 'Erro ao criar agendamento',
      'scheduling_update_error': 'Erro ao atualizar status',
      'scheduling_load_error': 'Erro ao carregar dados',
      'scheduling_select_technician': 'Selecione o técnico',
      'scheduling_select_client': 'Selecione o cliente',
      'scheduling_select_period': 'Selecione o período',
      'scheduling_select_service_type': 'Selecione o tipo',
      
      // Scheduling - Periods
      'period_morning': 'Manhã',
      'period_afternoon': 'Tarde',
      'period_full_day': 'Dia Inteiro',
      
      // Scheduling - Status
      'status_scheduled': 'Agendado',
      'status_confirmed': 'Confirmado',
      
      // Scheduling - Form
      'form_date': 'Data',
      'form_period': 'Período',
      'form_technician': 'Técnico',
      'form_client': 'Cliente',
      'form_service_type': 'Tipo de Serviço',
      'form_vehicle': 'Veículo',
      'form_vehicle_placeholder': 'Ex: VW Golf',
      'form_plate': 'Placa',
      'form_plate_placeholder': 'Ex: ABC-1234',
      'form_location': 'Local do Atendimento',
      'form_location_placeholder': 'Local do atendimento',
      'form_notes': 'Observações',
      'form_notes_placeholder': 'Observações adicionais',
      
      // Scheduling - Actions
      'action_confirm': 'Confirmar',
      'action_complete': 'Concluir',
      'action_cancel_schedule': 'Cancelar',
      
      // Scheduling - Details Dialog
      'schedule_details': 'Detalhes do Agendamento',
      'location_client': 'Localização do Cliente',
      'service_location': 'Local do Atendimento',
      'actions': 'Ações',
      'action_mark_completed': 'Marcar como Concluído',
      'not_available': 'N/D',
      
      // Day names (short)
      'day_sunday': 'Dom',
      'day_monday': 'Seg',
      'day_tuesday': 'Ter',
      'day_wednesday': 'Qua',
      'day_thursday': 'Qui',
      'day_friday': 'Sex',
      'day_saturday': 'Sáb',
      
      // Financial Module - Navigation
      'financial_records_title': 'Registros Financeiros',
      'payment_management_title': 'Gestão de Pagamentos',
      'financial_overview': 'Visão Geral',
      'financial_history': 'Histórico',
      'financial_analytics': 'Análise',
      
      // Financial Module - Privacy Mode
      'privacy_mode': 'Modo Privacidade',
      'privacy_mode_enabled': 'Modo privacidade ativado',
      'privacy_mode_disabled': 'Modo privacidade desativado',
      'privacy_mode_show': 'Mostrar valores',
      'privacy_mode_hide': 'Ocultar valores',
      'privacy_mode_enabled_desc': 'Os valores financeiros agora estão ocultos',
      'privacy_mode_disabled_desc': 'Os valores financeiros agora estão visíveis',
      
      // Financial Module - Types
      'type_income': 'Receita',
      'type_expense': 'Despesa',
      
      // Financial Module - Categories
      'category_bonus': 'Bônus',
      'category_salary': 'Pagamento de Salário',
      'category_service_order': 'Ordem de Serviço',
      'category_fuel': 'Combustível',
      'category_travel': 'Viagens',
      'category_food': 'Alimentação',
      'category_transport': 'Transporte',
      'category_maintenance': 'Manutenção',
      'category_rent': 'Aluguel',
      'category_taxes': 'Impostos',
      'category_displacement': 'Deslocamento',
      'category_supplies': 'Insumos',
      'category_utilities': 'Serviços Públicos',
      'category_insurance': 'Seguros',
      'category_marketing': 'Marketing',
      'category_equipment': 'Equipamentos',
      'category_other': 'Outros',
      
      // Financial Module - Cards/Stats
      'total_revenue': 'Receita Total',
      'total_expenses': 'Despesas Totais',
      'net_income': 'Receita Líquida',
      'balance': 'Saldo',
      'stats_pending': 'Pendentes',
      'stats_approved': 'Aprovados',
      'stats_paid': 'Pagos',
      'stats_rejected': 'Rejeitados',
      'stats_total': 'Total',
      
      // Financial Module - Charts
      'chart_trend': 'Tendência Financeira',
      'chart_revenue': 'Receita',
      'chart_expense': 'Despesa',
      'chart_profit': 'Lucro',
      'chart_by_category': 'Por Categoria',
      'chart_monthly_comparison': 'Comparação Mensal',
      'chart_top_performers': 'Melhores Performers',
      
      // Financial Module - Filters
      'filter_search': 'Pesquisar',
      'filter_search_placeholder': 'Pesquisar transações...',
      'filter_type': 'Tipo',
      'filter_category': 'Categoria',
      'filter_period': 'Período',
      'filter_value_range': 'Faixa de Valor',
      'filter_min': 'Valor mínimo',
      'filter_max': 'Valor máximo',
      'filter_showing': 'Mostrando',
      'filter_records': 'registros',
      'filter_by_client': 'Filtrar por Cliente',
      'filter_select_client': 'Selecionar Cliente',
      
      // Financial Module - Periods
      'period_all': 'Todos',
      'period_today': 'Hoje',
      'period_week': 'Esta Semana',
      'period_month': 'Este Mês',
      'period_year': 'Este Ano',
      'period_custom': 'Personalizado',
      
      // Financial Module - Status (additional to existing)
      'status_rejected': 'Rejeitado',
      'status_draft': 'Rascunho',
      'status_issued': 'Emitida',
      'status_cancelled': 'Cancelada',
      
      // Financial Module - Actions/Buttons
      'add_record': 'Adicionar Registro',
      'create_record': 'Criar Registro',
      'request_payment': 'Solicitar Pagamento',
      'approve_payment': 'Aprovar',
      'reject_payment': 'Rejeitar',
      'invoice_payment': 'Faturar',
      'pay_payment': 'Pagar',
      'process_payment': 'Processar Pagamento',
      'send_request': 'Enviar Solicitação',
      'sending': 'Enviando...',
      'rejecting': 'Rejeitando...',
      'export_data': 'Exportar',
      'download_pdf': 'Baixar PDF',
      'export_saft': 'Exportar SAF-T',
      'issue_invoice': 'Emitir Fatura',
      'edit_invoice': 'Editar Fatura',
      'cancel_invoice': 'Cancelar Fatura',
      'mark_as_paid': 'Marcar como Pago',
      
      // Financial Module - Requests
      'request_title': 'Solicitação',
      'request_orders': 'Ordens',
      'request_details': 'Detalhes da Solicitação',
      'request_information': 'Informações',
      'request_instructions': 'Selecione as ordens de serviço para solicitar pagamento',
      'request_select_all': 'Selecionar Todas',
      'request_total_selected': 'Total Selecionado',
      'request_create': 'Criar Solicitação',
      'included_orders': 'Ordens Incluídas',
      'order_singular': 'ordem',
      'order_plural': 'ordens',
      'select_service_orders': 'Selecione Ordens de Serviço',
      
      // Financial Module - Messages
      'no_transactions': 'Nenhuma transação encontrada',
      'no_completed_orders': 'Nenhuma ordem concluída disponível',
      'no_pending_requests': 'Nenhuma solicitação pendente',
      'no_approved_requests': 'Nenhuma solicitação aprovada',
      'no_invoiced_requests': 'Nenhuma solicitação faturada',
      'no_paid_requests': 'Nenhuma solicitação paga',
      'no_rejected_requests': 'Nenhuma solicitação rejeitada',
      'no_requests': 'Nenhuma solicitação encontrada',
      'create_request_hint': 'Crie uma nova solicitação de pagamento',
      'no_records': 'Nenhum registro',
      'no_data': 'Nenhum dado disponível',
      'transactions_will_appear': 'As transações aparecerão aqui conforme forem criadas',
      'reject_reason': 'Informe o motivo da rejeição da solicitação de pagamento:',
      'reject_confirm': 'Tem certeza que deseja rejeitar esta solicitação? Esta ação retornará as ordens de serviço para o status \'concluído\'.',
      'rejection_reason': 'Motivo da rejeição:',
      
      // Financial Module - Toast/Success Messages
      'record_created': 'Registro criado',
      'record_created_desc': 'Registro financeiro criado com sucesso',
      'request_sent': 'Solicitação enviada',
      'request_sent_desc': 'Sua solicitação de pagamento foi enviada para aprovação',
      'request_approved': 'Solicitação aprovada',
      'request_approved_desc': 'A solicitação de pagamento foi aprovada',
      'request_rejected': 'Solicitação rejeitada',
      'request_rejected_desc': 'A solicitação de pagamento foi rejeitada e as ordens de serviço retornaram ao status \'concluído\'',
      'request_invoiced': 'Solicitação faturada',
      'request_invoiced_desc': 'A solicitação foi faturada',
      'payment_processed': 'Pagamento processado',
      'payment_processed_desc': 'O pagamento foi processado e os registros financeiros foram criados',
      'invoice_issued_success': 'Fatura emitida com sucesso',
      
      // Financial Module - Errors
      'error_create_record': 'Erro ao criar registro',
      'error_send_request': 'Erro ao enviar solicitação de pagamento',
      'error_approve': 'Erro ao aprovar solicitação',
      'error_reject': 'Erro ao rejeitar solicitação',
      'error_invoice': 'Erro ao faturar solicitação',
      'error_process': 'Erro ao processar pagamento',
      'error_create_request': 'Erro ao criar solicitação',
      'error_approve_request': 'Erro ao aprovar solicitação',
      'error_reject_request': 'Erro ao rejeitar solicitação',
      'error_invoice_request': 'Erro ao faturar a solicitação',
      'error_pay_request': 'Erro ao pagar a solicitação',
      'load_error': 'Erro ao carregar dados',
      'create_error': 'Erro ao criar',
      
      // Financial Module - Forms
      'form_amount': 'Valor (€)',
      'form_description': 'Descrição',
      'form_category': 'Categoria',
      'form_rejection_notes': 'Motivo da rejeição',
      'description_placeholder': 'Descrição do registro financeiro',
      'reject_reason_placeholder': 'Digite o motivo da rejeição...',
      'notes_optional': 'Notas (opcional)',
      
      // Financial Module - Sections
      'section_payment_requests': 'Solicitações de Pagamento',
      'section_my_requests': 'Minhas Solicitações',
      'section_history': 'Histórico Financeiro',
      
      // Financial Module - Other
      'refreshing': 'Atualizando...',
      'data_refreshed': 'Dados atualizados',
      'unknown': 'Desconhecido',
      'info': 'Informação',
      'page': 'Página',
      'amount': 'Valor',
      'description': 'Descrição',
      'category': 'Categoria',
      
      // Financial Module - Additional Keys
      'last_6_months': 'últimos 6 meses',
      'filter_value': 'Faixa de Valor',
      'min_value': 'Valor Mínimo',
      'max_value': 'Valor Máximo',
      'revenue_vs_expenses': 'Receitas vs Despesas',
      'general_balance': 'Balanço Geral',
      'no_records_found': 'Nenhum registro encontrado',
      'no_data_available': 'Sem dados disponíveis',
      
      // Payment Management - Additional Keys
      'status_pending': 'Pendente',
      'payment_management': 'Gestão de Pagamentos',
      'payment_requests': 'Solicitações de Pagamento',
      'payment_request': 'Solicitação de Pagamento',
      'my_requests': 'Minhas Solicitações',
      'pending_requests': 'Solicitações Pendentes',
      'approved_requests': 'Solicitações Aprovadas',
      'invoiced_requests': 'Solicitações Faturadas',
      'paid_requests': 'Solicitações Pagas',
      'rejected_requests': 'Solicitações Rejeitadas',
      'approve_request': 'Aprovar Solicitação',
      'reject_request': 'Rejeitar Solicitação',
      'invoice_request': 'Faturar Solicitação',
      'pay_request': 'Marcar como Pago',
      'create_payment_request': 'Criar Solicitação de Pagamento',
      'submit_request': 'Enviar Solicitação',
      'selected_orders': 'Ordens Selecionadas',
      'total_amount': 'Valor Total',
      'request_notes': 'Notas da Solicitação',
      'request_created_success': 'Solicitação criada com sucesso',
      'request_approved_success': 'Solicitação aprovada com sucesso',
      'request_rejected_success': 'Solicitação rejeitada',
      'request_invoiced_success': 'Solicitação faturada com sucesso',
      'request_paid_success': 'Pagamento processado com sucesso',
      'select_at_least_one_order': 'Selecione pelo menos uma ordem de serviço',
      'provide_rejection_reason': 'Forneça um motivo para a rejeição',
      'pending_value': 'Valor Pendente',
      'paid_value': 'Valor Pago',
      'total_requests': 'Total de Solicitações',
      'select_all': 'Selecionar Tudo',
      'completed_orders': 'Ordens Concluídas',
      'no_payment_requests': 'Nenhuma solicitação de pagamento encontrada',
      'all_clients': 'Todos os Clientes',
      'selected': 'selecionadas',
      
      // Invoices Module - Screen
      'invoices_title': 'Faturas',
      'invoices_subtitle': 'Gerencie suas faturas fiscais',
      'create_invoice': 'Criar Fatura',
      'edit_invoice_title': 'Editar Fatura',
      'invoice_details': 'Detalhes da Fatura',
      'all_invoices': 'Todas as Faturas',
      
      // Invoices Module - Status
      'invoice_status_draft': 'Rascunho',
      'invoice_status_issued': 'Emitida',
      'invoice_status_paid': 'Paga',
      'invoice_status_cancelled': 'Cancelada',
      
      // Invoices Module - Fields
      'invoice_number': 'Número da Fatura',
      'invoice_serie': 'Série',
      'invoice_total': 'Total',
      'invoice_subtotal': 'Subtotal',
      'invoice_vat': 'IVA',
      'invoice_notes': 'Observações',
      'manager_name': 'Responsável Fiscal',
      'manager_nif': 'NIF',
      'issue_date': 'Data de Emissão',
      'due_date': 'Data de Vencimento',
      'payment_date': 'Data de Pagamento',
      'document_type': 'Tipo de Documento',
      
      // Invoices Module - Actions
      'create_draft': 'Salvar Rascunho',
      'issue_invoice_action': 'Emitir Fatura',
      'cancel_invoice_action': 'Cancelar Fatura',
      'download_pdf_action': 'Baixar PDF',
      'export_saft_action': 'Exportar SAF-T',
      'select_service_orders_action': 'Selecionar Ordens',
      
      // Invoices Module - Filters
      'filter_by_status': 'Filtrar por Status',
      'filter_by_search': 'Pesquisar faturas',
      'filter_by_manager': 'Filtrar por Responsável',
      
      // Invoices Module - Document Types
      'select_document_type': 'Selecione o tipo de documento',
      'document_type_ft': 'FT - Fatura',
      'document_type_fr': 'FR - Fatura-Recibo',
      'document_type_nc': 'NC - Nota de Crédito',
      'document_type_nd': 'ND - Nota de Débito',
      
      // Invoices Module - SAF-T Dialog
      'saft_export': 'Exportar SAF-T',
      'saft_start_date': 'Data Inicial',
      'saft_end_date': 'Data Final',
      'saft_select_manager': 'Selecionar Responsável',
      'saft_select_status': 'Selecionar Status',
      'saft_export_button': 'Exportar XML',
      
      // Invoices Module - Dialogs
      'select_manager': 'Selecionar Responsável Fiscal',
      'create_invoice_dialog_title': 'Criar Nova Fatura',
      'edit_invoice_dialog_title': 'Editar Fatura',
      'export_saft_dialog_title': 'Exportar SAF-T',
      
      // Invoices Module - Messages
      'invoice_created_success': 'Fatura criada com sucesso',
      'invoice_updated_success': 'Fatura atualizada com sucesso',
      'invoice_cancelled_success': 'Fatura cancelada com sucesso',
      'pdf_download_success': 'PDF baixado com sucesso',
      'no_invoices_found': 'Nenhuma fatura encontrada',
      'no_service_orders_available': 'Nenhuma ordem de serviço disponível',
      'draft_saved_success': 'Rascunho salvo com sucesso',
      'saft_exported_success': 'SAF-T exportado com sucesso',
      
      // Invoices Module - Validation
      'select_at_least_one_order_invoice': 'Selecione pelo menos uma ordem de serviço',
      'same_manager_required': 'Todas as ordens devem ser do mesmo responsável fiscal',
      'confirm_cancel_invoice': 'Tem certeza que deseja cancelar esta fatura?',
      'cancel_invoice_warning': 'Esta ação não pode ser desfeita.',
      
      // Invoices Module - Other
      'downloading_pdf': 'Baixando PDF...',
      'exporting_saft': 'Exportando SAF-T...',
      'total_invoices': 'Total de Faturas',
      'invoice_created_at': 'Criada em',
      
      // Clients Module
      'clients_search_placeholder': 'Buscar clientes (nome, localização)...',
      'clients_no_clients_found': 'Nenhum cliente encontrado',
      'clients_no_clients_registered': 'Nenhum cliente cadastrado',
      'clients_add_first_client': 'Adicionar Primeiro Cliente',
      'clients_client_since': 'Cliente desde',
      'clients_new_client': 'Novo Cliente',
      'clients_edit_client': 'Editar Cliente',
      'clients_delete_client': 'Excluir Cliente',
      'clients_confirm_delete': 'Tem certeza que deseja excluir',
      'clients_name': 'Nome',
      'clients_location': 'Localização',
      'clients_created_success': 'Cliente criado com sucesso',
      'clients_updated_success': 'Cliente atualizado com sucesso',
      'clients_deleted_success': 'Cliente excluído com sucesso',
      'clients_please_enter_name': 'Por favor, insira o nome',
      'clients_please_enter_location': 'Por favor, insira a localização',
      
      // Reports Module - Navigation
      'reports': 'Relatórios',
      'reports_analytics': 'Analytics',
      'reports_detailed': 'Detalhado',
      'reports_audit': 'Auditoria',
      
      // Reports Module - Periods
      'report_period_week': 'Semana',
      'report_period_month': 'Mês',
      'report_period_quarter': 'Trimestre',
      'report_period_year': 'Ano',
      'report_period_custom': 'Personalizado',
      
      // Reports Module - KPIs
      'kpi_total_orders': 'Total de Ordens',
      'kpi_total_revenue': 'Receita Total',
      'kpi_completion_rate': 'Taxa de Conclusão',
      'kpi_avg_service_time': 'Tempo Médio',
      'kpi_client_satisfaction': 'Satisfação',
      'kpi_top_service': 'Serviço Principal',
      'kpi_top_technician': 'Top Técnico',
      'kpi_top_client': 'Top Cliente',
      
      // Reports Module - Charts
      'chart_revenue_evolution': 'Evolução da Receita',
      'chart_service_distribution': 'Distribuição de Serviços',
      'chart_technician_performance': 'Performance dos Técnicos',
      'chart_trends': 'Tendências',
      
      // Reports Module - Actions
      'export_pdf': 'Exportar PDF',
      'export_excel': 'Exportar Excel',
      'refresh_data': 'Atualizar Dados',
      'apply_filters': 'Aplicar Filtros',
      'reset_filters': 'Limpar Filtros',
      
      // Reports Module - Detailed Reports
      'tab_services': 'Serviços',
      'tab_financials': 'Financeiro',
      'tab_clients_report': 'Clientes',
      'tab_technicians': 'Técnicos',
      'report_summary': 'Resumo do Relatório',
      'avg_order_value': 'Valor Médio',
      'total_items': 'Total de Itens',
      'date_range': 'Período',
      'select_technicians': 'Selecionar Técnicos',
      'select_clients': 'Selecionar Clientes',
      'select_service_types': 'Selecionar Tipos',
      'select_statuses': 'Selecionar Status',
      'report_min_value': 'Valor Mínimo',
      'report_max_value': 'Valor Máximo',
      'sort_by': 'Ordenar Por',
      'sort_order_asc': 'Crescente',
      'sort_order_desc': 'Decrescente',
      
      // Reports Module - Audit Trail
      'audit_timeline': 'Linha do Tempo',
      'audit_statistics': 'Estatísticas',
      'audit_critical': 'Eventos Críticos',
      'entity_type': 'Tipo de Entidade',
      'action_type': 'Tipo de Ação',
      'user_filter': 'Usuário',
      'show_critical_only': 'Somente Críticos',
      'total_logs': 'Total de Logs',
      'today_logs': 'Logs de Hoje',
      'week_logs': 'Logs da Semana',
      'critical_actions': 'Ações Críticas',
      
      // Reports Module - Entity Types
      'entity_service_order': 'Ordem de Serviço',
      'entity_budget': 'Orçamento',
      'entity_client': 'Cliente',
      'entity_user': 'Usuário',
      'entity_payment_request': 'Solicitação de Pagamento',
      'entity_financial_record': 'Registro Financeiro',
      'entity_system': 'Sistema',
      
      // Reports Module - Actions
      'action_created': 'Criado',
      'action_updated': 'Atualizado',
      'action_deleted': 'Excluído',
      'action_status_changed': 'Status Alterado',
      'action_approved': 'Aprovado',
      'action_rejected': 'Rejeitado',
      'action_login': 'Login',
      'action_logout': 'Logout',
      
      // Reports Module - Messages
      'report_no_data': 'Nenhum dado disponível',
      'no_audit_logs': 'Nenhum log disponível',
      'loading_reports': 'Carregando relatórios...',
      'generating_pdf': 'Gerando PDF...',
      'generating_excel': 'Gerando Excel...',
      'export_success': 'Exportação concluída com sucesso',
      'export_error': 'Erro ao exportar',
      
      // Reports Module - Audit Details
      'access_denied': 'Acesso Negado',
      'admin_access_required': 'Somente administradores podem acessar a trilha de auditoria',
      'entity_id': 'ID',
      'user_details': 'Detalhes do Usuário',
      'role': 'Função',
      'changes': 'Alterações',
      'metadata': 'Metadados',
      'critical': 'CRÍTICO',
      'previous': 'Anterior',
      'next': 'Próximo',
      'of': 'de',
      
      // Dashboard - Common
      'dashboard_load_error_base': 'Erro ao carregar',
      'dashboard_no_data': 'Nenhum dado disponível',
      'dashboard_no_revenue_data': 'Sem dados de receita',
      'dashboard_service_distribution': 'Distribuição de Serviços',
      'dashboard_status_distribution': 'Status das Ordens',
      
      // Dashboard - Roles
      'dashboard_role_admin': 'Administrador',
      'dashboard_role_technician': 'Técnico',
      'dashboard_role_manager': 'Gerente',
      
      // Dashboard - Admin Metrics
      'dashboard_admin_total_orders': 'Total de Ordens',
      'dashboard_admin_total_revenue': 'Receita Total',
      'dashboard_admin_total_clients': 'Total de Clientes',
      'dashboard_admin_avg_service_time': 'Tempo Médio',
      'dashboard_admin_top_technician': 'Melhor Técnico',
      'dashboard_admin_top_service': 'Serviço Principal',
      'dashboard_admin_revenue_chart': 'Evolução da Receita',
      'dashboard_admin_revenue_chart_subtitle': 'Análise temporal',
      'dashboard_admin_revenue_period_7d': '7d',
      'dashboard_admin_revenue_period_15d': '15d',
      'dashboard_admin_revenue_period_30d': '30d',
      
      // Dashboard - Technician
      'dashboard_technician_my_stats': 'Minhas Estatísticas',
      'dashboard_technician_orders_completed': 'Ordens Concluídas',
      'dashboard_technician_total_earned': 'Total Ganho',
      'dashboard_technician_pending_payment': 'Pagamento Pendente',
      'dashboard_technician_today_schedules': 'Agendamentos de Hoje',
      'dashboard_technician_weekly_schedule': 'Minha Agenda Semanal',
      'dashboard_technician_no_schedules': 'Nenhum agendamento esta semana',
      'dashboard_technician_client_fallback': 'Cliente',
      'dashboard_technician_location_fallback': 'Local',
      'dashboard_technician_service_fallback': 'Serviço',
      'dashboard_technician_client_undefined': 'Cliente não definido',
      
      // Dashboard - Manager
      'dashboard_manager_overview': 'Visão Geral',
      'dashboard_manager_total_technicians': 'Total de Técnicos',
      
      // Dashboard - Periods
      'dashboard_period_today': 'Hoje',
      'dashboard_period_this_week': 'Esta Semana',
      'dashboard_period_this_month': 'Este Mês',
      'dashboard_period_this_year': 'Este Ano',
      
      // Dashboard - Weekdays
      'dashboard_weekday_sun_short': 'Dom',
      'dashboard_weekday_mon_short': 'Seg',
      'dashboard_weekday_tue_short': 'Ter',
      'dashboard_weekday_wed_short': 'Qua',
      'dashboard_weekday_thu_short': 'Qui',
      'dashboard_weekday_fri_short': 'Sex',
      'dashboard_weekday_sat_short': 'Sáb',
      
      // Dashboard - Status
      'dashboard_status_pending_approval': 'Aguardando',
      
      // Login & Splash
      'app_name': 'Euro Dent Experts',
      'app_name_uppercase': 'EURO DENT EXPERTS',
      'app_tagline': 'Gestão de Serviços Automotivos',
      'login_username': 'Usuário',
      'login_password': 'Senha',
      'login_username_field_semantic': 'Campo de nome de usuário',
      'login_password_field_semantic': 'Campo de senha',
      'login_button_semantic': 'Botão de login',
      'login_username_required': 'Por favor, insira seu usuário',
      'login_password_required': 'Por favor, insira sua senha',
      'login_error_with_message': 'Erro ao fazer login: {message}',
      'login_submit_button': 'Entrar',
      'loading_message': 'Carregando...',
      
      // Settings - Language Selection
      'settings_language': 'Idioma',
      'settings_language_auto': 'Automático (Sistema)',
      'settings_language_pt': 'Português',
      'settings_language_de': 'Deutsch (Alemão)',
      'settings_language_es': 'Español (Espanhol)',
      
      // Home - Navigation (Bottom Bar)
      'nav_home': 'Início',
      'nav_production': 'Produção',
      'nav_financial': 'Financeiro',
      'nav_reports': 'Relatórios',
      'nav_settings': 'Configurações',
      
      // Home - Production Sub-Tabs
      'nav_production_clients': 'Clientes',
      'nav_production_services': 'Serviços',
      'nav_production_budgets': 'Orçamentos',
      'nav_production_scheduling': 'Agenda',
      
      // Home - Logout Dialog
      'logout_dialog_title': 'Sair',
      'logout_dialog_message': 'Tem certeza que deseja sair?',
      'logout_dialog_cancel': 'Cancelar',
      'logout_dialog_confirm': 'Sair',
      
      // Clients - Dialogs
      'clients_new_client': 'Novo Cliente',
      'clients_edit_client': 'Editar Cliente',
      'clients_delete_client': 'Excluir Cliente',
      
      // Clients - Form
      'clients_name': 'Nome',
      'clients_location': 'Localização',
      'clients_please_enter_name': 'Por favor, insira o nome',
      'clients_please_enter_location': 'Por favor, insira a localização',
      
      // Clients - Success Messages
      'clients_created_success': 'Cliente criado com sucesso',
      'clients_updated_success': 'Cliente atualizado com sucesso',
      'clients_deleted_success': 'Cliente excluído com sucesso',
      
      // Clients - Confirmation
      'clients_confirm_delete': 'Tem certeza que deseja excluir',
      
      // Clients - Search
      'clients_search_placeholder': 'Buscar por nome ou localização...',
      
      // Clients - Empty States
      'clients_no_clients_found': 'Nenhum cliente encontrado',
      'clients_no_clients_registered': 'Nenhum cliente cadastrado',
      'clients_add_first_client': 'Adicionar Primeiro Cliente',
      
      // Clients - Labels
      'clients_client_since': 'Cliente desde',
      
      // Service Orders - Status
      'so_status_in_progress': 'Em Andamento',
      'so_status_completed': 'Concluído',
      'so_status_pending_approval': 'Aguardando Aprovação',
      'so_status_approved': 'Aprovado',
      'so_status_invoiced': 'Faturado',
      'so_status_paid': 'Pago',
      'so_status_all': 'Todos',
      
      // Service Orders - Service Types
      'so_type_amassado': 'Amassado',
      'so_type_granizo': 'Granizo',
      'so_type_outros': 'Outros',
      
      // Service Orders - Vehicle Parts
      'so_part_left_mudguard': 'Para-lama Esquerdo',
      'so_part_hood': 'Capô',
      'so_part_right_mudguard': 'Para-lama Direito',
      'so_part_left_column': 'Coluna Esquerda',
      'so_part_roof': 'Teto',
      'so_part_right_column': 'Coluna Direita',
      'so_part_left_front_door': 'Porta Dianteira Esquerda',
      'so_part_right_front_door': 'Porta Dianteira Direita',
      'so_part_left_rear_door': 'Porta Traseira Esquerda',
      'so_part_upper_trunk': 'Tampa Superior Mala',
      'so_part_right_rear_door': 'Porta Traseira Direita',
      'so_part_left_side': 'Lateral Esquerda',
      'so_part_lower_trunk': 'Tampa Inferior Mala',
      'so_part_right_side': 'Lateral Direita',
      
      // Service Orders - List Screen
      'so_no_orders_filters': 'Nenhuma ordem encontrada com os filtros aplicados',
      'so_no_orders': 'Nenhuma ordem de serviço',
      'so_client_not_found': 'Cliente não encontrado',
      'so_base_value': 'Base',
      
      // Service Orders - Filters
      'so_search_placeholder': 'Buscar (placa, chassi, cliente, veículo)...',
      'so_filters': 'Filtros',
      'so_clear_filters': 'Limpar filtros',
      'so_advanced_filters': 'Filtros Avançados',
      'so_filter_status': 'Status',
      'so_filter_client': 'Cliente',
      'so_filter_technician': 'Técnico',
      'so_filter_service_type': 'Tipo de Serviço',
      'so_filter_date_from': 'Data De',
      'so_filter_date_to': 'Data Até',
      'so_filter_value_min': 'Valor Mínimo (€)',
      'so_filter_value_max': 'Valor Máximo (€)',
      'so_sorting': 'Ordenação',
      'so_sort_date': 'Data',
      'so_sort_client': 'Cliente',
      'so_sort_technician': 'Técnico',
      'so_sort_status': 'Status',
      'so_sort_value': 'Valor',
      'so_sort_vehicle': 'Veículo',
      
      // Service Orders - Add Screen
      'so_new_order': 'Nova Ordem de Serviço',
      'so_client_label': 'Cliente *',
      'so_vehicle_label': 'Veículo *',
      'so_vehicle_hint': 'Ex: BMW X5 2020',
      'so_plate_label': 'Placa',
      'so_plate_hint': 'AA-00-BB',
      'so_chassis_label': 'Chassi',
      'so_chassis_hint': 'VIN',
      'so_date_label': 'Data',
      'so_service_type_label': 'Tipo de Serviço *',
      'so_worked_parts_label': 'Peças Trabalhadas *',
      'so_parts_select': 'Selecionar peças...',
      'so_parts_selected': 'peças selecionadas',
      'so_parts_dialog_title': 'Selecionar Peças Trabalhadas',
      'so_parts_confirm': 'Confirmar',
      'so_aw_count_label': 'AW (Granizo)',
      'so_aw_count_hint': 'Número de AW',
      'so_aw_helper_text': 'O preço será calculado automaticamente: Adm = AW × 3.5 | Técnico = (Adm - 27%) × 40%',
      'so_technician_label': 'Técnico Responsável *',
      'so_current_user_suffix': '(Você)',
      'so_service_value_label': 'Valor do Serviço (€) *',
      'so_service_value_hint': '0.00',
      'so_admin_value_label': 'Valor Admin (€)',
      'so_notes_label': 'Observações',
      'so_notes_hint': 'Notas adicionais sobre esta ordem de serviço',
      'so_images_label': 'Imagens',
      'so_images_count': 'Imagens ({count}/15) *',
      'so_take_photo': 'Tirar foto',
      'so_gallery': 'Galeria',
      'so_no_images': 'Nenhuma imagem adicionada',
      'so_create_button': 'Criar Ordem de Serviço',
      'so_creating_button': 'Criando...',
      
      // Service Orders - Validation
      'so_select_client': 'Por favor, selecione um cliente',
      'so_fill_required': 'Preencha os campos obrigatórios',
      'so_fill_plate_or_chassis': 'Preencha placa ou chassi',
      'so_select_parts': 'Selecione as peças trabalhadas',
      'so_add_image': 'Adicione pelo menos uma imagem',
      'so_invalid_service_value': 'Por favor, insira um valor de serviço válido (número maior ou igual a 0)',
      'so_invalid_admin_value': 'Por favor, insira um valor administrativo válido (número maior ou igual a 0)',
      'so_max_images': 'Máximo de 15 imagens',
      'so_error_select_images': 'Erro ao selecionar imagens',
      'so_error_capture_photo': 'Erro ao capturar foto',
      'so_error_create': 'Erro ao criar OS',
      'so_error_load_data': 'Erro ao carregar dados',
      'so_create_failed': 'Falha ao criar ordem de serviço',
      'so_select_technician': 'Selecione um técnico',
      'so_created_success': 'Ordem criada com sucesso',
      
      // Service Orders - Details Screen
      'so_order_number': 'OS',
      'so_edit': 'Editar',
      'so_delete': 'Excluir',
      'so_current_status': 'Status Atual',
      'so_change_status': 'Alterar',
      'so_change_status_dialog': 'Alterar Status',
      'so_section_images': 'Imagens',
      'so_section_vehicle_info': 'Informações do Veículo',
      'so_section_service_info': 'Informações do Serviço',
      'so_section_worked_parts': 'Peças Trabalhadas',
      'so_section_people': 'Pessoas',
      'so_section_notes': 'Observações',
      'so_info_vehicle': 'Veículo',
      'so_info_plate': 'Placa',
      'so_info_chassis': 'Chassis',
      'so_info_date': 'Data',
      'so_info_created_at': 'Criado em',
      'so_info_service_type': 'Tipo de Serviço',
      'so_info_base_value': 'Valor Base',
      'so_info_admin_value': 'Valor Admin',
      'so_info_aw_count': 'AW Count',
      'so_info_client': 'Cliente',
      'so_info_technician': 'Técnico',
      'so_delete_dialog_title': 'Excluir Ordem de Serviço',
      'so_delete_dialog_message': 'Tem certeza que deseja excluir esta ordem de serviço? Esta ação não pode ser desfeita.',
      'so_deleted_success': 'Ordem de serviço excluída com sucesso',
      'so_error_delete': 'Erro ao excluir',
      'so_status_updated': 'Status atualizado com sucesso',
      'so_error_status_update': 'Erro ao atualizar status',
      'so_error_load': 'Erro ao carregar dados',
      'so_try_again': 'Tentar Novamente',
      'so_not_found': 'Ordem de serviço não encontrada',
      'so_max_images_edit': 'Máximo de 15 imagens permitido',
    },
    'de_DE': {
      // Generic - Common Actions
      'cancel': 'Abbrechen',
      'save': 'Speichern',
      'edit': 'Bearbeiten',
      'delete': 'Löschen',
      'error': 'Fehler',
      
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
      'select_date': 'Datum wählen',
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
      
      // Scheduling
      'scheduling_title': 'Terminsystem',
      'scheduling_subtitle': 'Techniker-Termine verwalten',
      'scheduling_new_schedule': 'Neuer Termin',
      'scheduling_create_schedule': 'Termin erstellen',
      'scheduling_no_schedules': 'Keine Termine',
      'scheduling_schedules_for_date': 'Termine für',
      'scheduling_loading': 'Lädt...',
      'scheduling_creating': 'Erstellt...',
      'scheduling_created_success': 'Termin erfolgreich erstellt!',
      'scheduling_cancelled_success': 'Termin erfolgreich storniert!',
      'scheduling_status_updated_success': 'Status erfolgreich aktualisiert!',
      'scheduling_create_error': 'Fehler beim Erstellen des Termins',
      'scheduling_update_error': 'Fehler beim Aktualisieren des Status',
      'scheduling_load_error': 'Fehler beim Laden der Daten',
      'scheduling_select_technician': 'Techniker auswählen',
      'scheduling_select_client': 'Kunde auswählen',
      'scheduling_select_period': 'Zeitraum auswählen',
      'scheduling_select_service_type': 'Typ auswählen',
      
      // Scheduling - Periods
      'period_morning': 'Vormittag',
      'period_afternoon': 'Nachmittag',
      'period_full_day': 'Ganztägig',
      
      // Scheduling - Status
      'status_scheduled': 'Geplant',
      'status_confirmed': 'Bestätigt',
      
      // Scheduling - Form
      'form_date': 'Datum',
      'form_period': 'Zeitraum',
      'form_technician': 'Techniker',
      'form_client': 'Kunde',
      'form_service_type': 'Servicetyp',
      'form_vehicle': 'Fahrzeug',
      'form_vehicle_placeholder': 'z.B.: VW Golf',
      'form_plate': 'Kennzeichen',
      'form_plate_placeholder': 'z.B.: ABC-1234',
      'form_location': 'Servicestandort',
      'form_location_placeholder': 'Servicestandort',
      'form_notes': 'Anmerkungen',
      'form_notes_placeholder': 'Zusätzliche Anmerkungen',
      
      // Scheduling - Actions
      'action_confirm': 'Bestätigen',
      'action_complete': 'Abschließen',
      'action_cancel_schedule': 'Stornieren',
      
      // Scheduling - Details Dialog
      'schedule_details': 'Termindetails',
      'location_client': 'Kundenstandort',
      'service_location': 'Servicestandort',
      'actions': 'Aktionen',
      'action_mark_completed': 'Als erledigt markieren',
      'not_available': 'N/V',
      
      // Day names (short)
      'day_sunday': 'So',
      'day_monday': 'Mo',
      'day_tuesday': 'Di',
      'day_wednesday': 'Mi',
      'day_thursday': 'Do',
      'day_friday': 'Fr',
      'day_saturday': 'Sa',
      
      // Financial Module - Navigation
      'financial_records_title': 'Finanzdatensätze',
      'payment_management_title': 'Zahlungsverwaltung',
      'financial_overview': 'Übersicht',
      'financial_history': 'Verlauf',
      'financial_analytics': 'Analyse',
      
      // Financial Module - Privacy Mode
      'privacy_mode': 'Privatsphäre-Modus',
      'privacy_mode_enabled': 'Datenschutzmodus aktiviert',
      'privacy_mode_disabled': 'Datenschutzmodus deaktiviert',
      'privacy_mode_show': 'Werte anzeigen',
      'privacy_mode_hide': 'Werte ausblenden',
      'privacy_mode_enabled_desc': 'Finanzwerte sind jetzt ausgeblendet',
      'privacy_mode_disabled_desc': 'Finanzwerte sind jetzt sichtbar',
      
      // Financial Module - Types
      'type_income': 'Einnahme',
      'type_expense': 'Ausgabe',
      
      // Financial Module - Categories
      'category_bonus': 'Bonus',
      'category_salary': 'Gehaltszahlung',
      'category_service_order': 'Arbeitsauftrag',
      'category_fuel': 'Kraftstoff',
      'category_travel': 'Reisen',
      'category_food': 'Verpflegung',
      'category_transport': 'Transport',
      'category_maintenance': 'Wartung',
      'category_rent': 'Miete',
      'category_taxes': 'Steuern',
      'category_displacement': 'Fahrtkosten',
      'category_supplies': 'Material',
      'category_utilities': 'Nebenkosten',
      'category_insurance': 'Versicherungen',
      'category_marketing': 'Marketing',
      'category_equipment': 'Ausrüstung',
      'category_other': 'Sonstiges',
      
      // Financial Module - Cards/Stats
      'total_revenue': 'Gesamteinnahmen',
      'total_expenses': 'Gesamtausgaben',
      'net_income': 'Nettoeinkommen',
      'balance': 'Guthaben',
      'stats_pending': 'Ausstehend',
      'stats_approved': 'Genehmigt',
      'stats_paid': 'Bezahlt',
      'stats_rejected': 'Abgelehnt',
      'stats_total': 'Gesamt',
      
      // Financial Module - Charts
      'chart_trend': 'Finanzielle Entwicklung',
      'chart_revenue': 'Einnahmen',
      'chart_expense': 'Ausgaben',
      'chart_profit': 'Gewinn',
      'chart_by_category': 'Nach Kategorie',
      'chart_monthly_comparison': 'Monatlicher Vergleich',
      'chart_top_performers': 'Top-Performer',
      
      // Financial Module - Filters
      'filter_search': 'Suchen',
      'filter_search_placeholder': 'Transaktionen suchen...',
      'filter_type': 'Typ',
      'filter_category': 'Kategorie',
      'filter_period': 'Zeitraum',
      'filter_value_range': 'Wertbereich',
      'filter_min': 'Mindestwert',
      'filter_max': 'Höchstwert',
      'filter_showing': 'Anzeigen',
      'filter_records': 'Datensätze',
      'filter_by_client': 'Nach Kunde filtern',
      'filter_select_client': 'Kunde auswählen',
      
      // Financial Module - Periods
      'period_all': 'Alle',
      'period_today': 'Heute',
      'period_week': 'Diese Woche',
      'period_month': 'Dieser Monat',
      'period_year': 'Dieses Jahr',
      'period_custom': 'Benutzerdefiniert',
      
      // Financial Module - Status (additional to existing)
      'status_rejected': 'Abgelehnt',
      'status_draft': 'Entwurf',
      'status_issued': 'Ausgestellt',
      'status_cancelled': 'Storniert',
      
      // Financial Module - Actions/Buttons
      'add_record': 'Datensatz hinzufügen',
      'create_record': 'Datensatz erstellen',
      'request_payment': 'Zahlung anfordern',
      'approve_payment': 'Genehmigen',
      'reject_payment': 'Ablehnen',
      'invoice_payment': 'Abrechnen',
      'pay_payment': 'Bezahlen',
      'process_payment': 'Zahlung verarbeiten',
      'send_request': 'Anfrage senden',
      'sending': 'Sendet...',
      'rejecting': 'Lehnt ab...',
      'export_data': 'Exportieren',
      'download_pdf': 'PDF herunterladen',
      'export_saft': 'SAF-T exportieren',
      'issue_invoice': 'Rechnung ausstellen',
      'edit_invoice': 'Rechnung bearbeiten',
      'cancel_invoice': 'Rechnung stornieren',
      'mark_as_paid': 'Als bezahlt markieren',
      
      // Financial Module - Requests
      'request_title': 'Anfrage',
      'request_orders': 'Aufträge',
      'request_details': 'Anfragedetails',
      'request_information': 'Informationen',
      'request_instructions': 'Wählen Sie die Serviceaufträge aus, um eine Zahlung anzufordern',
      'request_select_all': 'Alle auswählen',
      'request_total_selected': 'Summe ausgewählt',
      'request_create': 'Anfrage erstellen',
      'included_orders': 'Enthaltene Aufträge',
      'order_singular': 'Auftrag',
      'order_plural': 'Aufträge',
      'select_service_orders': 'Wählen Sie Arbeitsaufträge',
      
      // Financial Module - Messages
      'no_transactions': 'Keine Transaktionen gefunden',
      'no_completed_orders': 'Keine abgeschlossenen Aufträge verfügbar',
      'no_pending_requests': 'Keine ausstehenden Anfragen',
      'no_approved_requests': 'Keine genehmigten Anfragen',
      'no_invoiced_requests': 'Keine abgerechneten Anfragen',
      'no_paid_requests': 'Keine bezahlten Anfragen',
      'no_rejected_requests': 'Keine abgelehnten Anfragen',
      'no_requests': 'Keine Anfragen gefunden',
      'create_request_hint': 'Erstellen Sie eine neue Zahlungsanfrage',
      'no_records': 'Keine Datensätze',
      'no_data': 'Keine Daten verfügbar',
      'transactions_will_appear': 'Transaktionen werden hier angezeigt, sobald sie erstellt wurden',
      'reject_reason': 'Geben Sie den Grund für die Ablehnung der Zahlungsanfrage ein:',
      'reject_confirm': 'Sind Sie sicher, dass Sie diese Anfrage ablehnen möchten? Diese Aktion setzt die Serviceaufträge auf den Status \'abgeschlossen\' zurück.',
      'rejection_reason': 'Ablehnungsgrund:',
      
      // Financial Module - Toast/Success Messages
      'record_created': 'Datensatz erstellt',
      'record_created_desc': 'Finanzdatensatz erfolgreich erstellt',
      'request_sent': 'Anfrage gesendet',
      'request_sent_desc': 'Ihre Zahlungsanfrage wurde zur Genehmigung gesendet',
      'request_approved': 'Anfrage genehmigt',
      'request_approved_desc': 'Die Zahlungsanfrage wurde genehmigt',
      'request_rejected': 'Anfrage abgelehnt',
      'request_rejected_desc': 'Die Zahlungsanfrage wurde abgelehnt und die Serviceaufträge sind auf den Status \'abgeschlossen\' zurückgekehrt',
      'request_invoiced': 'Anfrage abgerechnet',
      'request_invoiced_desc': 'Die Anfrage wurde abgerechnet',
      'payment_processed': 'Zahlung verarbeitet',
      'payment_processed_desc': 'Die Zahlung wurde verarbeitet und die Finanzdatensätze wurden erstellt',
      'invoice_issued_success': 'Rechnung erfolgreich ausgestellt',
      
      // Financial Module - Errors
      'error_create_record': 'Fehler beim Erstellen des Datensatzes',
      'error_send_request': 'Fehler beim Senden der Zahlungsanfrage',
      'error_approve': 'Fehler beim Genehmigen der Anfrage',
      'error_reject': 'Fehler beim Ablehnen der Anfrage',
      'error_invoice': 'Fehler beim Abrechnen der Anfrage',
      'error_process': 'Fehler beim Verarbeiten der Zahlung',
      'error_create_request': 'Fehler beim Erstellen der Anfrage',
      'error_approve_request': 'Fehler beim Genehmigen der Anfrage',
      'error_reject_request': 'Fehler beim Ablehnen der Anfrage',
      'error_invoice_request': 'Fehler beim Abrechnen der Anfrage',
      'error_pay_request': 'Fehler beim Bezahlen der Anfrage',
      'load_error': 'Fehler beim Laden der Daten',
      'create_error': 'Fehler beim Erstellen',
      
      // Financial Module - Forms
      'form_amount': 'Betrag (€)',
      'form_description': 'Beschreibung',
      'form_category': 'Kategorie',
      'form_rejection_notes': 'Ablehnungsgrund',
      'description_placeholder': 'Beschreibung des Finanzdatensatzes',
      'reject_reason_placeholder': 'Geben Sie den Grund für die Ablehnung ein...',
      'notes_optional': 'Notizen (optional)',
      
      // Financial Module - Sections
      'section_payment_requests': 'Zahlungsanfragen',
      'section_my_requests': 'Meine Anfragen',
      'section_history': 'Finanzverlauf',
      
      // Financial Module - Other
      'refreshing': 'Aktualisiert...',
      'data_refreshed': 'Daten aktualisiert',
      'unknown': 'Unbekannt',
      'info': 'Information',
      'page': 'Seite',
      'amount': 'Betrag',
      'description': 'Beschreibung',
      'category': 'Kategorie',
      
      // Financial Module - Additional Keys
      'last_6_months': 'letzten 6 Monate',
      'filter_value': 'Wertbereich',
      'min_value': 'Mindestwert',
      'max_value': 'Höchstwert',
      'revenue_vs_expenses': 'Einnahmen vs Ausgaben',
      'general_balance': 'Gesamtbilanz',
      'no_records_found': 'Keine Datensätze gefunden',
      'no_data_available': 'Keine Daten verfügbar',
      
      // Payment Management - Additional Keys
      'status_pending': 'Ausstehend',
      'payment_management': 'Zahlungsverwaltung',
      'payment_requests': 'Zahlungsanfragen',
      'payment_request': 'Zahlungsanfrage',
      'my_requests': 'Meine Anfragen',
      'pending_requests': 'Ausstehende Anfragen',
      'approved_requests': 'Genehmigte Anfragen',
      'invoiced_requests': 'Fakturierte Anfragen',
      'paid_requests': 'Bezahlte Anfragen',
      'rejected_requests': 'Abgelehnte Anfragen',
      'approve_request': 'Anfrage genehmigen',
      'reject_request': 'Anfrage ablehnen',
      'invoice_request': 'Anfrage fakturieren',
      'pay_request': 'Als bezahlt markieren',
      'create_payment_request': 'Zahlungsanfrage erstellen',
      'submit_request': 'Anfrage senden',
      'selected_orders': 'Ausgewählte Aufträge',
      'total_amount': 'Gesamtbetrag',
      'request_notes': 'Anfragenotizen',
      'request_created_success': 'Anfrage erfolgreich erstellt',
      'request_approved_success': 'Anfrage erfolgreich genehmigt',
      'request_rejected_success': 'Anfrage abgelehnt',
      'request_invoiced_success': 'Anfrage erfolgreich fakturiert',
      'request_paid_success': 'Zahlung erfolgreich verarbeitet',
      'select_at_least_one_order': 'Wählen Sie mindestens einen Serviceauftrag aus',
      'provide_rejection_reason': 'Geben Sie einen Grund für die Ablehnung an',
      'pending_value': 'Ausstehender Betrag',
      'paid_value': 'Bezahlter Betrag',
      'total_requests': 'Gesamtanfragen',
      'select_all': 'Alles auswählen',
      'completed_orders': 'Abgeschlossene Aufträge',
      'no_payment_requests': 'Keine Zahlungsanfragen gefunden',
      'all_clients': 'Alle Kunden',
      'selected': 'ausgewählt',
      
      // Invoices Module - Screen
      'invoices_title': 'Rechnungen',
      'invoices_subtitle': 'Verwalten Sie Ihre Steuerrechnungen',
      'create_invoice': 'Rechnung erstellen',
      'edit_invoice_title': 'Rechnung bearbeiten',
      'invoice_details': 'Rechnungsdetails',
      'all_invoices': 'Alle Rechnungen',
      
      // Invoices Module - Status
      'invoice_status_draft': 'Entwurf',
      'invoice_status_issued': 'Ausgestellt',
      'invoice_status_paid': 'Bezahlt',
      'invoice_status_cancelled': 'Storniert',
      
      // Invoices Module - Fields
      'invoice_number': 'Rechnungsnummer',
      'invoice_serie': 'Serie',
      'invoice_total': 'Gesamt',
      'invoice_subtotal': 'Zwischensumme',
      'invoice_vat': 'MwSt.',
      'invoice_notes': 'Anmerkungen',
      'manager_name': 'Steuerverantwortlicher',
      'manager_nif': 'Steuernummer',
      'issue_date': 'Ausstellungsdatum',
      'due_date': 'Fälligkeitsdatum',
      'payment_date': 'Zahlungsdatum',
      'document_type': 'Dokumenttyp',
      
      // Invoices Module - Actions
      'create_draft': 'Entwurf speichern',
      'issue_invoice_action': 'Rechnung ausstellen',
      'cancel_invoice_action': 'Rechnung stornieren',
      'download_pdf_action': 'PDF herunterladen',
      'export_saft_action': 'SAF-T exportieren',
      'select_service_orders_action': 'Aufträge auswählen',
      
      // Invoices Module - Filters
      'filter_by_status': 'Nach Status filtern',
      'filter_by_search': 'Rechnungen durchsuchen',
      'filter_by_manager': 'Nach Verantwortlichem filtern',
      
      // Invoices Module - Document Types
      'select_document_type': 'Dokumenttyp auswählen',
      'document_type_ft': 'FT - Rechnung',
      'document_type_fr': 'FR - Rechnungsbeleg',
      'document_type_nc': 'NC - Gutschrift',
      'document_type_nd': 'ND - Lastschrift',
      
      // Invoices Module - SAF-T Dialog
      'saft_export': 'SAF-T exportieren',
      'saft_start_date': 'Startdatum',
      'saft_end_date': 'Enddatum',
      'saft_select_manager': 'Verantwortlichen auswählen',
      'saft_select_status': 'Status auswählen',
      'saft_export_button': 'XML exportieren',
      
      // Invoices Module - Dialogs
      'select_manager': 'Steuerverantwortlichen auswählen',
      'create_invoice_dialog_title': 'Neue Rechnung erstellen',
      'edit_invoice_dialog_title': 'Rechnung bearbeiten',
      'export_saft_dialog_title': 'SAF-T exportieren',
      
      // Invoices Module - Messages
      'invoice_created_success': 'Rechnung erfolgreich erstellt',
      'invoice_updated_success': 'Rechnung erfolgreich aktualisiert',
      'invoice_cancelled_success': 'Rechnung erfolgreich storniert',
      'pdf_download_success': 'PDF erfolgreich heruntergeladen',
      'no_invoices_found': 'Keine Rechnungen gefunden',
      'no_service_orders_available': 'Keine Serviceaufträge verfügbar',
      'draft_saved_success': 'Entwurf erfolgreich gespeichert',
      'saft_exported_success': 'SAF-T erfolgreich exportiert',
      
      // Invoices Module - Validation
      'select_at_least_one_order_invoice': 'Wählen Sie mindestens einen Serviceauftrag aus',
      'same_manager_required': 'Alle Aufträge müssen denselben Steuerverantwortlichen haben',
      'confirm_cancel_invoice': 'Sind Sie sicher, dass Sie diese Rechnung stornieren möchten?',
      'cancel_invoice_warning': 'Diese Aktion kann nicht rückgängig gemacht werden.',
      
      // Invoices Module - Other
      'downloading_pdf': 'PDF wird heruntergeladen...',
      'exporting_saft': 'SAF-T wird exportiert...',
      'total_invoices': 'Gesamtrechnungen',
      'invoice_created_at': 'Erstellt am',
      
      // Clients Module
      'clients_search_placeholder': 'Kunden suchen (Name, Standort)...',
      'clients_no_clients_found': 'Keine Kunden gefunden',
      'clients_no_clients_registered': 'Keine Kunden registriert',
      'clients_add_first_client': 'Ersten Kunden hinzufügen',
      'clients_client_since': 'Kunde seit',
      'clients_new_client': 'Neuer Kunde',
      'clients_edit_client': 'Kunde bearbeiten',
      'clients_delete_client': 'Kunde löschen',
      'clients_confirm_delete': 'Sind Sie sicher, dass Sie löschen möchten',
      'clients_name': 'Name',
      'clients_location': 'Standort',
      'clients_created_success': 'Kunde erfolgreich erstellt',
      'clients_updated_success': 'Kunde erfolgreich aktualisiert',
      'clients_deleted_success': 'Kunde erfolgreich gelöscht',
      'clients_please_enter_name': 'Bitte geben Sie den Namen ein',
      'clients_please_enter_location': 'Bitte geben Sie den Standort ein',
      
      // Reports Module - Navigation
      'reports': 'Berichte',
      'reports_analytics': 'Analytics',
      'reports_detailed': 'Detailliert',
      'reports_audit': 'Audit',
      
      // Reports Module - Periods
      'report_period_week': 'Woche',
      'report_period_month': 'Monat',
      'report_period_quarter': 'Quartal',
      'report_period_year': 'Jahr',
      'report_period_custom': 'Benutzerdefiniert',
      
      // Reports Module - KPIs
      'kpi_total_orders': 'Gesamtaufträge',
      'kpi_total_revenue': 'Gesamtumsatz',
      'kpi_completion_rate': 'Abschlussrate',
      'kpi_avg_service_time': 'Durchschn. Zeit',
      'kpi_client_satisfaction': 'Zufriedenheit',
      'kpi_top_service': 'Top Service',
      'kpi_top_technician': 'Top Techniker',
      'kpi_top_client': 'Top Kunde',
      
      // Reports Module - Charts
      'chart_revenue_evolution': 'Umsatzentwicklung',
      'chart_service_distribution': 'Serviceverteilung',
      'chart_technician_performance': 'Technikerleistung',
      'chart_trends': 'Trends',
      
      // Reports Module - Actions
      'export_pdf': 'PDF Exportieren',
      'export_excel': 'Excel Exportieren',
      'refresh_data': 'Daten Aktualisieren',
      'apply_filters': 'Filter Anwenden',
      'reset_filters': 'Filter Zurücksetzen',
      
      // Reports Module - Detailed Reports
      'tab_services': 'Services',
      'tab_financials': 'Finanzen',
      'tab_clients_report': 'Kunden',
      'tab_technicians': 'Techniker',
      'report_summary': 'Berichtszusammenfassung',
      'avg_order_value': 'Durchschn. Auftragswert',
      'total_items': 'Gesamtartikel',
      'date_range': 'Zeitraum',
      'select_technicians': 'Techniker Auswählen',
      'select_clients': 'Kunden Auswählen',
      'select_service_types': 'Typen Auswählen',
      'select_statuses': 'Status Auswählen',
      'report_min_value': 'Mindestwert',
      'report_max_value': 'Höchstwert',
      'sort_by': 'Sortieren Nach',
      'sort_order_asc': 'Aufsteigend',
      'sort_order_desc': 'Absteigend',
      
      // Reports Module - Audit Trail
      'audit_timeline': 'Zeitleiste',
      'audit_statistics': 'Statistiken',
      'audit_critical': 'Kritische Ereignisse',
      'entity_type': 'Entitätstyp',
      'action_type': 'Aktionstyp',
      'user_filter': 'Benutzer',
      'show_critical_only': 'Nur Kritische',
      'total_logs': 'Gesamt Logs',
      'today_logs': 'Heute Logs',
      'week_logs': 'Woche Logs',
      'critical_actions': 'Kritische Aktionen',
      
      // Reports Module - Entity Types
      'entity_service_order': 'Auftrag',
      'entity_budget': 'Angebot',
      'entity_client': 'Kunde',
      'entity_user': 'Benutzer',
      'entity_payment_request': 'Zahlungsanfrage',
      'entity_financial_record': 'Finanzdatensatz',
      'entity_system': 'System',
      
      // Reports Module - Actions
      'action_created': 'Erstellt',
      'action_updated': 'Aktualisiert',
      'action_deleted': 'Gelöscht',
      'action_status_changed': 'Status Geändert',
      'action_approved': 'Genehmigt',
      'action_rejected': 'Abgelehnt',
      'action_login': 'Anmelden',
      'action_logout': 'Abmelden',
      
      // Reports Module - Messages
      'report_no_data': 'Keine Daten verfügbar',
      'no_audit_logs': 'Keine Logs verfügbar',
      'loading_reports': 'Berichte Laden...',
      'generating_pdf': 'PDF Wird Generiert...',
      'generating_excel': 'Excel Wird Generiert...',
      'export_success': 'Export Erfolgreich Abgeschlossen',
      'export_error': 'Fehler Beim Exportieren',
      
      // Reports Module - Audit Details
      'access_denied': 'Zugriff Verweigert',
      'admin_access_required': 'Nur Administratoren können auf den Prüfpfad zugreifen',
      'entity_id': 'ID',
      'user_details': 'Benutzerdetails',
      'role': 'Rolle',
      'changes': 'Änderungen',
      'metadata': 'Metadaten',
      'critical': 'KRITISCH',
      'previous': 'Zurück',
      'next': 'Weiter',
      'of': 'von',
      
      // Dashboard - Common
      'dashboard_load_error_base': 'Fehler beim Laden',
      'dashboard_no_data': 'Keine Daten verfügbar',
      'dashboard_no_revenue_data': 'Keine Umsatzdaten',
      'dashboard_service_distribution': 'Verteilung der Dienstleistungen',
      'dashboard_status_distribution': 'Auftragsstatus',
      
      // Dashboard - Roles
      'dashboard_role_admin': 'Administrator',
      'dashboard_role_technician': 'Techniker',
      'dashboard_role_manager': 'Manager',
      
      // Dashboard - Admin Metrics
      'dashboard_admin_total_orders': 'Aufträge Gesamt',
      'dashboard_admin_total_revenue': 'Gesamtumsatz',
      'dashboard_admin_total_clients': 'Kunden Gesamt',
      'dashboard_admin_avg_service_time': 'Durchschn. Zeit',
      'dashboard_admin_top_technician': 'Bester Techniker',
      'dashboard_admin_top_service': 'Hauptservice',
      'dashboard_admin_revenue_chart': 'Umsatzentwicklung',
      'dashboard_admin_revenue_chart_subtitle': 'Zeitliche Analyse',
      'dashboard_admin_revenue_period_7d': '7T',
      'dashboard_admin_revenue_period_15d': '15T',
      'dashboard_admin_revenue_period_30d': '30T',
      
      // Dashboard - Technician
      'dashboard_technician_my_stats': 'Meine Statistiken',
      'dashboard_technician_orders_completed': 'Abgeschlossene Aufträge',
      'dashboard_technician_total_earned': 'Gesamt Verdient',
      'dashboard_technician_pending_payment': 'Ausstehende Zahlung',
      'dashboard_technician_today_schedules': 'Heutige Termine',
      'dashboard_technician_weekly_schedule': 'Mein Wochenplan',
      'dashboard_technician_no_schedules': 'Keine Termine diese Woche',
      'dashboard_technician_client_fallback': 'Kunde',
      'dashboard_technician_location_fallback': 'Standort',
      'dashboard_technician_service_fallback': 'Service',
      'dashboard_technician_client_undefined': 'Kunde nicht definiert',
      
      // Dashboard - Manager
      'dashboard_manager_overview': 'Übersicht',
      'dashboard_manager_total_technicians': 'Techniker Gesamt',
      
      // Dashboard - Periods
      'dashboard_period_today': 'Heute',
      'dashboard_period_this_week': 'Diese Woche',
      'dashboard_period_this_month': 'Dieser Monat',
      'dashboard_period_this_year': 'Dieses Jahr',
      
      // Dashboard - Weekdays
      'dashboard_weekday_sun_short': 'So',
      'dashboard_weekday_mon_short': 'Mo',
      'dashboard_weekday_tue_short': 'Di',
      'dashboard_weekday_wed_short': 'Mi',
      'dashboard_weekday_thu_short': 'Do',
      'dashboard_weekday_fri_short': 'Fr',
      'dashboard_weekday_sat_short': 'Sa',
      
      // Dashboard - Status
      'dashboard_status_pending_approval': 'Wartend',
      
      // Login & Splash
      'app_name': 'Euro Dent Experts',
      'app_name_uppercase': 'EURO DENT EXPERTS',
      'app_tagline': 'Automotive Service Management',
      'login_username': 'Benutzer',
      'login_password': 'Passwort',
      'login_username_field_semantic': 'Benutzername-Feld',
      'login_password_field_semantic': 'Passwort-Feld',
      'login_button_semantic': 'Anmelde-Schaltfläche',
      'login_username_required': 'Bitte geben Sie Ihren Benutzernamen ein',
      'login_password_required': 'Bitte geben Sie Ihr Passwort ein',
      'login_error_with_message': 'Fehler bei der Anmeldung: {message}',
      'login_submit_button': 'Anmelden',
      'loading_message': 'Lädt...',
      
      // Settings - Language Selection
      'settings_language': 'Sprache',
      'settings_language_auto': 'Automatisch (System)',
      'settings_language_pt': 'Português (Portugiesisch)',
      'settings_language_de': 'Deutsch',
      'settings_language_es': 'Español (Spanisch)',
      
      // Home - Navigation (Bottom Bar)
      'nav_home': 'Startseite',
      'nav_production': 'Produktion',
      'nav_financial': 'Finanzen',
      'nav_reports': 'Berichte',
      'nav_settings': 'Einstellungen',
      
      // Home - Production Sub-Tabs
      'nav_production_clients': 'Kunden',
      'nav_production_services': 'Aufträge',
      'nav_production_budgets': 'Angebote',
      'nav_production_scheduling': 'Terminplan',
      
      // Home - Logout Dialog
      'logout_dialog_title': 'Abmelden',
      'logout_dialog_message': 'Sind Sie sicher, dass Sie sich abmelden möchten?',
      'logout_dialog_cancel': 'Abbrechen',
      'logout_dialog_confirm': 'Abmelden',
      
      // Clients - Dialogs
      'clients_new_client': 'Neuer Kunde',
      'clients_edit_client': 'Kunde bearbeiten',
      'clients_delete_client': 'Kunde löschen',
      
      // Clients - Form
      'clients_name': 'Name',
      'clients_location': 'Standort',
      'clients_please_enter_name': 'Bitte geben Sie den Namen ein',
      'clients_please_enter_location': 'Bitte geben Sie den Standort ein',
      
      // Clients - Success Messages
      'clients_created_success': 'Kunde erfolgreich erstellt',
      'clients_updated_success': 'Kunde erfolgreich aktualisiert',
      'clients_deleted_success': 'Kunde erfolgreich gelöscht',
      
      // Clients - Confirmation
      'clients_confirm_delete': 'Sind Sie sicher, dass Sie löschen möchten',
      
      // Clients - Search
      'clients_search_placeholder': 'Suche nach Name oder Standort...',
      
      // Clients - Empty States
      'clients_no_clients_found': 'Keine Kunden gefunden',
      'clients_no_clients_registered': 'Keine Kunden registriert',
      'clients_add_first_client': 'Ersten Kunden hinzufügen',
      
      // Clients - Labels
      'clients_client_since': 'Kunde seit',
      
      // Service Orders - Status
      'so_status_in_progress': 'In Bearbeitung',
      'so_status_completed': 'Abgeschlossen',
      'so_status_pending_approval': 'Wartet auf Genehmigung',
      'so_status_approved': 'Genehmigt',
      'so_status_invoiced': 'In Rechnung gestellt',
      'so_status_paid': 'Bezahlt',
      'so_status_all': 'Alle',
      
      // Service Orders - Service Types
      'so_type_amassado': 'Delle',
      'so_type_granizo': 'Hagel',
      'so_type_outros': 'Andere',
      
      // Service Orders - Vehicle Parts
      'so_part_left_mudguard': 'Linker Kotflügel',
      'so_part_hood': 'Motorhaube',
      'so_part_right_mudguard': 'Rechter Kotflügel',
      'so_part_left_column': 'Linke Säule',
      'so_part_roof': 'Dach',
      'so_part_right_column': 'Rechte Säule',
      'so_part_left_front_door': 'Linke Vordertür',
      'so_part_right_front_door': 'Rechte Vordertür',
      'so_part_left_rear_door': 'Linke Hintertür',
      'so_part_upper_trunk': 'Oberer Kofferraumdeckel',
      'so_part_right_rear_door': 'Rechte Hintertür',
      'so_part_left_side': 'Linke Seite',
      'so_part_lower_trunk': 'Unterer Kofferraumdeckel',
      'so_part_right_side': 'Rechte Seite',
      
      // Service Orders - List Screen
      'so_no_orders_filters': 'Keine Aufträge mit den angewendeten Filtern gefunden',
      'so_no_orders': 'Keine Serviceaufträge',
      'so_client_not_found': 'Kunde nicht gefunden',
      'so_base_value': 'Basis',
      
      // Service Orders - Filters
      'so_search_placeholder': 'Suchen (Kennzeichen, Fahrgestellnummer, Kunde, Fahrzeug)...',
      'so_filters': 'Filter',
      'so_clear_filters': 'Filter löschen',
      'so_advanced_filters': 'Erweiterte Filter',
      'so_filter_status': 'Status',
      'so_filter_client': 'Kunde',
      'so_filter_technician': 'Techniker',
      'so_filter_service_type': 'Servicetyp',
      'so_filter_date_from': 'Datum Von',
      'so_filter_date_to': 'Datum Bis',
      'so_filter_value_min': 'Mindestwert (€)',
      'so_filter_value_max': 'Höchstwert (€)',
      'so_sorting': 'Sortierung',
      'so_sort_date': 'Datum',
      'so_sort_client': 'Kunde',
      'so_sort_technician': 'Techniker',
      'so_sort_status': 'Status',
      'so_sort_value': 'Wert',
      'so_sort_vehicle': 'Fahrzeug',
      
      // Service Orders - Add Screen
      'so_new_order': 'Neuer Serviceauftrag',
      'so_client_label': 'Kunde *',
      'so_vehicle_label': 'Fahrzeug *',
      'so_vehicle_hint': 'Z.B.: BMW X5 2020',
      'so_plate_label': 'Kennzeichen',
      'so_plate_hint': 'AA-00-BB',
      'so_chassis_label': 'Fahrgestellnummer',
      'so_chassis_hint': 'VIN',
      'so_date_label': 'Datum',
      'so_service_type_label': 'Servicetyp *',
      'so_worked_parts_label': 'Bearbeitete Teile *',
      'so_parts_select': 'Teile auswählen...',
      'so_parts_selected': 'Teile ausgewählt',
      'so_parts_dialog_title': 'Bearbeitete Teile auswählen',
      'so_parts_confirm': 'Bestätigen',
      'so_aw_count_label': 'AW (Hagel)',
      'so_aw_count_hint': 'Anzahl AW',
      'so_aw_helper_text': 'Der Preis wird automatisch berechnet: Adm = AW × 3,5 | Techniker = (Adm - 27%) × 40%',
      'so_technician_label': 'Verantwortlicher Techniker *',
      'so_current_user_suffix': '(Sie)',
      'so_service_value_label': 'Servicewert (€) *',
      'so_service_value_hint': '0,00',
      'so_admin_value_label': 'Admin-Wert (€)',
      'so_notes_label': 'Anmerkungen',
      'so_notes_hint': 'Zusätzliche Notizen zu diesem Serviceauftrag',
      'so_images_label': 'Bilder',
      'so_images_count': 'Bilder ({count}/15) *',
      'so_take_photo': 'Foto aufnehmen',
      'so_gallery': 'Galerie',
      'so_no_images': 'Keine Bilder hinzugefügt',
      'so_create_button': 'Serviceauftrag erstellen',
      'so_creating_button': 'Wird erstellt...',
      
      // Service Orders - Validation
      'so_select_client': 'Bitte wählen Sie einen Kunden aus',
      'so_fill_required': 'Füllen Sie die Pflichtfelder aus',
      'so_fill_plate_or_chassis': 'Kennzeichen oder Fahrgestellnummer ausfüllen',
      'so_select_parts': 'Wählen Sie die bearbeiteten Teile aus',
      'so_add_image': 'Fügen Sie mindestens ein Bild hinzu',
      'so_invalid_service_value': 'Bitte geben Sie einen gültigen Servicewert ein (Zahl größer oder gleich 0)',
      'so_invalid_admin_value': 'Bitte geben Sie einen gültigen Admin-Wert ein (Zahl größer oder gleich 0)',
      'so_max_images': 'Maximal 15 Bilder',
      'so_error_select_images': 'Fehler beim Auswählen der Bilder',
      'so_error_capture_photo': 'Fehler beim Aufnehmen des Fotos',
      'so_error_create': 'Fehler beim Erstellen des Auftrags',
      'so_error_load_data': 'Fehler beim Laden der Daten',
      'so_create_failed': 'Fehler beim Erstellen des Serviceauftrags',
      'so_select_technician': 'Wählen Sie einen Techniker aus',
      'so_created_success': 'Auftrag erfolgreich erstellt',
      
      // Service Orders - Details Screen
      'so_order_number': 'SA',
      'so_edit': 'Bearbeiten',
      'so_delete': 'Löschen',
      'so_current_status': 'Aktueller Status',
      'so_change_status': 'Ändern',
      'so_change_status_dialog': 'Status ändern',
      'so_section_images': 'Bilder',
      'so_section_vehicle_info': 'Fahrzeuginformationen',
      'so_section_service_info': 'Serviceinformationen',
      'so_section_worked_parts': 'Bearbeitete Teile',
      'so_section_people': 'Personen',
      'so_section_notes': 'Anmerkungen',
      'so_info_vehicle': 'Fahrzeug',
      'so_info_plate': 'Kennzeichen',
      'so_info_chassis': 'Fahrgestellnummer',
      'so_info_date': 'Datum',
      'so_info_created_at': 'Erstellt am',
      'so_info_service_type': 'Servicetyp',
      'so_info_base_value': 'Basiswert',
      'so_info_admin_value': 'Admin-Wert',
      'so_info_aw_count': 'AW-Anzahl',
      'so_info_client': 'Kunde',
      'so_info_technician': 'Techniker',
      'so_delete_dialog_title': 'Serviceauftrag löschen',
      'so_delete_dialog_message': 'Sind Sie sicher, dass Sie diesen Serviceauftrag löschen möchten? Diese Aktion kann nicht rückgängig gemacht werden.',
      'so_deleted_success': 'Serviceauftrag erfolgreich gelöscht',
      'so_error_delete': 'Fehler beim Löschen',
      'so_status_updated': 'Status erfolgreich aktualisiert',
      'so_error_status_update': 'Fehler beim Aktualisieren des Status',
      'so_error_load': 'Fehler beim Laden der Daten',
      'so_try_again': 'Erneut versuchen',
      'so_not_found': 'Serviceauftrag nicht gefunden',
      'so_max_images_edit': 'Maximal 15 Bilder erlaubt',
    },
    'es_ES': {
      // Generic - Common Actions
      'cancel': 'Cancelar',
      'save': 'Guardar',
      'edit': 'Editar',
      'delete': 'Eliminar',
      'error': 'Error',
      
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
      'select_date': 'Seleccionar fecha',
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
      
      // Scheduling
      'scheduling_title': 'Agenda',
      'scheduling_subtitle': 'Programación de citas',
      'scheduling_new_schedule': 'Nueva Cita',
      'scheduling_create_schedule': 'Crear Cita',
      'scheduling_no_schedules': 'Sin citas',
      'scheduling_schedules_for_date': 'Citas para',
      'scheduling_loading': 'Cargando...',
      'scheduling_creating': 'Creando...',
      'scheduling_created_success': '¡Cita creada con éxito!',
      'scheduling_cancelled_success': '¡Cita cancelada con éxito!',
      'scheduling_status_updated_success': '¡Estado actualizado con éxito!',
      'scheduling_create_error': 'Error al crear cita',
      'scheduling_update_error': 'Error al actualizar estado',
      'scheduling_load_error': 'Error al cargar datos',
      'scheduling_select_technician': 'Seleccione el técnico',
      'scheduling_select_client': 'Seleccione el cliente',
      'scheduling_select_period': 'Seleccione el período',
      'scheduling_select_service_type': 'Seleccione el tipo',
      
      // Scheduling - Periods
      'period_morning': 'Mañana',
      'period_afternoon': 'Tarde',
      'period_full_day': 'Todo el Día',
      
      // Scheduling - Status
      'status_scheduled': 'Programado',
      'status_confirmed': 'Confirmado',
      
      // Scheduling - Form
      'form_date': 'Fecha',
      'form_period': 'Período',
      'form_technician': 'Técnico',
      'form_client': 'Cliente',
      'form_service_type': 'Tipo de Servicio',
      'form_vehicle': 'Vehículo',
      'form_vehicle_placeholder': 'Ej: VW Golf',
      'form_plate': 'Placa',
      'form_plate_placeholder': 'Ej: ABC-1234',
      'form_location': 'Ubicación del servicio',
      'form_location_placeholder': 'Ubicación del servicio',
      'form_notes': 'Notas',
      'form_notes_placeholder': 'Notas adicionales',
      
      // Scheduling - Actions
      'action_confirm': 'Confirmar',
      'action_complete': 'Completar',
      'action_cancel_schedule': 'Cancelar',
      
      // Scheduling - Details Dialog
      'schedule_details': 'Detalles de la Cita',
      'location_client': 'Ubicación del Cliente',
      'service_location': 'Ubicación del servicio',
      'actions': 'Acciones',
      'action_mark_completed': 'Marcar como Completado',
      'not_available': 'N/D',
      
      // Day names (short)
      'day_sunday': 'Dom',
      'day_monday': 'Lun',
      'day_tuesday': 'Mar',
      'day_wednesday': 'Mié',
      'day_thursday': 'Jue',
      'day_friday': 'Vie',
      'day_saturday': 'Sáb',
      
      // Financial Module - Navigation
      'financial_records_title': 'Registros Financieros',
      'payment_management_title': 'Gestión de Pagos',
      'financial_overview': 'Resumen',
      'financial_history': 'Historial',
      'financial_analytics': 'Análisis',
      
      // Financial Module - Privacy Mode
      'privacy_mode': 'Modo Privacidad',
      'privacy_mode_enabled': 'Modo privacidad activado',
      'privacy_mode_disabled': 'Modo privacidad desactivado',
      'privacy_mode_show': 'Mostrar valores',
      'privacy_mode_hide': 'Ocultar valores',
      'privacy_mode_enabled_desc': 'Los valores financieros ahora están ocultos',
      'privacy_mode_disabled_desc': 'Los valores financieros ahora están visibles',
      
      // Financial Module - Types
      'type_income': 'Ingreso',
      'type_expense': 'Gasto',
      
      // Financial Module - Categories
      'category_bonus': 'Bonificación',
      'category_salary': 'Pago de Salario',
      'category_service_order': 'Orden de Servicio',
      'category_fuel': 'Combustible',
      'category_travel': 'Viajes',
      'category_food': 'Alimentación',
      'category_transport': 'Transporte',
      'category_maintenance': 'Mantenimiento',
      'category_rent': 'Alquiler',
      'category_taxes': 'Impuestos',
      'category_displacement': 'Desplazamiento',
      'category_supplies': 'Suministros',
      'category_utilities': 'Servicios Públicos',
      'category_insurance': 'Seguros',
      'category_marketing': 'Marketing',
      'category_equipment': 'Equipos',
      'category_other': 'Otros',
      
      // Financial Module - Cards/Stats
      'total_revenue': 'Ingresos Totales',
      'total_expenses': 'Gastos Totales',
      'net_income': 'Ingresos Netos',
      'balance': 'Saldo',
      'stats_pending': 'Pendientes',
      'stats_approved': 'Aprobados',
      'stats_paid': 'Pagados',
      'stats_rejected': 'Rechazados',
      'stats_total': 'Total',
      
      // Financial Module - Charts
      'chart_trend': 'Tendencia Financiera',
      'chart_revenue': 'Ingresos',
      'chart_expense': 'Gastos',
      'chart_profit': 'Beneficio',
      'chart_by_category': 'Por Categoría',
      'chart_monthly_comparison': 'Comparación Mensual',
      'chart_top_performers': 'Mejores Rendimientos',
      
      // Financial Module - Filters
      'filter_search': 'Buscar',
      'filter_search_placeholder': 'Buscar transacciones...',
      'filter_type': 'Tipo',
      'filter_category': 'Categoría',
      'filter_period': 'Período',
      'filter_value_range': 'Rango de Valores',
      'filter_min': 'Valor mínimo',
      'filter_max': 'Valor máximo',
      'filter_showing': 'Mostrando',
      'filter_records': 'registros',
      'filter_by_client': 'Filtrar por Cliente',
      'filter_select_client': 'Seleccionar Cliente',
      
      // Financial Module - Periods
      'period_all': 'Todos',
      'period_today': 'Hoy',
      'period_week': 'Esta Semana',
      'period_month': 'Este Mes',
      'period_year': 'Este Año',
      'period_custom': 'Personalizado',
      
      // Financial Module - Status (additional to existing)
      'status_rejected': 'Rechazado',
      'status_draft': 'Borrador',
      'status_issued': 'Emitida',
      'status_cancelled': 'Cancelada',
      
      // Financial Module - Actions/Buttons
      'add_record': 'Agregar Registro',
      'create_record': 'Crear Registro',
      'request_payment': 'Solicitar Pago',
      'approve_payment': 'Aprobar',
      'reject_payment': 'Rechazar',
      'invoice_payment': 'Facturar',
      'pay_payment': 'Pagar',
      'process_payment': 'Procesar Pago',
      'send_request': 'Enviar Solicitud',
      'sending': 'Enviando...',
      'rejecting': 'Rechazando...',
      'export_data': 'Exportar',
      'download_pdf': 'Descargar PDF',
      'export_saft': 'Exportar SAF-T',
      'issue_invoice': 'Emitir Factura',
      'edit_invoice': 'Editar Factura',
      'cancel_invoice': 'Cancelar Factura',
      'mark_as_paid': 'Marcar como Pagado',
      
      // Financial Module - Requests
      'request_title': 'Solicitud',
      'request_orders': 'Órdenes',
      'request_details': 'Detalles de la Solicitud',
      'request_information': 'Información',
      'request_instructions': 'Seleccione las órdenes de servicio para solicitar pago',
      'request_select_all': 'Seleccionar Todas',
      'request_total_selected': 'Total Seleccionado',
      'request_create': 'Crear Solicitud',
      'included_orders': 'Órdenes Incluidas',
      'order_singular': 'orden',
      'order_plural': 'órdenes',
      'select_service_orders': 'Seleccione Órdenes de Servicio',
      
      // Financial Module - Messages
      'no_transactions': 'No se encontraron transacciones',
      'no_completed_orders': 'No hay órdenes completadas disponibles',
      'no_pending_requests': 'No hay solicitudes pendientes',
      'no_approved_requests': 'No hay solicitudes aprobadas',
      'no_invoiced_requests': 'No hay solicitudes facturadas',
      'no_paid_requests': 'No hay solicitudes pagadas',
      'no_rejected_requests': 'No hay solicitudes rechazadas',
      'no_requests': 'No se encontraron solicitudes',
      'create_request_hint': 'Crear una nueva solicitud de pago',
      'no_records': 'Sin registros',
      'no_data': 'No hay datos disponibles',
      'transactions_will_appear': 'Las transacciones aparecerán aquí a medida que se creen',
      'reject_reason': 'Ingrese el motivo del rechazo de la solicitud de pago:',
      'reject_confirm': '¿Está seguro de que desea rechazar esta solicitud? Esta acción devolverá las órdenes de servicio al estado \'completado\'.',
      'rejection_reason': 'Motivo del rechazo:',
      
      // Financial Module - Toast/Success Messages
      'record_created': 'Registro creado',
      'record_created_desc': 'Registro financiero creado con éxito',
      'request_sent': 'Solicitud enviada',
      'request_sent_desc': 'Su solicitud de pago fue enviada para aprobación',
      'request_approved': 'Solicitud aprobada',
      'request_approved_desc': 'La solicitud de pago fue aprobada',
      'request_rejected': 'Solicitud rechazada',
      'request_rejected_desc': 'La solicitud de pago fue rechazada y las órdenes de servicio volvieron al estado \'completado\'',
      'request_invoiced': 'Solicitud facturada',
      'request_invoiced_desc': 'La solicitud fue facturada',
      'payment_processed': 'Pago procesado',
      'payment_processed_desc': 'El pago fue procesado y los registros financieros fueron creados',
      'invoice_issued_success': 'Factura emitida con éxito',
      
      // Financial Module - Errors
      'error_create_record': 'Error al crear registro',
      'error_send_request': 'Error al enviar solicitud de pago',
      'error_approve': 'Error al aprobar solicitud',
      'error_reject': 'Error al rechazar solicitud',
      'error_invoice': 'Error al facturar solicitud',
      'error_process': 'Error al procesar pago',
      'error_create_request': 'Error al crear solicitud',
      'error_approve_request': 'Error al aprobar solicitud',
      'error_reject_request': 'Error al rechazar solicitud',
      'error_invoice_request': 'Error al facturar la solicitud',
      'error_pay_request': 'Error al pagar la solicitud',
      'load_error': 'Error al cargar datos',
      'create_error': 'Error al crear',
      
      // Financial Module - Forms
      'form_amount': 'Valor (€)',
      'form_description': 'Descripción',
      'form_category': 'Categoría',
      'form_rejection_notes': 'Motivo del rechazo',
      'description_placeholder': 'Descripción del registro financiero',
      'reject_reason_placeholder': 'Ingrese el motivo del rechazo...',
      'notes_optional': 'Notas (opcional)',
      
      // Financial Module - Sections
      'section_payment_requests': 'Solicitudes de Pago',
      'section_my_requests': 'Mis Solicitudes',
      'section_history': 'Historial Financiero',
      
      // Financial Module - Other
      'refreshing': 'Actualizando...',
      'data_refreshed': 'Datos actualizados',
      'unknown': 'Desconocido',
      'info': 'Información',
      'page': 'Página',
      'amount': 'Valor',
      'description': 'Descripción',
      'category': 'Categoría',
      
      // Financial Module - Additional Keys
      'last_6_months': 'últimos 6 meses',
      'filter_value': 'Rango de Valor',
      'min_value': 'Valor Mínimo',
      'max_value': 'Valor Máximo',
      'revenue_vs_expenses': 'Ingresos vs Gastos',
      'general_balance': 'Balance General',
      'no_records_found': 'No se encontraron registros',
      'no_data_available': 'No hay datos disponibles',
      
      // Payment Management - Additional Keys
      'status_pending': 'Pendiente',
      'payment_management': 'Gestión de Pagos',
      'payment_requests': 'Solicitudes de Pago',
      'payment_request': 'Solicitud de Pago',
      'my_requests': 'Mis Solicitudes',
      'pending_requests': 'Solicitudes Pendientes',
      'approved_requests': 'Solicitudes Aprobadas',
      'invoiced_requests': 'Solicitudes Facturadas',
      'paid_requests': 'Solicitudes Pagadas',
      'rejected_requests': 'Solicitudes Rechazadas',
      'approve_request': 'Aprobar Solicitud',
      'reject_request': 'Rechazar Solicitud',
      'invoice_request': 'Facturar Solicitud',
      'pay_request': 'Marcar como Pagado',
      'create_payment_request': 'Crear Solicitud de Pago',
      'submit_request': 'Enviar Solicitud',
      'selected_orders': 'Órdenes Seleccionadas',
      'total_amount': 'Monto Total',
      'request_notes': 'Notas de Solicitud',
      'request_created_success': 'Solicitud creada con éxito',
      'request_approved_success': 'Solicitud aprobada con éxito',
      'request_rejected_success': 'Solicitud rechazada',
      'request_invoiced_success': 'Solicitud facturada con éxito',
      'request_paid_success': 'Pago procesado con éxito',
      'select_at_least_one_order': 'Seleccione al menos una orden de servicio',
      'provide_rejection_reason': 'Proporcione un motivo para el rechazo',
      'pending_value': 'Valor Pendiente',
      'paid_value': 'Valor Pagado',
      'total_requests': 'Total de Solicitudes',
      'select_all': 'Seleccionar Todo',
      'completed_orders': 'Órdenes Completadas',
      'no_payment_requests': 'No se encontraron solicitudes de pago',
      'all_clients': 'Todos los Clientes',
      'selected': 'seleccionadas',
      
      // Invoices Module - Screen
      'invoices_title': 'Facturas',
      'invoices_subtitle': 'Gestione sus facturas fiscales',
      'create_invoice': 'Crear Factura',
      'edit_invoice_title': 'Editar Factura',
      'invoice_details': 'Detalles de la Factura',
      'all_invoices': 'Todas las Facturas',
      
      // Invoices Module - Status
      'invoice_status_draft': 'Borrador',
      'invoice_status_issued': 'Emitida',
      'invoice_status_paid': 'Pagada',
      'invoice_status_cancelled': 'Cancelada',
      
      // Invoices Module - Fields
      'invoice_number': 'Número de Factura',
      'invoice_serie': 'Serie',
      'invoice_total': 'Total',
      'invoice_subtotal': 'Subtotal',
      'invoice_vat': 'IVA',
      'invoice_notes': 'Observaciones',
      'manager_name': 'Responsable Fiscal',
      'manager_nif': 'NIF',
      'issue_date': 'Fecha de Emisión',
      'due_date': 'Fecha de Vencimiento',
      'payment_date': 'Fecha de Pago',
      'document_type': 'Tipo de Documento',
      
      // Invoices Module - Actions
      'create_draft': 'Guardar Borrador',
      'issue_invoice_action': 'Emitir Factura',
      'cancel_invoice_action': 'Cancelar Factura',
      'download_pdf_action': 'Descargar PDF',
      'export_saft_action': 'Exportar SAF-T',
      'select_service_orders_action': 'Seleccionar Órdenes',
      
      // Invoices Module - Filters
      'filter_by_status': 'Filtrar por Estado',
      'filter_by_search': 'Buscar facturas',
      'filter_by_manager': 'Filtrar por Responsable',
      
      // Invoices Module - Document Types
      'select_document_type': 'Seleccione el tipo de documento',
      'document_type_ft': 'FT - Factura',
      'document_type_fr': 'FR - Factura-Recibo',
      'document_type_nc': 'NC - Nota de Crédito',
      'document_type_nd': 'ND - Nota de Débito',
      
      // Invoices Module - SAF-T Dialog
      'saft_export': 'Exportar SAF-T',
      'saft_start_date': 'Fecha de Inicio',
      'saft_end_date': 'Fecha de Fin',
      'saft_select_manager': 'Seleccionar Responsable',
      'saft_select_status': 'Seleccionar Estado',
      'saft_export_button': 'Exportar XML',
      
      // Invoices Module - Dialogs
      'select_manager': 'Seleccionar Responsable Fiscal',
      'create_invoice_dialog_title': 'Crear Nueva Factura',
      'edit_invoice_dialog_title': 'Editar Factura',
      'export_saft_dialog_title': 'Exportar SAF-T',
      
      // Invoices Module - Messages
      'invoice_created_success': 'Factura creada con éxito',
      'invoice_updated_success': 'Factura actualizada con éxito',
      'invoice_cancelled_success': 'Factura cancelada con éxito',
      'pdf_download_success': 'PDF descargado con éxito',
      'no_invoices_found': 'No se encontraron facturas',
      'no_service_orders_available': 'No hay órdenes de servicio disponibles',
      'draft_saved_success': 'Borrador guardado con éxito',
      'saft_exported_success': 'SAF-T exportado con éxito',
      
      // Invoices Module - Validation
      'select_at_least_one_order_invoice': 'Seleccione al menos una orden de servicio',
      'same_manager_required': 'Todas las órdenes deben ser del mismo responsable fiscal',
      'confirm_cancel_invoice': '¿Está seguro de que desea cancelar esta factura?',
      'cancel_invoice_warning': 'Esta acción no se puede deshacer.',
      
      // Invoices Module - Other
      'downloading_pdf': 'Descargando PDF...',
      'exporting_saft': 'Exportando SAF-T...',
      'total_invoices': 'Total de Facturas',
      'invoice_created_at': 'Creada el',
      
      // Clients Module
      'clients_search_placeholder': 'Buscar clientes (nombre, ubicación)...',
      'clients_no_clients_found': 'No se encontraron clientes',
      'clients_no_clients_registered': 'No hay clientes registrados',
      'clients_add_first_client': 'Agregar Primer Cliente',
      'clients_client_since': 'Cliente desde',
      'clients_new_client': 'Nuevo Cliente',
      'clients_edit_client': 'Editar Cliente',
      'clients_delete_client': 'Eliminar Cliente',
      'clients_confirm_delete': '¿Está seguro de que desea eliminar',
      'clients_name': 'Nombre',
      'clients_location': 'Ubicación',
      'clients_created_success': 'Cliente creado con éxito',
      'clients_updated_success': 'Cliente actualizado con éxito',
      'clients_deleted_success': 'Cliente eliminado con éxito',
      'clients_please_enter_name': 'Por favor, ingrese el nombre',
      'clients_please_enter_location': 'Por favor, ingrese la ubicación',
      
      // Reports Module - Navigation
      'reports': 'Informes',
      'reports_analytics': 'Analytics',
      'reports_detailed': 'Detallado',
      'reports_audit': 'Auditoría',
      
      // Reports Module - Periods
      'report_period_week': 'Semana',
      'report_period_month': 'Mes',
      'report_period_quarter': 'Trimestre',
      'report_period_year': 'Año',
      'report_period_custom': 'Personalizado',
      
      // Reports Module - KPIs
      'kpi_total_orders': 'Total de Órdenes',
      'kpi_total_revenue': 'Ingresos Totales',
      'kpi_completion_rate': 'Tasa de Finalización',
      'kpi_avg_service_time': 'Tiempo Promedio',
      'kpi_client_satisfaction': 'Satisfacción',
      'kpi_top_service': 'Servicio Principal',
      'kpi_top_technician': 'Top Técnico',
      'kpi_top_client': 'Top Cliente',
      
      // Reports Module - Charts
      'chart_revenue_evolution': 'Evolución de Ingresos',
      'chart_service_distribution': 'Distribución de Servicios',
      'chart_technician_performance': 'Rendimiento de Técnicos',
      'chart_trends': 'Tendencias',
      
      // Reports Module - Actions
      'export_pdf': 'Exportar PDF',
      'export_excel': 'Exportar Excel',
      'refresh_data': 'Actualizar Datos',
      'apply_filters': 'Aplicar Filtros',
      'reset_filters': 'Limpiar Filtros',
      
      // Reports Module - Detailed Reports
      'tab_services': 'Servicios',
      'tab_financials': 'Financiero',
      'tab_clients_report': 'Clientes',
      'tab_technicians': 'Técnicos',
      'report_summary': 'Resumen del Informe',
      'avg_order_value': 'Valor Promedio',
      'total_items': 'Total de Elementos',
      'date_range': 'Período',
      'select_technicians': 'Seleccionar Técnicos',
      'select_clients': 'Seleccionar Clientes',
      'select_service_types': 'Seleccionar Tipos',
      'select_statuses': 'Seleccionar Estados',
      'report_min_value': 'Valor Mínimo',
      'report_max_value': 'Valor Máximo',
      'sort_by': 'Ordenar Por',
      'sort_order_asc': 'Ascendente',
      'sort_order_desc': 'Descendente',
      
      // Reports Module - Audit Trail
      'audit_timeline': 'Línea de Tiempo',
      'audit_statistics': 'Estadísticas',
      'audit_critical': 'Eventos Críticos',
      'entity_type': 'Tipo de Entidad',
      'action_type': 'Tipo de Acción',
      'user_filter': 'Usuario',
      'show_critical_only': 'Solo Críticos',
      'total_logs': 'Total de Registros',
      'today_logs': 'Registros de Hoy',
      'week_logs': 'Registros de la Semana',
      'critical_actions': 'Acciones Críticas',
      
      // Reports Module - Entity Types
      'entity_service_order': 'Orden de Servicio',
      'entity_budget': 'Presupuesto',
      'entity_client': 'Cliente',
      'entity_user': 'Usuario',
      'entity_payment_request': 'Solicitud de Pago',
      'entity_financial_record': 'Registro Financiero',
      'entity_system': 'Sistema',
      
      // Reports Module - Actions
      'action_created': 'Creado',
      'action_updated': 'Actualizado',
      'action_deleted': 'Eliminado',
      'action_status_changed': 'Estado Cambiado',
      'action_approved': 'Aprobado',
      'action_rejected': 'Rechazado',
      'action_login': 'Iniciar Sesión',
      'action_logout': 'Cerrar Sesión',
      
      // Reports Module - Messages
      'report_no_data': 'No hay datos disponibles',
      'no_audit_logs': 'No hay registros disponibles',
      'loading_reports': 'Cargando informes...',
      'generating_pdf': 'Generando PDF...',
      'generating_excel': 'Generando Excel...',
      'export_success': 'Exportación completada con éxito',
      'export_error': 'Error al exportar',
      
      // Reports Module - Audit Details
      'access_denied': 'Acceso Denegado',
      'admin_access_required': 'Solo los administradores pueden acceder al registro de auditoría',
      'entity_id': 'ID',
      'user_details': 'Detalles del Usuario',
      'role': 'Rol',
      'changes': 'Cambios',
      'metadata': 'Metadatos',
      'critical': 'CRÍTICO',
      'previous': 'Anterior',
      'next': 'Siguiente',
      'of': 'de',
      
      // Dashboard - Common
      'dashboard_load_error_base': 'Error al cargar',
      'dashboard_no_data': 'Sin datos disponibles',
      'dashboard_no_revenue_data': 'Sin datos de ingresos',
      'dashboard_service_distribution': 'Distribución de Servicios',
      'dashboard_status_distribution': 'Estado de Órdenes',
      
      // Dashboard - Roles
      'dashboard_role_admin': 'Administrador',
      'dashboard_role_technician': 'Técnico',
      'dashboard_role_manager': 'Gerente',
      
      // Dashboard - Admin Metrics
      'dashboard_admin_total_orders': 'Total de Órdenes',
      'dashboard_admin_total_revenue': 'Ingresos Totales',
      'dashboard_admin_total_clients': 'Total de Clientes',
      'dashboard_admin_avg_service_time': 'Tiempo Promedio',
      'dashboard_admin_top_technician': 'Mejor Técnico',
      'dashboard_admin_top_service': 'Servicio Principal',
      'dashboard_admin_revenue_chart': 'Evolución de Ingresos',
      'dashboard_admin_revenue_chart_subtitle': 'Análisis temporal',
      'dashboard_admin_revenue_period_7d': '7d',
      'dashboard_admin_revenue_period_15d': '15d',
      'dashboard_admin_revenue_period_30d': '30d',
      
      // Dashboard - Technician
      'dashboard_technician_my_stats': 'Mis Estadísticas',
      'dashboard_technician_orders_completed': 'Órdenes Completadas',
      'dashboard_technician_total_earned': 'Total Ganado',
      'dashboard_technician_pending_payment': 'Pago Pendiente',
      'dashboard_technician_today_schedules': 'Citas de Hoy',
      'dashboard_technician_weekly_schedule': 'Mi Agenda Semanal',
      'dashboard_technician_no_schedules': 'Sin citas esta semana',
      'dashboard_technician_client_fallback': 'Cliente',
      'dashboard_technician_location_fallback': 'Lugar',
      'dashboard_technician_service_fallback': 'Servicio',
      'dashboard_technician_client_undefined': 'Cliente no definido',
      
      // Dashboard - Manager
      'dashboard_manager_overview': 'Resumen General',
      'dashboard_manager_total_technicians': 'Total de Técnicos',
      
      // Dashboard - Periods
      'dashboard_period_today': 'Hoy',
      'dashboard_period_this_week': 'Esta Semana',
      'dashboard_period_this_month': 'Este Mes',
      'dashboard_period_this_year': 'Este Año',
      
      // Dashboard - Weekdays
      'dashboard_weekday_sun_short': 'Dom',
      'dashboard_weekday_mon_short': 'Lun',
      'dashboard_weekday_tue_short': 'Mar',
      'dashboard_weekday_wed_short': 'Mié',
      'dashboard_weekday_thu_short': 'Jue',
      'dashboard_weekday_fri_short': 'Vie',
      'dashboard_weekday_sat_short': 'Sáb',
      
      // Dashboard - Status
      'dashboard_status_pending_approval': 'Esperando',
      
      // Login & Splash
      'app_name': 'Euro Dent Experts',
      'app_name_uppercase': 'EURO DENT EXPERTS',
      'app_tagline': 'Gestión de Servicios Automotrices',
      'login_username': 'Usuario',
      'login_password': 'Contraseña',
      'login_username_field_semantic': 'Campo de nombre de usuario',
      'login_password_field_semantic': 'Campo de contraseña',
      'login_button_semantic': 'Botón de inicio de sesión',
      'login_username_required': 'Por favor, ingrese su usuario',
      'login_password_required': 'Por favor, ingrese su contraseña',
      'login_error_with_message': 'Error al iniciar sesión: {message}',
      'login_submit_button': 'Iniciar sesión',
      'loading_message': 'Cargando...',
      
      // Settings - Language Selection
      'settings_language': 'Idioma',
      'settings_language_auto': 'Automático (Sistema)',
      'settings_language_pt': 'Português (Portugués)',
      'settings_language_de': 'Deutsch (Alemán)',
      'settings_language_es': 'Español',
      
      // Home - Navigation (Bottom Bar)
      'nav_home': 'Inicio',
      'nav_production': 'Producción',
      'nav_financial': 'Financiero',
      'nav_reports': 'Informes',
      'nav_settings': 'Configuración',
      
      // Home - Production Sub-Tabs
      'nav_production_clients': 'Clientes',
      'nav_production_services': 'Servicios',
      'nav_production_budgets': 'Presupuestos',
      'nav_production_scheduling': 'Agenda',
      
      // Home - Logout Dialog
      'logout_dialog_title': 'Cerrar sesión',
      'logout_dialog_message': '¿Está seguro de que desea cerrar sesión?',
      'logout_dialog_cancel': 'Cancelar',
      'logout_dialog_confirm': 'Cerrar sesión',
      
      // Clients - Dialogs
      'clients_new_client': 'Nuevo Cliente',
      'clients_edit_client': 'Editar Cliente',
      'clients_delete_client': 'Eliminar Cliente',
      
      // Clients - Form
      'clients_name': 'Nombre',
      'clients_location': 'Ubicación',
      'clients_please_enter_name': 'Por favor, ingrese el nombre',
      'clients_please_enter_location': 'Por favor, ingrese la ubicación',
      
      // Clients - Success Messages
      'clients_created_success': 'Cliente creado con éxito',
      'clients_updated_success': 'Cliente actualizado con éxito',
      'clients_deleted_success': 'Cliente eliminado con éxito',
      
      // Clients - Confirmation
      'clients_confirm_delete': '¿Está seguro de que desea eliminar',
      
      // Clients - Search
      'clients_search_placeholder': 'Buscar por nombre o ubicación...',
      
      // Clients - Empty States
      'clients_no_clients_found': 'No se encontraron clientes',
      'clients_no_clients_registered': 'Ningún cliente registrado',
      'clients_add_first_client': 'Agregar Primer Cliente',
      
      // Clients - Labels
      'clients_client_since': 'Cliente desde',
      
      // Service Orders - Status
      'so_status_in_progress': 'En Progreso',
      'so_status_completed': 'Completado',
      'so_status_pending_approval': 'Esperando Aprobación',
      'so_status_approved': 'Aprobado',
      'so_status_invoiced': 'Facturado',
      'so_status_paid': 'Pagado',
      'so_status_all': 'Todos',
      
      // Service Orders - Service Types
      'so_type_amassado': 'Abolladura',
      'so_type_granizo': 'Granizo',
      'so_type_outros': 'Otros',
      
      // Service Orders - Vehicle Parts
      'so_part_left_mudguard': 'Guardabarros Izquierdo',
      'so_part_hood': 'Capó',
      'so_part_right_mudguard': 'Guardabarros Derecho',
      'so_part_left_column': 'Columna Izquierda',
      'so_part_roof': 'Techo',
      'so_part_right_column': 'Columna Derecha',
      'so_part_left_front_door': 'Puerta Delantera Izquierda',
      'so_part_right_front_door': 'Puerta Delantera Derecha',
      'so_part_left_rear_door': 'Puerta Trasera Izquierda',
      'so_part_upper_trunk': 'Tapa Superior del Maletero',
      'so_part_right_rear_door': 'Puerta Trasera Derecha',
      'so_part_left_side': 'Lado Izquierdo',
      'so_part_lower_trunk': 'Tapa Inferior del Maletero',
      'so_part_right_side': 'Lado Derecho',
      
      // Service Orders - List Screen
      'so_no_orders_filters': 'No se encontraron órdenes con los filtros aplicados',
      'so_no_orders': 'Ninguna orden de servicio',
      'so_client_not_found': 'Cliente no encontrado',
      'so_base_value': 'Base',
      
      // Service Orders - Filters
      'so_search_placeholder': 'Buscar (matrícula, chasis, cliente, vehículo)...',
      'so_filters': 'Filtros',
      'so_clear_filters': 'Limpiar filtros',
      'so_advanced_filters': 'Filtros Avanzados',
      'so_filter_status': 'Estado',
      'so_filter_client': 'Cliente',
      'so_filter_technician': 'Técnico',
      'so_filter_service_type': 'Tipo de Servicio',
      'so_filter_date_from': 'Fecha Desde',
      'so_filter_date_to': 'Fecha Hasta',
      'so_filter_value_min': 'Valor Mínimo (€)',
      'so_filter_value_max': 'Valor Máximo (€)',
      'so_sorting': 'Ordenación',
      'so_sort_date': 'Fecha',
      'so_sort_client': 'Cliente',
      'so_sort_technician': 'Técnico',
      'so_sort_status': 'Estado',
      'so_sort_value': 'Valor',
      'so_sort_vehicle': 'Vehículo',
      
      // Service Orders - Add Screen
      'so_new_order': 'Nueva Orden de Servicio',
      'so_client_label': 'Cliente *',
      'so_vehicle_label': 'Vehículo *',
      'so_vehicle_hint': 'Ej: BMW X5 2020',
      'so_plate_label': 'Matrícula',
      'so_plate_hint': 'AA-00-BB',
      'so_chassis_label': 'Chasis',
      'so_chassis_hint': 'VIN',
      'so_date_label': 'Fecha',
      'so_service_type_label': 'Tipo de Servicio *',
      'so_worked_parts_label': 'Piezas Trabajadas *',
      'so_parts_select': 'Seleccionar piezas...',
      'so_parts_selected': 'piezas seleccionadas',
      'so_parts_dialog_title': 'Seleccionar Piezas Trabajadas',
      'so_parts_confirm': 'Confirmar',
      'so_aw_count_label': 'AW (Granizo)',
      'so_aw_count_hint': 'Número de AW',
      'so_aw_helper_text': 'El precio se calculará automáticamente: Adm = AW × 3.5 | Técnico = (Adm - 27%) × 40%',
      'so_technician_label': 'Técnico Responsable *',
      'so_current_user_suffix': '(Usted)',
      'so_service_value_label': 'Valor del Servicio (€) *',
      'so_service_value_hint': '0.00',
      'so_admin_value_label': 'Valor Admin (€)',
      'so_notes_label': 'Observaciones',
      'so_notes_hint': 'Notas adicionales sobre esta orden de servicio',
      'so_images_label': 'Imágenes',
      'so_images_count': 'Imágenes ({count}/15) *',
      'so_take_photo': 'Tomar foto',
      'so_gallery': 'Galería',
      'so_no_images': 'Ninguna imagen agregada',
      'so_create_button': 'Crear Orden de Servicio',
      'so_creating_button': 'Creando...',
      
      // Service Orders - Validation
      'so_select_client': 'Por favor, seleccione un cliente',
      'so_fill_required': 'Complete los campos obligatorios',
      'so_fill_plate_or_chassis': 'Complete matrícula o chasis',
      'so_select_parts': 'Seleccione las piezas trabajadas',
      'so_add_image': 'Agregue al menos una imagen',
      'so_invalid_service_value': 'Por favor, ingrese un valor de servicio válido (número mayor o igual a 0)',
      'so_invalid_admin_value': 'Por favor, ingrese un valor administrativo válido (número mayor o igual a 0)',
      'so_max_images': 'Máximo 15 imágenes',
      'so_error_select_images': 'Error al seleccionar imágenes',
      'so_error_capture_photo': 'Error al capturar foto',
      'so_error_create': 'Error al crear orden',
      'so_error_load_data': 'Error al cargar datos',
      'so_create_failed': 'Error al crear orden de servicio',
      'so_select_technician': 'Seleccione un técnico',
      'so_created_success': 'Orden creada con éxito',
      
      // Service Orders - Details Screen
      'so_order_number': 'OS',
      'so_edit': 'Editar',
      'so_delete': 'Eliminar',
      'so_current_status': 'Estado Actual',
      'so_change_status': 'Cambiar',
      'so_change_status_dialog': 'Cambiar Estado',
      'so_section_images': 'Imágenes',
      'so_section_vehicle_info': 'Información del Vehículo',
      'so_section_service_info': 'Información del Servicio',
      'so_section_worked_parts': 'Piezas Trabajadas',
      'so_section_people': 'Personas',
      'so_section_notes': 'Observaciones',
      'so_info_vehicle': 'Vehículo',
      'so_info_plate': 'Matrícula',
      'so_info_chassis': 'Chasis',
      'so_info_date': 'Fecha',
      'so_info_created_at': 'Creado el',
      'so_info_service_type': 'Tipo de Servicio',
      'so_info_base_value': 'Valor Base',
      'so_info_admin_value': 'Valor Admin',
      'so_info_aw_count': 'Cantidad AW',
      'so_info_client': 'Cliente',
      'so_info_technician': 'Técnico',
      'so_delete_dialog_title': 'Eliminar Orden de Servicio',
      'so_delete_dialog_message': '¿Está seguro de que desea eliminar esta orden de servicio? Esta acción no se puede deshacer.',
      'so_deleted_success': 'Orden de servicio eliminada con éxito',
      'so_error_delete': 'Error al eliminar',
      'so_status_updated': 'Estado actualizado con éxito',
      'so_error_status_update': 'Error al actualizar estado',
      'so_error_load': 'Error al cargar datos',
      'so_try_again': 'Intentar Nuevamente',
      'so_not_found': 'Orden de servicio no encontrada',
      'so_max_images_edit': 'Máximo 15 imágenes permitidas',
    },
  };

  String translate(String key) {
    final languageCode = '${locale.languageCode}_${locale.countryCode}';
    return _localizedValues[languageCode]?[key] ?? key;
  }
  
  // Dashboard - Parameterized methods
  String dashboardLoadError(String section) {
    return translate('dashboard_load_error_base') + ' ' + section.toLowerCase();
  }
  
  String dashboardGreeting(String name) {
    final greetingBase = locale.languageCode == 'pt' ? 'Olá' :
                         locale.languageCode == 'de' ? 'Hallo' : 'Hola';
    return '$greetingBase, $name';
  }
  
  String dashboardTechnicianGreeting(String name) {
    final greetingBase = locale.languageCode == 'pt' ? 'Olá' :
                         locale.languageCode == 'de' ? 'Hallo' : 'Hola';
    final technicianLabel = locale.languageCode == 'pt' ? 'Técnico' :
                            locale.languageCode == 'de' ? 'Techniker' : 'Técnico';
    return '$greetingBase, $technicianLabel $name';
  }
  
  String dashboardTechnicianSummary(int orders, String value) {
    final ordersLabel = locale.languageCode == 'pt' ? 'ordens completadas' :
                        locale.languageCode == 'de' ? 'Aufträge abgeschlossen' : 'órdenes completadas';
    return '$orders $ordersLabel • $value';
  }
  
  String dashboardCompletionRate(String rate) {
    return '$rate%';
  }
  
  // Dashboard - Simple getters
  String get noData => translate('dashboard_no_data');
  String get noRevenueData => translate('dashboard_no_revenue_data');
  String get dashboardServiceDistribution => translate('dashboard_service_distribution');
  String get dashboardStatusDistribution => translate('dashboard_status_distribution');
  
  String get dashboardRoleAdmin => translate('dashboard_role_admin');
  String get dashboardRoleTechnician => translate('dashboard_role_technician');
  String get dashboardRoleManager => translate('dashboard_role_manager');
  
  String get dashboardAdminTotalOrders => translate('dashboard_admin_total_orders');
  String get dashboardAdminTotalRevenue => translate('dashboard_admin_total_revenue');
  String get dashboardAdminTotalClients => translate('dashboard_admin_total_clients');
  String get dashboardAdminAvgServiceTime => translate('dashboard_admin_avg_service_time');
  String get dashboardAdminTopTechnician => translate('dashboard_admin_top_technician');
  String get dashboardAdminTopService => translate('dashboard_admin_top_service');
  String get dashboardAdminRevenueChart => translate('dashboard_admin_revenue_chart');
  String get dashboardAdminRevenueChartSubtitle => translate('dashboard_admin_revenue_chart_subtitle');
  String get dashboardAdminRevenuePeriod7d => translate('dashboard_admin_revenue_period_7d');
  String get dashboardAdminRevenuePeriod15d => translate('dashboard_admin_revenue_period_15d');
  String get dashboardAdminRevenuePeriod30d => translate('dashboard_admin_revenue_period_30d');
  
  String get dashboardTechnicianMyStats => translate('dashboard_technician_my_stats');
  String get dashboardTechnicianOrdersCompleted => translate('dashboard_technician_orders_completed');
  String get dashboardTechnicianTotalEarned => translate('dashboard_technician_total_earned');
  String get dashboardTechnicianPendingPayment => translate('dashboard_technician_pending_payment');
  String get dashboardTechnicianTodaySchedules => translate('dashboard_technician_today_schedules');
  String get dashboardTechnicianWeeklySchedule => translate('dashboard_technician_weekly_schedule');
  String get dashboardTechnicianNoSchedules => translate('dashboard_technician_no_schedules');
  String get dashboardTechnicianClientFallback => translate('dashboard_technician_client_fallback');
  String get dashboardTechnicianLocationFallback => translate('dashboard_technician_location_fallback');
  String get dashboardTechnicianServiceFallback => translate('dashboard_technician_service_fallback');
  String get dashboardTechnicianClientUndefined => translate('dashboard_technician_client_undefined');
  
  String get dashboardManagerOverview => translate('dashboard_manager_overview');
  String get dashboardManagerTotalTechnicians => translate('dashboard_manager_total_technicians');
  
  String get periodToday => translate('dashboard_period_today');
  String get periodThisWeek => translate('dashboard_period_this_week');
  String get periodThisMonth => translate('dashboard_period_this_month');
  String get periodThisYear => translate('dashboard_period_this_year');
  
  String get periodMorning => translate('period_morning');
  String get periodAfternoon => translate('period_afternoon');
  String get periodFullDay => translate('period_full_day');
  
  String get weekdaySunShort => translate('dashboard_weekday_sun_short');
  String get weekdayMonShort => translate('dashboard_weekday_mon_short');
  String get weekdayTueShort => translate('dashboard_weekday_tue_short');
  String get weekdayWedShort => translate('dashboard_weekday_wed_short');
  String get weekdayThuShort => translate('dashboard_weekday_thu_short');
  String get weekdayFriShort => translate('dashboard_weekday_fri_short');
  String get weekdaySatShort => translate('dashboard_weekday_sat_short');
  
  String get statusInProgress => translate('status_in_progress');
  String get statusCompleted => translate('status_completed');
  String get statusApproved => translate('status_approved');
  String get statusInvoiced => translate('status_invoiced');
  String get statusPaid => translate('status_paid');
  String get dashboardStatusPendingApproval => translate('dashboard_status_pending_approval');
  
  String get serviceTypeAmassado => translate('service_type_amassado');
  String get serviceTypeGranizo => translate('service_type_granizo');
  String get serviceTypeOutros => translate('service_type_outros');
  
  // Login & Splash - Simple getters
  String get appName => translate('app_name');
  String get appNameUppercase => translate('app_name_uppercase');
  String get appTagline => translate('app_tagline');
  String get loginUsername => translate('login_username');
  String get loginPassword => translate('login_password');
  String get loginUsernameFieldSemantic => translate('login_username_field_semantic');
  String get loginPasswordFieldSemantic => translate('login_password_field_semantic');
  String get loginButtonSemantic => translate('login_button_semantic');
  String get loginUsernameRequired => translate('login_username_required');
  String get loginPasswordRequired => translate('login_password_required');
  String get loginSubmitButton => translate('login_submit_button');
  String get loadingMessage => translate('loading_message');
  
  // Login & Splash - Parameterized methods
  String loginErrorWithMessage(String message) {
    return translate('login_error_with_message').replaceAll('{message}', message);
  }
  
  // Settings - Language Selection
  String get settingsLanguage => translate('settings_language');
  String get settingsLanguageAuto => translate('settings_language_auto');
  String get settingsLanguagePt => translate('settings_language_pt');
  String get settingsLanguageDe => translate('settings_language_de');
  String get settingsLanguageEs => translate('settings_language_es');
  
  // Home - Navigation (Bottom Bar)
  String get navHome => translate('nav_home');
  String get navProduction => translate('nav_production');
  String get navFinancial => translate('nav_financial');
  String get navReports => translate('nav_reports');
  String get navSettings => translate('nav_settings');
  
  // Home - Production Sub-Tabs
  String get navProductionClients => translate('nav_production_clients');
  String get navProductionServices => translate('nav_production_services');
  String get navProductionBudgets => translate('nav_production_budgets');
  String get navProductionScheduling => translate('nav_production_scheduling');
  
  // Home - Logout Dialog
  String get logoutDialogTitle => translate('logout_dialog_title');
  String get logoutDialogMessage => translate('logout_dialog_message');
  String get logoutDialogCancel => translate('logout_dialog_cancel');
  String get logoutDialogConfirm => translate('logout_dialog_confirm');
  
  // Generic - Common Actions
  String get cancel => translate('cancel');
  String get save => translate('save');
  String get edit => translate('edit');
  String get delete => translate('delete');
  String get error => translate('error');
  
  // Clients - Dialogs
  String get clientsNewClient => translate('clients_new_client');
  String get clientsEditClient => translate('clients_edit_client');
  String get clientsDeleteClient => translate('clients_delete_client');
  
  // Clients - Form
  String get clientsName => translate('clients_name');
  String get clientsLocation => translate('clients_location');
  String get clientsPleaseEnterName => translate('clients_please_enter_name');
  String get clientsPleaseEnterLocation => translate('clients_please_enter_location');
  
  // Clients - Success Messages
  String get clientsCreatedSuccess => translate('clients_created_success');
  String get clientsUpdatedSuccess => translate('clients_updated_success');
  String get clientsDeletedSuccess => translate('clients_deleted_success');
  
  // Clients - Confirmation
  String get clientsConfirmDelete => translate('clients_confirm_delete');
  
  // Clients - Search
  String get clientsSearchPlaceholder => translate('clients_search_placeholder');
  
  // Clients - Empty States
  String get clientsNoClientsFound => translate('clients_no_clients_found');
  String get clientsNoClientsRegistered => translate('clients_no_clients_registered');
  String get clientsAddFirstClient => translate('clients_add_first_client');
  
  // Clients - Labels
  String get clientsClientSince => translate('clients_client_since');
  
  // Service Orders - Status
  String get soStatusInProgress => translate('so_status_in_progress');
  String get soStatusCompleted => translate('so_status_completed');
  String get soStatusPendingApproval => translate('so_status_pending_approval');
  String get soStatusApproved => translate('so_status_approved');
  String get soStatusInvoiced => translate('so_status_invoiced');
  String get soStatusPaid => translate('so_status_paid');
  String get soStatusAll => translate('so_status_all');
  
  // Service Orders - Service Types
  String get soTypeAmassado => translate('so_type_amassado');
  String get soTypeGranizo => translate('so_type_granizo');
  String get soTypeOutros => translate('so_type_outros');
  
  // Service Orders - Vehicle Parts
  String get soPartLeftMudguard => translate('so_part_left_mudguard');
  String get soPartHood => translate('so_part_hood');
  String get soPartRightMudguard => translate('so_part_right_mudguard');
  String get soPartLeftColumn => translate('so_part_left_column');
  String get soPartRoof => translate('so_part_roof');
  String get soPartRightColumn => translate('so_part_right_column');
  String get soPartLeftFrontDoor => translate('so_part_left_front_door');
  String get soPartRightFrontDoor => translate('so_part_right_front_door');
  String get soPartLeftRearDoor => translate('so_part_left_rear_door');
  String get soPartUpperTrunk => translate('so_part_upper_trunk');
  String get soPartRightRearDoor => translate('so_part_right_rear_door');
  String get soPartLeftSide => translate('so_part_left_side');
  String get soPartLowerTrunk => translate('so_part_lower_trunk');
  String get soPartRightSide => translate('so_part_right_side');
  
  // Service Orders - List Screen
  String get soNoOrdersFilters => translate('so_no_orders_filters');
  String get soNoOrders => translate('so_no_orders');
  String get soClientNotFound => translate('so_client_not_found');
  String get soBaseValue => translate('so_base_value');
  
  // Service Orders - Filters
  String get soSearchPlaceholder => translate('so_search_placeholder');
  String get soFilters => translate('so_filters');
  String get soClearFilters => translate('so_clear_filters');
  String get soAdvancedFilters => translate('so_advanced_filters');
  String get soFilterStatus => translate('so_filter_status');
  String get soFilterClient => translate('so_filter_client');
  String get soFilterTechnician => translate('so_filter_technician');
  String get soFilterServiceType => translate('so_filter_service_type');
  String get soFilterDateFrom => translate('so_filter_date_from');
  String get soFilterDateTo => translate('so_filter_date_to');
  String get soFilterValueMin => translate('so_filter_value_min');
  String get soFilterValueMax => translate('so_filter_value_max');
  String get soSorting => translate('so_sorting');
  String get soSortDate => translate('so_sort_date');
  String get soSortClient => translate('so_sort_client');
  String get soSortTechnician => translate('so_sort_technician');
  String get soSortStatus => translate('so_sort_status');
  String get soSortValue => translate('so_sort_value');
  String get soSortVehicle => translate('so_sort_vehicle');
  
  // Service Orders - Add Screen
  String get soNewOrder => translate('so_new_order');
  String get soClientLabel => translate('so_client_label');
  String get soVehicleLabel => translate('so_vehicle_label');
  String get soVehicleHint => translate('so_vehicle_hint');
  String get soPlateLabel => translate('so_plate_label');
  String get soPlateHint => translate('so_plate_hint');
  String get soChassisLabel => translate('so_chassis_label');
  String get soChassisHint => translate('so_chassis_hint');
  String get soDateLabel => translate('so_date_label');
  String get soServiceTypeLabel => translate('so_service_type_label');
  String get soWorkedPartsLabel => translate('so_worked_parts_label');
  String get soPartsSelect => translate('so_parts_select');
  String get soPartsSelected => translate('so_parts_selected');
  String get soPartsDialogTitle => translate('so_parts_dialog_title');
  String get soPartsConfirm => translate('so_parts_confirm');
  String get soAwCountLabel => translate('so_aw_count_label');
  String get soAwCountHint => translate('so_aw_count_hint');
  String get soAwHelperText => translate('so_aw_helper_text');
  String get soTechnicianLabel => translate('so_technician_label');
  String get soCurrentUserSuffix => translate('so_current_user_suffix');
  String get soServiceValueLabel => translate('so_service_value_label');
  String get soServiceValueHint => translate('so_service_value_hint');
  String get soAdminValueLabel => translate('so_admin_value_label');
  String get soNotesLabel => translate('so_notes_label');
  String get soNotesHint => translate('so_notes_hint');
  String get soImagesLabel => translate('so_images_label');
  String get soTakePhoto => translate('so_take_photo');
  String get soGallery => translate('so_gallery');
  String get soNoImages => translate('so_no_images');
  String get soCreateButton => translate('so_create_button');
  String get soCreatingButton => translate('so_creating_button');
  
  // Service Orders - Validation
  String get soSelectClient => translate('so_select_client');
  String get soFillRequired => translate('so_fill_required');
  String get soFillPlateOrChassis => translate('so_fill_plate_or_chassis');
  String get soSelectParts => translate('so_select_parts');
  String get soAddImage => translate('so_add_image');
  String get soInvalidServiceValue => translate('so_invalid_service_value');
  String get soInvalidAdminValue => translate('so_invalid_admin_value');
  String get soMaxImages => translate('so_max_images');
  String get soErrorSelectImages => translate('so_error_select_images');
  String get soErrorCapturePhoto => translate('so_error_capture_photo');
  String get soErrorCreate => translate('so_error_create');
  String get soErrorLoadData => translate('so_error_load_data');
  String get soCreateFailed => translate('so_create_failed');
  String get soSelectTechnician => translate('so_select_technician');
  String get soCreatedSuccess => translate('so_created_success');
  
  // Service Orders - Add Screen (New Keys)
  String get soAddTitle => translate('so_add_title');
  String get soAddClientLabel => translate('so_add_client_label');
  String get soAddClientDefault => translate('so_add_client_default');
  String get soAddVehicleLabel => translate('so_add_vehicle_label');
  String get soAddVehicleHint => translate('so_add_vehicle_hint');
  String get soAddPlateLabel => translate('so_add_plate_label');
  String get soAddPlateHint => translate('so_add_plate_hint');
  String get soAddChassisLabel => translate('so_add_chassis_label');
  String get soAddChassisHint => translate('so_add_chassis_hint');
  String get soAddDateLabel => translate('so_add_date_label');
  String get soAddServiceTypeLabel => translate('so_add_service_type_label');
  String get soAddPartsLabel => translate('so_add_parts_label');
  String get soAddPartsPlaceholder => translate('so_add_parts_placeholder');
  String get soAddAwLabel => translate('so_add_aw_label');
  String get soAddAwHint => translate('so_add_aw_hint');
  String get soAddAwHelper => translate('so_add_aw_helper');
  String get soAddTechnicianLabel => translate('so_add_technician_label');
  String get soAddTechnicianYou => translate('so_add_technician_you');
  String get soAddTechnicianRequired => translate('so_add_technician_required');
  String get soAddValueLabel => translate('so_add_value_label');
  String get soAddValueHint => translate('so_add_value_hint');
  String get soAddAdminValueLabel => translate('so_add_admin_value_label');
  String get soAddNotesLabel => translate('so_add_notes_label');
  String get soAddNotesHint => translate('so_add_notes_hint');
  String get soAddPhotoTooltip => translate('so_add_photo_tooltip');
  String get soAddGalleryTooltip => translate('so_add_gallery_tooltip');
  String get soAddImagesEmpty => translate('so_add_images_empty');
  String get soAddButtonCreate => translate('so_add_button_create');
  String get soAddButtonCreating => translate('so_add_button_creating');
  String get soAddErrorSelectClient => translate('so_add_error_select_client');
  String get soAddErrorRequiredFields => translate('so_add_error_required_fields');
  String get soAddErrorPlateOrChassis => translate('so_add_error_plate_or_chassis');
  String get soAddErrorSelectParts => translate('so_add_error_select_parts');
  String get soAddErrorAddImage => translate('so_add_error_add_image');
  String get soAddErrorInvalidValue => translate('so_add_error_invalid_value');
  String get soAddErrorInvalidAdminValue => translate('so_add_error_invalid_admin_value');
  String get soAddErrorImagesMax => translate('so_add_error_images_max');
  String get soAddErrorCreateFailed => translate('so_add_error_create_failed');
  String get soAddSuccessCreated => translate('so_add_success_created');
  
  // Service Orders - Add Screen Parameterized Methods
  String soAddPartsSelected(int count) {
    return translate('so_add_parts_selected').replaceAll('{count}', count.toString());
  }
  
  String soAddImagesTitle(int current) {
    return translate('so_add_images_title').replaceAll('{current}', current.toString());
  }
  
  String soAddErrorLoadData(String error) {
    return translate('so_add_error_load_data').replaceAll('{error}', error);
  }
  
  String soAddErrorSelectImages(String error) {
    return translate('so_add_error_select_images').replaceAll('{error}', error);
  }
  
  String soAddErrorCapturePhoto(String error) {
    return translate('so_add_error_capture_photo').replaceAll('{error}', error);
  }
  
  String soAddErrorCreateOs(String error) {
    return translate('so_add_error_create_os').replaceAll('{error}', error);
  }
  
  // Service Orders - Details Screen
  String get soOrderNumber => translate('so_order_number');
  String get soEdit => translate('so_edit');
  String get soDelete => translate('so_delete');
  String get soCurrentStatus => translate('so_current_status');
  String get soChangeStatus => translate('so_change_status');
  String get soChangeStatusDialog => translate('so_change_status_dialog');
  String get soSectionImages => translate('so_section_images');
  String get soSectionVehicleInfo => translate('so_section_vehicle_info');
  String get soSectionServiceInfo => translate('so_section_service_info');
  String get soSectionWorkedParts => translate('so_section_worked_parts');
  String get soSectionPeople => translate('so_section_people');
  String get soSectionNotes => translate('so_section_notes');
  String get soInfoVehicle => translate('so_info_vehicle');
  String get soInfoPlate => translate('so_info_plate');
  String get soInfoChassis => translate('so_info_chassis');
  String get soInfoDate => translate('so_info_date');
  String get soInfoCreatedAt => translate('so_info_created_at');
  String get soInfoServiceType => translate('so_info_service_type');
  String get soInfoBaseValue => translate('so_info_base_value');
  String get soInfoAdminValue => translate('so_info_admin_value');
  String get soInfoAwCount => translate('so_info_aw_count');
  String get soInfoClient => translate('so_info_client');
  String get soInfoTechnician => translate('so_info_technician');
  String get soDeleteDialogTitle => translate('so_delete_dialog_title');
  String get soDeleteDialogMessage => translate('so_delete_dialog_message');
  String get soDeletedSuccess => translate('so_deleted_success');
  String get soErrorDelete => translate('so_error_delete');
  String get soStatusUpdated => translate('so_status_updated');
  String get soErrorStatusUpdate => translate('so_error_status_update');
  String get soErrorLoad => translate('so_error_load');
  String get soTryAgain => translate('so_try_again');
  String get soNotFound => translate('so_not_found');
  String get soMaxImagesEdit => translate('so_max_images_edit');
  
  // Service Orders - Details Screen (New Keys)
  String get soDetailsEditTooltip => translate('so_details_edit_tooltip');
  String get soDetailsDeleteTooltip => translate('so_details_delete_tooltip');
  String get soDetailsCurrentStatus => translate('so_details_current_status');
  String get soDetailsChangeButton => translate('so_details_change_button');
  String get soDetailsChangeDialog => translate('so_details_change_dialog');
  String get soDetailsSectionVehicle => translate('so_details_section_vehicle');
  String get soDetailsSectionService => translate('so_details_section_service');
  String get soDetailsSectionParts => translate('so_details_section_parts');
  String get soDetailsSectionPeople => translate('so_details_section_people');
  String get soDetailsSectionNotes => translate('so_details_section_notes');
  String get soDetailsVehicle => translate('so_details_vehicle');
  String get soDetailsPlate => translate('so_details_plate');
  String get soDetailsChassis => translate('so_details_chassis');
  String get soDetailsDate => translate('so_details_date');
  String get soDetailsCreatedAt => translate('so_details_created_at');
  String get soDetailsServiceType => translate('so_details_service_type');
  String get soDetailsBaseValue => translate('so_details_base_value');
  String get soDetailsAdminValue => translate('so_details_admin_value');
  String get soDetailsAwCount => translate('so_details_aw_count');
  String get soDetailsClient => translate('so_details_client');
  String get soDetailsTechnician => translate('so_details_technician');
  String get soDetailsDeleteTitle => translate('so_details_delete_title');
  String get soDetailsDeleteMessage => translate('so_details_delete_message');
  String get soDetailsDeletedSuccess => translate('so_details_deleted_success');
  String get soDetailsStatusUpdated => translate('so_details_status_updated');
  String get soDetailsTryAgain => translate('so_details_try_again');
  String get soDetailsNotFound => translate('so_details_not_found');
  String get soDetailsEditTitle => translate('so_details_edit_title');
  String get soDetailsAddImages => translate('so_details_add_images');
  String get soDetailsSaveChanges => translate('so_details_save_changes');
  String get soDetailsUpdatedSuccess => translate('so_details_updated_success');
  
  // Service Orders - Details Screen Parameterized Methods
  String soDetailsTitle(String number) {
    return translate('so_details_title').replaceAll('{number}', number);
  }
  
  String soDetailsSectionImages(int count) {
    return translate('so_details_section_images').replaceAll('{count}', count.toString());
  }
  
  String soDetailsErrorDelete(String error) {
    return translate('so_details_error_delete').replaceAll('{error}', error);
  }
  
  String soDetailsErrorStatus(String error) {
    return translate('so_details_error_status').replaceAll('{error}', error);
  }
  
  String soDetailsErrorLoad(String error) {
    return translate('so_details_error_load').replaceAll('{error}', error);
  }
  
  String soDetailsErrorUpdate(String error) {
    return translate('so_details_error_update').replaceAll('{error}', error);
  }
  
  // Service Orders - Parameterized methods
  String soImagesCount(int count) {
    return translate('so_images_count').replaceAll('{count}', count.toString());
  }
  
  String soPagination(int currentPage, int totalPages, int totalItems) {
    final label = locale.languageCode == 'pt' ? 'Página' :
                  locale.languageCode == 'de' ? 'Seite' : 'Página';
    final ofLabel = locale.languageCode == 'pt' ? 'de' :
                    locale.languageCode == 'de' ? 'von' : 'de';
    final itemsLabel = locale.languageCode == 'pt' ? 'itens' :
                       locale.languageCode == 'de' ? 'Einträge' : 'elementos';
    return '$label $currentPage $ofLabel $totalPages ($totalItems $itemsLabel)';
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
