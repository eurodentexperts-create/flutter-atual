import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_de.dart';
import 'app_localizations_es.dart';
import 'app_localizations_pt.dart';

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale) : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate = _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates = <LocalizationsDelegate<dynamic>>[
    delegate,
    GlobalMaterialLocalizations.delegate,
    GlobalCupertinoLocalizations.delegate,
    GlobalWidgetsLocalizations.delegate,
  ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('de'),
    Locale('de', 'DE'),
    Locale('es'),
    Locale('es', 'ES'),
    Locale('pt'),
    Locale('pt', 'BR')
  ];

  /// Application title
  ///
  /// In pt_BR, this message translates to:
  /// **'Euro Dent Experts'**
  String get title;

  /// No description provided for @dashboard.
  ///
  /// In pt_BR, this message translates to:
  /// **'Dashboard'**
  String get dashboard;

  /// No description provided for @clients.
  ///
  /// In pt_BR, this message translates to:
  /// **'Clientes'**
  String get clients;

  /// No description provided for @serviceOrders.
  ///
  /// In pt_BR, this message translates to:
  /// **'Ordens de Serviço'**
  String get serviceOrders;

  /// No description provided for @budgets.
  ///
  /// In pt_BR, this message translates to:
  /// **'Orçamentos'**
  String get budgets;

  /// No description provided for @invoices.
  ///
  /// In pt_BR, this message translates to:
  /// **'Faturas'**
  String get invoices;

  /// No description provided for @financial.
  ///
  /// In pt_BR, this message translates to:
  /// **'Financeiro'**
  String get financial;

  /// No description provided for @scheduling.
  ///
  /// In pt_BR, this message translates to:
  /// **'Agendamento'**
  String get scheduling;

  /// No description provided for @settings.
  ///
  /// In pt_BR, this message translates to:
  /// **'Configurações'**
  String get settings;

  /// No description provided for @reports.
  ///
  /// In pt_BR, this message translates to:
  /// **'Relatórios'**
  String get reports;

  /// No description provided for @searchPlaceholder.
  ///
  /// In pt_BR, this message translates to:
  /// **'Buscar (placa, chassi, cliente, veículo)...'**
  String get searchPlaceholder;

  /// No description provided for @filters.
  ///
  /// In pt_BR, this message translates to:
  /// **'Filtros'**
  String get filters;

  /// No description provided for @clearFilters.
  ///
  /// In pt_BR, this message translates to:
  /// **'Limpar filtros'**
  String get clearFilters;

  /// No description provided for @advancedFilters.
  ///
  /// In pt_BR, this message translates to:
  /// **'Filtros Avançados'**
  String get advancedFilters;

  /// No description provided for @sorting.
  ///
  /// In pt_BR, this message translates to:
  /// **'Ordenação'**
  String get sorting;

  /// No description provided for @all.
  ///
  /// In pt_BR, this message translates to:
  /// **'Todos'**
  String get all;

  /// No description provided for @statusInProgress.
  ///
  /// In pt_BR, this message translates to:
  /// **'Em Andamento'**
  String get statusInProgress;

  /// No description provided for @statusCompleted.
  ///
  /// In pt_BR, this message translates to:
  /// **'Concluído'**
  String get statusCompleted;

  /// No description provided for @statusPendingApproval.
  ///
  /// In pt_BR, this message translates to:
  /// **'Aguardando Aprovação'**
  String get statusPendingApproval;

  /// No description provided for @statusApproved.
  ///
  /// In pt_BR, this message translates to:
  /// **'Aprovado'**
  String get statusApproved;

  /// No description provided for @statusInvoiced.
  ///
  /// In pt_BR, this message translates to:
  /// **'Faturado'**
  String get statusInvoiced;

  /// No description provided for @statusPaid.
  ///
  /// In pt_BR, this message translates to:
  /// **'Pago'**
  String get statusPaid;

  /// No description provided for @serviceTypeAmassado.
  ///
  /// In pt_BR, this message translates to:
  /// **'Amassado'**
  String get serviceTypeAmassado;

  /// No description provided for @serviceTypeGranizo.
  ///
  /// In pt_BR, this message translates to:
  /// **'Granizo'**
  String get serviceTypeGranizo;

  /// No description provided for @serviceTypeOutros.
  ///
  /// In pt_BR, this message translates to:
  /// **'Outros'**
  String get serviceTypeOutros;

  /// No description provided for @edit.
  ///
  /// In pt_BR, this message translates to:
  /// **'Editar'**
  String get edit;

  /// No description provided for @delete.
  ///
  /// In pt_BR, this message translates to:
  /// **'Excluir'**
  String get delete;

  /// No description provided for @save.
  ///
  /// In pt_BR, this message translates to:
  /// **'Salvar'**
  String get save;

  /// No description provided for @cancel.
  ///
  /// In pt_BR, this message translates to:
  /// **'Cancelar'**
  String get cancel;

  /// No description provided for @saveChanges.
  ///
  /// In pt_BR, this message translates to:
  /// **'Salvar Alterações'**
  String get saveChanges;

  /// No description provided for @success.
  ///
  /// In pt_BR, this message translates to:
  /// **'Sucesso'**
  String get success;

  /// No description provided for @error.
  ///
  /// In pt_BR, this message translates to:
  /// **'Erro'**
  String get error;

  /// No description provided for @loading.
  ///
  /// In pt_BR, this message translates to:
  /// **'Carregando...'**
  String get loading;

  /// No description provided for @tryAgain.
  ///
  /// In pt_BR, this message translates to:
  /// **'Tentar Novamente'**
  String get tryAgain;

  /// No description provided for @requiredField.
  ///
  /// In pt_BR, this message translates to:
  /// **'Campo obrigatório'**
  String get requiredField;

  /// No description provided for @invalidValue.
  ///
  /// In pt_BR, this message translates to:
  /// **'Valor inválido'**
  String get invalidValue;

  /// No description provided for @confirmDelete.
  ///
  /// In pt_BR, this message translates to:
  /// **'Confirmar Exclusão'**
  String get confirmDelete;

  /// No description provided for @deleteConfirmationMessage.
  ///
  /// In pt_BR, this message translates to:
  /// **'Tem certeza que deseja excluir? Esta ação não pode ser desfeita.'**
  String get deleteConfirmationMessage;

  /// No description provided for @vehicle.
  ///
  /// In pt_BR, this message translates to:
  /// **'Veículo'**
  String get vehicle;

  /// No description provided for @plate.
  ///
  /// In pt_BR, this message translates to:
  /// **'Placa'**
  String get plate;

  /// No description provided for @chassis.
  ///
  /// In pt_BR, this message translates to:
  /// **'Chassis'**
  String get chassis;

  /// No description provided for @date.
  ///
  /// In pt_BR, this message translates to:
  /// **'Data'**
  String get date;

  /// No description provided for @serviceType.
  ///
  /// In pt_BR, this message translates to:
  /// **'Tipo de Serviço'**
  String get serviceType;

  /// No description provided for @baseValue.
  ///
  /// In pt_BR, this message translates to:
  /// **'Valor Base'**
  String get baseValue;

  /// No description provided for @adminValue.
  ///
  /// In pt_BR, this message translates to:
  /// **'Valor Admin'**
  String get adminValue;

  /// No description provided for @awCount.
  ///
  /// In pt_BR, this message translates to:
  /// **'AW Count'**
  String get awCount;

  /// No description provided for @client.
  ///
  /// In pt_BR, this message translates to:
  /// **'Cliente'**
  String get client;

  /// No description provided for @technician.
  ///
  /// In pt_BR, this message translates to:
  /// **'Técnico'**
  String get technician;

  /// No description provided for @budgetTitle.
  ///
  /// In pt_BR, this message translates to:
  /// **'Orçamento'**
  String get budgetTitle;

  /// No description provided for @budgetStatus.
  ///
  /// In pt_BR, this message translates to:
  /// **'Status do Orçamento'**
  String get budgetStatus;

  /// No description provided for @budgetDate.
  ///
  /// In pt_BR, this message translates to:
  /// **'Data do Orçamento'**
  String get budgetDate;

  /// No description provided for @budgetTotal.
  ///
  /// In pt_BR, this message translates to:
  /// **'Total'**
  String get budgetTotal;

  /// No description provided for @budgetApproved.
  ///
  /// In pt_BR, this message translates to:
  /// **'Aprovado'**
  String get budgetApproved;

  /// No description provided for @budgetPending.
  ///
  /// In pt_BR, this message translates to:
  /// **'Pendente'**
  String get budgetPending;

  /// No description provided for @budgetRejected.
  ///
  /// In pt_BR, this message translates to:
  /// **'Rejeitado'**
  String get budgetRejected;

  /// No description provided for @invoiceNumber.
  ///
  /// In pt_BR, this message translates to:
  /// **'Número da Fatura'**
  String get invoiceNumber;

  /// No description provided for @invoiceDate.
  ///
  /// In pt_BR, this message translates to:
  /// **'Data da Fatura'**
  String get invoiceDate;

  /// No description provided for @invoiceTotal.
  ///
  /// In pt_BR, this message translates to:
  /// **'Total da Fatura'**
  String get invoiceTotal;

  /// No description provided for @invoicePaid.
  ///
  /// In pt_BR, this message translates to:
  /// **'Paga'**
  String get invoicePaid;

  /// No description provided for @invoiceUnpaid.
  ///
  /// In pt_BR, this message translates to:
  /// **'Não Paga'**
  String get invoiceUnpaid;

  /// No description provided for @financialSummary.
  ///
  /// In pt_BR, this message translates to:
  /// **'Resumo Financeiro'**
  String get financialSummary;

  /// No description provided for @totalRevenue.
  ///
  /// In pt_BR, this message translates to:
  /// **'Receita Total'**
  String get totalRevenue;

  /// No description provided for @totalExpenses.
  ///
  /// In pt_BR, this message translates to:
  /// **'Despesas Totais'**
  String get totalExpenses;

  /// No description provided for @netProfit.
  ///
  /// In pt_BR, this message translates to:
  /// **'Lucro Líquido'**
  String get netProfit;

  /// No description provided for @schedulingTitle.
  ///
  /// In pt_BR, this message translates to:
  /// **'Sistema de Agendamento'**
  String get schedulingTitle;

  /// No description provided for @schedulingSubtitle.
  ///
  /// In pt_BR, this message translates to:
  /// **'Gerencie os agendamentos dos técnicos'**
  String get schedulingSubtitle;

  /// No description provided for @schedulingNewSchedule.
  ///
  /// In pt_BR, this message translates to:
  /// **'Novo Agendamento'**
  String get schedulingNewSchedule;

  /// No description provided for @schedulingNoSchedules.
  ///
  /// In pt_BR, this message translates to:
  /// **'Nenhum agendamento'**
  String get schedulingNoSchedules;

  /// No description provided for @settingsTitle.
  ///
  /// In pt_BR, this message translates to:
  /// **'Configurações'**
  String get settingsTitle;

  /// No description provided for @settingsProfile.
  ///
  /// In pt_BR, this message translates to:
  /// **'Perfil'**
  String get settingsProfile;

  /// No description provided for @settingsLanguage.
  ///
  /// In pt_BR, this message translates to:
  /// **'Idioma'**
  String get settingsLanguage;

  /// No description provided for @settingsTheme.
  ///
  /// In pt_BR, this message translates to:
  /// **'Tema'**
  String get settingsTheme;

  /// No description provided for @settingsNotifications.
  ///
  /// In pt_BR, this message translates to:
  /// **'Notificações'**
  String get settingsNotifications;

  /// No description provided for @reportsAnalytics.
  ///
  /// In pt_BR, this message translates to:
  /// **'Análises'**
  String get reportsAnalytics;

  /// No description provided for @reportsDetailed.
  ///
  /// In pt_BR, this message translates to:
  /// **'Relatórios Detalhados'**
  String get reportsDetailed;

  /// No description provided for @reportsAudit.
  ///
  /// In pt_BR, this message translates to:
  /// **'Trilha de Auditoria'**
  String get reportsAudit;

  /// No description provided for @reportsExport.
  ///
  /// In pt_BR, this message translates to:
  /// **'Exportar'**
  String get reportsExport;

  /// No description provided for @exportPdf.
  ///
  /// In pt_BR, this message translates to:
  /// **'Exportar PDF'**
  String get exportPdf;

  /// No description provided for @exportExcel.
  ///
  /// In pt_BR, this message translates to:
  /// **'Exportar Excel'**
  String get exportExcel;

  /// No description provided for @exportSuccess.
  ///
  /// In pt_BR, this message translates to:
  /// **'Exportação concluída com sucesso'**
  String get exportSuccess;

  /// No description provided for @exportError.
  ///
  /// In pt_BR, this message translates to:
  /// **'Erro ao exportar'**
  String get exportError;

  /// No description provided for @logout.
  ///
  /// In pt_BR, this message translates to:
  /// **'Sair'**
  String get logout;

  /// No description provided for @login.
  ///
  /// In pt_BR, this message translates to:
  /// **'Entrar'**
  String get login;

  /// No description provided for @username.
  ///
  /// In pt_BR, this message translates to:
  /// **'Nome de usuário'**
  String get username;

  /// No description provided for @password.
  ///
  /// In pt_BR, this message translates to:
  /// **'Senha'**
  String get password;

  /// No description provided for @forgotPassword.
  ///
  /// In pt_BR, this message translates to:
  /// **'Esqueceu a senha?'**
  String get forgotPassword;

  /// No description provided for @welcomeBack.
  ///
  /// In pt_BR, this message translates to:
  /// **'Bem-vindo de volta'**
  String get welcomeBack;

  /// No description provided for @loginToContinue.
  ///
  /// In pt_BR, this message translates to:
  /// **'Entre para continuar'**
  String get loginToContinue;

  /// No description provided for @profileInfo.
  ///
  /// In pt_BR, this message translates to:
  /// **'Informações do Perfil'**
  String get profileInfo;

  /// No description provided for @name.
  ///
  /// In pt_BR, this message translates to:
  /// **'Nome'**
  String get name;

  /// No description provided for @email.
  ///
  /// In pt_BR, this message translates to:
  /// **'E-mail'**
  String get email;

  /// No description provided for @phone.
  ///
  /// In pt_BR, this message translates to:
  /// **'Telefone'**
  String get phone;

  /// No description provided for @role.
  ///
  /// In pt_BR, this message translates to:
  /// **'Função'**
  String get role;

  /// No description provided for @roleAdministrator.
  ///
  /// In pt_BR, this message translates to:
  /// **'Administrador'**
  String get roleAdministrator;

  /// No description provided for @roleTechnician.
  ///
  /// In pt_BR, this message translates to:
  /// **'Técnico'**
  String get roleTechnician;

  /// No description provided for @roleManager.
  ///
  /// In pt_BR, this message translates to:
  /// **'Gerente'**
  String get roleManager;

  /// No description provided for @showValues.
  ///
  /// In pt_BR, this message translates to:
  /// **'Mostrar valores'**
  String get showValues;

  /// No description provided for @hideValues.
  ///
  /// In pt_BR, this message translates to:
  /// **'Ocultar valores'**
  String get hideValues;

  /// No description provided for @refresh.
  ///
  /// In pt_BR, this message translates to:
  /// **'Atualizar'**
  String get refresh;

  /// No description provided for @noData.
  ///
  /// In pt_BR, this message translates to:
  /// **'Nenhum dado disponível'**
  String get noData;

  /// No description provided for @noRevenueData.
  ///
  /// In pt_BR, this message translates to:
  /// **'Sem dados de receita'**
  String get noRevenueData;

  /// No description provided for @roleNotRecognized.
  ///
  /// In pt_BR, this message translates to:
  /// **'Role não reconhecido'**
  String get roleNotRecognized;

  /// No description provided for @serverTemporarilyUnavailable.
  ///
  /// In pt_BR, this message translates to:
  /// **'Servidor temporariamente indisponível'**
  String get serverTemporarilyUnavailable;

  /// Error message when dashboard fails to load
  ///
  /// In pt_BR, this message translates to:
  /// **'Erro ao carregar dados: {error}'**
  String dashboardLoadError(String error);

  /// No description provided for @hiddenValue.
  ///
  /// In pt_BR, this message translates to:
  /// **'•••••'**
  String get hiddenValue;

  /// No description provided for @dashboardTotalOrders.
  ///
  /// In pt_BR, this message translates to:
  /// **'Total de Ordens'**
  String get dashboardTotalOrders;

  /// No description provided for @dashboardCompletedOrders.
  ///
  /// In pt_BR, this message translates to:
  /// **'Concluídas'**
  String get dashboardCompletedOrders;

  /// Completion rate percentage
  ///
  /// In pt_BR, this message translates to:
  /// **'{percentage}% de conclusão'**
  String dashboardCompletionRate(int percentage);

  /// No description provided for @dashboardAdminTotalRevenue.
  ///
  /// In pt_BR, this message translates to:
  /// **'Receita Total'**
  String get dashboardAdminTotalRevenue;

  /// No description provided for @dashboardAdminAvgTicket.
  ///
  /// In pt_BR, this message translates to:
  /// **'Ticket Médio'**
  String get dashboardAdminAvgTicket;

  /// No description provided for @dashboardAdminRevenueChart.
  ///
  /// In pt_BR, this message translates to:
  /// **'Evolução da Receita'**
  String get dashboardAdminRevenueChart;

  /// No description provided for @dashboardAdminRevenueChartSubtitle.
  ///
  /// In pt_BR, this message translates to:
  /// **'Análise temporal'**
  String get dashboardAdminRevenueChartSubtitle;

  /// No description provided for @dashboardAdminRevenuePeriod7d.
  ///
  /// In pt_BR, this message translates to:
  /// **'7d'**
  String get dashboardAdminRevenuePeriod7d;

  /// No description provided for @dashboardAdminRevenuePeriod15d.
  ///
  /// In pt_BR, this message translates to:
  /// **'15d'**
  String get dashboardAdminRevenuePeriod15d;

  /// No description provided for @dashboardAdminRevenuePeriod30d.
  ///
  /// In pt_BR, this message translates to:
  /// **'30d'**
  String get dashboardAdminRevenuePeriod30d;

  /// No description provided for @dashboardServiceDistribution.
  ///
  /// In pt_BR, this message translates to:
  /// **'Distribuição de Serviços'**
  String get dashboardServiceDistribution;

  /// No description provided for @dashboardServiceDistributionSubtitle.
  ///
  /// In pt_BR, this message translates to:
  /// **'Por tipo de serviço'**
  String get dashboardServiceDistributionSubtitle;

  /// No description provided for @dashboardStatusDistribution.
  ///
  /// In pt_BR, this message translates to:
  /// **'Distribuição por Status'**
  String get dashboardStatusDistribution;

  /// No description provided for @dashboardStatusDistributionSubtitle.
  ///
  /// In pt_BR, this message translates to:
  /// **'Status das ordens'**
  String get dashboardStatusDistributionSubtitle;

  /// No description provided for @dashboardStatusPendingApproval.
  ///
  /// In pt_BR, this message translates to:
  /// **'Pend. Aprovação'**
  String get dashboardStatusPendingApproval;

  /// Personalized greeting for technician
  ///
  /// In pt_BR, this message translates to:
  /// **'Olá, {name}!'**
  String dashboardTechnicianGreeting(String name);

  /// No description provided for @dashboardTechnicianActivitiesToday.
  ///
  /// In pt_BR, this message translates to:
  /// **'Suas atividades hoje'**
  String get dashboardTechnicianActivitiesToday;

  /// Summary of technician activities
  ///
  /// In pt_BR, this message translates to:
  /// **'{schedules} agendamentos • {completed} concluídos esta semana'**
  String dashboardTechnicianSummary(int schedules, int completed);

  /// No description provided for @dashboardTechnicianMyServices.
  ///
  /// In pt_BR, this message translates to:
  /// **'Meus Serviços'**
  String get dashboardTechnicianMyServices;

  /// No description provided for @dashboardTechnicianMyRevenue.
  ///
  /// In pt_BR, this message translates to:
  /// **'Minha Receita'**
  String get dashboardTechnicianMyRevenue;

  /// No description provided for @dashboardTechnicianThisWeek.
  ///
  /// In pt_BR, this message translates to:
  /// **'Esta Semana'**
  String get dashboardTechnicianThisWeek;

  /// No description provided for @dashboardTechnicianThisWeekCompleted.
  ///
  /// In pt_BR, this message translates to:
  /// **'Concluídos'**
  String get dashboardTechnicianThisWeekCompleted;

  /// No description provided for @dashboardTechnicianUpcoming.
  ///
  /// In pt_BR, this message translates to:
  /// **'Próximos'**
  String get dashboardTechnicianUpcoming;

  /// No description provided for @dashboardTechnicianUpcomingTomorrow.
  ///
  /// In pt_BR, this message translates to:
  /// **'Amanhã'**
  String get dashboardTechnicianUpcomingTomorrow;

  /// No description provided for @dashboardTechnicianTodaySchedules.
  ///
  /// In pt_BR, this message translates to:
  /// **'Agendamentos de Hoje'**
  String get dashboardTechnicianTodaySchedules;

  /// No description provided for @dashboardTechnicianWeeklySchedule.
  ///
  /// In pt_BR, this message translates to:
  /// **'Minha Agenda Semanal'**
  String get dashboardTechnicianWeeklySchedule;

  /// No description provided for @dashboardTechnicianNoSchedules.
  ///
  /// In pt_BR, this message translates to:
  /// **'Nenhum agendamento esta semana'**
  String get dashboardTechnicianNoSchedules;

  /// No description provided for @dashboardTechnicianClientFallback.
  ///
  /// In pt_BR, this message translates to:
  /// **'Cliente'**
  String get dashboardTechnicianClientFallback;

  /// No description provided for @dashboardTechnicianLocationFallback.
  ///
  /// In pt_BR, this message translates to:
  /// **'Local'**
  String get dashboardTechnicianLocationFallback;

  /// No description provided for @dashboardTechnicianServiceFallback.
  ///
  /// In pt_BR, this message translates to:
  /// **'Serviço'**
  String get dashboardTechnicianServiceFallback;

  /// No description provided for @dashboardTechnicianClientUndefined.
  ///
  /// In pt_BR, this message translates to:
  /// **'Cliente não definido'**
  String get dashboardTechnicianClientUndefined;

  /// No description provided for @dashboardManagerInProgress.
  ///
  /// In pt_BR, this message translates to:
  /// **'Em Andamento'**
  String get dashboardManagerInProgress;

  /// No description provided for @dashboardManagerServiceTypes.
  ///
  /// In pt_BR, this message translates to:
  /// **'Tipos de Serviço'**
  String get dashboardManagerServiceTypes;

  /// No description provided for @weekdaySunShort.
  ///
  /// In pt_BR, this message translates to:
  /// **'Dom'**
  String get weekdaySunShort;

  /// No description provided for @weekdayMonShort.
  ///
  /// In pt_BR, this message translates to:
  /// **'Seg'**
  String get weekdayMonShort;

  /// No description provided for @weekdayTueShort.
  ///
  /// In pt_BR, this message translates to:
  /// **'Ter'**
  String get weekdayTueShort;

  /// No description provided for @weekdayWedShort.
  ///
  /// In pt_BR, this message translates to:
  /// **'Qua'**
  String get weekdayWedShort;

  /// No description provided for @weekdayThuShort.
  ///
  /// In pt_BR, this message translates to:
  /// **'Qui'**
  String get weekdayThuShort;

  /// No description provided for @weekdayFriShort.
  ///
  /// In pt_BR, this message translates to:
  /// **'Sex'**
  String get weekdayFriShort;

  /// No description provided for @weekdaySatShort.
  ///
  /// In pt_BR, this message translates to:
  /// **'Sáb'**
  String get weekdaySatShort;

  /// No description provided for @periodMorning.
  ///
  /// In pt_BR, this message translates to:
  /// **'Manhã'**
  String get periodMorning;

  /// No description provided for @periodAfternoon.
  ///
  /// In pt_BR, this message translates to:
  /// **'Tarde'**
  String get periodAfternoon;

  /// No description provided for @periodFullDay.
  ///
  /// In pt_BR, this message translates to:
  /// **'Dia Inteiro'**
  String get periodFullDay;

  /// No description provided for @dashboardAdminTotalOrders.
  ///
  /// In pt_BR, this message translates to:
  /// **'Total de Ordens'**
  String get dashboardAdminTotalOrders;

  /// No description provided for @dashboardAdminTotalClients.
  ///
  /// In pt_BR, this message translates to:
  /// **'Total de Clientes'**
  String get dashboardAdminTotalClients;

  /// No description provided for @dashboardAdminAvgServiceTime.
  ///
  /// In pt_BR, this message translates to:
  /// **'Tempo Médio'**
  String get dashboardAdminAvgServiceTime;

  /// No description provided for @dashboardAdminTopTechnician.
  ///
  /// In pt_BR, this message translates to:
  /// **'Melhor Técnico'**
  String get dashboardAdminTopTechnician;

  /// No description provided for @dashboardAdminTopService.
  ///
  /// In pt_BR, this message translates to:
  /// **'Serviço Principal'**
  String get dashboardAdminTopService;

  /// No description provided for @dashboardTechnicianMyStats.
  ///
  /// In pt_BR, this message translates to:
  /// **'Minhas Estatísticas'**
  String get dashboardTechnicianMyStats;

  /// No description provided for @dashboardTechnicianOrdersCompleted.
  ///
  /// In pt_BR, this message translates to:
  /// **'Ordens Concluídas'**
  String get dashboardTechnicianOrdersCompleted;

  /// No description provided for @dashboardTechnicianTotalEarned.
  ///
  /// In pt_BR, this message translates to:
  /// **'Total Ganho'**
  String get dashboardTechnicianTotalEarned;

  /// No description provided for @dashboardTechnicianPendingPayment.
  ///
  /// In pt_BR, this message translates to:
  /// **'Pagamento Pendente'**
  String get dashboardTechnicianPendingPayment;

  /// No description provided for @dashboardRoleAdmin.
  ///
  /// In pt_BR, this message translates to:
  /// **'Administrador'**
  String get dashboardRoleAdmin;

  /// No description provided for @dashboardRoleTechnician.
  ///
  /// In pt_BR, this message translates to:
  /// **'Técnico'**
  String get dashboardRoleTechnician;

  /// No description provided for @dashboardRoleManager.
  ///
  /// In pt_BR, this message translates to:
  /// **'Gerente'**
  String get dashboardRoleManager;

  /// No description provided for @dashboardManagerOverview.
  ///
  /// In pt_BR, this message translates to:
  /// **'Visão Geral'**
  String get dashboardManagerOverview;

  /// No description provided for @dashboardManagerTotalTechnicians.
  ///
  /// In pt_BR, this message translates to:
  /// **'Total de Técnicos'**
  String get dashboardManagerTotalTechnicians;

  /// No description provided for @periodToday.
  ///
  /// In pt_BR, this message translates to:
  /// **'Hoje'**
  String get periodToday;

  /// No description provided for @periodThisWeek.
  ///
  /// In pt_BR, this message translates to:
  /// **'Esta Semana'**
  String get periodThisWeek;

  /// No description provided for @periodThisMonth.
  ///
  /// In pt_BR, this message translates to:
  /// **'Este Mês'**
  String get periodThisMonth;

  /// No description provided for @periodThisYear.
  ///
  /// In pt_BR, this message translates to:
  /// **'Este Ano'**
  String get periodThisYear;
}

class _AppLocalizationsDelegate extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) => <String>['de', 'es', 'pt'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {

  // Lookup logic when language+country codes are specified.
  switch (locale.languageCode) {
    case 'de': {
  switch (locale.countryCode) {
    case 'DE': return AppLocalizationsDeDe();
   }
  break;
   }
    case 'es': {
  switch (locale.countryCode) {
    case 'ES': return AppLocalizationsEsEs();
   }
  break;
   }
    case 'pt': {
  switch (locale.countryCode) {
    case 'BR': return AppLocalizationsPtBr();
   }
  break;
   }
  }

  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'de': return AppLocalizationsDe();
    case 'es': return AppLocalizationsEs();
    case 'pt': return AppLocalizationsPt();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.'
  );
}
