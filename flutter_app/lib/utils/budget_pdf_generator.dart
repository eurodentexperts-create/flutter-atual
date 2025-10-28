import 'dart:io';
import 'dart:typed_data';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:path_provider/path_provider.dart';
import 'package:intl/intl.dart';
import 'package:http/http.dart' as http;
import '../models/budget.dart';
import '../models/client.dart';
import 'dart:convert';
import 'logger.dart';

class BudgetPdfGenerator {
  static const double margin = 20.0;
  
  // Colors matching Web PDF
  static final PdfColor headerBg = PdfColor.fromHex('#192337');
  static final PdfColor goldAccent = PdfColor.fromHex('#FFC107');
  static final PdfColor cellBg = PdfColors.white;
  static final PdfColor legendBg = PdfColor.fromHex('#FCFDFF');
  static final PdfColor borderColor = PdfColor.fromHex('#E6EAF2');
  static final PdfColor damageBlue = PdfColor.fromInt(0xFF4682B4);  // SteelBlue
  static final PdfColor damageOrange = PdfColor.fromInt(0xFFFF8C00); // DarkOrange
  static final PdfColor damageRed = PdfColor.fromInt(0xFFDC143C);   // Crimson

  // Vehicle parts grid (3x5) - hardcoded in Portuguese
  static const List<List<String>> vehiclePartsGrid = [
    ["Para-lama Esq.", "Capô", "Para-lama Dir."],
    ["Coluna Esq.", "Teto", "Coluna Dir."],
    ["Porta Diant. Esq.", "", "Porta Diant. Dir."],  // Center empty = vehicle image
    ["Porta Tras. Esq.", "Tampa Mala S", "Porta Tras. Dir."],
    ["Lateral Esq.", "Tampa Mala I", "Lateral Dir."]
  ];

  // Damage types
  static const List<Map<String, dynamic>> damageTypes = [
    {'value': 20, 'label': '20', 'color': 'blue'},
    {'value': 30, 'label': '30', 'color': 'orange'},
    {'value': 40, 'label': '40', 'color': 'red'},
  ];

  // Special materials
  static const List<Map<String, String>> specialMaterials = [
    {'key': 'A', 'label': 'Alumínio (+25%)'},
    {'key': 'K', 'label': 'Cola (+30%)'},
    {'key': 'P', 'label': 'Pintura'},
  ];
  
  static Future<Uint8List?> _loadImageFromUrl(String url) async {
    try {
      final response = await http.get(Uri.parse(url));
      if (response.statusCode == 200) {
        return response.bodyBytes;
      }
    } catch (e) {
      Logger.error('Failed to load image from URL', error: e, tag: 'PDF');
    }
    return null;
  }
  
  static Map<String, dynamic> _parseVehicleDamage(String? vehicleDamageJson) {
    if (vehicleDamageJson == null || vehicleDamageJson.isEmpty) {
      return {};
    }
    try {
      final decoded = json.decode(vehicleDamageJson);
      return Map<String, dynamic>.from(decoded as Map);
    } catch (e) {
      Logger.error('Failed to parse vehicleDamage', error: e, tag: 'PDF');
      return {};
    }
  }
  
