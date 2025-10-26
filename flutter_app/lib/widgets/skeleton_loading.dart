import 'package:flutter/material.dart';

/// Modern skeleton loading component with shimmer effect
/// 
/// Usage:
/// ```dart
/// // List skeleton
/// SkeletonLoading.list(itemCount: 5)
/// 
/// // Card skeleton
/// SkeletonLoading.card()
/// 
/// // Detail skeleton
/// SkeletonLoading.detail()
/// ```
class SkeletonLoading extends StatefulWidget {
  final SkeletonType type;
  final int itemCount;
  
  const SkeletonLoading({
    super.key,
    required this.type,
    this.itemCount = 5,
  });
  
  /// List skeleton - for screens with lists of items
  factory SkeletonLoading.list({int itemCount = 5}) {
    return SkeletonLoading(type: SkeletonType.list, itemCount: itemCount);
  }
  
  /// Card skeleton - for single card loading
  factory SkeletonLoading.card() {
    return const SkeletonLoading(type: SkeletonType.card);
  }
  
  /// Detail skeleton - for detail screens
  factory SkeletonLoading.detail() {
    return const SkeletonLoading(type: SkeletonType.detail);
  }

  @override
  State<SkeletonLoading> createState() => _SkeletonLoadingState();
}

class _SkeletonLoadingState extends State<SkeletonLoading>
    with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _animation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat();
    
    _animation = Tween<double>(begin: -2, end: 2).animate(
      CurvedAnimation(parent: _controller, curve: Curves.easeInOutSine),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    switch (widget.type) {
      case SkeletonType.list:
        return ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: widget.itemCount,
          itemBuilder: (context, index) => _buildListItem(),
        );
      case SkeletonType.card:
        return Padding(
          padding: const EdgeInsets.all(16),
          child: _buildCard(),
        );
      case SkeletonType.detail:
        return SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: _buildDetail(),
        );
    }
  }

  Widget _buildListItem() {
    return AnimatedBuilder(
      animation: _animation,
      builder: (context, child) {
        return Container(
          margin: const EdgeInsets.only(bottom: 16),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.grey[200]!),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  _shimmerBox(60, 60, circular: true),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _shimmerBox(double.infinity, 16),
                        const SizedBox(height: 8),
                        _shimmerBox(200, 14),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              _shimmerBox(double.infinity, 12),
              const SizedBox(height: 8),
              Row(
                children: [
                  _shimmerBox(100, 32, rounded: true),
                  const SizedBox(width: 8),
                  _shimmerBox(80, 32, rounded: true),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildCard() {
    return AnimatedBuilder(
      animation: _animation,
      builder: (context, child) {
        return Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.grey[200]!),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _shimmerBox(double.infinity, 20),
              const SizedBox(height: 16),
              _shimmerBox(double.infinity, 14),
              const SizedBox(height: 8),
              _shimmerBox(double.infinity, 14),
              const SizedBox(height: 8),
              _shimmerBox(250, 14),
            ],
          ),
        );
      },
    );
  }

  Widget _buildDetail() {
    return AnimatedBuilder(
      animation: _animation,
      builder: (context, child) {
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header
            _shimmerBox(double.infinity, 24),
            const SizedBox(height: 8),
            _shimmerBox(200, 16),
            const SizedBox(height: 24),
            
            // Info cards
            Row(
              children: [
                Expanded(child: _buildInfoCard()),
                const SizedBox(width: 12),
                Expanded(child: _buildInfoCard()),
              ],
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(child: _buildInfoCard()),
                const SizedBox(width: 12),
                Expanded(child: _buildInfoCard()),
              ],
            ),
            const SizedBox(height: 24),
            
            // Content sections
            _shimmerBox(double.infinity, 18),
            const SizedBox(height: 12),
            _shimmerBox(double.infinity, 14),
            const SizedBox(height: 8),
            _shimmerBox(double.infinity, 14),
            const SizedBox(height: 8),
            _shimmerBox(300, 14),
            const SizedBox(height: 24),
            
            // Action buttons
            Row(
              children: [
                Expanded(child: _shimmerBox(double.infinity, 48, rounded: true)),
                const SizedBox(width: 12),
                Expanded(child: _shimmerBox(double.infinity, 48, rounded: true)),
              ],
            ),
          ],
        );
      },
    );
  }

  Widget _buildInfoCard() {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.grey[50],
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.grey[200]!),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _shimmerBox(60, 12),
          const SizedBox(height: 8),
          _shimmerBox(80, 20),
        ],
      ),
    );
  }

  Widget _shimmerBox(
    double width,
    double height, {
    bool circular = false,
    bool rounded = false,
  }) {
    return Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        borderRadius: circular
            ? BorderRadius.circular(height / 2)
            : rounded
                ? BorderRadius.circular(height / 4)
                : BorderRadius.circular(4),
        gradient: LinearGradient(
          begin: Alignment.centerLeft,
          end: Alignment.centerRight,
          colors: [
            Colors.grey[300]!,
            Colors.grey[200]!,
            Colors.grey[300]!,
          ],
          stops: [
            0.0,
            _animation.value.clamp(0.0, 1.0),
            1.0,
          ],
        ),
      ),
    );
  }
}

enum SkeletonType {
  list,
  card,
  detail,
}
