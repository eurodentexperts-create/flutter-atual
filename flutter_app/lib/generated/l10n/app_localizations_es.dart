import 'app_localizations.dart';

/// The translations for Spanish Castilian (`es`).
class AppLocalizationsEs extends AppLocalizations {
  AppLocalizationsEs([String locale = 'es']) : super(locale);

  @override
  String get title => 'Euro Dent Experts';

  @override
  String get dashboard => 'Panel';

  @override
  String get clients => 'Clientes';

  @override
  String get serviceOrders => 'Órdenes de Servicio';

  @override
  String get budgets => 'Presupuestos';

  @override
  String get invoices => 'Facturas';

  @override
  String get financial => 'Financiero';

  @override
  String get scheduling => 'Programación';

  @override
  String get settings => 'Configuración';

  @override
  String get reports => 'Informes';

  @override
  String get searchPlaceholder => 'Buscar (matrícula, chasis, cliente, vehículo)...';

  @override
  String get filters => 'Filtros';

  @override
  String get clearFilters => 'Limpiar filtros';

  @override
  String get advancedFilters => 'Filtros Avanzados';

  @override
  String get sorting => 'Ordenar';

  @override
  String get all => 'Todos';

  @override
  String get statusInProgress => 'En Progreso';

  @override
  String get statusCompleted => 'Completado';

  @override
  String get statusPendingApproval => 'Pendiente de Aprobación';

  @override
  String get statusApproved => 'Aprobado';

  @override
  String get statusInvoiced => 'Facturado';

  @override
  String get statusPaid => 'Pagado';

  @override
  String get serviceTypeAmassado => 'Abolladuras';

  @override
  String get serviceTypeGranizo => 'Granizo';

  @override
  String get serviceTypeOutros => 'Otros';

  @override
  String get edit => 'Editar';

  @override
  String get delete => 'Eliminar';

  @override
  String get save => 'Guardar';

  @override
  String get cancel => 'Cancelar';

  @override
  String get saveChanges => 'Guardar Cambios';

  @override
  String get success => 'Éxito';

  @override
  String get error => 'Error';

  @override
  String get loading => 'Cargando...';

  @override
  String get tryAgain => 'Intentar de Nuevo';

  @override
  String get requiredField => 'Campo requerido';

  @override
  String get invalidValue => 'Valor inválido';

  @override
  String get confirmDelete => 'Confirmar Eliminación';

  @override
  String get deleteConfirmationMessage => '¿Está seguro de que desea eliminar? Esta acción no se puede deshacer.';

  @override
  String get vehicle => 'Vehículo';

  @override
  String get plate => 'Matrícula';

  @override
  String get chassis => 'Chasis';

  @override
  String get date => 'Fecha';

  @override
  String get serviceType => 'Tipo de Servicio';

  @override
  String get baseValue => 'Valor Base';

  @override
  String get adminValue => 'Valor Admin';

  @override
  String get awCount => 'Cuenta AW';

  @override
  String get client => 'Cliente';

  @override
  String get technician => 'Técnico';

  @override
  String get budgetTitle => 'Presupuesto';

  @override
  String get budgetStatus => 'Estado del Presupuesto';

  @override
  String get budgetDate => 'Fecha del Presupuesto';

  @override
  String get budgetTotal => 'Total';

  @override
  String get budgetApproved => 'Aprobado';

  @override
  String get budgetPending => 'Pendiente';

  @override
  String get budgetRejected => 'Rechazado';

  @override
  String get invoiceNumber => 'Número de Factura';

  @override
  String get invoiceDate => 'Fecha de Factura';

  @override
  String get invoiceTotal => 'Total de Factura';

  @override
  String get invoicePaid => 'Pagada';

  @override
  String get invoiceUnpaid => 'No Pagada';

  @override
  String get financialSummary => 'Resumen Financiero';

  @override
  String get totalRevenue => 'Ingresos Totales';

