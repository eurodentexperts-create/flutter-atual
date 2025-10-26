import 'package:flutter/material.dart';

/// Standardized status badge component with consistent colors
/// 
/// Usage:
/// ```dart
/// StatusBadge(status: 'completed', text: 'Concluído')
/// StatusBadge(status: 'pending', text: 'Pendente')
/// StatusBadge(status: 'cancelled', text: 'Cancelado')
/// ```
class StatusBadge extends StatelessWidget {
  final String status;
  final String text;
  final bool compact;
  
  const StatusBadge({
    super.key,
    required this.status,
    required this.text,
    this.compact = false,
  });

  @override
  Widget build(BuildContext context) {
    final colors = _getStatusColors(status);
    
    return Container(
      padding: compact
          ? const EdgeInsets.symmetric(horizontal: 8, vertical: 4)
          : const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: colors['background'],
        borderRadius: BorderRadius.circular(compact ? 4 : 6),
        border: Border.all(color: colors['border']!, width: 1),
      ),
      child: Text(
        text,
        style: TextStyle(
          color: colors['text'],
          fontSize: compact ? 11 : 12,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }

  Map<String, Color> _getStatusColors(String status) {
    final statusLower = status.toLowerCase();
    
    // Success states (green)
    if (statusLower == 'completed' || 
        statusLower == 'concluído' ||
        statusLower == 'approved' ||
        statusLower == 'aprovado' ||
        statusLower == 'confirmed' ||
        statusLower == 'confirmado' ||
        statusLower == 'paid' ||
        statusLower == 'pago' ||
        statusLower == 'issued' ||
        statusLower == 'emitida') {
      return {
        'background': Colors.green[50]!,
        'border': Colors.green[300]!,
        'text': Colors.green[800]!,
      };
    }
    
    // Warning states (orange)
    if (statusLower == 'pending' || 
        statusLower == 'pendente' ||
        statusLower == 'in_progress' ||
        statusLower == 'em_andamento' ||
        statusLower == 'overdue' ||
        statusLower == 'vencida' ||
        statusLower == 'draft' ||
        statusLower == 'rascunho') {
      return {
        'background': Colors.orange[50]!,
        'border': Colors.orange[300]!,
        'text': Colors.orange[800]!,
      };
    }
    
    // Error/Cancelled states (red)
    if (statusLower == 'cancelled' || 
        statusLower == 'cancelado' ||
        statusLower == 'rejected' ||
        statusLower == 'rejeitado' ||
        statusLower == 'failed' ||
        statusLower == 'falhado' ||
        statusLower == 'overdue' ||
        statusLower == 'vencido') {
      return {
        'background': Colors.red[50]!,
        'border': Colors.red[300]!,
        'text': Colors.red[800]!,
      };
    }
    
    // Info states (blue)
    if (statusLower == 'scheduled' || 
        statusLower == 'agendado' ||
        statusLower == 'new' ||
        statusLower == 'novo' ||
        statusLower == 'active' ||
        statusLower == 'ativo') {
      return {
        'background': Colors.blue[50]!,
        'border': Colors.blue[300]!,
        'text': Colors.blue[800]!,
      };
    }
    
    // Default (grey)
    return {
      'background': Colors.grey[100]!,
      'border': Colors.grey[300]!,
      'text': Colors.grey[800]!,
    };
  }
}
