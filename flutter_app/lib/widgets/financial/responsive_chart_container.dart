import 'package:flutter/material.dart';

class ResponsiveChartContainer extends StatelessWidget {
  final Widget child;
  final String? title;
  final double aspectRatio;
  final EdgeInsetsGeometry? padding;
  final bool enableHorizontalScroll;
  final double? minWidth;

  const ResponsiveChartContainer({
    super.key,
    required this.child,
    this.title,
    this.aspectRatio = 2.0,
    this.padding,
    this.enableHorizontalScroll = false,
    this.minWidth,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    
    Widget chartWidget = AspectRatio(
      aspectRatio: aspectRatio,
      child: child,
    );

    if (enableHorizontalScroll && minWidth != null) {
      chartWidget = SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: SizedBox(
          width: minWidth,
          child: chartWidget,
        ),
      );
    }

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: theme.dividerColor.withOpacity(0.2),
          width: 1,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (title != null) ...[
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
              child: Text(
                title!,
                style: theme.textTheme.titleSmall?.copyWith(
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            Divider(
              height: 1,
              thickness: 1,
              color: theme.dividerColor.withOpacity(0.2),
            ),
          ],
          Padding(
            padding: padding ?? const EdgeInsets.all(16),
            child: chartWidget,
          ),
        ],
      ),
    );
  }
}

class CompactChartCard extends StatelessWidget {
  final Widget child;
  final String title;
  final String? subtitle;
  final IconData? icon;
  final Color? iconColor;

  const CompactChartCard({
    super.key,
    required this.child,
    required this.title,
    this.subtitle,
    this.icon,
    this.iconColor,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(
          color: theme.dividerColor.withOpacity(0.2),
          width: 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              if (icon != null) ...[
                Icon(
                  icon,
                  size: 16,
                  color: iconColor ?? theme.colorScheme.primary,
                ),
                const SizedBox(width: 8),
              ],
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w600,
                        fontSize: 13,
                      ),
                    ),
                    if (subtitle != null) ...[
                      const SizedBox(height: 2),
                      Text(
                        subtitle!,
                        style: theme.textTheme.bodySmall?.copyWith(
                          fontSize: 11,
                          color: theme.colorScheme.onSurface.withOpacity(0.6),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          child,
        ],
      ),
    );
  }
}
