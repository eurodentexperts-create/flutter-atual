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
    Locale('es'),
    Locale('pt')
  ];

  /// Application title
  ///
  /// In pt, this message translates to:
  /// **'Euro Dent Experts'**
  String get title;

  /// No description provided for @dashboard.
  ///
  /// In pt, this message translates to:
  /// **'Dashboard'**
  String get dashboard;

  /// No description provided for @clients.
  ///
  /// In pt, this message translates to:
  /// **'Clientes'**
  String get clients;

  /// No description provided for @serviceOrders.
  ///
  /// In pt, this message translates to:
  /// **'Ordens de Serviço'**
  String get serviceOrders;

  /// No description provided for @budgets.
  ///
  /// In pt, this message translates to:
  /// **'Orçamentos'**
  String get budgets;

  /// No description provided for @invoices.
  ///
  /// In pt, this message translates to:
  /// **'Faturas'**
  String get invoices;

  /// No description provided for @financial.
  ///
  /// In pt, this message translates to:
  /// **'Financeiro'**
  String get financial;

  /// No description provided for @scheduling.
  ///
  /// In pt, this message translates to:
  /// **'Agendamento'**
  String get scheduling;

  /// No description provided for @settings.
  ///
  /// In pt, this message translates to:
  /// **'Configurações'**
  String get settings;

  /// No description provided for @reports.
  ///
  /// In pt, this message translates to:
  /// **'Relatórios'**
  String get reports;

  /// No description provided for @searchPlaceholder.
  ///
  /// In pt, this message translates to:
  /// **'Buscar (placa, chassi, cliente, veículo)...'**
  String get searchPlaceholder;

  /// No description provided for @filters.
  ///
  /// In pt, this message translates to:
  /// **'Filtros'**
  String get filters;

  /// No description provided for @clearFilters.
  ///
  /// In pt, this message translates to:
  /// **'Limpar Filtros'**
  String get clearFilters;

  /// No description provided for @advancedFilters.
  ///
  /// In pt, this message translates to:
  /// **'Filtros Avançados'**
  String get advancedFilters;

  /// No description provided for @sorting.
  ///
  /// In pt, this message translates to:
  /// **'Ordenação'**
  String get sorting;

  /// No description provided for @all.
  ///
  /// In pt, this message translates to:
  /// **'Todos'**
  String get all;

  /// No description provided for @statusInProgress.
  ///
  /// In pt, this message translates to:
  /// **'Em Andamento'**
  String get statusInProgress;

  /// No description provided for @statusCompleted.
  ///
  /// In pt, this message translates to:
  /// **'Concluído'**
  String get statusCompleted;

  /// No description provided for @statusPendingApproval.
  ///
  /// In pt, this message translates to:
  /// **'Aguardando Aprovação'**
  String get statusPendingApproval;

  /// No description provided for @statusApproved.
  ///
  /// In pt, this message translates to:
  /// **'Aprovado'**
  String get statusApproved;

  /// No description provided for @statusInvoiced.
  ///
  /// In pt, this message translates to:
  /// **'Faturado'**
  String get statusInvoiced;

  /// No description provided for @statusPaid.
  ///
  /// In pt, this message translates to:
  /// **'Pago'**
  String get statusPaid;

  /// No description provided for @statusCancelled.
  ///
  /// In pt, this message translates to:
  /// **'Cancelado'**
  String get statusCancelled;

  /// No description provided for @serviceTypeAmassado.
  ///
  /// In pt, this message translates to:
  /// **'Amassado'**
  String get serviceTypeAmassado;

  /// No description provided for @serviceTypeGranizo.
  ///
  /// In pt, this message translates to:
  /// **'Granizo'**
  String get serviceTypeGranizo;

  /// No description provided for @serviceTypeOutros.
  ///
  /// In pt, this message translates to:
  /// **'Outros'**
  String get serviceTypeOutros;

  /// No description provided for @edit.
  ///
  /// In pt, this message translates to:
  /// **'Editar'**
  String get edit;

  /// No description provided for @delete.
  ///
  /// In pt, this message translates to:
  /// **'Excluir'**
  String get delete;

  /// No description provided for @save.
  ///
  /// In pt, this message translates to:
  /// **'Salvar'**
  String get save;

  /// No description provided for @cancel.
  ///
  /// In pt, this message translates to:
  /// **'Cancelar'**
  String get cancel;

  /// No description provided for @saveChanges.
  ///
  /// In pt, this message translates to:
  /// **'Salvar Alterações'**
  String get saveChanges;

  /// No description provided for @success.
  ///
  /// In pt, this message translates to:
  /// **'Sucesso'**
  String get success;

  /// No description provided for @error.
  ///
  /// In pt, this message translates to:
  /// **'Erro'**
  String get error;

  /// No description provided for @loading.
  ///
  /// In pt, this message translates to:
  /// **'Carregando...'**
  String get loading;

  /// No description provided for @tryAgain.
  ///
  /// In pt, this message translates to:
  /// **'Tentar Novamente'**
  String get tryAgain;

  /// No description provided for @requiredField.
  ///
  /// In pt, this message translates to:
  /// **'Campo obrigatório'**
  String get requiredField;

  /// No description provided for @invalidValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor inválido'**
  String get invalidValue;

  /// No description provided for @confirmDelete.
  ///
  /// In pt, this message translates to:
  /// **'Confirmar Exclusão'**
  String get confirmDelete;

  /// No description provided for @deleteConfirmationMessage.
  ///
  /// In pt, this message translates to:
  /// **'Tem certeza que deseja excluir? Esta ação não pode ser desfeita.'**
  String get deleteConfirmationMessage;

  /// No description provided for @vehicle.
  ///
  /// In pt, this message translates to:
  /// **'Veículo'**
  String get vehicle;

  /// No description provided for @plate.
  ///
  /// In pt, this message translates to:
  /// **'Placa'**
  String get plate;

  /// No description provided for @chassis.
  ///
  /// In pt, this message translates to:
  /// **'Chassis'**
  String get chassis;

  /// No description provided for @date.
  ///
  /// In pt, this message translates to:
  /// **'Data'**
  String get date;

  /// No description provided for @serviceType.
  ///
  /// In pt, this message translates to:
  /// **'Tipo de Serviço'**
  String get serviceType;

  /// No description provided for @baseValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor Base'**
  String get baseValue;

  /// No description provided for @adminValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor Admin'**
  String get adminValue;

  /// No description provided for @awCount.
  ///
  /// In pt, this message translates to:
  /// **'AW Count'**
  String get awCount;

  /// No description provided for @client.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get client;

  /// No description provided for @technician.
  ///
  /// In pt, this message translates to:
  /// **'Técnico'**
  String get technician;

  /// No description provided for @budgetTitle.
  ///
  /// In pt, this message translates to:
  /// **'Orçamento'**
  String get budgetTitle;

  /// No description provided for @budgetStatus.
  ///
  /// In pt, this message translates to:
  /// **'Status do Orçamento'**
  String get budgetStatus;

  /// No description provided for @budgetDate.
  ///
  /// In pt, this message translates to:
  /// **'Data do Orçamento'**
  String get budgetDate;

  /// No description provided for @budgetTotal.
  ///
  /// In pt, this message translates to:
  /// **'Total'**
  String get budgetTotal;

  /// No description provided for @budgetApproved.
  ///
  /// In pt, this message translates to:
  /// **'Aprovado'**
  String get budgetApproved;

  /// No description provided for @budgetPending.
  ///
  /// In pt, this message translates to:
  /// **'Pendente'**
  String get budgetPending;

  /// No description provided for @budgetRejected.
  ///
  /// In pt, this message translates to:
  /// **'Rejeitado'**
  String get budgetRejected;

  /// No description provided for @invoiceNumber.
  ///
  /// In pt, this message translates to:
  /// **'Número da Fatura'**
  String get invoiceNumber;

  /// No description provided for @invoiceDate.
  ///
  /// In pt, this message translates to:
  /// **'Data da Fatura'**
  String get invoiceDate;

  /// No description provided for @invoiceTotal.
  ///
  /// In pt, this message translates to:
  /// **'Total'**
  String get invoiceTotal;

  /// No description provided for @invoicePaid.
  ///
  /// In pt, this message translates to:
  /// **'Paga'**
  String get invoicePaid;

  /// No description provided for @invoiceUnpaid.
  ///
  /// In pt, this message translates to:
  /// **'Não Paga'**
  String get invoiceUnpaid;

  /// No description provided for @financialSummary.
  ///
  /// In pt, this message translates to:
  /// **'Resumo Financeiro'**
  String get financialSummary;

  /// No description provided for @totalRevenue.
  ///
  /// In pt, this message translates to:
  /// **'Receita Total'**
  String get totalRevenue;

  /// No description provided for @totalExpenses.
  ///
  /// In pt, this message translates to:
  /// **'Despesas Totais'**
  String get totalExpenses;

  /// No description provided for @netProfit.
  ///
  /// In pt, this message translates to:
  /// **'Lucro Líquido'**
  String get netProfit;

  /// No description provided for @schedulingTitle.
  ///
  /// In pt, this message translates to:
  /// **'Sistema de Agendamento'**
  String get schedulingTitle;

  /// No description provided for @schedulingSubtitle.
  ///
  /// In pt, this message translates to:
  /// **'Gerencie os agendamentos dos técnicos'**
  String get schedulingSubtitle;

  /// No description provided for @schedulingNewSchedule.
  ///
  /// In pt, this message translates to:
  /// **'Novo Agendamento'**
  String get schedulingNewSchedule;

  /// No description provided for @schedulingNoSchedules.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum agendamento'**
  String get schedulingNoSchedules;

  /// No description provided for @settingsTitle.
  ///
  /// In pt, this message translates to:
  /// **'Configurações'**
  String get settingsTitle;

  /// No description provided for @settingsProfile.
  ///
  /// In pt, this message translates to:
  /// **'Perfil'**
  String get settingsProfile;

  /// No description provided for @settingsLanguage.
  ///
  /// In pt, this message translates to:
  /// **'Idioma'**
  String get settingsLanguage;

  /// No description provided for @settingsTheme.
  ///
  /// In pt, this message translates to:
  /// **'Tema'**
  String get settingsTheme;

  /// No description provided for @settingsNotifications.
  ///
  /// In pt, this message translates to:
  /// **'Notificações'**
  String get settingsNotifications;

  /// No description provided for @reportsAnalytics.
  ///
  /// In pt, this message translates to:
  /// **'Analytics'**
  String get reportsAnalytics;

  /// No description provided for @reportsDetailed.
  ///
  /// In pt, this message translates to:
  /// **'Detalhado'**
  String get reportsDetailed;

  /// No description provided for @reportsAudit.
  ///
  /// In pt, this message translates to:
  /// **'Auditoria'**
  String get reportsAudit;

  /// No description provided for @reportsExport.
  ///
  /// In pt, this message translates to:
  /// **'Exportar'**
  String get reportsExport;

  /// No description provided for @exportPdf.
  ///
  /// In pt, this message translates to:
  /// **'Exportar PDF'**
  String get exportPdf;

  /// No description provided for @exportExcel.
  ///
  /// In pt, this message translates to:
  /// **'Exportar Excel'**
  String get exportExcel;

  /// No description provided for @exportSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Exportação concluída com sucesso'**
  String get exportSuccess;

  /// No description provided for @exportError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao exportar'**
  String get exportError;

  /// No description provided for @logout.
  ///
  /// In pt, this message translates to:
  /// **'Sair'**
  String get logout;

  /// No description provided for @login.
  ///
  /// In pt, this message translates to:
  /// **'Entrar'**
  String get login;

  /// No description provided for @username.
  ///
  /// In pt, this message translates to:
  /// **'Nome de usuário'**
  String get username;

  /// No description provided for @password.
  ///
  /// In pt, this message translates to:
  /// **'Senha'**
  String get password;

  /// No description provided for @forgotPassword.
  ///
  /// In pt, this message translates to:
  /// **'Esqueceu a senha?'**
  String get forgotPassword;

  /// No description provided for @welcomeBack.
  ///
  /// In pt, this message translates to:
  /// **'Bem-vindo de volta'**
  String get welcomeBack;

  /// No description provided for @loginToContinue.
  ///
  /// In pt, this message translates to:
  /// **'Entre para continuar'**
  String get loginToContinue;

  /// No description provided for @profileInfo.
  ///
  /// In pt, this message translates to:
  /// **'Informações do Perfil'**
  String get profileInfo;

  /// No description provided for @name.
  ///
  /// In pt, this message translates to:
  /// **'Nome'**
  String get name;

  /// No description provided for @email.
  ///
  /// In pt, this message translates to:
  /// **'E-mail'**
  String get email;

  /// No description provided for @phone.
  ///
  /// In pt, this message translates to:
  /// **'Telefone'**
  String get phone;

  /// No description provided for @role.
  ///
  /// In pt, this message translates to:
  /// **'Função'**
  String get role;

  /// No description provided for @roleAdministrator.
  ///
  /// In pt, this message translates to:
  /// **'Administrador'**
  String get roleAdministrator;

  /// No description provided for @roleTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Técnico'**
  String get roleTechnician;

  /// No description provided for @roleManager.
  ///
  /// In pt, this message translates to:
  /// **'Gerente'**
  String get roleManager;

  /// No description provided for @budgetScreenTitle.
  ///
  /// In pt, this message translates to:
  /// **'Orçamentos'**
  String get budgetScreenTitle;

  /// No description provided for @budgetNewBudget.
  ///
  /// In pt, this message translates to:
  /// **'Novo Orçamento'**
  String get budgetNewBudget;

  /// No description provided for @budgetViewDetails.
  ///
  /// In pt, this message translates to:
  /// **'Ver Detalhes'**
  String get budgetViewDetails;

  /// No description provided for @budgetDownloadPdf.
  ///
  /// In pt, this message translates to:
  /// **'Download PDF'**
  String get budgetDownloadPdf;

  /// No description provided for @budgetGeneratingPdf.
  ///
  /// In pt, this message translates to:
  /// **'Gerando PDF...'**
  String get budgetGeneratingPdf;

  /// No description provided for @budgetPdfSuccess.
  ///
  /// In pt, this message translates to:
  /// **'PDF gerado com sucesso!'**
  String get budgetPdfSuccess;

  /// No description provided for @budgetPdfError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao gerar PDF'**
  String get budgetPdfError;

  /// No description provided for @budgetNoBudgets.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum orçamento'**
  String get budgetNoBudgets;

  /// No description provided for @budgetNoBudgetsFiltered.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum orçamento encontrado com os filtros aplicados'**
  String get budgetNoBudgetsFiltered;

  /// No description provided for @budgetClientNotFound.
  ///
  /// In pt, this message translates to:
  /// **'Cliente não encontrado'**
  String get budgetClientNotFound;

  /// No description provided for @budgetChassisLabel.
  ///
  /// In pt, this message translates to:
  /// **'Chassi'**
  String get budgetChassisLabel;

  /// No description provided for @budgetCreatedLabel.
  ///
  /// In pt, this message translates to:
  /// **'Criado'**
  String get budgetCreatedLabel;

  /// No description provided for @budgetPageInfo.
  ///
  /// In pt, this message translates to:
  /// **'Página {page} de {total} ({count} itens)'**
  String budgetPageInfo(int page, int total, int count);

  /// No description provided for @budgetAddTitle.
  ///
  /// In pt, this message translates to:
  /// **'Novo Orçamento'**
  String get budgetAddTitle;

  /// No description provided for @budgetAddDate.
  ///
  /// In pt, this message translates to:
  /// **'Data'**
  String get budgetAddDate;

  /// No description provided for @budgetAddClient.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get budgetAddClient;

  /// No description provided for @budgetAddVehicle.
  ///
  /// In pt, this message translates to:
  /// **'Veículo'**
  String get budgetAddVehicle;

  /// No description provided for @budgetAddPlate.
  ///
  /// In pt, this message translates to:
  /// **'Placa'**
  String get budgetAddPlate;

  /// No description provided for @budgetAddChassis.
  ///
  /// In pt, this message translates to:
  /// **'Chassi'**
  String get budgetAddChassis;

  /// No description provided for @budgetAddRequired.
  ///
  /// In pt, this message translates to:
  /// **'Obrigatório'**
  String get budgetAddRequired;

  /// No description provided for @budgetAddVehicleHint.
  ///
  /// In pt, this message translates to:
  /// **'Ex: BMW X5 2020'**
  String get budgetAddVehicleHint;

  /// No description provided for @budgetAddDamageTitle.
  ///
  /// In pt, this message translates to:
  /// **'Danos do Veículo'**
  String get budgetAddDamageTitle;

  /// No description provided for @budgetAddMaterialsTitle.
  ///
  /// In pt, this message translates to:
  /// **'Materiais Especiais:'**
  String get budgetAddMaterialsTitle;

  /// No description provided for @budgetAddMaterialAluminum.
  ///
  /// In pt, this message translates to:
  /// **'(A) = Alumínio (+25%)'**
  String get budgetAddMaterialAluminum;

  /// No description provided for @budgetAddMaterialGlue.
  ///
  /// In pt, this message translates to:
  /// **'(K) = Cola (+30%)'**
  String get budgetAddMaterialGlue;

  /// No description provided for @budgetAddMaterialPaint.
  ///
  /// In pt, this message translates to:
  /// **'(P) = Pintura'**
  String get budgetAddMaterialPaint;

  /// No description provided for @budgetAddImagesTitle.
  ///
  /// In pt, this message translates to:
  /// **'Imagens do Orçamento ({count}/30)'**
  String budgetAddImagesTitle(int count);

  /// No description provided for @budgetAddNoImages.
  ///
  /// In pt, this message translates to:
  /// **'Nenhuma imagem adicionada'**
  String get budgetAddNoImages;

  /// No description provided for @budgetAddMaxImages.
  ///
  /// In pt, this message translates to:
  /// **'Máximo de 30 imagens'**
  String get budgetAddMaxImages;

  /// No description provided for @budgetAddTotalsTitle.
  ///
  /// In pt, this message translates to:
  /// **'Totais Calculados'**
  String get budgetAddTotalsTitle;

  /// No description provided for @budgetAddTotalAw.
  ///
  /// In pt, this message translates to:
  /// **'Total AW:'**
  String get budgetAddTotalAw;

  /// No description provided for @budgetAddTotalCost.
  ///
  /// In pt, this message translates to:
  /// **'Custo Total (€):'**
  String get budgetAddTotalCost;

  /// No description provided for @budgetAddSaveButton.
  ///
  /// In pt, this message translates to:
  /// **'Salvar Orçamento'**
  String get budgetAddSaveButton;

  /// No description provided for @budgetAddSelectClient.
  ///
  /// In pt, this message translates to:
  /// **'Selecione um cliente'**
  String get budgetAddSelectClient;

  /// No description provided for @budgetAddPlateOrChassis.
  ///
  /// In pt, this message translates to:
  /// **'Preencha placa OU chassi'**
  String get budgetAddPlateOrChassis;

  /// No description provided for @budgetAddSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Orçamento criado com sucesso'**
  String get budgetAddSuccess;

  /// No description provided for @budgetAddError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao criar orçamento'**
  String get budgetAddError;

  /// No description provided for @budgetAddVehicleImage.
  ///
  /// In pt, this message translates to:
  /// **'Imagem do Veículo'**
  String get budgetAddVehicleImage;

  /// No description provided for @budgetAddLoadingClients.
  ///
  /// In pt, this message translates to:
  /// **'Carregando clientes...'**
  String get budgetAddLoadingClients;

  /// No description provided for @budgetAddErrorLoadingClients.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar clientes'**
  String get budgetAddErrorLoadingClients;

  /// No description provided for @budgetAddErrorSelectingImage.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao selecionar imagem'**
  String get budgetAddErrorSelectingImage;

  /// No description provided for @budgetAddErrorCapturingPhoto.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao capturar foto'**
  String get budgetAddErrorCapturingPhoto;

  /// No description provided for @budgetDetailsTitle.
  ///
  /// In pt, this message translates to:
  /// **'Detalhes do Orçamento'**
  String get budgetDetailsTitle;

  /// No description provided for @budgetDetailsShare.
  ///
  /// In pt, this message translates to:
  /// **'Compartilhar'**
  String get budgetDetailsShare;

  /// No description provided for @budgetDetailsEdit.
  ///
  /// In pt, this message translates to:
  /// **'Editar'**
  String get budgetDetailsEdit;

  /// No description provided for @budgetDetailsDelete.
  ///
  /// In pt, this message translates to:
  /// **'Excluir'**
  String get budgetDetailsDelete;

  /// No description provided for @budgetDetailsConfirmDelete.
  ///
  /// In pt, this message translates to:
  /// **'Confirmar Exclusão'**
  String get budgetDetailsConfirmDelete;

  /// No description provided for @budgetDetailsConfirmDeleteMessage.
  ///
  /// In pt, this message translates to:
  /// **'Tem certeza que deseja excluir este orçamento? Esta ação não pode ser desfeita.'**
  String get budgetDetailsConfirmDeleteMessage;

  /// No description provided for @budgetDetailsDeleteSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Orçamento excluído com sucesso'**
  String get budgetDetailsDeleteSuccess;

  /// No description provided for @budgetDetailsDeleteError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao excluir'**
  String get budgetDetailsDeleteError;

  /// No description provided for @budgetDetailsStatusUpdated.
  ///
  /// In pt, this message translates to:
  /// **'Status atualizado com sucesso'**
  String get budgetDetailsStatusUpdated;

  /// No description provided for @budgetDetailsStatusError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao atualizar status'**
  String get budgetDetailsStatusError;

  /// No description provided for @budgetDetailsChangeStatus.
  ///
  /// In pt, this message translates to:
  /// **'Alterar Status'**
  String get budgetDetailsChangeStatus;

  /// No description provided for @budgetDetailsCurrentStatus.
  ///
  /// In pt, this message translates to:
  /// **'Status Atual'**
  String get budgetDetailsCurrentStatus;

  /// No description provided for @budgetDetailsChangeButton.
  ///
  /// In pt, this message translates to:
  /// **'Alterar'**
  String get budgetDetailsChangeButton;

  /// No description provided for @budgetDetailsVehicleInfo.
  ///
  /// In pt, this message translates to:
  /// **'Informações do Veículo'**
  String get budgetDetailsVehicleInfo;

  /// No description provided for @budgetDetailsValues.
  ///
  /// In pt, this message translates to:
  /// **'Valores'**
  String get budgetDetailsValues;

  /// No description provided for @budgetDetailsTotalValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor Total'**
  String get budgetDetailsTotalValue;

  /// No description provided for @budgetDetailsTotalAw.
  ///
  /// In pt, this message translates to:
  /// **'Total AW'**
  String get budgetDetailsTotalAw;

  /// No description provided for @budgetDetailsClientInfo.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get budgetDetailsClientInfo;

  /// No description provided for @budgetDetailsPublicLink.
  ///
  /// In pt, this message translates to:
  /// **'Link Público'**
  String get budgetDetailsPublicLink;

  /// No description provided for @budgetDetailsPublicLinkDescription.
  ///
  /// In pt, this message translates to:
  /// **'Compartilhe este link para visualização sem login. O link não exibe valores financeiros.'**
  String get budgetDetailsPublicLinkDescription;

  /// No description provided for @budgetDetailsWhatIsShared.
  ///
  /// In pt, this message translates to:
  /// **'✅ O que é compartilhado:'**
  String get budgetDetailsWhatIsShared;

  /// No description provided for @budgetDetailsWhatIsNotShared.
  ///
  /// In pt, this message translates to:
  /// **'❌ O que NÃO é compartilhado:'**
  String get budgetDetailsWhatIsNotShared;

  /// No description provided for @budgetDetailsSharedItems.
  ///
  /// In pt, this message translates to:
  /// **'• Informações do cliente e veículo\n• Grid de danos com fotos\n• Imagens do orçamento\n• Status do orçamento'**
  String get budgetDetailsSharedItems;

  /// No description provided for @budgetDetailsNotSharedItems.
  ///
  /// In pt, this message translates to:
  /// **'• Valores totais\n• AW (Arbeitswert)\n• Informações financeiras'**
  String get budgetDetailsNotSharedItems;

  /// No description provided for @budgetDetailsClose.
  ///
  /// In pt, this message translates to:
  /// **'Fechar'**
  String get budgetDetailsClose;

  /// No description provided for @budgetDetailsCopy.
  ///
  /// In pt, this message translates to:
  /// **'Copiar'**
  String get budgetDetailsCopy;

  /// No description provided for @budgetDetailsLinkCopied.
  ///
  /// In pt, this message translates to:
  /// **'Link copiado!'**
  String get budgetDetailsLinkCopied;

  /// No description provided for @budgetDetailsNotFound.
  ///
  /// In pt, this message translates to:
  /// **'Orçamento não encontrado'**
  String get budgetDetailsNotFound;

  /// No description provided for @budgetDetailsErrorLoading.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar dados'**
  String get budgetDetailsErrorLoading;

  /// No description provided for @budgetDetailsGenerateLinkError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao gerar link'**
  String get budgetDetailsGenerateLinkError;

  /// No description provided for @budgetFilterSearchHint.
  ///
  /// In pt, this message translates to:
  /// **'Buscar por cliente, veículo, placa, chassi...'**
  String get budgetFilterSearchHint;

  /// No description provided for @budgetFilterStatus.
  ///
  /// In pt, this message translates to:
  /// **'Status'**
  String get budgetFilterStatus;

  /// No description provided for @budgetFilterAllStatuses.
  ///
  /// In pt, this message translates to:
  /// **'Todos os status'**
  String get budgetFilterAllStatuses;

  /// No description provided for @budgetFilterClient.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get budgetFilterClient;

  /// No description provided for @budgetFilterAllClients.
  ///
  /// In pt, this message translates to:
  /// **'Todos os clientes'**
  String get budgetFilterAllClients;

  /// No description provided for @budgetFilterPeriod.
  ///
  /// In pt, this message translates to:
  /// **'Período'**
  String get budgetFilterPeriod;

  /// No description provided for @budgetFilterFrom.
  ///
  /// In pt, this message translates to:
  /// **'De'**
  String get budgetFilterFrom;

  /// No description provided for @budgetFilterTo.
  ///
  /// In pt, this message translates to:
  /// **'Até'**
  String get budgetFilterTo;

  /// No description provided for @budgetFilterValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor (€)'**
  String get budgetFilterValue;

  /// No description provided for @budgetFilterMinimum.
  ///
  /// In pt, this message translates to:
  /// **'Mínimo'**
  String get budgetFilterMinimum;

  /// No description provided for @budgetFilterMaximum.
  ///
  /// In pt, this message translates to:
  /// **'Máximo'**
  String get budgetFilterMaximum;

  /// No description provided for @budgetFilterClearFilters.
  ///
  /// In pt, this message translates to:
  /// **'Limpar Filtros'**
  String get budgetFilterClearFilters;

  /// No description provided for @budgetStatusDraft.
  ///
  /// In pt, this message translates to:
  /// **'Rascunho'**
  String get budgetStatusDraft;

  /// No description provided for @budgetStatusSent.
  ///
  /// In pt, this message translates to:
  /// **'Enviado'**
  String get budgetStatusSent;

  /// No description provided for @budgetStatusApproved.
  ///
  /// In pt, this message translates to:
  /// **'Aprovado'**
  String get budgetStatusApproved;

  /// No description provided for @budgetStatusRejected.
  ///
  /// In pt, this message translates to:
  /// **'Rejeitado'**
  String get budgetStatusRejected;

  /// No description provided for @budgetPartFrontFenderLeft.
  ///
  /// In pt, this message translates to:
  /// **'Para-lama Esq.'**
  String get budgetPartFrontFenderLeft;

  /// No description provided for @budgetPartHood.
  ///
  /// In pt, this message translates to:
  /// **'Capô'**
  String get budgetPartHood;

  /// No description provided for @budgetPartFrontFenderRight.
  ///
  /// In pt, this message translates to:
  /// **'Para-lama Dir.'**
  String get budgetPartFrontFenderRight;

  /// No description provided for @budgetPartPillarLeft.
  ///
  /// In pt, this message translates to:
  /// **'Coluna Esq.'**
  String get budgetPartPillarLeft;

  /// No description provided for @budgetPartRoof.
  ///
  /// In pt, this message translates to:
  /// **'Teto'**
  String get budgetPartRoof;

  /// No description provided for @budgetPartPillarRight.
  ///
  /// In pt, this message translates to:
  /// **'Coluna Dir.'**
  String get budgetPartPillarRight;

  /// No description provided for @budgetPartFrontDoorLeft.
  ///
  /// In pt, this message translates to:
  /// **'Porta Diant. Esq.'**
  String get budgetPartFrontDoorLeft;

  /// No description provided for @budgetPartFrontDoorRight.
  ///
  /// In pt, this message translates to:
  /// **'Porta Diant. Dir.'**
  String get budgetPartFrontDoorRight;

  /// No description provided for @budgetPartRearDoorLeft.
  ///
  /// In pt, this message translates to:
  /// **'Porta Tras. Esq.'**
  String get budgetPartRearDoorLeft;

  /// No description provided for @budgetPartTrunkUpper.
  ///
  /// In pt, this message translates to:
  /// **'P. Malas Sup.'**
  String get budgetPartTrunkUpper;

  /// No description provided for @budgetPartRearDoorRight.
  ///
  /// In pt, this message translates to:
  /// **'Porta Tras. Dir.'**
  String get budgetPartRearDoorRight;

  /// No description provided for @budgetPartSideLeft.
  ///
  /// In pt, this message translates to:
  /// **'Lateral Esq.'**
  String get budgetPartSideLeft;

  /// No description provided for @budgetPartTrunkLower.
  ///
  /// In pt, this message translates to:
  /// **'P. Malas Inf.'**
  String get budgetPartTrunkLower;

  /// No description provided for @budgetPartSideRight.
  ///
  /// In pt, this message translates to:
  /// **'Lateral Dir.'**
  String get budgetPartSideRight;

  /// No description provided for @budgetAddLoadClientsError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar clientes'**
  String get budgetAddLoadClientsError;

  /// No description provided for @budgetAddSelectImageError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao selecionar imagem'**
  String get budgetAddSelectImageError;

  /// No description provided for @budgetAddTakePhotoError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao capturar foto'**
  String get budgetAddTakePhotoError;

  /// No description provided for @budgetAddSelectImagesError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao selecionar imagens'**
  String get budgetAddSelectImagesError;

  /// No description provided for @budgetAddClientFallback.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get budgetAddClientFallback;

  /// No description provided for @budgetDetailsDeleteConfirmTitle.
  ///
  /// In pt, this message translates to:
  /// **'Confirmar Exclusão'**
  String get budgetDetailsDeleteConfirmTitle;

  /// No description provided for @budgetDetailsDeleteConfirmMessage.
  ///
  /// In pt, this message translates to:
  /// **'Tem certeza que deseja excluir este orçamento? Esta ação não pode ser desfeita.'**
  String get budgetDetailsDeleteConfirmMessage;

  /// No description provided for @budgetDetailsDeleteFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao excluir orçamento'**
  String get budgetDetailsDeleteFailed;

  /// No description provided for @budgetDetailsStatusUpdateFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao atualizar status'**
  String get budgetDetailsStatusUpdateFailed;

  /// No description provided for @budgetDetailsStatusUpdateSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Status atualizado com sucesso'**
  String get budgetDetailsStatusUpdateSuccess;

  /// No description provided for @budgetDetailsStatusUpdateError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao atualizar status'**
  String get budgetDetailsStatusUpdateError;

  /// No description provided for @budgetDetailsChangeStatusTitle.
  ///
  /// In pt, this message translates to:
  /// **'Alterar Status'**
  String get budgetDetailsChangeStatusTitle;

  /// No description provided for @budgetDetailsLinkGenerateFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao gerar link público'**
  String get budgetDetailsLinkGenerateFailed;

  /// No description provided for @budgetDetailsLinkGenerateError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao gerar link'**
  String get budgetDetailsLinkGenerateError;

  /// No description provided for @budgetDetailsLinkTitle.
  ///
  /// In pt, this message translates to:
  /// **'Link Público'**
  String get budgetDetailsLinkTitle;

  /// No description provided for @budgetDetailsLinkDescription.
  ///
  /// In pt, this message translates to:
  /// **'Compartilhe este link para visualização sem login. O link não exibe valores financeiros.'**
  String get budgetDetailsLinkDescription;

  /// No description provided for @budgetDetailsLinkSharedTitle.
  ///
  /// In pt, this message translates to:
  /// **'✅ O que é compartilhado:'**
  String get budgetDetailsLinkSharedTitle;

  /// No description provided for @budgetDetailsLinkSharedItems.
  ///
  /// In pt, this message translates to:
  /// **'• Informações do cliente e veículo\n• Grid de danos com fotos\n• Imagens do orçamento\n• Status do orçamento'**
  String get budgetDetailsLinkSharedItems;

  /// No description provided for @budgetDetailsLinkNotSharedTitle.
  ///
  /// In pt, this message translates to:
  /// **'❌ O que NÃO é compartilhado:'**
  String get budgetDetailsLinkNotSharedTitle;

  /// No description provided for @budgetDetailsLinkNotSharedItems.
  ///
  /// In pt, this message translates to:
  /// **'• Valores totais\n• AW (Arbeitswert)\n• Informações financeiras'**
  String get budgetDetailsLinkNotSharedItems;

  /// No description provided for @budgetDetailsLinkShareSubject.
  ///
  /// In pt, this message translates to:
  /// **'Orçamento'**
  String get budgetDetailsLinkShareSubject;

  /// No description provided for @budgetDetailsTryAgain.
  ///
  /// In pt, this message translates to:
  /// **'Tentar Novamente'**
  String get budgetDetailsTryAgain;

  /// No description provided for @budgetDetailsChangeStatusButton.
  ///
  /// In pt, this message translates to:
  /// **'Alterar'**
  String get budgetDetailsChangeStatusButton;

  /// No description provided for @budgetDetailsVehicleInfoTitle.
  ///
  /// In pt, this message translates to:
  /// **'Informações do Veículo'**
  String get budgetDetailsVehicleInfoTitle;

  /// No description provided for @budgetDetailsVehicle.
  ///
  /// In pt, this message translates to:
  /// **'Veículo'**
  String get budgetDetailsVehicle;

  /// No description provided for @budgetDetailsPlate.
  ///
  /// In pt, this message translates to:
  /// **'Placa'**
  String get budgetDetailsPlate;

  /// No description provided for @budgetDetailsChassis.
  ///
  /// In pt, this message translates to:
  /// **'Chassi'**
  String get budgetDetailsChassis;

  /// No description provided for @budgetDetailsDate.
  ///
  /// In pt, this message translates to:
  /// **'Data'**
  String get budgetDetailsDate;

  /// No description provided for @budgetDetailsValuesTitle.
  ///
  /// In pt, this message translates to:
  /// **'Valores'**
  String get budgetDetailsValuesTitle;

  /// No description provided for @budgetDetailsClientTitle.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get budgetDetailsClientTitle;

  /// No description provided for @budgetDetailsClientName.
  ///
  /// In pt, this message translates to:
  /// **'Nome'**
  String get budgetDetailsClientName;

  /// No description provided for @budgetDetailsImagesTitle.
  ///
  /// In pt, this message translates to:
  /// **'Imagens ({count})'**
  String budgetDetailsImagesTitle(int count);

  /// No description provided for @budgetDetailsDamageTitle.
  ///
  /// In pt, this message translates to:
  /// **'Danos do Veículo'**
  String get budgetDetailsDamageTitle;

  /// No description provided for @budgetDetailsLegendTitle.
  ///
  /// In pt, this message translates to:
  /// **'Legenda:'**
  String get budgetDetailsLegendTitle;

  /// No description provided for @budgetDetailsLegendMaterials.
  ///
  /// In pt, this message translates to:
  /// **'Materiais: (A) Alumínio (+25%), (K) Cola (+30%), (P) Pintura'**
  String get budgetDetailsLegendMaterials;

  /// No description provided for @budgetEditTitle.
  ///
  /// In pt, this message translates to:
  /// **'Editar Orçamento'**
  String get budgetEditTitle;

  /// No description provided for @budgetEditPlateOrChassis.
  ///
  /// In pt, this message translates to:
  /// **'Preencha pelo menos a Placa ou o Chassi'**
  String get budgetEditPlateOrChassis;

  /// No description provided for @budgetEditUpdateFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao atualizar orçamento'**
  String get budgetEditUpdateFailed;

  /// No description provided for @budgetEditUpdateSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Orçamento atualizado com sucesso'**
  String get budgetEditUpdateSuccess;

  /// No description provided for @budgetEditUpdateError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao salvar'**
  String get budgetEditUpdateError;

  /// No description provided for @budgetEditVehicle.
  ///
  /// In pt, this message translates to:
  /// **'Veículo'**
  String get budgetEditVehicle;

  /// No description provided for @budgetEditRequired.
  ///
  /// In pt, this message translates to:
  /// **'Campo obrigatório'**
  String get budgetEditRequired;

  /// No description provided for @budgetEditPlate.
  ///
  /// In pt, this message translates to:
  /// **'Placa'**
  String get budgetEditPlate;

  /// No description provided for @budgetEditChassis.
  ///
  /// In pt, this message translates to:
  /// **'Chassi'**
  String get budgetEditChassis;

  /// No description provided for @budgetEditTotalValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor Total (€)'**
  String get budgetEditTotalValue;

  /// No description provided for @budgetEditTotalAw.
  ///
  /// In pt, this message translates to:
  /// **'Total AW'**
  String get budgetEditTotalAw;

  /// No description provided for @budgetEditSaveButton.
  ///
  /// In pt, this message translates to:
  /// **'Salvar Alterações'**
  String get budgetEditSaveButton;

  /// No description provided for @close.
  ///
  /// In pt, this message translates to:
  /// **'Fechar'**
  String get close;

  /// No description provided for @copy.
  ///
  /// In pt, this message translates to:
  /// **'Copiar'**
  String get copy;

  /// No description provided for @share.
  ///
  /// In pt, this message translates to:
  /// **'Compartilhar'**
  String get share;

  /// No description provided for @clientsNewClient.
  ///
  /// In pt, this message translates to:
  /// **'Novo Cliente'**
  String get clientsNewClient;

  /// No description provided for @clientsEditClient.
  ///
  /// In pt, this message translates to:
  /// **'Editar Cliente'**
  String get clientsEditClient;

  /// No description provided for @clientsName.
  ///
  /// In pt, this message translates to:
  /// **'Nome'**
  String get clientsName;

  /// No description provided for @clientsPleaseEnterName.
  ///
  /// In pt, this message translates to:
  /// **'Por favor, insira o nome'**
  String get clientsPleaseEnterName;

  /// No description provided for @clientsLocation.
  ///
  /// In pt, this message translates to:
  /// **'Localização'**
  String get clientsLocation;

  /// No description provided for @clientsPleaseEnterLocation.
  ///
  /// In pt, this message translates to:
  /// **'Por favor, insira a localização'**
  String get clientsPleaseEnterLocation;

  /// No description provided for @clientsCreatedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Cliente criado com sucesso'**
  String get clientsCreatedSuccess;

  /// No description provided for @clientsUpdatedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Cliente atualizado com sucesso'**
  String get clientsUpdatedSuccess;

  /// No description provided for @clientsDeleteClient.
  ///
  /// In pt, this message translates to:
  /// **'Excluir Cliente'**
  String get clientsDeleteClient;

  /// No description provided for @clientsConfirmDelete.
  ///
  /// In pt, this message translates to:
  /// **'Tem certeza de que deseja excluir'**
  String get clientsConfirmDelete;

  /// No description provided for @clientsDeletedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Cliente excluído com sucesso'**
  String get clientsDeletedSuccess;

  /// No description provided for @clientsSearchPlaceholder.
  ///
  /// In pt, this message translates to:
  /// **'Pesquisar por nome, localização...'**
  String get clientsSearchPlaceholder;

  /// No description provided for @clientsNoClientsFound.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum cliente encontrado'**
  String get clientsNoClientsFound;

  /// No description provided for @clientsNoClientsRegistered.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum cliente cadastrado'**
  String get clientsNoClientsRegistered;

  /// No description provided for @clientsAddFirstClient.
  ///
  /// In pt, this message translates to:
  /// **'Adicionar Primeiro Cliente'**
  String get clientsAddFirstClient;

  /// No description provided for @clientsClientSince.
  ///
  /// In pt, this message translates to:
  /// **'Cliente desde'**
  String get clientsClientSince;

  /// No description provided for @clientDetailsTitle.
  ///
  /// In pt, this message translates to:
  /// **'Detalhes do Cliente'**
  String get clientDetailsTitle;

  /// No description provided for @clientDetailsErrorLoading.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar dados'**
  String get clientDetailsErrorLoading;

  /// No description provided for @clientDetailsTryAgain.
  ///
  /// In pt, this message translates to:
  /// **'Tentar Novamente'**
  String get clientDetailsTryAgain;

  /// No description provided for @clientDetailsNotFound.
  ///
  /// In pt, this message translates to:
  /// **'Cliente não encontrado'**
  String get clientDetailsNotFound;

  /// No description provided for @clientDetailsClientSince.
  ///
  /// In pt, this message translates to:
  /// **'Cliente desde'**
  String get clientDetailsClientSince;

  /// No description provided for @clientDetailsTotalOrders.
  ///
  /// In pt, this message translates to:
  /// **'Total de Ordens'**
  String get clientDetailsTotalOrders;

  /// No description provided for @clientDetailsTotalRevenue.
  ///
  /// In pt, this message translates to:
  /// **'Receita Total'**
  String get clientDetailsTotalRevenue;

  /// No description provided for @clientDetailsCompletedOrders.
  ///
  /// In pt, this message translates to:
  /// **'Concluídas'**
  String get clientDetailsCompletedOrders;

  /// No description provided for @clientDetailsPendingOrders.
  ///
  /// In pt, this message translates to:
  /// **'Pendentes'**
  String get clientDetailsPendingOrders;

  /// No description provided for @clientDetailsServiceHistory.
  ///
  /// In pt, this message translates to:
  /// **'Histórico de Serviços'**
  String get clientDetailsServiceHistory;

  /// No description provided for @clientDetailsNoServices.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum serviço encontrado'**
  String get clientDetailsNoServices;

  /// No description provided for @clientDetailsBaseValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor base'**
  String get clientDetailsBaseValue;

  /// No description provided for @clientDetailsTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Técnico'**
  String get clientDetailsTechnician;

  /// No description provided for @clientDetailsChassis.
  ///
  /// In pt, this message translates to:
  /// **'Chassis'**
  String get clientDetailsChassis;

  /// No description provided for @clientDetailsAdminValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor administrativo'**
  String get clientDetailsAdminValue;

  /// No description provided for @soStatusInProgress.
  ///
  /// In pt, this message translates to:
  /// **'Em Andamento'**
  String get soStatusInProgress;

  /// No description provided for @soStatusCompleted.
  ///
  /// In pt, this message translates to:
  /// **'Concluído'**
  String get soStatusCompleted;

  /// No description provided for @soStatusPendingApproval.
  ///
  /// In pt, this message translates to:
  /// **'Aguardando Aprovação'**
  String get soStatusPendingApproval;

  /// No description provided for @soStatusApproved.
  ///
  /// In pt, this message translates to:
  /// **'Aprovado'**
  String get soStatusApproved;

  /// No description provided for @soStatusInvoiced.
  ///
  /// In pt, this message translates to:
  /// **'Faturado'**
  String get soStatusInvoiced;

  /// No description provided for @soStatusPaid.
  ///
  /// In pt, this message translates to:
  /// **'Pago'**
  String get soStatusPaid;

  /// No description provided for @soStatusAll.
  ///
  /// In pt, this message translates to:
  /// **'Todos'**
  String get soStatusAll;

  /// No description provided for @soTypeAmassado.
  ///
  /// In pt, this message translates to:
  /// **'Amassado'**
  String get soTypeAmassado;

  /// No description provided for @soTypeGranizo.
  ///
  /// In pt, this message translates to:
  /// **'Granizo'**
  String get soTypeGranizo;

  /// No description provided for @soTypeOutros.
  ///
  /// In pt, this message translates to:
  /// **'Outros'**
  String get soTypeOutros;

  /// No description provided for @soPartLeftMudguard.
  ///
  /// In pt, this message translates to:
  /// **'Para-lama Esquerdo'**
  String get soPartLeftMudguard;

  /// No description provided for @soPartHood.
  ///
  /// In pt, this message translates to:
  /// **'Capô'**
  String get soPartHood;

  /// No description provided for @soPartRightMudguard.
  ///
  /// In pt, this message translates to:
  /// **'Para-lama Direito'**
  String get soPartRightMudguard;

  /// No description provided for @soPartLeftColumn.
  ///
  /// In pt, this message translates to:
  /// **'Coluna Esquerda'**
  String get soPartLeftColumn;

  /// No description provided for @soPartRoof.
  ///
  /// In pt, this message translates to:
  /// **'Teto'**
  String get soPartRoof;

  /// No description provided for @soPartRightColumn.
  ///
  /// In pt, this message translates to:
  /// **'Coluna Direita'**
  String get soPartRightColumn;

  /// No description provided for @soPartLeftFrontDoor.
  ///
  /// In pt, this message translates to:
  /// **'Porta Dianteira Esquerda'**
  String get soPartLeftFrontDoor;

  /// No description provided for @soPartRightFrontDoor.
  ///
  /// In pt, this message translates to:
  /// **'Porta Dianteira Direita'**
  String get soPartRightFrontDoor;

  /// No description provided for @soPartLeftRearDoor.
  ///
  /// In pt, this message translates to:
  /// **'Porta Traseira Esquerda'**
  String get soPartLeftRearDoor;

  /// No description provided for @soPartUpperTrunk.
  ///
  /// In pt, this message translates to:
  /// **'Tampa Superior Mala'**
  String get soPartUpperTrunk;

  /// No description provided for @soPartRightRearDoor.
  ///
  /// In pt, this message translates to:
  /// **'Porta Traseira Direita'**
  String get soPartRightRearDoor;

  /// No description provided for @soPartLeftSide.
  ///
  /// In pt, this message translates to:
  /// **'Lateral Esquerda'**
  String get soPartLeftSide;

  /// No description provided for @soPartLowerTrunk.
  ///
  /// In pt, this message translates to:
  /// **'Tampa Inferior Mala'**
  String get soPartLowerTrunk;

  /// No description provided for @soPartRightSide.
  ///
  /// In pt, this message translates to:
  /// **'Lateral Direita'**
  String get soPartRightSide;

  /// No description provided for @soNoOrdersFilters.
  ///
  /// In pt, this message translates to:
  /// **'Nenhuma ordem encontrada com os filtros aplicados'**
  String get soNoOrdersFilters;

  /// No description provided for @soNoOrders.
  ///
  /// In pt, this message translates to:
  /// **'Nenhuma ordem de serviço'**
  String get soNoOrders;

  /// No description provided for @soClientNotFound.
  ///
  /// In pt, this message translates to:
  /// **'Cliente não encontrado'**
  String get soClientNotFound;

  /// No description provided for @soBaseValue.
  ///
  /// In pt, this message translates to:
  /// **'Base'**
  String get soBaseValue;

  /// No description provided for @soSearchPlaceholder.
  ///
  /// In pt, this message translates to:
  /// **'Buscar (placa, chassi, cliente, veículo)...'**
  String get soSearchPlaceholder;

  /// No description provided for @soFilters.
  ///
  /// In pt, this message translates to:
  /// **'Filtros'**
  String get soFilters;

  /// No description provided for @soClearFilters.
  ///
  /// In pt, this message translates to:
  /// **'Limpar filtros'**
  String get soClearFilters;

  /// No description provided for @soAdvancedFilters.
  ///
  /// In pt, this message translates to:
  /// **'Filtros Avançados'**
  String get soAdvancedFilters;

  /// No description provided for @soFilterStatus.
  ///
  /// In pt, this message translates to:
  /// **'Status'**
  String get soFilterStatus;

  /// No description provided for @soFilterClient.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get soFilterClient;

  /// No description provided for @soFilterTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Técnico'**
  String get soFilterTechnician;

  /// No description provided for @soFilterServiceType.
  ///
  /// In pt, this message translates to:
  /// **'Tipo de Serviço'**
  String get soFilterServiceType;

  /// No description provided for @soFilterDateFrom.
  ///
  /// In pt, this message translates to:
  /// **'Data De'**
  String get soFilterDateFrom;

  /// No description provided for @soFilterDateTo.
  ///
  /// In pt, this message translates to:
  /// **'Data Até'**
  String get soFilterDateTo;

  /// No description provided for @soFilterValueMin.
  ///
  /// In pt, this message translates to:
  /// **'Valor Mínimo (€)'**
  String get soFilterValueMin;

  /// No description provided for @soFilterValueMax.
  ///
  /// In pt, this message translates to:
  /// **'Valor Máximo (€)'**
  String get soFilterValueMax;

  /// No description provided for @soSorting.
  ///
  /// In pt, this message translates to:
  /// **'Ordenação'**
  String get soSorting;

  /// No description provided for @soSortDate.
  ///
  /// In pt, this message translates to:
  /// **'Data'**
  String get soSortDate;

  /// No description provided for @soSortClient.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get soSortClient;

  /// No description provided for @soSortTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Técnico'**
  String get soSortTechnician;

  /// No description provided for @soSortStatus.
  ///
  /// In pt, this message translates to:
  /// **'Status'**
  String get soSortStatus;

  /// No description provided for @soSortValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor'**
  String get soSortValue;

  /// No description provided for @soSortVehicle.
  ///
  /// In pt, this message translates to:
  /// **'Veículo'**
  String get soSortVehicle;

  /// No description provided for @soNewOrder.
  ///
  /// In pt, this message translates to:
  /// **'Nova Ordem de Serviço'**
  String get soNewOrder;

  /// No description provided for @soClientLabel.
  ///
  /// In pt, this message translates to:
  /// **'Cliente *'**
  String get soClientLabel;

  /// No description provided for @soVehicleLabel.
  ///
  /// In pt, this message translates to:
  /// **'Veículo *'**
  String get soVehicleLabel;

  /// No description provided for @soVehicleHint.
  ///
  /// In pt, this message translates to:
  /// **'Ex: BMW X5 2020'**
  String get soVehicleHint;

  /// No description provided for @soPlateLabel.
  ///
  /// In pt, this message translates to:
  /// **'Placa'**
  String get soPlateLabel;

  /// No description provided for @soPlateHint.
  ///
  /// In pt, this message translates to:
  /// **'AA-00-BB'**
  String get soPlateHint;

  /// No description provided for @soChassisLabel.
  ///
  /// In pt, this message translates to:
  /// **'Chassi'**
  String get soChassisLabel;

  /// No description provided for @soChassisHint.
  ///
  /// In pt, this message translates to:
  /// **'VIN'**
  String get soChassisHint;

  /// No description provided for @soDateLabel.
  ///
  /// In pt, this message translates to:
  /// **'Data'**
  String get soDateLabel;

  /// No description provided for @soServiceTypeLabel.
  ///
  /// In pt, this message translates to:
  /// **'Tipo de Serviço *'**
  String get soServiceTypeLabel;

  /// No description provided for @soWorkedPartsLabel.
  ///
  /// In pt, this message translates to:
  /// **'Peças Trabalhadas *'**
  String get soWorkedPartsLabel;

  /// No description provided for @soPartsSelect.
  ///
  /// In pt, this message translates to:
  /// **'Selecionar peças...'**
  String get soPartsSelect;

  /// No description provided for @soPartsSelected.
  ///
  /// In pt, this message translates to:
  /// **'peças selecionadas'**
  String get soPartsSelected;

  /// No description provided for @soPartsDialogTitle.
  ///
  /// In pt, this message translates to:
  /// **'Selecionar Peças Trabalhadas'**
  String get soPartsDialogTitle;

  /// No description provided for @soPartsConfirm.
  ///
  /// In pt, this message translates to:
  /// **'Confirmar'**
  String get soPartsConfirm;

  /// No description provided for @soAwCountLabel.
  ///
  /// In pt, this message translates to:
  /// **'AW (Granizo)'**
  String get soAwCountLabel;

  /// No description provided for @soAwCountHint.
  ///
  /// In pt, this message translates to:
  /// **'Número de AW'**
  String get soAwCountHint;

  /// No description provided for @soAwHelperText.
  ///
  /// In pt, this message translates to:
  /// **'O preço será calculado automaticamente: Adm = AW × 3.5 | Técnico = (Adm - 27%) × 40%'**
  String get soAwHelperText;

  /// No description provided for @soTechnicianLabel.
  ///
  /// In pt, this message translates to:
  /// **'Técnico Responsável *'**
  String get soTechnicianLabel;

  /// No description provided for @soCurrentUserSuffix.
  ///
  /// In pt, this message translates to:
  /// **'(Você)'**
  String get soCurrentUserSuffix;

  /// No description provided for @soServiceValueLabel.
  ///
  /// In pt, this message translates to:
  /// **'Valor do Serviço (€) *'**
  String get soServiceValueLabel;

  /// No description provided for @soServiceValueHint.
  ///
  /// In pt, this message translates to:
  /// **'0.00'**
  String get soServiceValueHint;

  /// No description provided for @soAdminValueLabel.
  ///
  /// In pt, this message translates to:
  /// **'Valor Admin (€)'**
  String get soAdminValueLabel;

  /// No description provided for @soNotesLabel.
  ///
  /// In pt, this message translates to:
  /// **'Observações'**
  String get soNotesLabel;

  /// No description provided for @soNotesHint.
  ///
  /// In pt, this message translates to:
  /// **'Notas adicionais sobre esta ordem de serviço'**
  String get soNotesHint;

  /// No description provided for @soImagesLabel.
  ///
  /// In pt, this message translates to:
  /// **'Imagens'**
  String get soImagesLabel;

  /// No description provided for @soImagesCount.
  ///
  /// In pt, this message translates to:
  /// **'Imagens ({count}/15) *'**
  String soImagesCount(Object count);

  /// No description provided for @soTakePhoto.
  ///
  /// In pt, this message translates to:
  /// **'Tirar foto'**
  String get soTakePhoto;

  /// No description provided for @soGallery.
  ///
  /// In pt, this message translates to:
  /// **'Galeria'**
  String get soGallery;

  /// No description provided for @soNoImages.
  ///
  /// In pt, this message translates to:
  /// **'Nenhuma imagem adicionada'**
  String get soNoImages;

  /// No description provided for @soCreateButton.
  ///
  /// In pt, this message translates to:
  /// **'Criar Ordem de Serviço'**
  String get soCreateButton;

  /// No description provided for @soCreatingButton.
  ///
  /// In pt, this message translates to:
  /// **'Criando...'**
  String get soCreatingButton;

  /// No description provided for @soSelectClient.
  ///
  /// In pt, this message translates to:
  /// **'Por favor, selecione um cliente'**
  String get soSelectClient;

  /// No description provided for @soFillRequired.
  ///
  /// In pt, this message translates to:
  /// **'Preencha os campos obrigatórios'**
  String get soFillRequired;

  /// No description provided for @soFillPlateOrChassis.
  ///
  /// In pt, this message translates to:
  /// **'Preencha placa ou chassi'**
  String get soFillPlateOrChassis;

  /// No description provided for @soSelectParts.
  ///
  /// In pt, this message translates to:
  /// **'Selecione as peças trabalhadas'**
  String get soSelectParts;

  /// No description provided for @soAddImage.
  ///
  /// In pt, this message translates to:
  /// **'Adicione pelo menos uma imagem'**
  String get soAddImage;

  /// No description provided for @soInvalidServiceValue.
  ///
  /// In pt, this message translates to:
  /// **'Por favor, insira um valor de serviço válido (número maior ou igual a 0)'**
  String get soInvalidServiceValue;

  /// No description provided for @soInvalidAdminValue.
  ///
  /// In pt, this message translates to:
  /// **'Por favor, insira um valor administrativo válido (número maior ou igual a 0)'**
  String get soInvalidAdminValue;

  /// No description provided for @soMaxImages.
  ///
  /// In pt, this message translates to:
  /// **'Máximo de 15 imagens'**
  String get soMaxImages;

  /// No description provided for @soErrorSelectImages.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao selecionar imagens'**
  String get soErrorSelectImages;

  /// No description provided for @soErrorCapturePhoto.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao capturar foto'**
  String get soErrorCapturePhoto;

  /// No description provided for @soErrorCreate.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao criar OS'**
  String get soErrorCreate;

  /// No description provided for @soErrorLoadData.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar dados'**
  String get soErrorLoadData;

  /// No description provided for @soCreateFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao criar ordem de serviço'**
  String get soCreateFailed;

  /// No description provided for @soSelectTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Selecione um técnico'**
  String get soSelectTechnician;

  /// No description provided for @soCreatedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Ordem criada com sucesso'**
  String get soCreatedSuccess;

  /// No description provided for @soOrderNumber.
  ///
  /// In pt, this message translates to:
  /// **'OS'**
  String get soOrderNumber;

  /// No description provided for @soEdit.
  ///
  /// In pt, this message translates to:
  /// **'Editar'**
  String get soEdit;

  /// No description provided for @soDelete.
  ///
  /// In pt, this message translates to:
  /// **'Excluir'**
  String get soDelete;

  /// No description provided for @soCurrentStatus.
  ///
  /// In pt, this message translates to:
  /// **'Status Atual'**
  String get soCurrentStatus;

  /// No description provided for @soChangeStatus.
  ///
  /// In pt, this message translates to:
  /// **'Alterar'**
  String get soChangeStatus;

  /// No description provided for @soChangeStatusDialog.
  ///
  /// In pt, this message translates to:
  /// **'Alterar Status'**
  String get soChangeStatusDialog;

  /// No description provided for @soSectionImages.
  ///
  /// In pt, this message translates to:
  /// **'Imagens'**
  String get soSectionImages;

  /// No description provided for @soSectionVehicleInfo.
  ///
  /// In pt, this message translates to:
  /// **'Informações do Veículo'**
  String get soSectionVehicleInfo;

  /// No description provided for @soSectionServiceInfo.
  ///
  /// In pt, this message translates to:
  /// **'Informações do Serviço'**
  String get soSectionServiceInfo;

  /// No description provided for @soSectionWorkedParts.
  ///
  /// In pt, this message translates to:
  /// **'Peças Trabalhadas'**
  String get soSectionWorkedParts;

  /// No description provided for @soSectionPeople.
  ///
  /// In pt, this message translates to:
  /// **'Pessoas'**
  String get soSectionPeople;

  /// No description provided for @soSectionNotes.
  ///
  /// In pt, this message translates to:
  /// **'Observações'**
  String get soSectionNotes;

  /// No description provided for @soInfoVehicle.
  ///
  /// In pt, this message translates to:
  /// **'Veículo'**
  String get soInfoVehicle;

  /// No description provided for @soInfoPlate.
  ///
  /// In pt, this message translates to:
  /// **'Placa'**
  String get soInfoPlate;

  /// No description provided for @soInfoChassis.
  ///
  /// In pt, this message translates to:
  /// **'Chassis'**
  String get soInfoChassis;

  /// No description provided for @soInfoDate.
  ///
  /// In pt, this message translates to:
  /// **'Data'**
  String get soInfoDate;

  /// No description provided for @soInfoCreatedAt.
  ///
  /// In pt, this message translates to:
  /// **'Criado em'**
  String get soInfoCreatedAt;

  /// No description provided for @soInfoServiceType.
  ///
  /// In pt, this message translates to:
  /// **'Tipo de Serviço'**
  String get soInfoServiceType;

  /// No description provided for @soInfoBaseValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor Base'**
  String get soInfoBaseValue;

  /// No description provided for @soInfoAdminValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor Admin'**
  String get soInfoAdminValue;

  /// No description provided for @soInfoAwCount.
  ///
  /// In pt, this message translates to:
  /// **'AW Count'**
  String get soInfoAwCount;

  /// No description provided for @soInfoClient.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get soInfoClient;

  /// No description provided for @soInfoTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Técnico'**
  String get soInfoTechnician;

  /// No description provided for @soDeleteDialogTitle.
  ///
  /// In pt, this message translates to:
  /// **'Excluir Ordem de Serviço'**
  String get soDeleteDialogTitle;

  /// No description provided for @soDeleteDialogMessage.
  ///
  /// In pt, this message translates to:
  /// **'Tem certeza que deseja excluir esta ordem de serviço? Esta ação não pode ser desfeita.'**
  String get soDeleteDialogMessage;

  /// No description provided for @soDeletedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Ordem de serviço excluída com sucesso'**
  String get soDeletedSuccess;

  /// No description provided for @soErrorDelete.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao excluir'**
  String get soErrorDelete;

  /// No description provided for @soStatusUpdated.
  ///
  /// In pt, this message translates to:
  /// **'Status atualizado com sucesso'**
  String get soStatusUpdated;

  /// No description provided for @soErrorStatusUpdate.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao atualizar status'**
  String get soErrorStatusUpdate;

  /// No description provided for @soErrorLoad.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar dados'**
  String get soErrorLoad;

  /// No description provided for @soTryAgain.
  ///
  /// In pt, this message translates to:
  /// **'Tentar Novamente'**
  String get soTryAgain;

  /// No description provided for @soNotFound.
  ///
  /// In pt, this message translates to:
  /// **'Ordem de serviço não encontrada'**
  String get soNotFound;

  /// No description provided for @soMaxImagesEdit.
  ///
  /// In pt, this message translates to:
  /// **'Máximo de 15 imagens permitido'**
  String get soMaxImagesEdit;

  /// No description provided for @dashboardLoadErrorBase.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar'**
  String get dashboardLoadErrorBase;

  /// No description provided for @dashboardNoData.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum dado disponível'**
  String get dashboardNoData;

  /// No description provided for @dashboardNoRevenueData.
  ///
  /// In pt, this message translates to:
  /// **'Sem dados de receita'**
  String get dashboardNoRevenueData;

  /// No description provided for @dashboardServiceDistribution.
  ///
  /// In pt, this message translates to:
  /// **'Distribuição de Serviços'**
  String get dashboardServiceDistribution;

  /// No description provided for @dashboardStatusDistribution.
  ///
  /// In pt, this message translates to:
  /// **'Status das Ordens'**
  String get dashboardStatusDistribution;

  /// No description provided for @dashboardRoleAdmin.
  ///
  /// In pt, this message translates to:
  /// **'Administrador'**
  String get dashboardRoleAdmin;

  /// No description provided for @dashboardRoleTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Técnico'**
  String get dashboardRoleTechnician;

  /// No description provided for @dashboardRoleManager.
  ///
  /// In pt, this message translates to:
  /// **'Gerente'**
  String get dashboardRoleManager;

  /// No description provided for @dashboardAdminTotalOrders.
  ///
  /// In pt, this message translates to:
  /// **'Total de Ordens'**
  String get dashboardAdminTotalOrders;

  /// No description provided for @dashboardAdminTotalRevenue.
  ///
  /// In pt, this message translates to:
  /// **'Receita Total'**
  String get dashboardAdminTotalRevenue;

  /// No description provided for @dashboardAdminTotalClients.
  ///
  /// In pt, this message translates to:
  /// **'Total de Clientes'**
  String get dashboardAdminTotalClients;

  /// No description provided for @dashboardAdminAvgServiceTime.
  ///
  /// In pt, this message translates to:
  /// **'Tempo Médio'**
  String get dashboardAdminAvgServiceTime;

  /// No description provided for @dashboardAdminTopTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Melhor Técnico'**
  String get dashboardAdminTopTechnician;

  /// No description provided for @dashboardAdminTopService.
  ///
  /// In pt, this message translates to:
  /// **'Serviço Principal'**
  String get dashboardAdminTopService;

  /// No description provided for @dashboardAdminRevenueChart.
  ///
  /// In pt, this message translates to:
  /// **'Evolução da Receita'**
  String get dashboardAdminRevenueChart;

  /// No description provided for @dashboardAdminRevenueChartSubtitle.
  ///
  /// In pt, this message translates to:
  /// **'Análise temporal'**
  String get dashboardAdminRevenueChartSubtitle;

  /// No description provided for @dashboardTechnicianMyStats.
  ///
  /// In pt, this message translates to:
  /// **'Minhas Estatísticas'**
  String get dashboardTechnicianMyStats;

  /// No description provided for @dashboardTechnicianOrdersCompleted.
  ///
  /// In pt, this message translates to:
  /// **'Ordens Concluídas'**
  String get dashboardTechnicianOrdersCompleted;

  /// No description provided for @dashboardTechnicianTotalEarned.
  ///
  /// In pt, this message translates to:
  /// **'Total Ganho'**
  String get dashboardTechnicianTotalEarned;

  /// No description provided for @dashboardTechnicianPendingPayment.
  ///
  /// In pt, this message translates to:
  /// **'Pagamento Pendente'**
  String get dashboardTechnicianPendingPayment;

  /// No description provided for @dashboardTechnicianTodaySchedules.
  ///
  /// In pt, this message translates to:
  /// **'Agendamentos de Hoje'**
  String get dashboardTechnicianTodaySchedules;

  /// No description provided for @dashboardTechnicianWeeklySchedule.
  ///
  /// In pt, this message translates to:
  /// **'Minha Agenda Semanal'**
  String get dashboardTechnicianWeeklySchedule;

  /// No description provided for @dashboardTechnicianNoSchedules.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum agendamento esta semana'**
  String get dashboardTechnicianNoSchedules;

  /// No description provided for @dashboardTechnicianClientFallback.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get dashboardTechnicianClientFallback;

  /// No description provided for @dashboardTechnicianLocationFallback.
  ///
  /// In pt, this message translates to:
  /// **'Local'**
  String get dashboardTechnicianLocationFallback;

  /// No description provided for @dashboardTechnicianServiceFallback.
  ///
  /// In pt, this message translates to:
  /// **'Serviço'**
  String get dashboardTechnicianServiceFallback;

  /// No description provided for @dashboardTechnicianClientUndefined.
  ///
  /// In pt, this message translates to:
  /// **'Cliente não definido'**
  String get dashboardTechnicianClientUndefined;

  /// No description provided for @dashboardManagerOverview.
  ///
  /// In pt, this message translates to:
  /// **'Visão Geral'**
  String get dashboardManagerOverview;

  /// No description provided for @dashboardManagerTotalTechnicians.
  ///
  /// In pt, this message translates to:
  /// **'Total de Técnicos'**
  String get dashboardManagerTotalTechnicians;

  /// No description provided for @dashboardPeriodToday.
  ///
  /// In pt, this message translates to:
  /// **'Hoje'**
  String get dashboardPeriodToday;

  /// No description provided for @dashboardPeriodThisWeek.
  ///
  /// In pt, this message translates to:
  /// **'Esta Semana'**
  String get dashboardPeriodThisWeek;

  /// No description provided for @dashboardPeriodThisMonth.
  ///
  /// In pt, this message translates to:
  /// **'Este Mês'**
  String get dashboardPeriodThisMonth;

  /// No description provided for @dashboardPeriodThisYear.
  ///
  /// In pt, this message translates to:
  /// **'Este Ano'**
  String get dashboardPeriodThisYear;

  /// No description provided for @dashboardWeekdaySunShort.
  ///
  /// In pt, this message translates to:
  /// **'Dom'**
  String get dashboardWeekdaySunShort;

  /// No description provided for @dashboardWeekdayMonShort.
  ///
  /// In pt, this message translates to:
  /// **'Seg'**
  String get dashboardWeekdayMonShort;

  /// No description provided for @dashboardWeekdayTueShort.
  ///
  /// In pt, this message translates to:
  /// **'Ter'**
  String get dashboardWeekdayTueShort;

  /// No description provided for @dashboardWeekdayWedShort.
  ///
  /// In pt, this message translates to:
  /// **'Qua'**
  String get dashboardWeekdayWedShort;

  /// No description provided for @dashboardWeekdayThuShort.
  ///
  /// In pt, this message translates to:
  /// **'Qui'**
  String get dashboardWeekdayThuShort;

  /// No description provided for @dashboardWeekdayFriShort.
  ///
  /// In pt, this message translates to:
  /// **'Sex'**
  String get dashboardWeekdayFriShort;

  /// No description provided for @dashboardWeekdaySatShort.
  ///
  /// In pt, this message translates to:
  /// **'Sáb'**
  String get dashboardWeekdaySatShort;

  /// No description provided for @dashboardStatusPendingApproval.
  ///
  /// In pt, this message translates to:
  /// **'Aguardando'**
  String get dashboardStatusPendingApproval;

  /// No description provided for @showValues.
  ///
  /// In pt, this message translates to:
  /// **'Mostrar Valores'**
  String get showValues;

  /// No description provided for @hideValues.
  ///
  /// In pt, this message translates to:
  /// **'Ocultar Valores'**
  String get hideValues;

  /// No description provided for @refresh.
  ///
  /// In pt, this message translates to:
  /// **'Atualizar'**
  String get refresh;

  /// No description provided for @noData.
  ///
  /// In pt, this message translates to:
  /// **'Sem dados'**
  String get noData;

  /// No description provided for @roleNotRecognized.
  ///
  /// In pt, this message translates to:
  /// **'Perfil não reconhecido'**
  String get roleNotRecognized;

  /// No description provided for @serverTemporarilyUnavailable.
  ///
  /// In pt, this message translates to:
  /// **'Servidor temporariamente indisponível'**
  String get serverTemporarilyUnavailable;

  /// No description provided for @hiddenValue.
  ///
  /// In pt, this message translates to:
  /// **'•••'**
  String get hiddenValue;

  /// No description provided for @dashboardLoadError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar: {error}'**
  String dashboardLoadError(String error);

  /// No description provided for @dashboardTotalOrders.
  ///
  /// In pt, this message translates to:
  /// **'Total de Ordens'**
  String get dashboardTotalOrders;

  /// No description provided for @dashboardCompletedOrders.
  ///
  /// In pt, this message translates to:
  /// **'Ordens Concluídas'**
  String get dashboardCompletedOrders;

  /// No description provided for @dashboardCompletionRate.
  ///
  /// In pt, this message translates to:
  /// **'{rate} concluídas'**
  String dashboardCompletionRate(String rate);

  /// No description provided for @dashboardAdminAvgTicket.
  ///
  /// In pt, this message translates to:
  /// **'Ticket Médio'**
  String get dashboardAdminAvgTicket;

  /// No description provided for @dashboardAdminRevenuePeriod7d.
  ///
  /// In pt, this message translates to:
  /// **'Últimos 7 dias'**
  String get dashboardAdminRevenuePeriod7d;

  /// No description provided for @dashboardAdminRevenuePeriod15d.
  ///
  /// In pt, this message translates to:
  /// **'Últimos 15 dias'**
  String get dashboardAdminRevenuePeriod15d;

  /// No description provided for @dashboardAdminRevenuePeriod30d.
  ///
  /// In pt, this message translates to:
  /// **'Últimos 30 dias'**
  String get dashboardAdminRevenuePeriod30d;

  /// No description provided for @dashboardServiceDistributionSubtitle.
  ///
  /// In pt, this message translates to:
  /// **'Por tipo de serviço'**
  String get dashboardServiceDistributionSubtitle;

  /// No description provided for @dashboardStatusDistributionSubtitle.
  ///
  /// In pt, this message translates to:
  /// **'Por status'**
  String get dashboardStatusDistributionSubtitle;

  /// No description provided for @dashboardTechnicianGreeting.
  ///
  /// In pt, this message translates to:
  /// **'Olá, {name}!'**
  String dashboardTechnicianGreeting(String name);

  /// No description provided for @dashboardTechnicianActivitiesToday.
  ///
  /// In pt, this message translates to:
  /// **'Suas atividades hoje'**
  String get dashboardTechnicianActivitiesToday;

  /// No description provided for @dashboardTechnicianSummary.
  ///
  /// In pt, this message translates to:
  /// **'{orders} agendamentos hoje • {value} concluídos esta semana'**
  String dashboardTechnicianSummary(int orders, int value);

  /// No description provided for @dashboardTechnicianMyServices.
  ///
  /// In pt, this message translates to:
  /// **'Meus Serviços'**
  String get dashboardTechnicianMyServices;

  /// No description provided for @dashboardTechnicianMyRevenue.
  ///
  /// In pt, this message translates to:
  /// **'Minha Receita'**
  String get dashboardTechnicianMyRevenue;

  /// No description provided for @dashboardTechnicianThisWeek.
  ///
  /// In pt, this message translates to:
  /// **'Esta Semana'**
  String get dashboardTechnicianThisWeek;

  /// No description provided for @dashboardTechnicianThisWeekCompleted.
  ///
  /// In pt, this message translates to:
  /// **'concluídos'**
  String get dashboardTechnicianThisWeekCompleted;

  /// No description provided for @dashboardTechnicianUpcoming.
  ///
  /// In pt, this message translates to:
  /// **'Próximos'**
  String get dashboardTechnicianUpcoming;

  /// No description provided for @dashboardTechnicianUpcomingTomorrow.
  ///
  /// In pt, this message translates to:
  /// **'Amanhã'**
  String get dashboardTechnicianUpcomingTomorrow;

  /// No description provided for @dashboardManagerInProgress.
  ///
  /// In pt, this message translates to:
  /// **'Em Andamento'**
  String get dashboardManagerInProgress;

  /// No description provided for @dashboardManagerServiceTypes.
  ///
  /// In pt, this message translates to:
  /// **'Tipos de Serviço'**
  String get dashboardManagerServiceTypes;

  /// No description provided for @appName.
  ///
  /// In pt, this message translates to:
  /// **'Euro Dent Experts'**
  String get appName;

  /// No description provided for @appNameUppercase.
  ///
  /// In pt, this message translates to:
  /// **'EURO DENT EXPERTS'**
  String get appNameUppercase;

  /// No description provided for @appTagline.
  ///
  /// In pt, this message translates to:
  /// **'Gestão de Serviços Automotivos'**
  String get appTagline;

  /// No description provided for @loginUsername.
  ///
  /// In pt, this message translates to:
  /// **'Usuário'**
  String get loginUsername;

  /// No description provided for @loginPassword.
  ///
  /// In pt, this message translates to:
  /// **'Senha'**
  String get loginPassword;

  /// No description provided for @loginUsernameFieldSemantic.
  ///
  /// In pt, this message translates to:
  /// **'Campo de nome de usuário'**
  String get loginUsernameFieldSemantic;

  /// No description provided for @loginPasswordFieldSemantic.
  ///
  /// In pt, this message translates to:
  /// **'Campo de senha'**
  String get loginPasswordFieldSemantic;

  /// No description provided for @loginButtonSemantic.
  ///
  /// In pt, this message translates to:
  /// **'Botão de login'**
  String get loginButtonSemantic;

  /// No description provided for @loginUsernameRequired.
  ///
  /// In pt, this message translates to:
  /// **'Por favor, insira seu usuário'**
  String get loginUsernameRequired;

  /// No description provided for @loginPasswordRequired.
  ///
  /// In pt, this message translates to:
  /// **'Por favor, insira sua senha'**
  String get loginPasswordRequired;

  /// No description provided for @loginErrorWithMessage.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao fazer login: {message}'**
  String loginErrorWithMessage(String message);

  /// No description provided for @loginSubmitButton.
  ///
  /// In pt, this message translates to:
  /// **'Entrar'**
  String get loginSubmitButton;

  /// No description provided for @financialRecordsTitle.
  ///
  /// In pt, this message translates to:
  /// **'Registros Financeiros'**
  String get financialRecordsTitle;

  /// No description provided for @paymentManagementTitle.
  ///
  /// In pt, this message translates to:
  /// **'Gestão de Pagamentos'**
  String get paymentManagementTitle;

  /// No description provided for @financialOverview.
  ///
  /// In pt, this message translates to:
  /// **'Visão Geral'**
  String get financialOverview;

  /// No description provided for @financialHistory.
  ///
  /// In pt, this message translates to:
  /// **'Histórico'**
  String get financialHistory;

  /// No description provided for @financialAnalytics.
  ///
  /// In pt, this message translates to:
  /// **'Análise'**
  String get financialAnalytics;

  /// No description provided for @invoicePayment.
  ///
  /// In pt, this message translates to:
  /// **'Faturar'**
  String get invoicePayment;

  /// No description provided for @paymentProcessed.
  ///
  /// In pt, this message translates to:
  /// **'Pagamento processado'**
  String get paymentProcessed;

  /// No description provided for @paymentProcessedDesc.
  ///
  /// In pt, this message translates to:
  /// **'O pagamento foi processado e os registros financeiros foram criados'**
  String get paymentProcessedDesc;

  /// No description provided for @invoiceIssuedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Fatura emitida com sucesso'**
  String get invoiceIssuedSuccess;

  /// No description provided for @paymentManagement.
  ///
  /// In pt, this message translates to:
  /// **'Gestão de Pagamentos'**
  String get paymentManagement;

  /// No description provided for @paymentRequests.
  ///
  /// In pt, this message translates to:
  /// **'Solicitações de Pagamento'**
  String get paymentRequests;

  /// No description provided for @paymentRequest.
  ///
  /// In pt, this message translates to:
  /// **'Solicitação de Pagamento'**
  String get paymentRequest;

  /// No description provided for @invoicedRequests.
  ///
  /// In pt, this message translates to:
  /// **'Solicitações Faturadas'**
  String get invoicedRequests;

  /// No description provided for @invoiceRequest.
  ///
  /// In pt, this message translates to:
  /// **'Faturar Solicitação'**
  String get invoiceRequest;

  /// No description provided for @invoicesTitle.
  ///
  /// In pt, this message translates to:
  /// **'Faturas'**
  String get invoicesTitle;

  /// No description provided for @invoicesSubtitle.
  ///
  /// In pt, this message translates to:
  /// **'Gerencie suas faturas fiscais'**
  String get invoicesSubtitle;

  /// No description provided for @invoiceDetails.
  ///
  /// In pt, this message translates to:
  /// **'Detalhes da Fatura'**
  String get invoiceDetails;

  /// No description provided for @invoiceStatusDraft.
  ///
  /// In pt, this message translates to:
  /// **'Rascunho'**
  String get invoiceStatusDraft;

  /// No description provided for @invoiceStatusIssued.
  ///
  /// In pt, this message translates to:
  /// **'Emitida'**
  String get invoiceStatusIssued;

  /// No description provided for @invoiceStatusPaid.
  ///
  /// In pt, this message translates to:
  /// **'Paga'**
  String get invoiceStatusPaid;

  /// No description provided for @invoiceStatusCancelled.
  ///
  /// In pt, this message translates to:
  /// **'Cancelada'**
  String get invoiceStatusCancelled;

  /// No description provided for @invoiceSerie.
  ///
  /// In pt, this message translates to:
  /// **'Série'**
  String get invoiceSerie;

  /// No description provided for @invoiceSubtotal.
  ///
  /// In pt, this message translates to:
  /// **'Subtotal'**
  String get invoiceSubtotal;

  /// No description provided for @invoiceVat.
  ///
  /// In pt, this message translates to:
  /// **'IVA'**
  String get invoiceVat;

  /// No description provided for @invoiceNotes.
  ///
  /// In pt, this message translates to:
  /// **'Observações'**
  String get invoiceNotes;

  /// No description provided for @paymentDate.
  ///
  /// In pt, this message translates to:
  /// **'Data de Pagamento'**
  String get paymentDate;

  /// No description provided for @invoiceCreatedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Fatura criada com sucesso'**
  String get invoiceCreatedSuccess;

  /// No description provided for @invoiceUpdatedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Fatura atualizada com sucesso'**
  String get invoiceUpdatedSuccess;

  /// No description provided for @invoiceCancelledSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Fatura cancelada com sucesso'**
  String get invoiceCancelledSuccess;

  /// No description provided for @invoiceCreatedAt.
  ///
  /// In pt, this message translates to:
  /// **'Criada em'**
  String get invoiceCreatedAt;

  /// No description provided for @last6Months.
  ///
  /// In pt, this message translates to:
  /// **'últimos 6 meses'**
  String get last6Months;

  /// No description provided for @actionCancelSchedule.
  ///
  /// In pt, this message translates to:
  /// **'Cancelar'**
  String get actionCancelSchedule;

  /// No description provided for @actionConfirm.
  ///
  /// In pt, this message translates to:
  /// **'Confirmar'**
  String get actionConfirm;

  /// No description provided for @actionMarkCompleted.
  ///
  /// In pt, this message translates to:
  /// **'Marcar como Concluído'**
  String get actionMarkCompleted;

  /// No description provided for @actions.
  ///
  /// In pt, this message translates to:
  /// **'Ações'**
  String get actions;

  /// No description provided for @currentStatus.
  ///
  /// In pt, this message translates to:
  /// **'Status Atual'**
  String get currentStatus;

  /// No description provided for @formClient.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get formClient;

  /// No description provided for @formDate.
  ///
  /// In pt, this message translates to:
  /// **'Data'**
  String get formDate;

  /// No description provided for @formLocation.
  ///
  /// In pt, this message translates to:
  /// **'Local do Atendimento'**
  String get formLocation;

  /// No description provided for @formLocationPlaceholder.
  ///
  /// In pt, this message translates to:
  /// **'Local do atendimento'**
  String get formLocationPlaceholder;

  /// No description provided for @formNotes.
  ///
  /// In pt, this message translates to:
  /// **'Observações'**
  String get formNotes;

  /// No description provided for @formNotesPlaceholder.
  ///
  /// In pt, this message translates to:
  /// **'Observações adicionais'**
  String get formNotesPlaceholder;

  /// No description provided for @formPeriod.
  ///
  /// In pt, this message translates to:
  /// **'Período'**
  String get formPeriod;

  /// No description provided for @formPlate.
  ///
  /// In pt, this message translates to:
  /// **'Placa'**
  String get formPlate;

  /// No description provided for @formPlatePlaceholder.
  ///
  /// In pt, this message translates to:
  /// **'Ex: ABC-1234'**
  String get formPlatePlaceholder;

  /// No description provided for @formServiceType.
  ///
  /// In pt, this message translates to:
  /// **'Tipo de Serviço'**
  String get formServiceType;

  /// No description provided for @formTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Técnico'**
  String get formTechnician;

  /// No description provided for @formVehicle.
  ///
  /// In pt, this message translates to:
  /// **'Veículo'**
  String get formVehicle;

  /// No description provided for @formVehiclePlaceholder.
  ///
  /// In pt, this message translates to:
  /// **'Ex: VW Golf'**
  String get formVehiclePlaceholder;

  /// No description provided for @locationClient.
  ///
  /// In pt, this message translates to:
  /// **'Localização do Cliente'**
  String get locationClient;

  /// No description provided for @notAvailable.
  ///
  /// In pt, this message translates to:
  /// **'N/D'**
  String get notAvailable;

  /// No description provided for @periodAfternoon.
  ///
  /// In pt, this message translates to:
  /// **'Tarde'**
  String get periodAfternoon;

  /// No description provided for @periodFullDay.
  ///
  /// In pt, this message translates to:
  /// **'Dia Inteiro'**
  String get periodFullDay;

  /// No description provided for @periodMorning.
  ///
  /// In pt, this message translates to:
  /// **'Manhã'**
  String get periodMorning;

  /// No description provided for @scheduleDetails.
  ///
  /// In pt, this message translates to:
  /// **'Detalhes do Agendamento'**
  String get scheduleDetails;

  /// No description provided for @schedulingCancelSchedule.
  ///
  /// In pt, this message translates to:
  /// **'Cancelar Agendamento'**
  String get schedulingCancelSchedule;

  /// No description provided for @schedulingConfirmSchedule.
  ///
  /// In pt, this message translates to:
  /// **'Confirmar Agendamento'**
  String get schedulingConfirmSchedule;

  /// No description provided for @schedulingCreatedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Agendamento criado com sucesso!'**
  String get schedulingCreatedSuccess;

  /// No description provided for @schedulingCreateError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao criar agendamento'**
  String get schedulingCreateError;

  /// No description provided for @schedulingCreateSchedule.
  ///
  /// In pt, this message translates to:
  /// **'Criar Agendamento'**
  String get schedulingCreateSchedule;

  /// No description provided for @schedulingLoadError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar dados'**
  String get schedulingLoadError;

  /// No description provided for @schedulingSelectClient.
  ///
  /// In pt, this message translates to:
  /// **'Selecione o cliente'**
  String get schedulingSelectClient;

  /// No description provided for @schedulingSelectTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Selecione o técnico'**
  String get schedulingSelectTechnician;

  /// No description provided for @schedulingStatusUpdatedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Status atualizado com sucesso!'**
  String get schedulingStatusUpdatedSuccess;

  /// No description provided for @schedulingUpdateError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao atualizar status'**
  String get schedulingUpdateError;

  /// No description provided for @serviceLocation.
  ///
  /// In pt, this message translates to:
  /// **'Local do Atendimento'**
  String get serviceLocation;

  /// No description provided for @accessDenied.
  ///
  /// In pt, this message translates to:
  /// **'Acesso Negado'**
  String get accessDenied;

  /// No description provided for @actionApproved.
  ///
  /// In pt, this message translates to:
  /// **'Aprovado'**
  String get actionApproved;

  /// No description provided for @actionCreated.
  ///
  /// In pt, this message translates to:
  /// **'Criado'**
  String get actionCreated;

  /// No description provided for @actionDeleted.
  ///
  /// In pt, this message translates to:
  /// **'Excluído'**
  String get actionDeleted;

  /// No description provided for @actionLogin.
  ///
  /// In pt, this message translates to:
  /// **'Login'**
  String get actionLogin;

  /// No description provided for @actionLogout.
  ///
  /// In pt, this message translates to:
  /// **'Logout'**
  String get actionLogout;

  /// No description provided for @actionRejected.
  ///
  /// In pt, this message translates to:
  /// **'Rejeitado'**
  String get actionRejected;

  /// No description provided for @actionStatusChanged.
  ///
  /// In pt, this message translates to:
  /// **'Status Alterado'**
  String get actionStatusChanged;

  /// No description provided for @actionType.
  ///
  /// In pt, this message translates to:
  /// **'Tipo de Ação'**
  String get actionType;

  /// No description provided for @actionUpdated.
  ///
  /// In pt, this message translates to:
  /// **'Atualizado'**
  String get actionUpdated;

  /// No description provided for @adminAccessRequired.
  ///
  /// In pt, this message translates to:
  /// **'Somente administradores podem acessar a trilha de auditoria'**
  String get adminAccessRequired;

  /// No description provided for @applyFilters.
  ///
  /// In pt, this message translates to:
  /// **'Aplicar Filtros'**
  String get applyFilters;

  /// No description provided for @auditTimeline.
  ///
  /// In pt, this message translates to:
  /// **'Linha do Tempo'**
  String get auditTimeline;

  /// No description provided for @avgOrderValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor Médio'**
  String get avgOrderValue;

  /// No description provided for @changes.
  ///
  /// In pt, this message translates to:
  /// **'Alterações'**
  String get changes;

  /// No description provided for @chartRevenueEvolution.
  ///
  /// In pt, this message translates to:
  /// **'Evolução da Receita'**
  String get chartRevenueEvolution;

  /// No description provided for @chartServiceDistribution.
  ///
  /// In pt, this message translates to:
  /// **'Distribuição de Serviços'**
  String get chartServiceDistribution;

  /// No description provided for @chartTechnicianPerformance.
  ///
  /// In pt, this message translates to:
  /// **'Performance dos Técnicos'**
  String get chartTechnicianPerformance;

  /// No description provided for @chartTrends.
  ///
  /// In pt, this message translates to:
  /// **'Tendências'**
  String get chartTrends;

  /// No description provided for @critical.
  ///
  /// In pt, this message translates to:
  /// **'CRÍTICO'**
  String get critical;

  /// No description provided for @criticalActions.
  ///
  /// In pt, this message translates to:
  /// **'Ações Críticas'**
  String get criticalActions;

  /// No description provided for @dateRange.
  ///
  /// In pt, this message translates to:
  /// **'Período'**
  String get dateRange;

  /// No description provided for @entityBudget.
  ///
  /// In pt, this message translates to:
  /// **'Orçamento'**
  String get entityBudget;

  /// No description provided for @entityClient.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get entityClient;

  /// No description provided for @entityFinancialRecord.
  ///
  /// In pt, this message translates to:
  /// **'Registro Financeiro'**
  String get entityFinancialRecord;

  /// No description provided for @entityId.
  ///
  /// In pt, this message translates to:
  /// **'ID'**
  String get entityId;

  /// No description provided for @entityPaymentRequest.
  ///
  /// In pt, this message translates to:
  /// **'Solicitação de Pagamento'**
  String get entityPaymentRequest;

  /// No description provided for @entityServiceOrder.
  ///
  /// In pt, this message translates to:
  /// **'Ordem de Serviço'**
  String get entityServiceOrder;

  /// No description provided for @entitySystem.
  ///
  /// In pt, this message translates to:
  /// **'Sistema'**
  String get entitySystem;

  /// No description provided for @entityType.
  ///
  /// In pt, this message translates to:
  /// **'Tipo de Entidade'**
  String get entityType;

  /// No description provided for @entityUser.
  ///
  /// In pt, this message translates to:
  /// **'Usuário'**
  String get entityUser;

  /// No description provided for @errorLoading.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar dados'**
  String get errorLoading;

  /// No description provided for @filterClient.
  ///
  /// In pt, this message translates to:
  /// **'Filtrar por Cliente'**
  String get filterClient;

  /// No description provided for @filterDateFrom.
  ///
  /// In pt, this message translates to:
  /// **'Data Inicial'**
  String get filterDateFrom;

  /// No description provided for @filterDateTo.
  ///
  /// In pt, this message translates to:
  /// **'Data Final'**
  String get filterDateTo;

  /// No description provided for @filterPeriod.
  ///
  /// In pt, this message translates to:
  /// **'Período'**
  String get filterPeriod;

  /// No description provided for @filterServiceType.
  ///
  /// In pt, this message translates to:
  /// **'Tipo de Serviço'**
  String get filterServiceType;

  /// No description provided for @filterStatus.
  ///
  /// In pt, this message translates to:
  /// **'Status'**
  String get filterStatus;

  /// No description provided for @filterTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Técnico'**
  String get filterTechnician;

  /// No description provided for @filterValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor'**
  String get filterValue;

  /// No description provided for @filterValueMax.
  ///
  /// In pt, this message translates to:
  /// **'Valor Máximo'**
  String get filterValueMax;

  /// No description provided for @filterValueMin.
  ///
  /// In pt, this message translates to:
  /// **'Valor Mínimo'**
  String get filterValueMin;

  /// No description provided for @kpiAvgServiceTime.
  ///
  /// In pt, this message translates to:
  /// **'Tempo Médio'**
  String get kpiAvgServiceTime;

  /// No description provided for @kpiClientSatisfaction.
  ///
  /// In pt, this message translates to:
  /// **'Satisfação'**
  String get kpiClientSatisfaction;

  /// No description provided for @kpiCompletionRate.
  ///
  /// In pt, this message translates to:
  /// **'Taxa de Conclusão'**
  String get kpiCompletionRate;

  /// No description provided for @kpiTopClient.
  ///
  /// In pt, this message translates to:
  /// **'Top Cliente'**
  String get kpiTopClient;

  /// No description provided for @kpiTopService.
  ///
  /// In pt, this message translates to:
  /// **'Serviço Principal'**
  String get kpiTopService;

  /// No description provided for @kpiTopTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Top Técnico'**
  String get kpiTopTechnician;

  /// No description provided for @kpiTotalOrders.
  ///
  /// In pt, this message translates to:
  /// **'Total de Ordens'**
  String get kpiTotalOrders;

  /// No description provided for @kpiTotalRevenue.
  ///
  /// In pt, this message translates to:
  /// **'Receita Total'**
  String get kpiTotalRevenue;

  /// No description provided for @loadingReports.
  ///
  /// In pt, this message translates to:
  /// **'Carregando relatórios...'**
  String get loadingReports;

  /// No description provided for @metadata.
  ///
  /// In pt, this message translates to:
  /// **'Metadados'**
  String get metadata;

  /// No description provided for @next.
  ///
  /// In pt, this message translates to:
  /// **'Próximo'**
  String get next;

  /// No description provided for @noAuditLogs.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum log disponível'**
  String get noAuditLogs;

  /// No description provided for @ofPreposition.
  ///
  /// In pt, this message translates to:
  /// **'de'**
  String get ofPreposition;

  /// No description provided for @page.
  ///
  /// In pt, this message translates to:
  /// **'Página'**
  String get page;

  /// No description provided for @pageOf.
  ///
  /// In pt, this message translates to:
  /// **'de'**
  String get pageOf;

  /// No description provided for @previous.
  ///
  /// In pt, this message translates to:
  /// **'Anterior'**
  String get previous;

  /// No description provided for @reportNoData.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum dado disponível'**
  String get reportNoData;

  /// No description provided for @reportPeriodMonth.
  ///
  /// In pt, this message translates to:
  /// **'Mês'**
  String get reportPeriodMonth;

  /// No description provided for @reportPeriodQuarter.
  ///
  /// In pt, this message translates to:
  /// **'Trimestre'**
  String get reportPeriodQuarter;

  /// No description provided for @reportPeriodWeek.
  ///
  /// In pt, this message translates to:
  /// **'Semana'**
  String get reportPeriodWeek;

  /// No description provided for @reportPeriodYear.
  ///
  /// In pt, this message translates to:
  /// **'Ano'**
  String get reportPeriodYear;

  /// No description provided for @reportsNavigation.
  ///
  /// In pt, this message translates to:
  /// **'Navegação de Relatórios'**
  String get reportsNavigation;

  /// No description provided for @resetFilters.
  ///
  /// In pt, this message translates to:
  /// **'Limpar Filtros'**
  String get resetFilters;

  /// No description provided for @selectDate.
  ///
  /// In pt, this message translates to:
  /// **'Selecionar Data'**
  String get selectDate;

  /// No description provided for @showCriticalOnly.
  ///
  /// In pt, this message translates to:
  /// **'Somente Críticos'**
  String get showCriticalOnly;

  /// No description provided for @tabClientsReport.
  ///
  /// In pt, this message translates to:
  /// **'Clientes'**
  String get tabClientsReport;

  /// No description provided for @tabFinancials.
  ///
  /// In pt, this message translates to:
  /// **'Financeiro'**
  String get tabFinancials;

  /// No description provided for @tabServices.
  ///
  /// In pt, this message translates to:
  /// **'Serviços'**
  String get tabServices;

  /// No description provided for @todayLogs.
  ///
  /// In pt, this message translates to:
  /// **'Logs de Hoje'**
  String get todayLogs;

  /// No description provided for @totalItems.
  ///
  /// In pt, this message translates to:
  /// **'Total de Itens'**
  String get totalItems;

  /// No description provided for @totalLogs.
  ///
  /// In pt, this message translates to:
  /// **'Total de Logs'**
  String get totalLogs;

  /// No description provided for @unknown.
  ///
  /// In pt, this message translates to:
  /// **'Desconhecido'**
  String get unknown;

  /// No description provided for @userDetails.
  ///
  /// In pt, this message translates to:
  /// **'Detalhes do Usuário'**
  String get userDetails;

  /// No description provided for @userFilter.
  ///
  /// In pt, this message translates to:
  /// **'Usuário'**
  String get userFilter;

  /// No description provided for @weekLogs.
  ///
  /// In pt, this message translates to:
  /// **'Logs da Semana'**
  String get weekLogs;

  /// No description provided for @settingsTabProfile.
  ///
  /// In pt, this message translates to:
  /// **'Perfil'**
  String get settingsTabProfile;

  /// No description provided for @settingsTabPassword.
  ///
  /// In pt, this message translates to:
  /// **'Senha'**
  String get settingsTabPassword;

  /// No description provided for @settingsTabUsers.
  ///
  /// In pt, this message translates to:
  /// **'Usuários'**
  String get settingsTabUsers;

  /// No description provided for @settingsTabManagers.
  ///
  /// In pt, this message translates to:
  /// **'Gestores'**
  String get settingsTabManagers;

  /// No description provided for @settingsTabCompany.
  ///
  /// In pt, this message translates to:
  /// **'Empresa'**
  String get settingsTabCompany;

  /// No description provided for @settingsTabBackup.
  ///
  /// In pt, this message translates to:
  /// **'Backup'**
  String get settingsTabBackup;

  /// No description provided for @settingsProfileTitle.
  ///
  /// In pt, this message translates to:
  /// **'Meu Perfil'**
  String get settingsProfileTitle;

  /// No description provided for @settingsProfileRole.
  ///
  /// In pt, this message translates to:
  /// **'Função'**
  String get settingsProfileRole;

  /// No description provided for @settingsProfileName.
  ///
  /// In pt, this message translates to:
  /// **'Nome'**
  String get settingsProfileName;

  /// No description provided for @settingsProfileUsername.
  ///
  /// In pt, this message translates to:
  /// **'Usuário'**
  String get settingsProfileUsername;

  /// No description provided for @settingsProfileNameRequired.
  ///
  /// In pt, this message translates to:
  /// **'Nome é obrigatório'**
  String get settingsProfileNameRequired;

  /// No description provided for @settingsProfileUsernameRequired.
  ///
  /// In pt, this message translates to:
  /// **'Usuário é obrigatório'**
  String get settingsProfileUsernameRequired;

  /// No description provided for @settingsProfileSaveButton.
  ///
  /// In pt, this message translates to:
  /// **'Salvar Perfil'**
  String get settingsProfileSaveButton;

  /// No description provided for @settingsProfileSaving.
  ///
  /// In pt, this message translates to:
  /// **'Salvando...'**
  String get settingsProfileSaving;

  /// No description provided for @settingsProfileSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Perfil atualizado com sucesso'**
  String get settingsProfileSuccess;

  /// No description provided for @settingsProfileError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao atualizar perfil'**
  String get settingsProfileError;

  /// No description provided for @settingsPasswordTitle.
  ///
  /// In pt, this message translates to:
  /// **'Alterar Senha'**
  String get settingsPasswordTitle;

  /// No description provided for @settingsPasswordCurrent.
  ///
  /// In pt, this message translates to:
  /// **'Senha Atual'**
  String get settingsPasswordCurrent;

  /// No description provided for @settingsPasswordNew.
  ///
  /// In pt, this message translates to:
  /// **'Nova Senha'**
  String get settingsPasswordNew;

  /// No description provided for @settingsPasswordConfirm.
  ///
  /// In pt, this message translates to:
  /// **'Confirmar Nova Senha'**
  String get settingsPasswordConfirm;

  /// No description provided for @settingsPasswordFieldRequired.
  ///
  /// In pt, this message translates to:
  /// **'Campo obrigatório'**
  String get settingsPasswordFieldRequired;

  /// No description provided for @settingsPasswordMinLength.
  ///
  /// In pt, this message translates to:
  /// **'A senha deve ter no mínimo 6 caracteres'**
  String get settingsPasswordMinLength;

  /// No description provided for @settingsPasswordMismatch.
  ///
  /// In pt, this message translates to:
  /// **'As senhas não conferem'**
  String get settingsPasswordMismatch;

  /// No description provided for @settingsPasswordChangeButton.
  ///
  /// In pt, this message translates to:
  /// **'Alterar Senha'**
  String get settingsPasswordChangeButton;

  /// No description provided for @settingsPasswordChanging.
  ///
  /// In pt, this message translates to:
  /// **'Alterando...'**
  String get settingsPasswordChanging;

  /// No description provided for @settingsPasswordSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Senha alterada com sucesso'**
  String get settingsPasswordSuccess;

  /// No description provided for @settingsPasswordError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao alterar senha'**
  String get settingsPasswordError;

  /// No description provided for @settingsUsersConfirmDelete.
  ///
  /// In pt, this message translates to:
  /// **'Confirmar Exclusão'**
  String get settingsUsersConfirmDelete;

  /// No description provided for @settingsUsersConfirmMessage.
  ///
  /// In pt, this message translates to:
  /// **'Tem certeza que deseja excluir este usuário?'**
  String get settingsUsersConfirmMessage;

  /// No description provided for @settingsUsersCancel.
  ///
  /// In pt, this message translates to:
  /// **'Cancelar'**
  String get settingsUsersCancel;

  /// No description provided for @settingsUsersDelete.
  ///
  /// In pt, this message translates to:
  /// **'Excluir'**
  String get settingsUsersDelete;

  /// No description provided for @settingsUsersDeleteSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Usuário excluído com sucesso'**
  String get settingsUsersDeleteSuccess;

  /// No description provided for @settingsUsersDeleteError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao excluir usuário'**
  String get settingsUsersDeleteError;

  /// No description provided for @settingsUsersLoadError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar usuários'**
  String get settingsUsersLoadError;

  /// No description provided for @settingsUsersEditTitle.
  ///
  /// In pt, this message translates to:
  /// **'Editar Usuário'**
  String get settingsUsersEditTitle;

  /// No description provided for @settingsUsersNewTitle.
  ///
  /// In pt, this message translates to:
  /// **'Novo Usuário'**
  String get settingsUsersNewTitle;

  /// No description provided for @settingsUsersName.
  ///
  /// In pt, this message translates to:
  /// **'Nome'**
  String get settingsUsersName;

  /// No description provided for @settingsUsersUsername.
  ///
  /// In pt, this message translates to:
  /// **'Usuário'**
  String get settingsUsersUsername;

  /// No description provided for @settingsUsersPassword.
  ///
  /// In pt, this message translates to:
  /// **'Senha'**
  String get settingsUsersPassword;

  /// No description provided for @settingsUsersRole.
  ///
  /// In pt, this message translates to:
  /// **'Função'**
  String get settingsUsersRole;

  /// No description provided for @settingsUsersRoleAdmin.
  ///
  /// In pt, this message translates to:
  /// **'Administrador'**
  String get settingsUsersRoleAdmin;

  /// No description provided for @settingsUsersRoleTech.
  ///
  /// In pt, this message translates to:
  /// **'Técnico'**
  String get settingsUsersRoleTech;

  /// No description provided for @settingsUsersNoUsers.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum usuário encontrado'**
  String get settingsUsersNoUsers;

  /// No description provided for @settingsManagersEdit.
  ///
  /// In pt, this message translates to:
  /// **'Editar'**
  String get settingsManagersEdit;

  /// No description provided for @settingsManagersNew.
  ///
  /// In pt, this message translates to:
  /// **'Novo Gestor'**
  String get settingsManagersNew;

  /// No description provided for @settingsManagersDelete.
  ///
  /// In pt, this message translates to:
  /// **'Excluir'**
  String get settingsManagersDelete;

  /// No description provided for @settingsManagersConfirmDelete.
  ///
  /// In pt, this message translates to:
  /// **'Confirmar Exclusão'**
  String get settingsManagersConfirmDelete;

  /// No description provided for @settingsManagersConfirmMessage.
  ///
  /// In pt, this message translates to:
  /// **'Tem certeza que deseja excluir este gestor?'**
  String get settingsManagersConfirmMessage;

  /// No description provided for @settingsManagersDeleteSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Gestor excluído com sucesso'**
  String get settingsManagersDeleteSuccess;

  /// No description provided for @settingsManagersDeleteError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao excluir gestor'**
  String get settingsManagersDeleteError;

  /// No description provided for @settingsManagersLoadError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar gestores'**
  String get settingsManagersLoadError;

  /// No description provided for @settingsManagersName.
  ///
  /// In pt, this message translates to:
  /// **'Razão Social'**
  String get settingsManagersName;

  /// No description provided for @settingsManagersEmail.
  ///
  /// In pt, this message translates to:
  /// **'Email Faturas'**
  String get settingsManagersEmail;

  /// No description provided for @settingsManagersPhone.
  ///
  /// In pt, this message translates to:
  /// **'Telefone'**
  String get settingsManagersPhone;

  /// No description provided for @settingsManagersNIF.
  ///
  /// In pt, this message translates to:
  /// **'NIF'**
  String get settingsManagersNIF;

  /// No description provided for @settingsManagersAddress.
  ///
  /// In pt, this message translates to:
  /// **'Morada'**
  String get settingsManagersAddress;

  /// No description provided for @settingsManagersCity.
  ///
  /// In pt, this message translates to:
  /// **'Cidade'**
  String get settingsManagersCity;

  /// No description provided for @settingsManagersPostalCode.
  ///
  /// In pt, this message translates to:
  /// **'Código Postal'**
  String get settingsManagersPostalCode;

  /// No description provided for @settingsManagersClientAccess.
  ///
  /// In pt, this message translates to:
  /// **'Acesso aos Clientes'**
  String get settingsManagersClientAccess;

  /// No description provided for @settingsManagersNoClients.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum cliente disponível'**
  String get settingsManagersNoClients;

  /// No description provided for @settingsManagersNoManagers.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum gestor encontrado'**
  String get settingsManagersNoManagers;

  /// No description provided for @settingsCompanyTitle.
  ///
  /// In pt, this message translates to:
  /// **'Dados da Empresa'**
  String get settingsCompanyTitle;

  /// No description provided for @settingsCompanyName.
  ///
  /// In pt, this message translates to:
  /// **'Nome'**
  String get settingsCompanyName;

  /// No description provided for @settingsCompanyNIF.
  ///
  /// In pt, this message translates to:
  /// **'NIF'**
  String get settingsCompanyNIF;

  /// No description provided for @settingsCompanyAddress.
  ///
  /// In pt, this message translates to:
  /// **'Morada'**
  String get settingsCompanyAddress;

  /// No description provided for @settingsCompanyCity.
  ///
  /// In pt, this message translates to:
  /// **'Cidade'**
  String get settingsCompanyCity;

  /// No description provided for @settingsCompanyPostalCode.
  ///
  /// In pt, this message translates to:
  /// **'Código Postal'**
  String get settingsCompanyPostalCode;

  /// No description provided for @settingsCompanyPhone.
  ///
  /// In pt, this message translates to:
  /// **'Telefone'**
  String get settingsCompanyPhone;

  /// No description provided for @settingsCompanyEmail.
  ///
  /// In pt, this message translates to:
  /// **'Email'**
  String get settingsCompanyEmail;

  /// No description provided for @settingsCompanyVatRate.
  ///
  /// In pt, this message translates to:
  /// **'Taxa de IVA Padrão'**
  String get settingsCompanyVatRate;

  /// No description provided for @settingsCompanyBankData.
  ///
  /// In pt, this message translates to:
  /// **'Dados Bancários'**
  String get settingsCompanyBankData;

  /// No description provided for @settingsCompanyBankName.
  ///
  /// In pt, this message translates to:
  /// **'Banco'**
  String get settingsCompanyBankName;

  /// No description provided for @settingsCompanyBankAccount.
  ///
  /// In pt, this message translates to:
  /// **'Conta'**
  String get settingsCompanyBankAccount;

  /// No description provided for @settingsCompanyIBAN.
  ///
  /// In pt, this message translates to:
  /// **'IBAN'**
  String get settingsCompanyIBAN;

  /// No description provided for @settingsCompanySWIFT.
  ///
  /// In pt, this message translates to:
  /// **'SWIFT/BIC'**
  String get settingsCompanySWIFT;

  /// No description provided for @settingsCompanyFiscalTitle.
  ///
  /// In pt, this message translates to:
  /// **'Dados Fiscais'**
  String get settingsCompanyFiscalTitle;

  /// No description provided for @settingsCompanyFiscalReason.
  ///
  /// In pt, this message translates to:
  /// **'Art.º 40º do CIVA'**
  String get settingsCompanyFiscalReason;

  /// No description provided for @settingsCompanyFiscalActive.
  ///
  /// In pt, this message translates to:
  /// **'Ativo'**
  String get settingsCompanyFiscalActive;

  /// No description provided for @settingsCompanyAtcudTitle.
  ///
  /// In pt, this message translates to:
  /// **'Configurações ATCUD'**
  String get settingsCompanyAtcudTitle;

  /// No description provided for @settingsCompanyAtcudSeriesFT.
  ///
  /// In pt, this message translates to:
  /// **'Série FT'**
  String get settingsCompanyAtcudSeriesFT;

  /// No description provided for @settingsCompanyAtcudSeriesFR.
  ///
  /// In pt, this message translates to:
  /// **'Série FR'**
  String get settingsCompanyAtcudSeriesFR;

  /// No description provided for @settingsCompanyAtcudSeriesNC.
  ///
  /// In pt, this message translates to:
  /// **'Série NC'**
  String get settingsCompanyAtcudSeriesNC;

  /// No description provided for @settingsCompanyAtcudSeriesND.
  ///
  /// In pt, this message translates to:
  /// **'Série ND'**
  String get settingsCompanyAtcudSeriesND;

  /// No description provided for @settingsCompanyAtcudValidationFT.
  ///
  /// In pt, this message translates to:
  /// **'Código de Validação FT'**
  String get settingsCompanyAtcudValidationFT;

  /// No description provided for @settingsCompanyAtcudValidationFR.
  ///
  /// In pt, this message translates to:
  /// **'Código de Validação FR'**
  String get settingsCompanyAtcudValidationFR;

  /// No description provided for @settingsCompanyAtcudValidationNC.
  ///
  /// In pt, this message translates to:
  /// **'Código de Validação NC'**
  String get settingsCompanyAtcudValidationNC;

  /// No description provided for @settingsCompanyAtcudValidationND.
  ///
  /// In pt, this message translates to:
  /// **'Código de Validação ND'**
  String get settingsCompanyAtcudValidationND;

  /// No description provided for @settingsCompanySaveButton.
  ///
  /// In pt, this message translates to:
  /// **'Salvar Configurações'**
  String get settingsCompanySaveButton;

  /// No description provided for @settingsCompanySaving.
  ///
  /// In pt, this message translates to:
  /// **'Salvando...'**
  String get settingsCompanySaving;

  /// No description provided for @settingsCompanySaveSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Configurações salvas com sucesso'**
  String get settingsCompanySaveSuccess;

  /// No description provided for @settingsCompanySaveError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao salvar'**
  String get settingsCompanySaveError;

  /// No description provided for @settingsBackupTitle.
  ///
  /// In pt, this message translates to:
  /// **'Backup'**
  String get settingsBackupTitle;

  /// No description provided for @settingsBackupManualTitle.
  ///
  /// In pt, this message translates to:
  /// **'Criar Backup Manual'**
  String get settingsBackupManualTitle;

  /// No description provided for @settingsBackupCreateButton.
  ///
  /// In pt, this message translates to:
  /// **'Criar'**
  String get settingsBackupCreateButton;

  /// No description provided for @settingsBackupCreating.
  ///
  /// In pt, this message translates to:
  /// **'Criando...'**
  String get settingsBackupCreating;

  /// No description provided for @settingsBackupCreateSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Backup criado com sucesso'**
  String get settingsBackupCreateSuccess;

  /// No description provided for @settingsBackupSaveSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Backup salvo em'**
  String get settingsBackupSaveSuccess;

  /// No description provided for @settingsBackupCreateError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao criar backup'**
  String get settingsBackupCreateError;

  /// No description provided for @settingsBackupDownloadError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao baixar backup'**
  String get settingsBackupDownloadError;

  /// No description provided for @settingsBackupLoadError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar backups'**
  String get settingsBackupLoadError;

  /// No description provided for @settingsBackupDeleteError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao excluir backup'**
  String get settingsBackupDeleteError;

  /// No description provided for @settingsBackupAvailable.
  ///
  /// In pt, this message translates to:
  /// **'Backups Disponíveis'**
  String get settingsBackupAvailable;

  /// No description provided for @settingsBackupNoBackups.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum backup disponível'**
  String get settingsBackupNoBackups;

  /// No description provided for @settingsBackupFirstCreate.
  ///
  /// In pt, this message translates to:
  /// **'Crie seu primeiro backup manual'**
  String get settingsBackupFirstCreate;

  /// No description provided for @settingsBackupAutoTitle.
  ///
  /// In pt, this message translates to:
  /// **'Backup Automático'**
  String get settingsBackupAutoTitle;

  /// No description provided for @settingsBackupAutoDaily.
  ///
  /// In pt, this message translates to:
  /// **'Backup Diário Automático'**
  String get settingsBackupAutoDaily;

  /// No description provided for @settingsBackupAutoActive.
  ///
  /// In pt, this message translates to:
  /// **'Ativo'**
  String get settingsBackupAutoActive;

  /// No description provided for @settingsBackupDownloadStart.
  ///
  /// In pt, this message translates to:
  /// **'Download iniciado...'**
  String get settingsBackupDownloadStart;

  /// No description provided for @settingsEdit.
  ///
  /// In pt, this message translates to:
  /// **'Editar'**
  String get settingsEdit;

  /// No description provided for @settingsNew.
  ///
  /// In pt, this message translates to:
  /// **'Novo'**
  String get settingsNew;

  /// No description provided for @settingsCancel.
  ///
  /// In pt, this message translates to:
  /// **'Cancelar'**
  String get settingsCancel;

  /// No description provided for @settingsSave.
  ///
  /// In pt, this message translates to:
  /// **'Salvar'**
  String get settingsSave;

  /// No description provided for @settingsFieldRequired.
  ///
  /// In pt, this message translates to:
  /// **'Campo obrigatório'**
  String get settingsFieldRequired;

  /// No description provided for @settingsCreate.
  ///
  /// In pt, this message translates to:
  /// **'Criar'**
  String get settingsCreate;

  /// No description provided for @settingsUpdate.
  ///
  /// In pt, this message translates to:
  /// **'Atualizar'**
  String get settingsUpdate;

  /// No description provided for @settingsSaving.
  ///
  /// In pt, this message translates to:
  /// **'Salvando...'**
  String get settingsSaving;

  /// No description provided for @settingsCredentials.
  ///
  /// In pt, this message translates to:
  /// **'Credenciais'**
  String get settingsCredentials;

  /// No description provided for @settingsProfileUpdateFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao atualizar perfil'**
  String get settingsProfileUpdateFailed;

  /// No description provided for @settingsProfileUpdateError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao atualizar perfil'**
  String get settingsProfileUpdateError;

  /// No description provided for @settingsPasswordChangeFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao alterar senha'**
  String get settingsPasswordChangeFailed;

  /// No description provided for @settingsPasswordChangeError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao alterar senha'**
  String get settingsPasswordChangeError;

  /// No description provided for @settingsUsersDeleteFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao excluir usuário'**
  String get settingsUsersDeleteFailed;

  /// No description provided for @settingsUsersSaveFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao salvar usuário'**
  String get settingsUsersSaveFailed;

  /// No description provided for @settingsUsersSaveError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao salvar usuário'**
  String get settingsUsersSaveError;

  /// No description provided for @settingsUsersNewPasswordHint.
  ///
  /// In pt, this message translates to:
  /// **'Nova Senha (deixe em branco para manter)'**
  String get settingsUsersNewPasswordHint;

  /// No description provided for @settingsUsersNA.
  ///
  /// In pt, this message translates to:
  /// **'N/A'**
  String get settingsUsersNA;

  /// No description provided for @settingsManagersDeleteFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao excluir gestor'**
  String get settingsManagersDeleteFailed;

  /// No description provided for @settingsManagersSaveFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao salvar gestor'**
  String get settingsManagersSaveFailed;

  /// No description provided for @settingsManagersSaveError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao salvar gestor'**
  String get settingsManagersSaveError;

  /// No description provided for @settingsManagersSaveSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Gestor salvo com sucesso'**
  String get settingsManagersSaveSuccess;

  /// No description provided for @settingsCompanySaveFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao salvar configurações'**
  String get settingsCompanySaveFailed;

  /// No description provided for @settingsCompanyLoadError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar configurações'**
  String get settingsCompanyLoadError;

  /// No description provided for @settingsBackupCreateFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao criar backup'**
  String get settingsBackupCreateFailed;

  /// No description provided for @settingsBackupDeleteFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao excluir backup'**
  String get settingsBackupDeleteFailed;

  /// No description provided for @allClients.
  ///
  /// In pt, this message translates to:
  /// **'Todos os Clientes'**
  String get allClients;

  /// No description provided for @allInvoices.
  ///
  /// In pt, this message translates to:
  /// **'Todas as Faturas'**
  String get allInvoices;

  /// No description provided for @amount.
  ///
  /// In pt, this message translates to:
  /// **'Valor'**
  String get amount;

  /// No description provided for @approvedRequests.
  ///
  /// In pt, this message translates to:
  /// **'Solicitações Aprovadas'**
  String get approvedRequests;

  /// No description provided for @approveRequest.
  ///
  /// In pt, this message translates to:
  /// **'Aprovar Solicitação'**
  String get approveRequest;

  /// No description provided for @balance.
  ///
  /// In pt, this message translates to:
  /// **'Saldo'**
  String get balance;

  /// No description provided for @budgetClearFilters.
  ///
  /// In pt, this message translates to:
  /// **'Limpar Filtros'**
  String get budgetClearFilters;

  /// No description provided for @budgetClearFiltersDesc.
  ///
  /// In pt, this message translates to:
  /// **'Remover todos os filtros aplicados'**
  String get budgetClearFiltersDesc;

  /// No description provided for @cancelInvoiceAction.
  ///
  /// In pt, this message translates to:
  /// **'Cancelar Fatura'**
  String get cancelInvoiceAction;

  /// No description provided for @cancelInvoiceWarning.
  ///
  /// In pt, this message translates to:
  /// **'Tem certeza que deseja cancelar esta fatura?'**
  String get cancelInvoiceWarning;

  /// No description provided for @category.
  ///
  /// In pt, this message translates to:
  /// **'Categoria'**
  String get category;

  /// No description provided for @categoryBonus.
  ///
  /// In pt, this message translates to:
  /// **'Bônus'**
  String get categoryBonus;

  /// No description provided for @categoryDisplacement.
  ///
  /// In pt, this message translates to:
  /// **'Deslocamento'**
  String get categoryDisplacement;

  /// No description provided for @categoryEquipment.
  ///
  /// In pt, this message translates to:
  /// **'Equipamento'**
  String get categoryEquipment;

  /// No description provided for @categoryFood.
  ///
  /// In pt, this message translates to:
  /// **'Alimentação'**
  String get categoryFood;

  /// No description provided for @categoryFuel.
  ///
  /// In pt, this message translates to:
  /// **'Combustível'**
  String get categoryFuel;

  /// No description provided for @categoryInsurance.
  ///
  /// In pt, this message translates to:
  /// **'Seguro'**
  String get categoryInsurance;

  /// No description provided for @categoryMaintenance.
  ///
  /// In pt, this message translates to:
  /// **'Manutenção'**
  String get categoryMaintenance;

  /// No description provided for @categoryMarketing.
  ///
  /// In pt, this message translates to:
  /// **'Marketing'**
  String get categoryMarketing;

  /// No description provided for @categoryOther.
  ///
  /// In pt, this message translates to:
  /// **'Outros'**
  String get categoryOther;

  /// No description provided for @categoryRent.
  ///
  /// In pt, this message translates to:
  /// **'Aluguel'**
  String get categoryRent;

  /// No description provided for @categorySalary.
  ///
  /// In pt, this message translates to:
  /// **'Salário'**
  String get categorySalary;

  /// No description provided for @categoryServiceOrder.
  ///
  /// In pt, this message translates to:
  /// **'Ordem de Serviço'**
  String get categoryServiceOrder;

  /// No description provided for @categorySupplies.
  ///
  /// In pt, this message translates to:
  /// **'Suprimentos'**
  String get categorySupplies;

  /// No description provided for @categoryTaxes.
  ///
  /// In pt, this message translates to:
  /// **'Impostos'**
  String get categoryTaxes;

  /// No description provided for @categoryTransport.
  ///
  /// In pt, this message translates to:
  /// **'Transporte'**
  String get categoryTransport;

  /// No description provided for @categoryTravel.
  ///
  /// In pt, this message translates to:
  /// **'Viagem'**
  String get categoryTravel;

  /// No description provided for @categoryUtilities.
  ///
  /// In pt, this message translates to:
  /// **'Utilidades'**
  String get categoryUtilities;

  /// No description provided for @chartByCategory.
  ///
  /// In pt, this message translates to:
  /// **'Por Categoria'**
  String get chartByCategory;

  /// No description provided for @chartMonthlyComparison.
  ///
  /// In pt, this message translates to:
  /// **'Comparação Mensal'**
  String get chartMonthlyComparison;

  /// No description provided for @chartTrend.
  ///
  /// In pt, this message translates to:
  /// **'Tendência'**
  String get chartTrend;

  /// No description provided for @clientsAddFirstClientDesc.
  ///
  /// In pt, this message translates to:
  /// **'Comece adicionando seu primeiro cliente'**
  String get clientsAddFirstClientDesc;

  /// No description provided for @clientsClearSearch.
  ///
  /// In pt, this message translates to:
  /// **'Limpar Busca'**
  String get clientsClearSearch;

  /// No description provided for @confirmCancelInvoice.
  ///
  /// In pt, this message translates to:
  /// **'Confirmar Cancelamento de Fatura'**
  String get confirmCancelInvoice;

  /// No description provided for @createDraft.
  ///
  /// In pt, this message translates to:
  /// **'Criar Rascunho'**
  String get createDraft;

  /// No description provided for @createError.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao Criar'**
  String get createError;

  /// No description provided for @createInvoice.
  ///
  /// In pt, this message translates to:
  /// **'Criar Fatura'**
  String get createInvoice;

  /// No description provided for @createInvoiceDialogTitle.
  ///
  /// In pt, this message translates to:
  /// **'Criar Nova Fatura'**
  String get createInvoiceDialogTitle;

  /// No description provided for @createPaymentRequest.
  ///
  /// In pt, this message translates to:
  /// **'Criar Solicitação de Pagamento'**
  String get createPaymentRequest;

  /// No description provided for @createRecord.
  ///
  /// In pt, this message translates to:
  /// **'Criar Registro'**
  String get createRecord;

  /// No description provided for @description.
  ///
  /// In pt, this message translates to:
  /// **'Descrição'**
  String get description;

  /// No description provided for @documentType.
  ///
  /// In pt, this message translates to:
  /// **'Tipo de Documento'**
  String get documentType;

  /// No description provided for @documentTypeFr.
  ///
  /// In pt, this message translates to:
  /// **'Fatura-Recibo (FR)'**
  String get documentTypeFr;

  /// No description provided for @documentTypeFt.
  ///
  /// In pt, this message translates to:
  /// **'Fatura (FT)'**
  String get documentTypeFt;

  /// No description provided for @documentTypeNc.
  ///
  /// In pt, this message translates to:
  /// **'Nota de Crédito (NC)'**
  String get documentTypeNc;

  /// No description provided for @documentTypeNd.
  ///
  /// In pt, this message translates to:
  /// **'Nota de Débito (ND)'**
  String get documentTypeNd;

  /// No description provided for @downloadPdfAction.
  ///
  /// In pt, this message translates to:
  /// **'Baixar PDF'**
  String get downloadPdfAction;

  /// No description provided for @draftSavedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Rascunho salvo com sucesso'**
  String get draftSavedSuccess;

  /// No description provided for @editInvoiceDialogTitle.
  ///
  /// In pt, this message translates to:
  /// **'Editar Fatura'**
  String get editInvoiceDialogTitle;

  /// No description provided for @errorCreate.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao criar'**
  String get errorCreate;

  /// No description provided for @errorUpdating.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao atualizar'**
  String get errorUpdating;

  /// No description provided for @exportSaftAction.
  ///
  /// In pt, this message translates to:
  /// **'Exportar SAF-T'**
  String get exportSaftAction;

  /// No description provided for @exportSaftDialogTitle.
  ///
  /// In pt, this message translates to:
  /// **'Exportar SAF-T (PT)'**
  String get exportSaftDialogTitle;

  /// No description provided for @filterBySearch.
  ///
  /// In pt, this message translates to:
  /// **'Filtrar por Busca'**
  String get filterBySearch;

  /// No description provided for @filterSearch.
  ///
  /// In pt, this message translates to:
  /// **'Buscar...'**
  String get filterSearch;

  /// No description provided for @filterType.
  ///
  /// In pt, this message translates to:
  /// **'Tipo de Filtro'**
  String get filterType;

  /// No description provided for @generalBalance.
  ///
  /// In pt, this message translates to:
  /// **'Saldo Geral'**
  String get generalBalance;

  /// No description provided for @getVehiclePartLabel.
  ///
  /// In pt, this message translates to:
  /// **'Obter Etiqueta da Peça'**
  String get getVehiclePartLabel;

  /// No description provided for @includedOrders.
  ///
  /// In pt, this message translates to:
  /// **'Ordens Incluídas'**
  String get includedOrders;

  /// No description provided for @issueInvoiceAction.
  ///
  /// In pt, this message translates to:
  /// **'Emitir Fatura'**
  String get issueInvoiceAction;

  /// No description provided for @loadingMessage.
  ///
  /// In pt, this message translates to:
  /// **'Carregando...'**
  String get loadingMessage;

  /// No description provided for @logoutDialogCancel.
  ///
  /// In pt, this message translates to:
  /// **'Cancelar'**
  String get logoutDialogCancel;

  /// No description provided for @logoutDialogConfirm.
  ///
  /// In pt, this message translates to:
  /// **'Sair'**
  String get logoutDialogConfirm;

  /// No description provided for @logoutDialogMessage.
  ///
  /// In pt, this message translates to:
  /// **'Tem certeza que deseja sair?'**
  String get logoutDialogMessage;

  /// No description provided for @logoutDialogTitle.
  ///
  /// In pt, this message translates to:
  /// **'Confirmar Saída'**
  String get logoutDialogTitle;

  /// No description provided for @managerNif.
  ///
  /// In pt, this message translates to:
  /// **'NIF do Gestor'**
  String get managerNif;

  /// No description provided for @maxValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor Máximo'**
  String get maxValue;

  /// No description provided for @minValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor Mínimo'**
  String get minValue;

  /// No description provided for @navFinancial.
  ///
  /// In pt, this message translates to:
  /// **'Financeiro'**
  String get navFinancial;

  /// No description provided for @navHome.
  ///
  /// In pt, this message translates to:
  /// **'Início'**
  String get navHome;

  /// No description provided for @navProduction.
  ///
  /// In pt, this message translates to:
  /// **'Produção'**
  String get navProduction;

  /// No description provided for @navProductionBudgets.
  ///
  /// In pt, this message translates to:
  /// **'Orçamentos'**
  String get navProductionBudgets;

  /// No description provided for @navProductionClients.
  ///
  /// In pt, this message translates to:
  /// **'Clientes'**
  String get navProductionClients;

  /// No description provided for @navProductionScheduling.
  ///
  /// In pt, this message translates to:
  /// **'Agendamento'**
  String get navProductionScheduling;

  /// No description provided for @navProductionServices.
  ///
  /// In pt, this message translates to:
  /// **'Serviços'**
  String get navProductionServices;

  /// No description provided for @navReports.
  ///
  /// In pt, this message translates to:
  /// **'Relatórios'**
  String get navReports;

  /// No description provided for @navSettings.
  ///
  /// In pt, this message translates to:
  /// **'Configurações'**
  String get navSettings;

  /// No description provided for @noCompletedOrders.
  ///
  /// In pt, this message translates to:
  /// **'Nenhuma ordem concluída'**
  String get noCompletedOrders;

  /// No description provided for @noDataAvailable.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum dado disponível'**
  String get noDataAvailable;

  /// No description provided for @noInvoicesFound.
  ///
  /// In pt, this message translates to:
  /// **'Nenhuma fatura encontrada'**
  String get noInvoicesFound;

  /// No description provided for @noPaymentRequests.
  ///
  /// In pt, this message translates to:
  /// **'Nenhuma solicitação de pagamento'**
  String get noPaymentRequests;

  /// No description provided for @noRecordsFound.
  ///
  /// In pt, this message translates to:
  /// **'Nenhum registro encontrado'**
  String get noRecordsFound;

  /// No description provided for @noRevenueData.
  ///
  /// In pt, this message translates to:
  /// **'Sem dados de receita'**
  String get noRevenueData;

  /// No description provided for @noServiceOrdersAvailable.
  ///
  /// In pt, this message translates to:
  /// **'Nenhuma ordem de serviço disponível'**
  String get noServiceOrdersAvailable;

  /// No description provided for @notes.
  ///
  /// In pt, this message translates to:
  /// **'Notas'**
  String get notes;

  /// No description provided for @notesOptional.
  ///
  /// In pt, this message translates to:
  /// **'Notas (opcional)'**
  String get notesOptional;

  /// No description provided for @paidRequests.
  ///
  /// In pt, this message translates to:
  /// **'Solicitações Pagas'**
  String get paidRequests;

  /// No description provided for @payRequest.
  ///
  /// In pt, this message translates to:
  /// **'Pagar Solicitação'**
  String get payRequest;

  /// No description provided for @pdfDownloadSuccess.
  ///
  /// In pt, this message translates to:
  /// **'PDF baixado com sucesso'**
  String get pdfDownloadSuccess;

  /// No description provided for @pendingRequests.
  ///
  /// In pt, this message translates to:
  /// **'Solicitações Pendentes'**
  String get pendingRequests;

  /// No description provided for @periodAll.
  ///
  /// In pt, this message translates to:
  /// **'Todo o Período'**
  String get periodAll;

  /// No description provided for @periodMonth.
  ///
  /// In pt, this message translates to:
  /// **'Mês'**
  String get periodMonth;

  /// No description provided for @periodToday.
  ///
  /// In pt, this message translates to:
  /// **'Hoje'**
  String get periodToday;

  /// No description provided for @periodWeek.
  ///
  /// In pt, this message translates to:
  /// **'Semana'**
  String get periodWeek;

  /// No description provided for @privacyModeDisabled.
  ///
  /// In pt, this message translates to:
  /// **'Modo Privacidade Desativado'**
  String get privacyModeDisabled;

  /// No description provided for @privacyModeEnabled.
  ///
  /// In pt, this message translates to:
  /// **'Modo Privacidade Ativado'**
  String get privacyModeEnabled;

  /// No description provided for @privacyModeHide.
  ///
  /// In pt, this message translates to:
  /// **'Ocultar Valores'**
  String get privacyModeHide;

  /// No description provided for @privacyModeShow.
  ///
  /// In pt, this message translates to:
  /// **'Mostrar Valores'**
  String get privacyModeShow;

  /// No description provided for @provideRejectionReason.
  ///
  /// In pt, this message translates to:
  /// **'Forneça um motivo de rejeição'**
  String get provideRejectionReason;

  /// No description provided for @recordCreatedDesc.
  ///
  /// In pt, this message translates to:
  /// **'Registro criado com sucesso'**
  String get recordCreatedDesc;

  /// No description provided for @refreshing.
  ///
  /// In pt, this message translates to:
  /// **'Atualizando...'**
  String get refreshing;

  /// No description provided for @rejectedRequests.
  ///
  /// In pt, this message translates to:
  /// **'Solicitações Rejeitadas'**
  String get rejectedRequests;

  /// No description provided for @rejectionReason.
  ///
  /// In pt, this message translates to:
  /// **'Motivo da Rejeição'**
  String get rejectionReason;

  /// No description provided for @rejectRequest.
  ///
  /// In pt, this message translates to:
  /// **'Rejeitar Solicitação'**
  String get rejectRequest;

  /// No description provided for @requestApprovedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Solicitação aprovada com sucesso'**
  String get requestApprovedSuccess;

  /// No description provided for @requestCreatedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Solicitação criada com sucesso'**
  String get requestCreatedSuccess;

  /// No description provided for @requestInformation.
  ///
  /// In pt, this message translates to:
  /// **'Informações da Solicitação'**
  String get requestInformation;

  /// No description provided for @requestInvoicedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Solicitação faturada com sucesso'**
  String get requestInvoicedSuccess;

  /// No description provided for @requestPaidSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Solicitação paga com sucesso'**
  String get requestPaidSuccess;

  /// No description provided for @requestRejectedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Solicitação rejeitada com sucesso'**
  String get requestRejectedSuccess;

  /// No description provided for @revenueVsExpenses.
  ///
  /// In pt, this message translates to:
  /// **'Receita vs Despesas'**
  String get revenueVsExpenses;

  /// No description provided for @saftEndDate.
  ///
  /// In pt, this message translates to:
  /// **'Data Final'**
  String get saftEndDate;

  /// No description provided for @saftExportButton.
  ///
  /// In pt, this message translates to:
  /// **'Exportar'**
  String get saftExportButton;

  /// No description provided for @saftExportedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'SAF-T exportado com sucesso'**
  String get saftExportedSuccess;

  /// No description provided for @saftSelectManager.
  ///
  /// In pt, this message translates to:
  /// **'Selecione o Gestor'**
  String get saftSelectManager;

  /// No description provided for @saftSelectStatus.
  ///
  /// In pt, this message translates to:
  /// **'Selecione o Status'**
  String get saftSelectStatus;

  /// No description provided for @saftStartDate.
  ///
  /// In pt, this message translates to:
  /// **'Data Inicial'**
  String get saftStartDate;

  /// No description provided for @sameManagerRequired.
  ///
  /// In pt, this message translates to:
  /// **'O mesmo gestor é obrigatório'**
  String get sameManagerRequired;

  /// No description provided for @search.
  ///
  /// In pt, this message translates to:
  /// **'Buscar'**
  String get search;

  /// No description provided for @selectAll.
  ///
  /// In pt, this message translates to:
  /// **'Selecionar Todos'**
  String get selectAll;

  /// No description provided for @selectAtLeastOneOrder.
  ///
  /// In pt, this message translates to:
  /// **'Selecione pelo menos uma ordem'**
  String get selectAtLeastOneOrder;

  /// No description provided for @selectAtLeastOneOrderInvoice.
  ///
  /// In pt, this message translates to:
  /// **'Selecione pelo menos uma ordem para faturar'**
  String get selectAtLeastOneOrderInvoice;

  /// No description provided for @selected.
  ///
  /// In pt, this message translates to:
  /// **'Selecionado'**
  String get selected;

  /// No description provided for @selectServiceOrdersAction.
  ///
  /// In pt, this message translates to:
  /// **'Selecionar Ordens de Serviço'**
  String get selectServiceOrdersAction;

  /// No description provided for @serviceOrder.
  ///
  /// In pt, this message translates to:
  /// **'Ordem de Serviço'**
  String get serviceOrder;

  /// No description provided for @settingsDarkMode.
  ///
  /// In pt, this message translates to:
  /// **'Modo Escuro'**
  String get settingsDarkMode;

  /// No description provided for @settingsLanguageAuto.
  ///
  /// In pt, this message translates to:
  /// **'Automático'**
  String get settingsLanguageAuto;

  /// No description provided for @settingsLanguageDe.
  ///
  /// In pt, this message translates to:
  /// **'Alemão'**
  String get settingsLanguageDe;

  /// No description provided for @settingsLanguageEs.
  ///
  /// In pt, this message translates to:
  /// **'Espanhol'**
  String get settingsLanguageEs;

  /// No description provided for @settingsLanguagePt.
  ///
  /// In pt, this message translates to:
  /// **'Português'**
  String get settingsLanguagePt;

  /// No description provided for @soAddAdminValueLabel.
  ///
  /// In pt, this message translates to:
  /// **'Valor Admin'**
  String get soAddAdminValueLabel;

  /// No description provided for @soAddAwHelper.
  ///
  /// In pt, this message translates to:
  /// **'O preço será calculado automaticamente'**
  String get soAddAwHelper;

  /// No description provided for @soAddAwHint.
  ///
  /// In pt, this message translates to:
  /// **'Número de AW'**
  String get soAddAwHint;

  /// No description provided for @soAddAwLabel.
  ///
  /// In pt, this message translates to:
  /// **'AW (Granizo)'**
  String get soAddAwLabel;

  /// No description provided for @soAddButtonCreate.
  ///
  /// In pt, this message translates to:
  /// **'Criar Ordem de Serviço'**
  String get soAddButtonCreate;

  /// No description provided for @soAddButtonCreating.
  ///
  /// In pt, this message translates to:
  /// **'Criando...'**
  String get soAddButtonCreating;

  /// No description provided for @soAddChassisHint.
  ///
  /// In pt, this message translates to:
  /// **'VIN'**
  String get soAddChassisHint;

  /// No description provided for @soAddChassisLabel.
  ///
  /// In pt, this message translates to:
  /// **'Chassi'**
  String get soAddChassisLabel;

  /// No description provided for @soAddClientDefault.
  ///
  /// In pt, this message translates to:
  /// **'Cliente Padrão'**
  String get soAddClientDefault;

  /// No description provided for @soAddClientLabel.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get soAddClientLabel;

  /// No description provided for @soAddDateLabel.
  ///
  /// In pt, this message translates to:
  /// **'Data'**
  String get soAddDateLabel;

  /// No description provided for @soAddErrorAddImage.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao adicionar imagem'**
  String get soAddErrorAddImage;

  /// No description provided for @soAddErrorCapturePhoto.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao capturar foto'**
  String get soAddErrorCapturePhoto;

  /// No description provided for @soAddErrorCreateFailed.
  ///
  /// In pt, this message translates to:
  /// **'Falha ao criar ordem de serviço'**
  String get soAddErrorCreateFailed;

  /// No description provided for @soAddErrorCreateOs.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao criar OS'**
  String get soAddErrorCreateOs;

  /// No description provided for @soAddErrorImagesMax.
  ///
  /// In pt, this message translates to:
  /// **'Máximo de imagens atingido'**
  String get soAddErrorImagesMax;

  /// No description provided for @soAddErrorInvalidAdminValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor administrativo inválido'**
  String get soAddErrorInvalidAdminValue;

  /// No description provided for @soAddErrorInvalidValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor inválido'**
  String get soAddErrorInvalidValue;

  /// No description provided for @soAddErrorLoadData.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar dados'**
  String get soAddErrorLoadData;

  /// No description provided for @soAddErrorPlateOrChassis.
  ///
  /// In pt, this message translates to:
  /// **'Preencha placa ou chassi'**
  String get soAddErrorPlateOrChassis;

  /// No description provided for @soDetailsAwCount.
  ///
  /// In pt, this message translates to:
  /// **'AW Count'**
  String get soDetailsAwCount;

  /// No description provided for @soDetailsBaseValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor Base'**
  String get soDetailsBaseValue;

  /// No description provided for @soDetailsChangeButton.
  ///
  /// In pt, this message translates to:
  /// **'Alterar'**
  String get soDetailsChangeButton;

  /// No description provided for @soDetailsChangeDialog.
  ///
  /// In pt, this message translates to:
  /// **'Alterar Status'**
  String get soDetailsChangeDialog;

  /// No description provided for @soDetailsChassis.
  ///
  /// In pt, this message translates to:
  /// **'Chassi'**
  String get soDetailsChassis;

  /// No description provided for @soDetailsClient.
  ///
  /// In pt, this message translates to:
  /// **'Cliente'**
  String get soDetailsClient;

  /// No description provided for @soDetailsCreatedAt.
  ///
  /// In pt, this message translates to:
  /// **'Criado em'**
  String get soDetailsCreatedAt;

  /// No description provided for @soDetailsCurrentStatus.
  ///
  /// In pt, this message translates to:
  /// **'Status Atual'**
  String get soDetailsCurrentStatus;

  /// No description provided for @soDetailsDate.
  ///
  /// In pt, this message translates to:
  /// **'Data'**
  String get soDetailsDate;

  /// No description provided for @soDetailsDeletedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Ordem de serviço excluída com sucesso'**
  String get soDetailsDeletedSuccess;

  /// No description provided for @soDetailsDeleteMessage.
  ///
  /// In pt, this message translates to:
  /// **'Tem certeza que deseja excluir esta ordem de serviço?'**
  String get soDetailsDeleteMessage;

  /// No description provided for @soDetailsDeleteTitle.
  ///
  /// In pt, this message translates to:
  /// **'Excluir Ordem de Serviço'**
  String get soDetailsDeleteTitle;

  /// No description provided for @soDetailsDeleteTooltip.
  ///
  /// In pt, this message translates to:
  /// **'Excluir'**
  String get soDetailsDeleteTooltip;

  /// No description provided for @soDetailsEditTitle.
  ///
  /// In pt, this message translates to:
  /// **'Editar Ordem de Serviço'**
  String get soDetailsEditTitle;

  /// No description provided for @soDetailsEditTooltip.
  ///
  /// In pt, this message translates to:
  /// **'Editar'**
  String get soDetailsEditTooltip;

  /// No description provided for @soDetailsErrorDelete.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao excluir'**
  String get soDetailsErrorDelete;

  /// No description provided for @soDetailsErrorLoad.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao carregar'**
  String get soDetailsErrorLoad;

  /// No description provided for @soDetailsErrorStatus.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao atualizar status'**
  String get soDetailsErrorStatus;

  /// No description provided for @soDetailsErrorUpdate.
  ///
  /// In pt, this message translates to:
  /// **'Erro ao atualizar'**
  String get soDetailsErrorUpdate;

  /// No description provided for @soDetailsNotFound.
  ///
  /// In pt, this message translates to:
  /// **'Ordem de serviço não encontrada'**
  String get soDetailsNotFound;

  /// No description provided for @soDetailsPlate.
  ///
  /// In pt, this message translates to:
  /// **'Placa'**
  String get soDetailsPlate;

  /// No description provided for @soDetailsSaveChanges.
  ///
  /// In pt, this message translates to:
  /// **'Salvar Alterações'**
  String get soDetailsSaveChanges;

  /// No description provided for @soDetailsSectionImages.
  ///
  /// In pt, this message translates to:
  /// **'Imagens'**
  String get soDetailsSectionImages;

  /// No description provided for @soDetailsSectionNotes.
  ///
  /// In pt, this message translates to:
  /// **'Observações'**
  String get soDetailsSectionNotes;

  /// No description provided for @soDetailsSectionParts.
  ///
  /// In pt, this message translates to:
  /// **'Peças Trabalhadas'**
  String get soDetailsSectionParts;

  /// No description provided for @soDetailsSectionPeople.
  ///
  /// In pt, this message translates to:
  /// **'Pessoas'**
  String get soDetailsSectionPeople;

  /// No description provided for @soDetailsSectionService.
  ///
  /// In pt, this message translates to:
  /// **'Serviço'**
  String get soDetailsSectionService;

  /// No description provided for @soDetailsSectionVehicle.
  ///
  /// In pt, this message translates to:
  /// **'Veículo'**
  String get soDetailsSectionVehicle;

  /// No description provided for @soDetailsServiceType.
  ///
  /// In pt, this message translates to:
  /// **'Tipo de Serviço'**
  String get soDetailsServiceType;

  /// No description provided for @soDetailsStatusUpdated.
  ///
  /// In pt, this message translates to:
  /// **'Status atualizado com sucesso'**
  String get soDetailsStatusUpdated;

  /// No description provided for @soDetailsTechnician.
  ///
  /// In pt, this message translates to:
  /// **'Técnico'**
  String get soDetailsTechnician;

  /// No description provided for @soDetailsTitle.
  ///
  /// In pt, this message translates to:
  /// **'Detalhes da Ordem de Serviço'**
  String get soDetailsTitle;

  /// No description provided for @soDetailsTryAgain.
  ///
  /// In pt, this message translates to:
  /// **'Tentar Novamente'**
  String get soDetailsTryAgain;

  /// No description provided for @soDetailsUpdatedSuccess.
  ///
  /// In pt, this message translates to:
  /// **'Ordem de serviço atualizada com sucesso'**
  String get soDetailsUpdatedSuccess;

  /// No description provided for @soDetailsVehicle.
  ///
  /// In pt, this message translates to:
  /// **'Veículo'**
  String get soDetailsVehicle;

  /// No description provided for @soPagination.
  ///
  /// In pt, this message translates to:
  /// **'Página {currentPage} de {totalPages} ({total} total)'**
  String soPagination(int currentPage, int totalPages, int total);

  /// No description provided for @status.
  ///
  /// In pt, this message translates to:
  /// **'Status'**
  String get status;

  /// No description provided for @statusPending.
  ///
  /// In pt, this message translates to:
  /// **'Pendente'**
  String get statusPending;

  /// No description provided for @statusRejected.
  ///
  /// In pt, this message translates to:
  /// **'Rejeitado'**
  String get statusRejected;

  /// No description provided for @submitRequest.
  ///
  /// In pt, this message translates to:
  /// **'Enviar Solicitação'**
  String get submitRequest;

  /// No description provided for @totalAmount.
  ///
  /// In pt, this message translates to:
  /// **'Valor Total'**
  String get totalAmount;

  /// No description provided for @typeExpense.
  ///
  /// In pt, this message translates to:
  /// **'Despesa'**
  String get typeExpense;

  /// No description provided for @typeIncome.
  ///
  /// In pt, this message translates to:
  /// **'Receita'**
  String get typeIncome;

  /// No description provided for @weekdayFriShort.
  ///
  /// In pt, this message translates to:
  /// **'Sex'**
  String get weekdayFriShort;

  /// No description provided for @weekdayMonShort.
  ///
  /// In pt, this message translates to:
  /// **'Seg'**
  String get weekdayMonShort;

  /// No description provided for @weekdaySatShort.
  ///
  /// In pt, this message translates to:
  /// **'Sáb'**
  String get weekdaySatShort;

  /// No description provided for @weekdaySunShort.
  ///
  /// In pt, this message translates to:
  /// **'Dom'**
  String get weekdaySunShort;

  /// No description provided for @weekdayThuShort.
  ///
  /// In pt, this message translates to:
  /// **'Qui'**
  String get weekdayThuShort;

  /// No description provided for @weekdayTueShort.
  ///
  /// In pt, this message translates to:
  /// **'Ter'**
  String get weekdayTueShort;

  /// No description provided for @weekdayWedShort.
  ///
  /// In pt, this message translates to:
  /// **'Qua'**
  String get weekdayWedShort;

  /// No description provided for @soAddErrorRequiredFields.
  ///
  /// In pt, this message translates to:
  /// **'Preencha todos os campos obrigatórios'**
  String get soAddErrorRequiredFields;

  /// No description provided for @soAddErrorSelectClient.
  ///
  /// In pt, this message translates to:
  /// **'Selecione um cliente'**
  String get soAddErrorSelectClient;

  /// No description provided for @soAddErrorSelectImages.
  ///
  /// In pt, this message translates to:
  /// **'Adicione pelo menos uma imagem'**
  String get soAddErrorSelectImages;

  /// No description provided for @soAddErrorSelectParts.
  ///
  /// In pt, this message translates to:
  /// **'Selecione as peças trabalhadas'**
  String get soAddErrorSelectParts;

  /// No description provided for @soAddGalleryTooltip.
  ///
  /// In pt, this message translates to:
  /// **'Galeria'**
  String get soAddGalleryTooltip;

  /// No description provided for @soAddImagesEmpty.
  ///
  /// In pt, this message translates to:
  /// **'Nenhuma imagem adicionada'**
  String get soAddImagesEmpty;

  /// No description provided for @soAddImagesTitle.
  ///
  /// In pt, this message translates to:
  /// **'Imagens'**
  String get soAddImagesTitle;

  /// No description provided for @soAddNotesHint.
  ///
  /// In pt, this message translates to:
  /// **'Notas adicionais sobre esta ordem de serviço'**
  String get soAddNotesHint;

  /// No description provided for @soAddNotesLabel.
  ///
  /// In pt, this message translates to:
  /// **'Observações'**
  String get soAddNotesLabel;

  /// No description provided for @soAddPartsLabel.
  ///
  /// In pt, this message translates to:
  /// **'Peças Trabalhadas'**
  String get soAddPartsLabel;

  /// No description provided for @soAddPartsPlaceholder.
  ///
  /// In pt, this message translates to:
  /// **'Selecionar peças...'**
  String get soAddPartsPlaceholder;

  /// No description provided for @soAddPartsSelected.
  ///
  /// In pt, this message translates to:
  /// **'peças selecionadas'**
  String get soAddPartsSelected;

  /// No description provided for @soAddPhotoTooltip.
  ///
  /// In pt, this message translates to:
  /// **'Tirar foto'**
  String get soAddPhotoTooltip;

  /// No description provided for @soAddPlateHint.
  ///
  /// In pt, this message translates to:
  /// **'AA-00-BB'**
  String get soAddPlateHint;

  /// No description provided for @soAddPlateLabel.
  ///
  /// In pt, this message translates to:
  /// **'Placa'**
  String get soAddPlateLabel;

  /// No description provided for @soAddServiceTypeLabel.
  ///
  /// In pt, this message translates to:
  /// **'Tipo de Serviço'**
  String get soAddServiceTypeLabel;

  /// No description provided for @soAddSuccessCreated.
  ///
  /// In pt, this message translates to:
  /// **'Ordem de serviço criada com sucesso'**
  String get soAddSuccessCreated;

  /// No description provided for @soAddTechnicianLabel.
  ///
  /// In pt, this message translates to:
  /// **'Técnico Responsável'**
  String get soAddTechnicianLabel;

  /// No description provided for @soAddTechnicianRequired.
  ///
  /// In pt, this message translates to:
  /// **'Selecione um técnico'**
  String get soAddTechnicianRequired;

  /// No description provided for @soAddTechnicianYou.
  ///
  /// In pt, this message translates to:
  /// **'(Você)'**
  String get soAddTechnicianYou;

  /// No description provided for @soAddTitle.
  ///
  /// In pt, this message translates to:
  /// **'Nova Ordem de Serviço'**
  String get soAddTitle;

  /// No description provided for @soAddValueHint.
  ///
  /// In pt, this message translates to:
  /// **'0.00'**
  String get soAddValueHint;

  /// No description provided for @soAddValueLabel.
  ///
  /// In pt, this message translates to:
  /// **'Valor do Serviço (€)'**
  String get soAddValueLabel;

  /// No description provided for @soAddVehicleHint.
  ///
  /// In pt, this message translates to:
  /// **'Ex: BMW X5 2020'**
  String get soAddVehicleHint;

  /// No description provided for @soAddVehicleLabel.
  ///
  /// In pt, this message translates to:
  /// **'Veículo'**
  String get soAddVehicleLabel;

  /// No description provided for @soDetailsAddImages.
  ///
  /// In pt, this message translates to:
  /// **'Adicionar Imagens'**
  String get soDetailsAddImages;

  /// No description provided for @soDetailsAdminValue.
  ///
  /// In pt, this message translates to:
  /// **'Valor Admin'**
  String get soDetailsAdminValue;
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
