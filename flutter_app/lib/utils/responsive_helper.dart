import 'package:flutter/material.dart';

class ResponsiveHelper {
  static bool isMobile(BuildContext context) =>
      MediaQuery.of(context).size.width < 600;

  static bool isTablet(BuildContext context) =>
      MediaQuery.of(context).size.width >= 600 &&
      MediaQuery.of(context).size.width < 1024;

  static bool isDesktop(BuildContext context) =>
      MediaQuery.of(context).size.width >= 1024;

  static bool isPortrait(BuildContext context) =>
      MediaQuery.of(context).orientation == Orientation.portrait;

  static bool isLandscape(BuildContext context) =>
      MediaQuery.of(context).orientation == Orientation.landscape;

  static double getContentWidth(BuildContext context) {
    final width = MediaQuery.of(context).size.width;
    if (width < 600) return width;
    if (width < 1024) return width * 0.85;
    return width * 0.7;
  }

  static int getGridCrossAxisCount(BuildContext context) {
    if (isMobile(context)) {
      return isLandscape(context) ? 2 : 1;
    }
    if (isTablet(context)) {
      return isLandscape(context) ? 3 : 2;
    }
    return 4;
  }

  static double getCardPadding(BuildContext context) {
    if (isMobile(context)) return 12.0;
    if (isTablet(context)) return 16.0;
    return 20.0;
  }

  static double getFontSize(BuildContext context, {required double base}) {
    if (isDesktop(context)) return base * 1.1;
    if (isTablet(context)) return base * 1.05;
    return base;
  }

  static EdgeInsets getScreenPadding(BuildContext context) {
    if (isMobile(context)) {
      return const EdgeInsets.all(12);
    }
    if (isTablet(context)) {
      return const EdgeInsets.all(20);
    }
    return const EdgeInsets.all(32);
  }

  static SizedBox getVerticalSpace(BuildContext context, {required double mobile}) {
    final multiplier = isTablet(context) ? 1.5 : (isDesktop(context) ? 2.0 : 1.0);
    return SizedBox(height: mobile * multiplier);
  }

  static SizedBox getHorizontalSpace(BuildContext context, {required double mobile}) {
    final multiplier = isTablet(context) ? 1.5 : (isDesktop(context) ? 2.0 : 1.0);
    return SizedBox(width: mobile * multiplier);
  }
}

class ResponsiveBuilder extends StatelessWidget {
  final Widget Function(BuildContext context, bool isMobile, bool isTablet, bool isDesktop) builder;

  const ResponsiveBuilder({
    super.key,
    required this.builder,
  });

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final isMobile = ResponsiveHelper.isMobile(context);
        final isTablet = ResponsiveHelper.isTablet(context);
        final isDesktop = ResponsiveHelper.isDesktop(context);
        return builder(context, isMobile, isTablet, isDesktop);
      },
    );
  }
}