  @override
  String get totalExpenses => 'Gastos Totales';

  @override
  String get netProfit => 'Beneficio Neto';

  @override
  String get schedulingTitle => 'Sistema de Programación';

  @override
  String get schedulingSubtitle => 'Gestionar horarios de técnicos';

  @override
  String get schedulingNewSchedule => 'Nueva Programación';

  @override
  String get schedulingNoSchedules => 'Sin programación';

  @override
  String get settingsTitle => 'Configuración';

  @override
  String get settingsProfile => 'Perfil';

  @override
  String get settingsLanguage => 'Idioma';

  @override
  String get settingsTheme => 'Tema';

  @override
  String get settingsNotifications => 'Notificaciones';

  @override
  String get reportsAnalytics => 'Análisis';

  @override
  String get reportsDetailed => 'Informes Detallados';

  @override
  String get reportsAudit => 'Pista de Auditoría';

  @override
  String get reportsExport => 'Exportar';

  @override
  String get exportPdf => 'Exportar PDF';

  @override
  String get exportExcel => 'Exportar Excel';

  @override
  String get exportSuccess => 'Exportación completada con éxito';

  @override
  String get exportError => 'Error al exportar';

  @override
  String get logout => 'Cerrar Sesión';

  @override
  String get login => 'Iniciar Sesión';

  @override
  String get username => 'Nombre de usuario';

  @override
  String get password => 'Contraseña';

  @override
  String get forgotPassword => '¿Olvidó su contraseña?';

  @override
  String get welcomeBack => 'Bienvenido de nuevo';

  @override
  String get loginToContinue => 'Inicie sesión para continuar';

  @override
  String get profileInfo => 'Información del Perfil';

  @override
  String get name => 'Nombre';

  @override
  String get email => 'Correo electrónico';

  @override
  String get phone => 'Teléfono';

  @override
  String get role => 'Rol';

  @override
  String get roleAdministrator => 'Administrador';

  @override
  String get roleTechnician => 'Técnico';

  @override
  String get roleManager => 'Gerente';
}

/// The translations for Spanish Castilian, as used in Spain (`es_ES`).
class AppLocalizationsEsEs extends AppLocalizationsEs {
  AppLocalizationsEsEs(): super('es_ES');

  @override
  String get title => 'Euro Dent Experts';

  @override
  String get dashboard => 'Panel';

  @override
  String get clients => 'Clientes';

  @override
  String get serviceOrders => 'Órdenes de Servicio';

  @override
  String get budgets => 'Presupuestos';

  @override
  String get invoices => 'Facturas';

  @override
  String get financial => 'Financiero';

  @override
  String get scheduling => 'Programación';

  @override
  String get settings => 'Configuración';

  @override
  String get reports => 'Informes';

  @override
  String get searchPlaceholder => 'Buscar (matrícula, chasis, cliente, vehículo)...';

  @override
  String get filters => 'Filtros';

  @override
  String get clearFilters => 'Limpiar filtros';

  @override
  String get advancedFilters => 'Filtros Avanzados';

  @override
  String get sorting => 'Ordenar';

  @override
  String get all => 'Todos';

  @override
  String get statusInProgress => 'En Progreso';

  @override
  String get statusCompleted => 'Completado';

  @override
  String get statusPendingApproval => 'Pendiente de Aprobación';

  @override
  String get statusApproved => 'Aprobado';

  @override
  String get statusInvoiced => 'Facturado';

  @override
  String get statusPaid => 'Pagado';

  @override
  String get serviceTypeAmassado => 'Abolladuras';

  @override
  String get serviceTypeGranizo => 'Granizo';

  @override
  String get serviceTypeOutros => 'Otros';

  @override
  String get edit => 'Editar';

  @override
  String get delete => 'Eliminar';

  @override
  String get save => 'Guardar';

  @override
  String get cancel => 'Cancelar';

  @override
  String get saveChanges => 'Guardar Cambios';

