import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:fluttertoast/fluttertoast.dart';
import '../models/report_summary.dart';
import '../models/technician_performance.dart';
import '../services/reports_service.dart';
import '../theme/app_colors.dart';
import '../theme/app_spacing.dart';
import '../utils/app_localizations.dart';

class AnalyticsDashboardScreen extends StatefulWidget {
  const AnalyticsDashboardScreen({super.key});

  @override
  State<AnalyticsDashboardScreen> createState() => _AnalyticsDashboardScreenState();
}

class _AnalyticsDashboardScreenState extends State<AnalyticsDashboardScreen> {
  final ReportsService _reportsService = ReportsService();
  
  String _selectedPeriod = 'month';
  bool _isLoading = true;
  bool _isExporting = false;
  String? _errorMessage;
  
  ReportSummary? _reportSummary;
  List<TechnicianPerformance> _technicianPerformance = [];

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final summary = await _reportsService.fetchReportSummary(_selectedPeriod);
      final techPerformance = await _reportsService.fetchTechnicianPerformance(_selectedPeriod);
      
      setState(() {
        _reportSummary = summary;
        _technicianPerformance = techPerformance;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _errorMessage = e.toString();
        _isLoading = false;
      });
    }
  }

  Future<void> _exportToPdf() async {
    if (_reportSummary == null) return;

    setState(() => _isExporting = true);
    
    final loc = AppLocalizations.of(context)!;

    try {
      await Printing.layoutPdf(
        onLayout: (PdfPageFormat format) async {
          final pdf = pw.Document();

          pdf.addPage(
            pw.Page(
              pageFormat: PdfPageFormat.a4,
              build: (pw.Context context) {
                return pw.Column(
                  crossAxisAlignment: pw.CrossAxisAlignment.start,
                  children: [
                    pw.Text(
                      loc.translate('reports_analytics'),
                      style: pw.TextStyle(fontSize: 24, fontWeight: pw.FontWeight.bold),
                    ),
                    pw.SizedBox(height: 10),
                    pw.Text(
                      loc.translate('report_period_$_selectedPeriod'),
                      style: const pw.TextStyle(fontSize: 14, color: PdfColors.grey700),
                    ),
                    pw.Divider(thickness: 2),
                    pw.SizedBox(height: 20),
                    
                    // KPIs Section
                    pw.Text(
                      'KPIs',
                      style: pw.TextStyle(fontSize: 18, fontWeight: pw.FontWeight.bold),
                    ),
                    pw.SizedBox(height: 10),
                    
                    _buildPdfKpiRow(
                      loc.translate('kpi_total_orders'),
                      _reportSummary!.totalOrders.toString(),
                    ),
                    _buildPdfKpiRow(
                      loc.translate('kpi_total_revenue'),
                      '€ ${_reportSummary!.totalRevenue.toStringAsFixed(2)}',
                    ),
                    _buildPdfKpiRow(
                      loc.translate('kpi_completion_rate'),
                      '${(_reportSummary!.completionRate * 100).toStringAsFixed(1)}%',
                    ),
                    _buildPdfKpiRow(
                      loc.translate('kpi_avg_service_time'),
                      '${_reportSummary!.avgCompletionTime.toStringAsFixed(1)} h',
                    ),
                    
                    if (_reportSummary!.topServiceType != null)
                      _buildPdfKpiRow(
                        loc.translate('kpi_top_service'),
                        _reportSummary!.topServiceType!,
                      ),
                    
                    if (_reportSummary!.topTechnician != null)
                      _buildPdfKpiRow(
                        loc.translate('kpi_top_technician'),
                        _reportSummary!.topTechnician!,
                      ),
                    
                    if (_reportSummary!.topClient != null)
                      _buildPdfKpiRow(
                        loc.translate('kpi_top_client'),
                        _reportSummary!.topClient!,
                      ),
                    
                    pw.SizedBox(height: 20),
                    
                    // Technicians Performance Section
                    if (_technicianPerformance.isNotEmpty) ...[
                      pw.Text(
                        loc.translate('chart_technician_performance'),
                        style: pw.TextStyle(fontSize: 18, fontWeight: pw.FontWeight.bold),
                      ),
                      pw.SizedBox(height: 10),
                      
                      ..._technicianPerformance.map((tech) => pw.Container(
                        margin: const pw.EdgeInsets.only(bottom: 5),
                        child: pw.Row(
                          mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                          children: [
                            pw.Text(tech.technicianName),
                            pw.Text('${tech.ordersCompleted} ${loc.translate('kpi_total_orders')}'),
                          ],
                        ),
                      )),
                    ],
                  ],
                );
              },
            ),
          );

          return pdf.save();
        },
        name: 'Analytics_${DateTime.now().millisecondsSinceEpoch}.pdf',
      );
    } catch (e) {
      Fluttertoast.showToast(
        msg: loc.translate('export_error'),
        toastLength: Toast.LENGTH_SHORT,
        gravity: ToastGravity.BOTTOM,
        backgroundColor: AppColors.destructive,
        textColor: Colors.white,
      );
    } finally {
      setState(() => _isExporting = false);
    }
  }

  pw.Widget _buildPdfKpiRow(String label, String value) {
    return pw.Container(
      margin: const pw.EdgeInsets.only(bottom: 8),
      child: pw.Row(
        mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
        children: [
          pw.Text(label, style: const pw.TextStyle(fontSize: 12)),
          pw.Text(
            value,
            style: pw.TextStyle(fontSize: 12, fontWeight: pw.FontWeight.bold),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          loc.translate('reports_analytics'),
          style: const TextStyle(fontSize: 18),
        ),
        toolbarHeight: 56,
        actions: [
          if (_reportSummary != null)
            IconButton(
              icon: _isExporting
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                    )
                  : const Icon(Icons.picture_as_pdf, size: 24),
              onPressed: _isExporting ? null : _exportToPdf,
              tooltip: loc.translate('export_pdf'),
              padding: const EdgeInsets.all(12),
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _loadData,
        child: _isLoading
            ? Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const CircularProgressIndicator(),
                    AppSpacing.vGapMd,
                    Text(loc.translate('loading_reports')),
                  ],
                ),
              )
            : _errorMessage != null
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.error_outline, size: 48, color: AppColors.destructive),
                        AppSpacing.vGapMd,
                        Text(
                          loc.translate('error_loading'),
                          style: const TextStyle(fontSize: 16),
                        ),
                        AppSpacing.vGapSm,
                        ElevatedButton(
                          onPressed: _loadData,
                          child: Text(loc.translate('try_again')),
                        ),
                      ],
                    ),
                  )
                : SingleChildScrollView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: EdgeInsets.all(AppSpacing.md),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Period Selector
                        _buildPeriodSelector(loc),
                        AppSpacing.vGapMd,
                        
                        // KPI Cards Grid
                        _buildKpiGrid(loc),
                        AppSpacing.vGapLg,
                        
                        // Charts Section
                        Text(
                          loc.translate('chart_trends'),
                          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                            fontWeight: FontWeight.bold,
                            fontSize: 18,
                          ),
                        ),
                        AppSpacing.vGapMd,
                        
                        // Revenue Evolution Chart
                        _buildRevenueChart(loc),
                        AppSpacing.vGapLg,
                        
                        // Service Distribution Chart
                        _buildServiceDistributionChart(loc),
                        AppSpacing.vGapLg,
                        
                        // Technician Performance Chart
                        _buildTechnicianPerformanceChart(loc),
                      ],
                    ),
                  ),
      ),
    );
  }

  Widget _buildPeriodSelector(AppLocalizations loc) {
    return Card(
      elevation: 3,
      shadowColor: Colors.black.withOpacity(0.1),
      child: Padding(
        padding: const EdgeInsets.all(6),
        child: SegmentedButton<String>(
          segments: [
            ButtonSegment(
              value: 'week',
              label: Text(
                loc.translate('report_period_week'),
                style: const TextStyle(fontSize: 12),
              ),
              icon: const Icon(Icons.calendar_view_week, size: 20),
            ),
            ButtonSegment(
              value: 'month',
              label: Text(
                loc.translate('report_period_month'),
                style: const TextStyle(fontSize: 12),
              ),
              icon: const Icon(Icons.calendar_month, size: 20),
            ),
            ButtonSegment(
              value: 'quarter',
              label: Text(
                loc.translate('report_period_quarter'),
                style: const TextStyle(fontSize: 12),
              ),
              icon: const Icon(Icons.date_range, size: 20),
            ),
            ButtonSegment(
              value: 'year',
              label: Text(
                loc.translate('report_period_year'),
                style: const TextStyle(fontSize: 12),
              ),
              icon: const Icon(Icons.calendar_today, size: 20),
            ),
          ],
          selected: {_selectedPeriod},
          onSelectionChanged: (Set<String> newSelection) {
            setState(() {
              _selectedPeriod = newSelection.first;
            });
            _loadData();
          },
        ),
      ),
    );
  }

  Widget _buildKpiGrid(AppLocalizations loc) {
    if (_reportSummary == null) {
      return Center(child: Text(loc.translate('report_no_data')));
    }

    return GridView.count(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisCount: 2,
      crossAxisSpacing: 12,
      mainAxisSpacing: 12,
      childAspectRatio: 1.3,
      children: [
        _buildKpiCard(
          loc.translate('kpi_total_orders'),
          _reportSummary!.totalOrders.toString(),
          Icons.assignment,
          AppColors.chart1,
        ),
        _buildKpiCard(
          loc.translate('kpi_total_revenue'),
          '€ ${_reportSummary!.totalRevenue.toStringAsFixed(2)}',
          Icons.euro,
          AppColors.chart2,
        ),
        _buildKpiCard(
          loc.translate('kpi_completion_rate'),
          '${(_reportSummary!.completionRate * 100).toStringAsFixed(1)}%',
          Icons.done_all,
          AppColors.chart3,
        ),
        _buildKpiCard(
          loc.translate('kpi_avg_service_time'),
          '${_reportSummary!.avgCompletionTime.toStringAsFixed(1)} h',
          Icons.schedule,
          AppColors.chart4,
        ),
        _buildKpiCard(
          loc.translate('kpi_top_service'),
          _reportSummary!.topServiceType ?? 'N/A',
          Icons.star,
          AppColors.chart5,
        ),
        _buildKpiCard(
          loc.translate('kpi_top_technician'),
          _reportSummary!.topTechnician ?? 'N/A',
          Icons.engineering,
          AppColors.statusCompleted,
        ),
        _buildKpiCard(
          loc.translate('kpi_top_client'),
          _reportSummary!.topClient ?? 'N/A',
          Icons.person,
          AppColors.statusApproved,
        ),
        _buildKpiCard(
          loc.translate('kpi_client_satisfaction'),
          'N/A',
          Icons.sentiment_satisfied,
          AppColors.statusPaid,
        ),
      ],
    );
  }

  Widget _buildKpiCard(String title, String value, IconData icon, Color color) {
    return Card(
      elevation: 4,
      shadowColor: color.withOpacity(0.3),
      color: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: color.withOpacity(0.2), width: 1),
      ),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(12),
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              color.withOpacity(0.08),
              Colors.white,
            ],
          ),
        ),
        padding: const EdgeInsets.all(12),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: color.withOpacity(0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, size: 28, color: color),
            ),
            const SizedBox(height: 10),
            Text(
              value,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
                color: color,
                letterSpacing: -0.5,
              ),
              textAlign: TextAlign.center,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            const SizedBox(height: 4),
            Text(
              title,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 11,
                color: AppColors.mutedForeground,
                fontWeight: FontWeight.w500,
              ),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRevenueChart(AppLocalizations loc) {
    // Mock data for revenue evolution (last 7 days/periods)
    final spots = List.generate(7, (index) {
      final baseRevenue = _reportSummary?.totalRevenue ?? 1000;
      final variance = (index - 3) * 100;
      return FlSpot(index.toDouble(), (baseRevenue / 7 + variance).clamp(0, double.infinity));
    });

    return Card(
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.trending_up, color: AppColors.chart2),
                const SizedBox(width: 8),
                Text(
                  loc.translate('chart_revenue_evolution'),
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            SizedBox(
              height: 200,
              child: LineChart(
                LineChartData(
                  gridData: FlGridData(
                    show: true,
                    drawVerticalLine: false,
                    horizontalInterval: 200,
                    getDrawingHorizontalLine: (value) {
                      return FlLine(
                        color: AppColors.border,
                        strokeWidth: 1,
                      );
                    },
                  ),
                  titlesData: FlTitlesData(
                    show: true,
                    rightTitles: const AxisTitles(
                      sideTitles: SideTitles(showTitles: false),
                    ),
                    topTitles: const AxisTitles(
                      sideTitles: SideTitles(showTitles: false),
                    ),
                    bottomTitles: AxisTitles(
                      sideTitles: SideTitles(
                        showTitles: true,
                        reservedSize: 30,
                        getTitlesWidget: (value, meta) {
                          return Text(
                            'D${value.toInt() + 1}',
                            style: const TextStyle(fontSize: 10),
                          );
                        },
                      ),
                    ),
                    leftTitles: AxisTitles(
                      sideTitles: SideTitles(
                        showTitles: true,
                        reservedSize: 40,
                        getTitlesWidget: (value, meta) {
                          return Text(
                            '€${(value / 100).toStringAsFixed(0)}',
                            style: const TextStyle(fontSize: 10),
                          );
                        },
                      ),
                    ),
                  ),
                  borderData: FlBorderData(
                    show: true,
                    border: Border.all(color: AppColors.border),
                  ),
                  minX: 0,
                  maxX: 6,
                  minY: 0,
                  lineBarsData: [
                    LineChartBarData(
                      spots: spots,
                      isCurved: true,
                      color: AppColors.chart2,
                      barWidth: 3,
                      isStrokeCapRound: true,
                      dotData: const FlDotData(show: true),
                      belowBarData: BarAreaData(
                        show: true,
                        color: AppColors.chart2.withOpacity(0.2),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildServiceDistributionChart(AppLocalizations loc) {
    // Mock service distribution data
    final sections = [
      PieChartSectionData(
        value: 40,
        title: '40%',
        color: AppColors.serviceAmassado,
        radius: 60,
        titleStyle: const TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.bold,
          color: Colors.white,
        ),
      ),
      PieChartSectionData(
        value: 35,
        title: '35%',
        color: AppColors.serviceGranizo,
        radius: 60,
        titleStyle: const TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.bold,
          color: Colors.white,
        ),
      ),
      PieChartSectionData(
        value: 25,
        title: '25%',
        color: AppColors.serviceOutros,
        radius: 60,
        titleStyle: const TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.bold,
          color: Colors.white,
        ),
      ),
    ];

    return Card(
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.pie_chart, color: AppColors.chart3),
                const SizedBox(width: 8),
                Text(
                  loc.translate('chart_service_distribution'),
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            SizedBox(
              height: 200,
              child: Row(
                children: [
                  Expanded(
                    child: PieChart(
                      PieChartData(
                        sections: sections,
                        sectionsSpace: 2,
                        centerSpaceRadius: 40,
                        startDegreeOffset: -90,
                      ),
                    ),
                  ),
                  const SizedBox(width: 16),
                  Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _buildLegendItem('Amassado', AppColors.serviceAmassado),
                      const SizedBox(height: 8),
                      _buildLegendItem('Granizo', AppColors.serviceGranizo),
                      const SizedBox(height: 8),
                      _buildLegendItem('Outros', AppColors.serviceOutros),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildLegendItem(String label, Color color) {
    return Row(
      children: [
        Container(
          width: 16,
          height: 16,
          decoration: BoxDecoration(
            color: color,
            shape: BoxShape.circle,
          ),
        ),
        const SizedBox(width: 8),
        Text(
          label,
          style: const TextStyle(fontSize: 12),
        ),
      ],
    );
  }

  Widget _buildTechnicianPerformanceChart(AppLocalizations loc) {
    if (_technicianPerformance.isEmpty) {
      return Card(
        elevation: 2,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Center(
            child: Text(loc.translate('report_no_data')),
          ),
        ),
      );
    }

    final barGroups = _technicianPerformance.asMap().entries.map((entry) {
      return BarChartGroupData(
        x: entry.key,
        barRods: [
          BarChartRodData(
            toY: entry.value.ordersCompleted.toDouble(),
            color: AppColors.chart4,
            width: 16,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(4)),
          ),
        ],
      );
    }).toList();

    return Card(
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.bar_chart, color: AppColors.chart4),
                const SizedBox(width: 8),
                Text(
                  loc.translate('chart_technician_performance'),
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            SizedBox(
              height: 200,
              child: BarChart(
                BarChartData(
                  alignment: BarChartAlignment.spaceAround,
                  maxY: (_technicianPerformance.map((t) => t.ordersCompleted).reduce((a, b) => a > b ? a : b) + 5).toDouble(),
                  barTouchData: BarTouchData(
                    enabled: true,
                    touchTooltipData: BarTouchTooltipData(
                      getTooltipItem: (group, groupIndex, rod, rodIndex) {
                        final tech = _technicianPerformance[groupIndex];
                        return BarTooltipItem(
                          '${tech.technicianName}\n${tech.ordersCompleted} ordens',
                          const TextStyle(color: Colors.white),
                        );
                      },
                    ),
                  ),
                  titlesData: FlTitlesData(
                    show: true,
                    rightTitles: const AxisTitles(
                      sideTitles: SideTitles(showTitles: false),
                    ),
                    topTitles: const AxisTitles(
                      sideTitles: SideTitles(showTitles: false),
                    ),
                    bottomTitles: AxisTitles(
                      sideTitles: SideTitles(
                        showTitles: true,
                        reservedSize: 40,
                        getTitlesWidget: (value, meta) {
                          if (value.toInt() >= 0 && value.toInt() < _technicianPerformance.length) {
                            final name = _technicianPerformance[value.toInt()].technicianName;
                            return Padding(
                              padding: const EdgeInsets.only(top: 8),
                              child: Text(
                                name.length > 8 ? '${name.substring(0, 8)}...' : name,
                                style: const TextStyle(fontSize: 10),
                              ),
                            );
                          }
                          return const Text('');
                        },
                      ),
                    ),
                    leftTitles: AxisTitles(
                      sideTitles: SideTitles(
                        showTitles: true,
                        reservedSize: 30,
                        getTitlesWidget: (value, meta) {
                          return Text(
                            value.toInt().toString(),
                            style: const TextStyle(fontSize: 10),
                          );
                        },
                      ),
                    ),
                  ),
                  borderData: FlBorderData(
                    show: true,
                    border: Border.all(color: AppColors.border),
                  ),
                  gridData: FlGridData(
                    show: true,
                    drawVerticalLine: false,
                    getDrawingHorizontalLine: (value) {
                      return FlLine(
                        color: AppColors.border,
                        strokeWidth: 1,
                      );
                    },
                  ),
                  barGroups: barGroups,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
