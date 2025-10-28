import 'app_localizations.dart';

/// The translations for Portuguese (`pt`).
class AppLocalizationsPt extends AppLocalizations {
  AppLocalizationsPt([String locale = 'pt']) : super(locale);

  @override
  String get title => 'Euro Dent Experts';

  @override
  String get dashboard => 'Dashboard';

  @override
  String get clients => 'Clientes';

  @override
  String get serviceOrders => 'Ordens de Serviço';

  @override
  String get budgets => 'Orçamentos';

  @override
  String get invoices => 'Faturas';

  @override
  String get financial => 'Financeiro';

  @override
  String get scheduling => 'Agendamento';

  @override
  String get settings => 'Configurações';

  @override
  String get reports => 'Relatórios';

  @override
  String get searchPlaceholder => 'Buscar (placa, chassi, cliente, veículo)...';

  @override
  String get filters => 'Filtros';

  @override
  String get clearFilters => 'Limpar filtros';

  @override
  String get advancedFilters => 'Filtros Avançados';

  @override
  String get sorting => 'Ordenação';

  @override
  String get all => 'Todos';

  @override
  String get statusInProgress => 'Em Andamento';

  @override
  String get statusCompleted => 'Concluído';

  @override
  String get statusPendingApproval => 'Aguardando Aprovação';

  @override
  String get statusApproved => 'Aprovado';

  @override
  String get statusInvoiced => 'Faturado';

  @override
  String get statusPaid => 'Pago';

  @override
  String get serviceTypeAmassado => 'Amassado';

  @override
  String get serviceTypeGranizo => 'Granizo';

  @override
  String get serviceTypeOutros => 'Outros';

  @override
  String get edit => 'Editar';

  @override
  String get delete => 'Excluir';

  @override
  String get save => 'Salvar';

  @override
  String get cancel => 'Cancelar';

  @override
  String get saveChanges => 'Salvar Alterações';

  @override
  String get success => 'Sucesso';

  @override
  String get error => 'Erro';

  @override
  String get loading => 'Carregando...';

  @override
  String get tryAgain => 'Tentar Novamente';

  @override
  String get requiredField => 'Campo obrigatório';

  @override
  String get invalidValue => 'Valor inválido';

  @override
  String get confirmDelete => 'Confirmar Exclusão';

  @override
  String get deleteConfirmationMessage => 'Tem certeza que deseja excluir? Esta ação não pode ser desfeita.';

  @override
  String get vehicle => 'Veículo';

  @override
  String get plate => 'Placa';

  @override
  String get chassis => 'Chassis';

  @override
  String get date => 'Data';

  @override
  String get serviceType => 'Tipo de Serviço';

  @override
  String get baseValue => 'Valor Base';

  @override
  String get adminValue => 'Valor Admin';

  @override
  String get awCount => 'AW Count';

  @override
  String get client => 'Cliente';

  @override
  String get technician => 'Técnico';

  @override
  String get budgetTitle => 'Orçamento';

  @override
  String get budgetStatus => 'Status do Orçamento';

  @override
  String get budgetDate => 'Data do Orçamento';

  @override
  String get budgetTotal => 'Total';

  @override
  String get budgetApproved => 'Aprovado';

  @override
  String get budgetPending => 'Pendente';

  @override
  String get budgetRejected => 'Rejeitado';

  @override
  String get invoiceNumber => 'Número da Fatura';

  @override
  String get invoiceDate => 'Data da Fatura';

  @override
  String get invoiceTotal => 'Total da Fatura';

  @override
  String get invoicePaid => 'Paga';

  @override
  String get invoiceUnpaid => 'Não Paga';

  @override
  String get financialSummary => 'Resumo Financeiro';

  @override
  String get totalRevenue => 'Receita Total';

  @override
  String get totalExpenses => 'Despesas Totais';

  @override
  String get netProfit => 'Lucro Líquido';

  @override
  String get schedulingTitle => 'Sistema de Agendamento';

  @override
  String get schedulingSubtitle => 'Gerencie os agendamentos dos técnicos';

  @override
  String get schedulingNewSchedule => 'Novo Agendamento';

  @override
  String get schedulingNoSchedules => 'Nenhum agendamento';

  @override
  String get settingsTitle => 'Configurações';

  @override
  String get settingsProfile => 'Perfil';

  @override
  String get settingsLanguage => 'Idioma';

  @override
  String get settingsTheme => 'Tema';

  @override
  String get settingsNotifications => 'Notificações';

  @override
  String get reportsAnalytics => 'Análises';

  @override
  String get reportsDetailed => 'Relatórios Detalhados';

  @override
  String get reportsAudit => 'Trilha de Auditoria';

  @override
  String get reportsExport => 'Exportar';

  @override
  String get exportPdf => 'Exportar PDF';

  @override
  String get exportExcel => 'Exportar Excel';

  @override
  String get exportSuccess => 'Exportação concluída com sucesso';

  @override
  String get exportError => 'Erro ao exportar';

  @override
  String get logout => 'Sair';

  @override
  String get login => 'Entrar';

  @override
  String get username => 'Nome de usuário';

  @override
  String get password => 'Senha';

  @override
  String get forgotPassword => 'Esqueceu a senha?';

  @override
  String get welcomeBack => 'Bem-vindo de volta';

  @override
  String get loginToContinue => 'Entre para continuar';

  @override
  String get profileInfo => 'Informações do Perfil';

  @override
  String get name => 'Nome';

  @override
  String get email => 'E-mail';

  @override
  String get phone => 'Telefone';

  @override
  String get role => 'Função';

  @override
  String get roleAdministrator => 'Administrador';

  @override
  String get roleTechnician => 'Técnico';

  @override
  String get roleManager => 'Gerente';
}