  @override
  String get success => 'Éxito';

  @override
  String get error => 'Error';

  @override
  String get loading => 'Cargando...';

  @override
  String get tryAgain => 'Intentar de Nuevo';

  @override
  String get requiredField => 'Campo requerido';

  @override
  String get invalidValue => 'Valor inválido';

  @override
  String get confirmDelete => 'Confirmar Eliminación';

  @override
  String get deleteConfirmationMessage => '¿Está seguro de que desea eliminar? Esta acción no se puede deshacer.';

  @override
  String get vehicle => 'Vehículo';

  @override
  String get plate => 'Matrícula';

  @override
  String get chassis => 'Chasis';

  @override
  String get date => 'Fecha';

  @override
  String get serviceType => 'Tipo de Servicio';

  @override
  String get baseValue => 'Valor Base';

  @override
  String get adminValue => 'Valor Admin';

  @override
  String get awCount => 'Cuenta AW';

  @override
  String get client => 'Cliente';

  @override
  String get technician => 'Técnico';

  @override
  String get budgetTitle => 'Presupuesto';

  @override
  String get budgetStatus => 'Estado del Presupuesto';

  @override
  String get budgetDate => 'Fecha del Presupuesto';

  @override
  String get budgetTotal => 'Total';

  @override
  String get budgetApproved => 'Aprobado';

  @override
  String get budgetPending => 'Pendiente';

  @override
  String get budgetRejected => 'Rechazado';

  @override
  String get invoiceNumber => 'Número de Factura';

  @override
  String get invoiceDate => 'Fecha de Factura';

  @override
  String get invoiceTotal => 'Total de Factura';

  @override
  String get invoicePaid => 'Pagada';

  @override
  String get invoiceUnpaid => 'No Pagada';

  @override
  String get financialSummary => 'Resumen Financiero';

  @override
  String get totalRevenue => 'Ingresos Totales';

  @override
  String get totalExpenses => 'Gastos Totales';

  @override
  String get netProfit => 'Beneficio Neto';

  @override
  String get schedulingTitle => 'Sistema de Programación';

  @override
  String get schedulingSubtitle => 'Gestionar horarios de técnicos';

  @override
  String get schedulingNewSchedule => 'Nueva Programación';

  @override
  String get schedulingNoSchedules => 'Sin programación';

  @override
  String get settingsTitle => 'Configuración';

  @override
  String get settingsProfile => 'Perfil';

  @override
  String get settingsLanguage => 'Idioma';

  @override
  String get settingsTheme => 'Tema';

  @override
  String get settingsNotifications => 'Notificaciones';

  @override
  String get reportsAnalytics => 'Análisis';

  @override
  String get reportsDetailed => 'Informes Detallados';

  @override
  String get reportsAudit => 'Pista de Auditoría';

  @override
  String get reportsExport => 'Exportar';

  @override
  String get exportPdf => 'Exportar PDF';

  @override
  String get exportExcel => 'Exportar Excel';

  @override
  String get exportSuccess => 'Exportación completada con éxito';

  @override
  String get exportError => 'Error al exportar';

  @override
  String get logout => 'Cerrar Sesión';

  @override
  String get login => 'Iniciar Sesión';

  @override
  String get username => 'Nombre de usuario';

  @override
  String get password => 'Contraseña';

  @override
  String get forgotPassword => '¿Olvidó su contraseña?';

  @override
  String get welcomeBack => 'Bienvenido de nuevo';

  @override
  String get loginToContinue => 'Inicie sesión para continuar';

  @override
  String get profileInfo => 'Información del Perfil';

  @override
  String get name => 'Nombre';

  @override
  String get email => 'Correo electrónico';

  @override
  String get phone => 'Teléfono';

  @override
  String get role => 'Rol';

  @override
  String get roleAdministrator => 'Administrador';

  @override
  String get roleTechnician => 'Técnico';

  @override
  String get roleManager => 'Gerente';
}
