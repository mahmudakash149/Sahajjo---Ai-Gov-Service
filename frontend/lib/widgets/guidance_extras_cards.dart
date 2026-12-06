import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../l10n/strings.dart';

Future<void> launchExternalUrl(String url) async {
  final uri = Uri.tryParse(url);
  if (uri != null && await canLaunchUrl(uri)) {
    await launchUrl(uri, mode: LaunchMode.platformDefault, webOnlyWindowName: '_blank');
  }
}

/// FR28: Cross-Service Navigation card showing ordered prerequisite services and official links.
class PrerequisitesCard extends StatelessWidget {
  final List<Map<String, dynamic>> prerequisites;
  final S strings;
  final bool isBn;
  final void Function(int serviceId)? onOpenService;
  final void Function(int serviceId, String title)? onApplyService;

  const PrerequisitesCard({
    super.key,
    required this.prerequisites,
    required this.strings,
    required this.isBn,
    this.onOpenService,
    this.onApplyService,
  });

  @override
  Widget build(BuildContext context) {
    if (prerequisites.isEmpty) return const SizedBox.shrink();

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.indigo.shade50.withValues(alpha: 0.65),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.indigo.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.account_tree_outlined, color: Colors.indigo.shade800, size: 19),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  strings.prerequisitesTitle,
                  style: TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.bold,
                    color: Colors.indigo.shade900,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            strings.prerequisitesSubtitle,
            style: TextStyle(fontSize: 11.5, color: Colors.grey.shade700),
          ),
          const SizedBox(height: 10),
          ...prerequisites.map((p) {
            final stepOrder = p['stepOrder'] ?? 1;
            final prereqSvcId = p['prerequisiteServiceId'] as int? ?? 0;
            final title = (p['title'] ?? (isBn ? p['titleBn'] : p['titleEn']) ?? '').toString();
            final reason = (p['reason'] ?? (isBn ? p['reasonBn'] : p['reasonEn']) ?? '').toString();
            final reqDoc = (p['requiredDoc'] ?? (isBn ? p['requiredDocBn'] : p['requiredDocEn']) ?? '').toString();
            final link = (p['officialLink'] ?? '').toString();

            return Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: Colors.indigo.shade100),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      CircleAvatar(
                        radius: 10,
                        backgroundColor: Colors.indigo.shade700,
                        child: Text(
                          '$stepOrder',
                          style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.bold),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              margin: const EdgeInsets.only(bottom: 4),
                              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                              decoration: BoxDecoration(
                                color: Colors.indigo.shade100,
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: Text(
                                strings.prerequisiteBadge,
                                style: TextStyle(
                                  fontSize: 9.5,
                                  fontWeight: FontWeight.bold,
                                  letterSpacing: 0.4,
                                  color: Colors.indigo.shade900,
                                ),
                              ),
                            ),
                            Text(
                              title,
                              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold, color: Colors.indigo.shade900),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  if (reason.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(reason, style: TextStyle(fontSize: 12, color: Colors.grey.shade800, height: 1.3)),
                  ],
                  if (reqDoc.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        const Icon(Icons.description_outlined, size: 13, color: Color(0xFF006A4E)),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(
                            reqDoc,
                            style: const TextStyle(fontSize: 11.5, color: Color(0xFF006A4E), fontWeight: FontWeight.w600),
                          ),
                        ),
                      ],
                    ),
                  ],
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 8,
                    runSpacing: 4,
                    children: [
                      if (onApplyService != null && prereqSvcId > 0)
                        FilledButton.icon(
                          style: FilledButton.styleFrom(
                            backgroundColor: const Color(0xFF006A4E),
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                            minimumSize: Size.zero,
                            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                          ),
                          onPressed: () => onApplyService!(prereqSvcId, title),
                          icon: const Icon(Icons.play_arrow_rounded, size: 15),
                          label: Text(strings.applyPrereqBtn, style: const TextStyle(fontSize: 11.5)),
                        ),
                      if (onOpenService != null && prereqSvcId > 0)
                        OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            minimumSize: Size.zero,
                            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            side: BorderSide(color: Colors.indigo.shade300),
                          ),
                          onPressed: () => onOpenService!(prereqSvcId),
                          icon: const Icon(Icons.arrow_forward_rounded, size: 13),
                          label: Text(strings.openPrereqService, style: const TextStyle(fontSize: 11)),
                        ),
                      if (link.isNotEmpty)
                        TextButton.icon(
                          style: TextButton.styleFrom(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                            minimumSize: Size.zero,
                            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                          ),
                          onPressed: () => launchExternalUrl(link),
                          icon: const Icon(Icons.open_in_new_rounded, size: 13),
                          label: Text(link, style: const TextStyle(fontSize: 11, decoration: TextDecoration.underline)),
                        ),
                    ],
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }
}