/// The translations for Portuguese, as used in Brazil (`pt_BR`).
class AppLocalizationsPtBr extends AppLocalizationsPt {
  AppLocalizationsPtBr(): super('pt_BR');

  @override
  String get title => 'Euro Dent Experts';

  @override
  String get dashboard => 'Dashboard';

  @override
  String get clients => 'Clientes';

  @override
  String get serviceOrders => 'Ordens de Serviço';

  @override
  String get budgets => 'Orçamentos';

  @override
  String get invoices => 'Faturas';

  @override
  String get financial => 'Financeiro';

  @override
  String get scheduling => 'Agendamento';

  @override
  String get settings => 'Configurações';

  @override
  String get reports => 'Relatórios';

  @override
  String get searchPlaceholder => 'Buscar (placa, chassi, cliente, veículo)...';

  @override
  String get filters => 'Filtros';

  @override
  String get clearFilters => 'Limpar filtros';

  @override
  String get advancedFilters => 'Filtros Avançados';

  @override
  String get sorting => 'Ordenação';

  @override
  String get all => 'Todos';

  @override
  String get statusInProgress => 'Em Andamento';

  @override
  String get statusCompleted => 'Concluído';

  @override
  String get statusPendingApproval => 'Aguardando Aprovação';

  @override
  String get statusApproved => 'Aprovado';

  @override
  String get statusInvoiced => 'Faturado';

  @override
  String get statusPaid => 'Pago';

  @override
  String get serviceTypeAmassado => 'Amassado';

  @override
  String get serviceTypeGranizo => 'Granizo';

  @override
  String get serviceTypeOutros => 'Outros';

  @override
  String get edit => 'Editar';

  @override
  String get delete => 'Excluir';

  @override
  String get save => 'Salvar';

  @override
  String get cancel => 'Cancelar';

  @override
  String get saveChanges => 'Salvar Alterações';

  @override
  String get success => 'Sucesso';

  @override
  String get error => 'Erro';

  @override
  String get loading => 'Carregando...';

  @override
  String get tryAgain => 'Tentar Novamente';

  @override
  String get requiredField => 'Campo obrigatório';

  @override
  String get invalidValue => 'Valor inválido';

  @override
  String get confirmDelete => 'Confirmar Exclusão';

  @override
  String get deleteConfirmationMessage => 'Tem certeza que deseja excluir? Esta ação não pode ser desfeita.';

  @override
  String get vehicle => 'Veículo';

  @override
  String get plate => 'Placa';

  @override
  String get chassis => 'Chassis';

  @override
  String get date => 'Data';

  @override
  String get serviceType => 'Tipo de Serviço';

  @override
  String get baseValue => 'Valor Base';

  @override
  String get adminValue => 'Valor Admin';

  @override
  String get awCount => 'AW Count';

  @override
  String get client => 'Cliente';

  @override
  String get technician => 'Técnico';

  @override
  String get budgetTitle => 'Orçamento';

  @override
  String get budgetStatus => 'Status do Orçamento';

  @override
  String get budgetDate => 'Data do Orçamento';

  @override
  String get budgetTotal => 'Total';

  @override
  String get budgetApproved => 'Aprovado';

  @override
  String get budgetPending => 'Pendente';

  @override
  String get budgetRejected => 'Rejeitado';

  @override
  String get invoiceNumber => 'Número da Fatura';

  @override
  String get invoiceDate => 'Data da Fatura';

  @override
  String get invoiceTotal => 'Total da Fatura';

  @override
  String get invoicePaid => 'Paga';

  @override
  String get invoiceUnpaid => 'Não Paga';

  @override
  String get financialSummary => 'Resumo Financeiro';

  @override
  String get totalRevenue => 'Receita Total';

  @override
  String get totalExpenses => 'Despesas Totais';

  @override
  String get netProfit => 'Lucro Líquido';

  @override
  String get schedulingTitle => 'Sistema de Agendamento';

  @override
  String get schedulingSubtitle => 'Gerencie os agendamentos dos técnicos';

  @override
  String get schedulingNewSchedule => 'Novo Agendamento';

  @override
  String get schedulingNoSchedules => 'Nenhum agendamento';

  @override
  String get settingsTitle => 'Configurações';

  @override
  String get settingsProfile => 'Perfil';

  @override
  String get settingsLanguage => 'Idioma';

  @override
  String get settingsTheme => 'Tema';

  @override
  String get settingsNotifications => 'Notificações';

  @override
  String get reportsAnalytics => 'Análises';

  @override
  String get reportsDetailed => 'Relatórios Detalhados';

  @override
  String get reportsAudit => 'Trilha de Auditoria';

  @override
  String get reportsExport => 'Exportar';

  @override
  String get exportPdf => 'Exportar PDF';

  @override
  String get exportExcel => 'Exportar Excel';

  @override
  String get exportSuccess => 'Exportação concluída com sucesso';

  @override
  String get exportError => 'Erro ao exportar';

  @override
  String get logout => 'Sair';

  @override
  String get login => 'Entrar';

  @override
  String get username => 'Nome de usuário';

  @override
  String get password => 'Senha';

  @override
  String get forgotPassword => 'Esqueceu a senha?';

  @override
  String get welcomeBack => 'Bem-vindo de volta';

  @override
  String get loginToContinue => 'Entre para continuar';

  @override
  String get profileInfo => 'Informações do Perfil';

  @override
  String get name => 'Nome';

  @override
  String get email => 'E-mail';

  @override
  String get phone => 'Telefone';

  @override
  String get role => 'Função';

  @override
  String get roleAdministrator => 'Administrador';

  @override
  String get roleTechnician => 'Técnico';

  @override
  String get roleManager => 'Gerente';
}
