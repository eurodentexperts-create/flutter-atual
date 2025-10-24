import 'dart:io';
import 'dart:typed_data';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:path_provider/path_provider.dart';
import 'package:intl/intl.dart';
import '../models/budget.dart';
import '../models/client.dart';
import '../theme/app_colors.dart';
import 'dart:convert';

class BudgetPdfGenerator {
  static const double margin = 20.0;
  
  static Future<File> generatePdf(Budget budget, Client client) async {
    final pdf = pw.Document();
    
    pdf.addPage(
      pw.Page(
        pageFormat: PdfPageFormat.a4,
        margin: pw.EdgeInsets.all(margin),
        build: (context) {
          return pw.Column(
            crossAxisAlignment: pw.CrossAxisAlignment.start,
            children: [
              _buildHeader(),
              pw.SizedBox(height: 10),
              _buildClientAndVehicleInfo(budget, client),
              pw.SizedBox(height: 15),
              _buildBudgetDetails(budget),
              pw.SizedBox(height: 15),
              if (budget.vehicleImage != null) ...[
                _buildVehicleImage(budget.vehicleImage!),
                pw.SizedBox(height: 15),
              ],
              pw.Spacer(),
              _buildFooter(),
            ],
          );
        },
      ),
    );
    
    final output = await getTemporaryDirectory();
    final file = File('${output.path}/orcamento_${budget.id}_${DateTime.now().millisecondsSinceEpoch}.pdf');
    await file.writeAsBytes(await pdf.save());
    
    return file;
  }
  
