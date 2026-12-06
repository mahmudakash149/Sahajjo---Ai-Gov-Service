import 'package:flutter/material.dart';

/// Shared Sahajjo S-pathway emblem (custom painted).
class SahajjoLogo extends StatelessWidget {
  final double size;
  final Color strokeColor;
  final Color? backgroundColor;
  final double borderRadius;
  final bool drawOuterFrame;

  const SahajjoLogo({
    super.key,
    this.size = 38,
    this.strokeColor = const Color(0xFF006A4E),
    this.backgroundColor,
    this.borderRadius = 10,
    this.drawOuterFrame = true,
  });

  @override
  Widget build(BuildContext context) {
    final paint = CustomPaint(
      size: Size(size, size),
      painter: _SahajjoPathwayPainter(
        strokeColor: strokeColor,
        drawOuterFrame: drawOuterFrame,
      ),
    );

    if (backgroundColor != null) {
      return Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          color: backgroundColor,
          borderRadius: BorderRadius.circular(borderRadius),
        ),
        padding: EdgeInsets.all(size * 0.14),
        child: CustomPaint(
          painter: _SahajjoPathwayPainter(
            strokeColor: strokeColor,
            drawOuterFrame: false,
          ),
        ),
      );
    }

    return paint;
  }
}

class _SahajjoPathwayPainter extends CustomPainter {
  final Color strokeColor;
  final bool drawOuterFrame;

  const _SahajjoPathwayPainter({
    required this.strokeColor,
    required this.drawOuterFrame,
  });

  @override
  void paint(Canvas canvas, Size size) {
    const orange = Color(0xFFF59E0B);
    final w = size.width;
    final h = size.height;
    final strokeW = (w * 0.1).clamp(2.2, 4.0);

    if (drawOuterFrame) {
      final docPaint = Paint()
        ..color = strokeColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = strokeW
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round;

      final docRRect = RRect.fromRectAndRadius(
        Rect.fromLTWH(w * 0.08, h * 0.05, w * 0.84, h * 0.90),
        Radius.circular(w * 0.22),
      );
      canvas.drawRRect(docRRect, docPaint);
    }

    // Inner 'S' pathway curve
    final sPaint = Paint()
      ..color = strokeColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeW
      ..strokeCap = StrokeCap.round;

    final sPath = Path()
      ..moveTo(w * 0.72, h * 0.26)
      ..cubicTo(w * 0.58, h * 0.18, w * 0.28, h * 0.18, w * 0.24, h * 0.36)
      ..cubicTo(w * 0.20, h * 0.50, w * 0.78, h * 0.50, w * 0.74, h * 0.66)
      ..cubicTo(w * 0.70, h * 0.82, w * 0.42, h * 0.84, w * 0.24, h * 0.76);

    canvas.drawPath(sPath, sPaint);

    // Orange indicator dot at top-right of 'S'
    final dotPaint = Paint()..color = orange;
    canvas.drawCircle(Offset(w * 0.73, h * 0.24), (w * 0.09).clamp(2.4, 4.0), dotPaint);
  }

  @override
  bool shouldRepaint(covariant _SahajjoPathwayPainter oldDelegate) =>
      oldDelegate.strokeColor != strokeColor || oldDelegate.drawOuterFrame != drawOuterFrame;
}
