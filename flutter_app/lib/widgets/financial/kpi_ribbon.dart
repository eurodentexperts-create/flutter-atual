import 'package:flutter/material.dart';
import 'package:gsa_automotive/l10n/app_localizations.dart';

class KpiRibbon extends StatelessWidget {
  final double totalRevenue;
  final double totalExpenses;
  final double netIncome;
  final bool privacyMode;
  final VoidCallback? onPrivacyToggle;
  final Color? backgroundColor;

  const KpiRibbon({
    super.key,
    required this.totalRevenue,
    required this.totalExpenses,
    required this.netIncome,
    this.privacyMode = false,
    this.onPrivacyToggle,
    this.backgroundColor,
  });

  String _formatCurrency(double value) {
    if (privacyMode) {
      return '€ ****';
    }
    return '€ ${value.toStringAsFixed(2)}';
  }

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;
    final theme = Theme.of(context);
    
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: backgroundColor ?? theme.colorScheme.primaryContainer.withOpacity(0.3),
        border: Border(
          bottom: BorderSide(
            color: theme.dividerColor.withOpacity(0.2),
            width: 1,
          ),
        ),
      ),
      child: Row(
        children: [
          Expanded(
            child: _KpiTile(
              label: loc.totalRevenue,
              value: _formatCurrency(totalRevenue),
              icon: Icons.trending_up,
              color: Colors.green,
            ),
          ),
          Container(
            width: 1,
            height: 40,
            color: theme.dividerColor.withOpacity(0.3),
          ),
          Expanded(
            child: _KpiTile(
              label: loc.totalExpenses,
              value: _formatCurrency(totalExpenses),
              icon: Icons.trending_down,
              color: Colors.orange,
            ),
          ),
          Container(
            width: 1,
            height: 40,
            color: theme.dividerColor.withOpacity(0.3),
          ),
          Expanded(
            child: _KpiTile(
              label: loc.netIncome,
              value: _formatCurrency(netIncome),
              icon: netIncome >= 0 ? Icons.check_circle : Icons.warning,
              color: netIncome >= 0 ? Colors.green : Colors.red,
            ),
          ),
          if (onPrivacyToggle != null) ...[
            const SizedBox(width: 8),
            Material(
              color: Colors.transparent,
              child: InkWell(
                onTap: onPrivacyToggle,
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  padding: const EdgeInsets.all(8),
                  child: Icon(
                    privacyMode ? Icons.visibility_off : Icons.visibility,
                    size: 20,
                    color: theme.colorScheme.onSurface.withOpacity(0.6),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _KpiTile extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color color;

  const _KpiTile({
    required this.label,
    required this.value,
    required this.icon,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 14, color: color),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                label,
                style: theme.textTheme.bodySmall?.copyWith(
                  fontSize: 10,
                  color: theme.colorScheme.onSurface.withOpacity(0.6),
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
        const SizedBox(height: 2),
        Text(
          value,
          style: theme.textTheme.titleMedium?.copyWith(
            fontWeight: FontWeight.bold,
            fontSize: 14,
          ),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
      ],
    );
  }
}