  static pw.Widget _buildHeader() {
    return pw.Container(
      padding: const pw.EdgeInsets.all(10),
      decoration: pw.BoxDecoration(
        color: PdfColor.fromHex('#192337'),
        borderRadius: pw.BorderRadius.circular(4),
      ),
      child: pw.Row(
        mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
        children: [
          pw.Column(
            crossAxisAlignment: pw.CrossAxisAlignment.start,
            children: [
              pw.Text(
                'EURO DENT',
                style: pw.TextStyle(
                  color: PdfColors.white,
                  fontSize: 18,
                  fontWeight: pw.FontWeight.bold,
                ),
              ),
              pw.Text(
                'EXPERTS',
                style: pw.TextStyle(
                  color: PdfColor.fromHex('#C8D2E6'),
                  fontSize: 10,
                ),
              ),
            ],
          ),
          pw.Text(
            'ORÇAMENTO',
            style: pw.TextStyle(
              color: PdfColors.white,
              fontSize: 16,
              fontWeight: pw.FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }
  
  static pw.Widget _buildClientAndVehicleInfo(Budget budget, Client client) {
    return pw.Container(
      padding: const pw.EdgeInsets.all(12),
      decoration: pw.BoxDecoration(
        color: PdfColor.fromHex('#F8FAFC'),
        border: pw.Border.all(color: PdfColor.fromHex('#E6EAF2'), width: 0.5),
        borderRadius: pw.BorderRadius.circular(4),
      ),
      child: pw.Column(
        crossAxisAlignment: pw.CrossAxisAlignment.start,
        children: [
          pw.Row(
            mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
            children: [
              pw.Expanded(
                child: _buildInfoField('CLIENTE', client.name),
              ),
              pw.SizedBox(width: 20),
              pw.Expanded(
                child: _buildInfoField(
                  'DATA',
                  DateFormat('dd/MM/yyyy').format(budget.createdAt),
                ),
              ),
            ],
          ),
          pw.SizedBox(height: 8),
          pw.Row(
            mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
            children: [
              pw.Expanded(
                child: _buildInfoField('VEÍCULO', budget.vehicle),
              ),
              pw.SizedBox(width: 20),
              pw.Expanded(
                child: _buildInfoField(
                  'PLACA',
                  budget.plate ?? 'Não informado',
                ),
              ),
            ],
          ),
          if (budget.chassis != null && budget.chassis!.isNotEmpty) ...[
            pw.SizedBox(height: 8),
            _buildInfoField('CHASSI', budget.chassis!),
          ],
        ],
      ),
    );
  }
  
  static pw.Widget _buildInfoField(String label, String value) {
    return pw.Column(
      crossAxisAlignment: pw.CrossAxisAlignment.start,
      children: [
        pw.Text(
          label,
          style: pw.TextStyle(
            fontSize: 8,
            fontWeight: pw.FontWeight.bold,
            color: PdfColor.fromHex('#192337'),
          ),
        ),
        pw.SizedBox(height: 2),
        pw.Text(
          value,
          style: pw.TextStyle(
            fontSize: 10,
            color: PdfColor.fromHex('#4B5563'),
          ),
        ),
      ],
    );
  }
  
  static pw.Widget _buildBudgetDetails(Budget budget) {
    final statusMap = {
      'draft': 'Rascunho',
      'sent': 'Enviado',
      'approved': 'Aprovado',
      'rejected': 'Rejeitado',
    };
    
    final statusColorMap = {
      'draft': '#6B7280',
      'sent': '#3B82F6',
      'approved': '#10B981',
      'rejected': '#EF4444',
    };
    
    final statusText = statusMap[budget.status] ?? budget.status;
    final statusColor = statusColorMap[budget.status] ?? '#6B7280';
    
    return pw.Container(
      padding: const pw.EdgeInsets.all(12),
      decoration: pw.BoxDecoration(
        border: pw.Border.all(color: PdfColor.fromHex('#E6EAF2'), width: 0.5),
        borderRadius: pw.BorderRadius.circular(4),
      ),
      child: pw.Row(
        mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
        children: [
          pw.Column(
            crossAxisAlignment: pw.CrossAxisAlignment.start,
            children: [
              pw.Text(
                'NÚMERO DO ORÇAMENTO',
                style: pw.TextStyle(
                  fontSize: 8,
                  fontWeight: pw.FontWeight.bold,
                  color: PdfColor.fromHex('#192337'),
                ),
              ),
              pw.SizedBox(height: 4),
              pw.Text(
                '#ORC-${budget.id.toString().padLeft(3, '0')}',
                style: pw.TextStyle(
                  fontSize: 14,
                  fontWeight: pw.FontWeight.bold,
                  color: PdfColor.fromHex('#2563EB'),
                ),
              ),
              pw.SizedBox(height: 8),
              pw.Container(
                padding: const pw.EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: pw.BoxDecoration(
                  color: PdfColor.fromHex(statusColor).flatten(0.15),
                  borderRadius: pw.BorderRadius.circular(12),
                  border: pw.Border.all(
                    color: PdfColor.fromHex(statusColor).flatten(0.3),
                    width: 1,
                  ),
                ),
                child: pw.Text(
                  statusText,
                  style: pw.TextStyle(
                    fontSize: 9,
                    fontWeight: pw.FontWeight.bold,
                    color: PdfColor.fromHex(statusColor),
                  ),
                ),
              ),
            ],
          ),
          if (budget.totalValue != null) ...[
            pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.end,
              children: [
                pw.Text(
                  'VALOR TOTAL',
                  style: pw.TextStyle(
                    fontSize: 8,
                    fontWeight: pw.FontWeight.bold,
                    color: PdfColor.fromHex('#192337'),
                  ),
                ),
                pw.SizedBox(height: 4),
                pw.Text(
                  '€ ${budget.totalValue!.toStringAsFixed(2)}',
                  style: pw.TextStyle(
                    fontSize: 18,
                    fontWeight: pw.FontWeight.bold,
                    color: PdfColor.fromHex('#10B981'),
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
  
  static pw.Widget _buildVehicleImage(String imageData) {
    try {
      Uint8List imageBytes;
      
      if (imageData.startsWith('data:image')) {
        final base64String = imageData.split(',').last;
        imageBytes = base64Decode(base64String);
      } else if (imageData.startsWith('http://') || imageData.startsWith('https://')) {
        return pw.Container(
          padding: const pw.EdgeInsets.all(12),
          decoration: pw.BoxDecoration(
            border: pw.Border.all(color: PdfColor.fromHex('#E6EAF2'), width: 0.5),
            borderRadius: pw.BorderRadius.circular(4),
          ),
          child: pw.Center(
            child: pw.Text(
              'Imagem do veículo disponível em: ${imageData.substring(0, 50)}...',
              style: pw.TextStyle(
                fontSize: 9,
                color: PdfColor.fromHex('#6B7280'),
              ),
            ),
          ),
        );
      } else {
        imageBytes = base64Decode(imageData);
      }
      
      return pw.Container(
        padding: const pw.EdgeInsets.all(8),
        decoration: pw.BoxDecoration(
          border: pw.Border.all(color: PdfColor.fromHex('#E6EAF2'), width: 0.5),
          borderRadius: pw.BorderRadius.circular(4),
        ),
        child: pw.Column(
          crossAxisAlignment: pw.CrossAxisAlignment.start,
          children: [
            pw.Text(
              'IMAGEM DO VEÍCULO',
              style: pw.TextStyle(
                fontSize: 8,
                fontWeight: pw.FontWeight.bold,
                color: PdfColor.fromHex('#192337'),
              ),
            ),
            pw.SizedBox(height: 8),
            pw.Center(
              child: pw.Image(
                pw.MemoryImage(imageBytes),
                width: 300,
                height: 200,
                fit: pw.BoxFit.contain,
              ),
            ),
          ],
        ),
      );
    } catch (e) {
      return pw.Container(
        padding: const pw.EdgeInsets.all(12),
        decoration: pw.BoxDecoration(
          border: pw.Border.all(color: PdfColor.fromHex('#E6EAF2'), width: 0.5),
          borderRadius: pw.BorderRadius.circular(4),
        ),
        child: pw.Text(
          'Erro ao carregar imagem do veículo',
          style: pw.TextStyle(
            fontSize: 9,
            color: PdfColor.fromHex('#EF4444'),
          ),
        ),
      );
    }
  }
  
  static pw.Widget _buildFooter() {
    return pw.Container(
      padding: const pw.EdgeInsets.symmetric(vertical: 8),
      decoration: pw.BoxDecoration(
        border: pw.Border(
          top: pw.BorderSide(
            color: PdfColor.fromHex('#E6EAF2'),
            width: 1,
          ),
        ),
      ),
      child: pw.Row(
        mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
        children: [
          pw.Text(
            'Gerado em: ${DateFormat('dd/MM/yyyy HH:mm').format(DateTime.now())}',
            style: pw.TextStyle(
              fontSize: 8,
              color: PdfColor.fromHex('#6B7280'),
            ),
          ),
          pw.Text(
            'Euro Dent Experts',
            style: pw.TextStyle(
              fontSize: 8,
              color: PdfColor.fromHex('#6B7280'),
            ),
          ),
        ],
      ),
    );
  }
  
  static Future<void> savePdf(File pdfFile) async {
    await Printing.sharePdf(
      bytes: await pdfFile.readAsBytes(),
      filename: pdfFile.path.split('/').last,
    );
  }
}
