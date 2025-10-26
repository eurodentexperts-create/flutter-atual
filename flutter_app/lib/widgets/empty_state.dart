import 'package:flutter/material.dart';

/// Empty state component for when there's no data to display
/// 
/// Usage:
/// ```dart
/// EmptyState(
///   icon: Icons.inbox,
///   message: 'Nenhum item encontrado',
/// )
/// 
/// EmptyState(
///   icon: Icons.search_off,
///   message: 'Nenhum resultado',
///   description: 'Tente usar outros filtros',
///   actionLabel: 'Limpar Filtros',
///   onAction: _clearFilters,
/// )
/// ```
class EmptyState extends StatelessWidget {
  final IconData icon;
  final String message;
  final String? description;
  final String? actionLabel;
  final VoidCallback? onAction;
  final Color? iconColor;
  final bool compact;
  
  const EmptyState({
    super.key,
    required this.icon,
    required this.message,
    this.description,
    this.actionLabel,
    this.onAction,
    this.iconColor,
    this.compact = false,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: EdgeInsets.all(compact ? 24 : 48),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: EdgeInsets.all(compact ? 16 : 24),
              decoration: BoxDecoration(
                color: (iconColor ?? Colors.grey[400])?.withOpacity(0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(
                icon,
                size: compact ? 48 : 64,
                color: iconColor ?? Colors.grey[400],
              ),
            ),
            SizedBox(height: compact ? 16 : 24),
            Text(
              message,
              style: TextStyle(
                fontSize: compact ? 16 : 18,
                fontWeight: FontWeight.w600,
                color: Colors.grey[700],
              ),
              textAlign: TextAlign.center,
            ),
            if (description != null) ...[
              const SizedBox(height: 8),
              Text(
                description!,
                style: TextStyle(
                  fontSize: compact ? 13 : 14,
                  color: Colors.grey[600],
                ),
                textAlign: TextAlign.center,
              ),
            ],
            if (actionLabel != null && onAction != null) ...[
              SizedBox(height: compact ? 20 : 32),
              ElevatedButton.icon(
                onPressed: onAction,
                icon: const Icon(Icons.refresh, size: 20),
                label: Text(actionLabel!),
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 24,
                    vertical: 12,
                  ),
                  minimumSize: const Size(48, 48),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