  static Future<File> generatePdf(Budget budget, Client client) async {
    // Pre-load data before creating PDF page (pw.Page builder must be synchronous)
    final vehicleDamageData = _parseVehicleDamage(budget.vehicleDamage);
    Logger.info('Budget ${budget.id}: vehicleDamage ${budget.vehicleDamage != null ? 'exists (length: ${budget.vehicleDamage!.length} chars)' : 'is NULL'} - ${vehicleDamageData.keys.length} parts with damage', tag: 'PDF');
    
    if (vehicleDamageData.isNotEmpty) {
      Logger.info('Sample damage data: ${vehicleDamageData.keys.take(3).join(', ')}', tag: 'PDF');
    }
    
    // Pre-load vehicle image if available
    Uint8List? vehicleImageBytes;
    Logger.info('Budget ${budget.id}: vehicleImage ${budget.vehicleImage != null ? 'exists' : 'is null'}', tag: 'PDF');
    if (budget.vehicleImage != null && budget.vehicleImage!.isNotEmpty) {
      if (budget.vehicleImage!.startsWith('http://') || budget.vehicleImage!.startsWith('https://')) {
        vehicleImageBytes = await _loadImageFromUrl(budget.vehicleImage!);
      } else {
        // Try to decode as base64
        try {
          String base64String = budget.vehicleImage!;
          if (budget.vehicleImage!.contains(',')) {
            base64String = budget.vehicleImage!.split(',').last;
          }
          vehicleImageBytes = base64Decode(base64String);
        } catch (e) {
          Logger.error('Failed to decode vehicle image', error: e, tag: 'PDF');
        }
      }
    }
    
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
              pw.SizedBox(height: 10),
              _buildVehicleDamageGrid(vehicleDamageData, vehicleImageBytes),
              _buildMaterialsLegend(),
              pw.SizedBox(height: 10),
              _buildBudgetDetails(budget),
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
                  color: PdfColor.fromHex(statusColor),
                  borderRadius: pw.BorderRadius.circular(12),
                  border: pw.Border.all(
                    color: PdfColor.fromHex(statusColor),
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
  
  static pw.Widget _buildVehicleDamageGrid(Map<String, dynamic> vehicleDamageData, Uint8List? vehicleImageBytes) {
    // Data is already pre-loaded and parsed in generatePdf() method
    final cellWidth = (PdfPageFormat.a4.width - 2 * margin) / 3;
    final cellHeight = 44.0;
    
    return pw.Column(
      crossAxisAlignment: pw.CrossAxisAlignment.start,
      children: [
        // Grid header with gold accent
        pw.Container(
          padding: const pw.EdgeInsets.all(6),
          decoration: pw.BoxDecoration(
            color: headerBg,
            borderRadius: pw.BorderRadius.circular(2),
          ),
          child: pw.Row(
            children: [
              pw.Container(
                width: PdfPageFormat.a4.width - 2 * margin - 12,
                height: 1.5,
                decoration: pw.BoxDecoration(
                  color: goldAccent,
                  borderRadius: pw.BorderRadius.circular(2),
                ),
              ),
            ],
          ),
        ),
        pw.Container(
          padding: const pw.EdgeInsets.symmetric(vertical: 4, horizontal: 6),
          decoration: pw.BoxDecoration(
            color: headerBg,
            borderRadius: const pw.BorderRadius.only(
              bottomLeft: pw.Radius.circular(2),
              bottomRight: pw.Radius.circular(2),
            ),
          ),
          child: pw.Text(
            'MAPA DE DANOS DO VEÍCULO',
            style: pw.TextStyle(
              color: PdfColors.white,
              fontSize: 9,
              fontWeight: pw.FontWeight.bold,
            ),
          ),
        ),
        pw.SizedBox(height: 4),
        
        // Grid cells (5 rows x 3 columns)
        ...List.generate(vehiclePartsGrid.length, (rowIndex) {
          return pw.Row(
            children: List.generate(vehiclePartsGrid[rowIndex].length, (colIndex) {
              final part = vehiclePartsGrid[rowIndex][colIndex];
              final partKey = 'part_${rowIndex}_${colIndex}';
              final rawPartData = vehicleDamageData[partKey];
              final partData = rawPartData != null 
                  ? Map<String, dynamic>.from(rawPartData as Map) 
                  : <String, dynamic>{};
              
              if (part.isEmpty) {
                // Center cell - vehicle image
                return _buildVehicleImageCell(cellWidth, cellHeight, vehicleImageBytes);
              } else {
                // Regular part cell
                return _buildPartCell(part, partData, cellWidth, cellHeight);
              }
            }),
          );
        }),
      ],
    );
  }
  
  static pw.Widget _buildPartCell(String partName, Map<String, dynamic> partData, double width, double height) {
    return pw.Container(
      width: width,
      height: height,
      padding: const pw.EdgeInsets.all(1),
      child: pw.Container(
        decoration: pw.BoxDecoration(
          color: cellBg,
          border: pw.Border.all(color: borderColor, width: 0.3),
          borderRadius: pw.BorderRadius.circular(4),
        ),
        child: pw.Column(
          crossAxisAlignment: pw.CrossAxisAlignment.start,
          children: [
            // Part name header
            pw.Container(
              width: double.infinity,
              padding: const pw.EdgeInsets.symmetric(horizontal: 4, vertical: 2),
              decoration: pw.BoxDecoration(
                color: PdfColor.fromHex('#F8FAFC'),
                borderRadius: const pw.BorderRadius.only(
                  topLeft: pw.Radius.circular(4),
                  topRight: pw.Radius.circular(4),
                ),
              ),
              child: pw.Column(
                crossAxisAlignment: pw.CrossAxisAlignment.start,
                children: [
                  pw.Text(
                    partName,
                    style: pw.TextStyle(
                      fontSize: 7.5,
                      fontWeight: pw.FontWeight.bold,
                      color: headerBg,
                    ),
                  ),
                  pw.Container(
                    margin: const pw.EdgeInsets.only(top: 2),
                    height: 1.5,
                    width: double.infinity,
                    color: headerBg,
                  ),
                ],
              ),
            ),
            
            // Damage fields
            pw.Padding(
              padding: const pw.EdgeInsets.symmetric(horizontal: 4, vertical: 2),
              child: pw.Column(
                children: damageTypes.map((damage) {
                  // Convert to int safely (handles both int and String from JSON)
                  final rawValue = partData[damage['value'].toString()];
                  final value = (rawValue is int) 
                      ? rawValue 
                      : (rawValue is String ? (int.tryParse(rawValue) ?? 0) : 0);
                  
                  final PdfColor damageColor = damage['color'] == 'blue' 
                      ? damageBlue 
                      : damage['color'] == 'orange' 
                        ? damageOrange 
                        : damageRed;
                  
                  return pw.Padding(
                    padding: const pw.EdgeInsets.only(bottom: 2),
                    child: pw.Row(
                      mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                      children: [
                        pw.Row(
                          children: [
                            pw.Container(
                              width: 3,
                              height: 3,
                              decoration: pw.BoxDecoration(
                                color: damageColor,
                                shape: pw.BoxShape.circle,
                              ),
                            ),
                            pw.SizedBox(width: 2),
                            pw.Text(
                              '${damage['label']}mm:',
                              style: pw.TextStyle(
                                fontSize: 6.5,
                                color: PdfColor.fromHex('#4B5563'),
                              ),
                            ),
                          ],
                        ),
                        pw.Container(
                          padding: const pw.EdgeInsets.symmetric(horizontal: 2, vertical: 1),
                          decoration: pw.BoxDecoration(
                            color: value > 0 ? PdfColor.fromHex('#F0F8FF') : PdfColor.fromHex('#FAFAFA'),
                            border: pw.Border.all(
                              color: value > 0 ? damageColor : PdfColor.fromHex('#DCDCDC'),
                              width: value > 0 ? 0.8 : 0.3,
                            ),
                            borderRadius: pw.BorderRadius.circular(2),
                          ),
                          child: pw.Text(
                            value.toString(),
                            style: pw.TextStyle(
                              fontSize: value > 0 ? 7 : 6,
                              fontWeight: value > 0 ? pw.FontWeight.bold : pw.FontWeight.normal,
                              color: value > 0 ? headerBg : PdfColor.fromHex('#A0A0A0'),
                            ),
                          ),
                        ),
                      ],
                    ),
                  );
                }).toList(),
              ),
            ),
            
            pw.Spacer(),
            
            // Material badges (A, K, P)
            pw.Padding(
              padding: const pw.EdgeInsets.only(left: 4, right: 4, bottom: 4),
              child: pw.Row(
                mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                children: specialMaterials.map((material) {
                  final rawMaterials = partData['materials'];
                  final materials = rawMaterials != null 
                      ? Map<String, dynamic>.from(rawMaterials as Map) 
                      : <String, dynamic>{};
                  final isSelected = materials[material['key']] == true;
                  
                  return pw.Container(
                    width: 10,
                    height: 7,
                    decoration: pw.BoxDecoration(
                      color: isSelected ? goldAccent : PdfColor.fromHex('#F8FAFC'),
                      border: pw.Border.all(
                        color: isSelected ? goldAccent : borderColor,
                        width: 0.5,
                      ),
                      borderRadius: pw.BorderRadius.circular(2),
                    ),
                    child: pw.Center(
                      child: pw.Text(
                        material['key']!,
                        style: pw.TextStyle(
                          fontSize: isSelected ? 6 : 5.5,
                          fontWeight: isSelected ? pw.FontWeight.bold : pw.FontWeight.normal,
                          color: isSelected ? headerBg : PdfColor.fromHex('#A0BAC5'),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),
          ],
        ),
      ),
    );
  }
  
  static pw.Widget _buildVehicleImageCell(double width, double height, Uint8List? imageBytes) {
    return pw.Container(
      width: width,
      height: height,
      padding: const pw.EdgeInsets.all(2),
      child: pw.Container(
        decoration: pw.BoxDecoration(
          color: PdfColor.fromHex('#FCFDFF'),
          border: pw.Border.all(color: borderColor, width: 0.5),
          borderRadius: pw.BorderRadius.circular(5),
        ),
        child: imageBytes != null
          ? pw.ClipRRect(
              horizontalRadius: 4,
              verticalRadius: 4,
              child: pw.Image(
                pw.MemoryImage(imageBytes),
                fit: pw.BoxFit.cover,
              ),
            )
          : pw.Center(
              child: pw.Text(
                'VEÍCULO',
                style: pw.TextStyle(
                  fontSize: 8,
                  color: PdfColor.fromHex('#969696'),
                ),
              ),
            ),
      ),
    );
  }
  
  static pw.Widget _buildMaterialsLegend() {
    return pw.Container(
      margin: const pw.EdgeInsets.only(top: 8),
      padding: const pw.EdgeInsets.all(12),
      decoration: pw.BoxDecoration(
        color: legendBg,
        border: pw.Border.all(color: borderColor, width: 0.5),
        borderRadius: pw.BorderRadius.circular(4),
      ),
      child: pw.Column(
        crossAxisAlignment: pw.CrossAxisAlignment.start,
        children: [
          // Gold accent line
          pw.Container(
            height: 2,
            width: double.infinity,
            decoration: pw.BoxDecoration(
              color: goldAccent,
              borderRadius: pw.BorderRadius.circular(2),
            ),
          ),
          pw.SizedBox(height: 6),
          
          // Title
          pw.Text(
            'MATERIAIS ESPECIAIS',
            style: pw.TextStyle(
              fontSize: 9,
              fontWeight: pw.FontWeight.bold,
              color: headerBg,
            ),
          ),
          pw.SizedBox(height: 6),
          
          // Material badges in horizontal layout
          pw.Row(
            mainAxisAlignment: pw.MainAxisAlignment.start,
            children: specialMaterials.map((material) {
              return pw.Padding(
                padding: const pw.EdgeInsets.only(right: 20),
                child: pw.Row(
                  children: [
                    pw.Container(
                      width: 8,
                      height: 6,
                      decoration: pw.BoxDecoration(
                        color: goldAccent,
                        borderRadius: pw.BorderRadius.circular(2),
                      ),
                      child: pw.Center(
                        child: pw.Text(
                          material['key']!,
                          style: pw.TextStyle(
                            fontSize: 6.5,
                            fontWeight: pw.FontWeight.bold,
                            color: headerBg,
                          ),
                        ),
                      ),
                    ),
                    pw.SizedBox(width: 4),
                    pw.Text(
                      '= ${material['label']}',
                      style: pw.TextStyle(
                        fontSize: 7.5,
                        color: PdfColor.fromHex('#374151'),
                      ),
                    ),
                  ],
                ),
              );
            }).toList(),
          ),
        ],
      ),
    );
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