/// FR29: Government Fees, Supported Payment Methods, Step-by-Step Payment & Troubleshooting Card.
class PaymentGuidanceCard extends StatelessWidget {
  final Map<String, dynamic>? paymentGuidance;
  final S strings;
  final bool isBn;

  const PaymentGuidanceCard({
    super.key,
    required this.paymentGuidance,
    required this.strings,
    required this.isBn,
  });

  @override
  Widget build(BuildContext context) {
    final g = paymentGuidance;
    if (g == null || g.isEmpty) return const SizedBox.shrink();

    final breakdown = ((g['feeBreakdown'] ?? (isBn ? g['feeBreakdownBn'] : g['feeBreakdownEn'])) as List? ?? [])
        .map((e) => e.toString())
        .toList();
    final methods = ((g['paymentMethods'] ?? (isBn ? g['paymentMethodsBn'] : g['paymentMethodsEn'])) as List? ?? [])
        .map((e) => e.toString())
        .toList();
    final steps = ((g['paymentSteps'] ?? (isBn ? g['paymentStepsBn'] : g['paymentStepsEn'])) as List? ?? [])
        .map((e) => e.toString())
        .toList();
    final statusLabel = (g['statusCheckLabel'] ?? (isBn ? g['statusCheckLabelBn'] : g['statusCheckLabelEn']) ?? '').toString();
    final statusUrl = (g['statusCheckUrl'] ?? '').toString();
    final troubleshoot = (g['troubleshooting'] ?? (isBn ? g['troubleshootingBn'] : g['troubleshootingEn']) ?? '').toString();

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.teal.shade50.withValues(alpha: 0.55),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.teal.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.payments_outlined, color: Colors.teal.shade800, size: 19),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  strings.paymentGuideTitle,
                  style: TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.bold,
                    color: Colors.teal.shade900,
                  ),
                ),
              ),
            ],
          ),
          const Divider(height: 16),

          if (breakdown.isNotEmpty) ...[
            Text(strings.feeBreakdownLabel, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            ...breakdown.map(
              (line) => Padding(
                padding: const EdgeInsets.only(bottom: 3),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('• ', style: TextStyle(color: Colors.teal.shade800, fontWeight: FontWeight.bold)),
                    Expanded(child: Text(line, style: const TextStyle(fontSize: 12, height: 1.3))),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),
          ],

          if (methods.isNotEmpty) ...[
            Text(strings.supportedPaymentMethods, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold)),
            const SizedBox(height: 6),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: methods
                  .map(
                    (m) => Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: Colors.teal.shade300),
                      ),
                      child: Text(m, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.teal.shade900)),
                    ),
                  )
                  .toList(),
            ),
            const SizedBox(height: 10),
          ],

          if (steps.isNotEmpty) ...[
            Text(strings.paymentStepsLabel, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold)),
            const SizedBox(height: 6),
            ...steps.asMap().entries.map((entry) {
              return Padding(
                padding: const EdgeInsets.only(bottom: 5),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${entry.key + 1}. ',
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.teal.shade800),
                    ),
                    Expanded(child: Text(entry.value, style: const TextStyle(fontSize: 12, height: 1.3))),
                  ],
                ),
              );
            }),
          ],

          if (troubleshoot.isNotEmpty) ...[
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: Colors.amber.shade50,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: Colors.amber.shade300),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    strings.paymentTroubleshootLabel,
                    style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.bold, color: Colors.amber.shade900),
                  ),
                  const SizedBox(height: 3),
                  Text(troubleshoot, style: TextStyle(fontSize: 11.5, color: Colors.grey.shade800, height: 1.3)),
                ],
              ),
            ),
          ],

          if (statusUrl.isNotEmpty) ...[
            const SizedBox(height: 8),
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.teal.shade900,
                side: BorderSide(color: Colors.teal.shade400),
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              ),
              onPressed: () => launchExternalUrl(statusUrl),
              icon: const Icon(Icons.verified_outlined, size: 15),
              label: Text(
                statusLabel.isNotEmpty ? statusLabel : strings.checkPaymentStatusBtn,
                style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
