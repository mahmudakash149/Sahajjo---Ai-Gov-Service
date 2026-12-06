import 'package:flutter/material.dart';

/// Interactive Fee & Processing-Time Calculator for the 5 supported services.
class FeeCalculatorCard extends StatefulWidget {
  final int serviceId;
  final bool isBn;

  const FeeCalculatorCard({
    super.key,
    required this.serviceId,
    required this.isBn,
  });

  @override
  State<FeeCalculatorCard> createState() => _FeeCalculatorCardState();
}

class _FeeCalculatorCardState extends State<FeeCalculatorCard> {
  // Passport selectors
  int _pages = 48;
  int _years = 5;
  String _delivery = 'regular'; // regular | express | super

  // Generic variant index for services 1, 2, 4, 5
  int _variantIdx = 0;

  static const Map<String, Map<String, dynamic>> _passportMatrix = {
    '48_5_regular': {'fee': '4,025', 'daysEn': '15–21 working days', 'daysBn': '১৫–২১ কার্যদিবস'},
    '48_5_express': {'fee': '6,325', 'daysEn': '7–10 working days', 'daysBn': '৭–১০ কার্যদিবস'},
    '48_5_super': {'fee': '8,625', 'daysEn': '2–3 working days', 'daysBn': '২–৩ কার্যদিবস'},
    '48_10_regular': {'fee': '5,750', 'daysEn': '15–21 working days', 'daysBn': '১৫–২১ কার্যদিবস'},
    '48_10_express': {'fee': '8,050', 'daysEn': '7–10 working days', 'daysBn': '৭–১০ কার্যদিবস'},
    '48_10_super': {'fee': '10,350', 'daysEn': '2–3 working days', 'daysBn': '২–৩ কার্যদিবস'},
    '64_5_regular': {'fee': '6,325', 'daysEn': '15–21 working days', 'daysBn': '১৫–২১ কার্যদিবস'},
    '64_5_express': {'fee': '8,625', 'daysEn': '7–10 working days', 'daysBn': '৭–১০ কার্যদিবস'},
    '64_5_super': {'fee': '12,075', 'daysEn': '2–3 working days', 'daysBn': '২–৩ কার্যদিবস'},
    '64_10_regular': {'fee': '8,050', 'daysEn': '15–21 working days', 'daysBn': '১৫–২১ কার্যদিবস'},
    '64_10_express': {'fee': '10,350', 'daysEn': '7–10 working days', 'daysBn': '৭–১০ কার্যদিবস'},
    '64_10_super': {'fee': '13,800', 'daysEn': '2–3 working days', 'daysBn': '২–৩ কার্যদিবস'},
  };

  List<Map<String, String>> _variantsForService(int sid) {
    switch (sid) {
      case 1: // Birth Registration
        return [
          {'labelBn': 'নতুন (০–৪৫ দিন)', 'labelEn': 'New (0–45 days)', 'fee': '0', 'daysBn': '৫–৭ কার্যদিবস', 'daysEn': '5–7 working days'},
          {'labelBn': 'নতুন (৪৫ দিন–৫ বছর)', 'labelEn': 'New (45d–5 yrs)', 'fee': '25', 'daysBn': '৭–১০ কার্যদিবস', 'daysEn': '7–10 working days'},
          {'labelBn': 'নতুন (৫+ বছর)', 'labelEn': 'New (5+ yrs)', 'fee': '50', 'daysBn': '১০–১৫ কার্যদিবস', 'daysEn': '10–15 working days'},
          {'labelBn': 'নাম/তথ্য সংশোধন', 'labelEn': 'Name/Info Correction', 'fee': '50', 'daysBn': '৭–১৪ কার্যদিবস', 'daysEn': '7–14 working days'},
          {'labelBn': 'জন্ম তারিখ সংশোধন', 'labelEn': 'DOB Correction', 'fee': '100', 'daysBn': '১৫–২১ কার্যদিবস', 'daysEn': '15–21 working days'},
        ];
      case 2: // NID
        return [
          {'labelBn': 'নতুন ভোটার / NID', 'labelEn': 'New Voter / NID', 'fee': '0', 'daysBn': '১৫–৩০ দিন', 'daysEn': '15–30 days'},
          {'labelBn': 'তথ্য সংশোধন (সাধারণ)', 'labelEn': 'Info Correction (Regular)', 'fee': '230', 'daysBn': '৭–২১ কার্যদিবস', 'daysEn': '7–21 working days'},
          {'labelBn': 'একাধিক/জরুরি সংশোধন', 'labelEn': 'Multiple / Urgent', 'fee': '345', 'daysBn': '৭–১০ কার্যদিবস', 'daysEn': '7–10 working days'},
          {'labelBn': 'হারানো কার্ড (সাধারণ)', 'labelEn': 'Lost Card (Regular)', 'fee': '230', 'daysBn': '১৫–৩০ দিন', 'daysEn': '15–30 days'},
          {'labelBn': 'হারানো কার্ড (জরুরি)', 'labelEn': 'Lost Card (Urgent)', 'fee': '345', 'daysBn': '৭–১০ কার্যদিবস', 'daysEn': '7–10 working days'},
        ];
      case 4: // e-Mutation
        return [
          {'labelBn': 'সাধারণ ই-নামজারি', 'labelEn': 'Standard e-Mutation', 'fee': '1,170', 'daysBn': '২৮ কার্যদিবস (সর্বোচ্চ)', 'daysEn': 'Up to 28 working days'},
        ];
      case 5: // Trade License
        return [
          {'labelBn': 'ক্ষুদ্র/একক ব্যবসা (নতুন)', 'labelEn': 'Sole Proprietorship (New)', 'fee': '1,500–3,000 + 15% VAT', 'daysBn': '৩–৭ কার্যদিবস', 'daysEn': '3–7 working days'},
          {'labelBn': 'বার্ষিক নবায়ন', 'labelEn': 'Annual Renewal', 'fee': '1,000–3,000 + 15% VAT', 'daysBn': '১–৩ কার্যদিবস', 'daysEn': '1–3 working days'},
          {'labelBn': 'লিমিটেড কোম্পানি', 'labelEn': 'Limited Company', 'fee': '5,000–10,000 + 15% VAT', 'daysBn': '৫–১০ কার্যদিবস', 'daysEn': '5–10 working days'},
        ];
      default:
        return [];
    }
  }

  @override
  Widget build(BuildContext context) {
    final sid = widget.serviceId;
    final isBn = widget.isBn;
    if (sid < 1 || sid > 5) return const SizedBox.shrink();

    String feeDisplay;
    String timeDisplay;

    if (sid == 3) {
      final entry = _passportMatrix['${_pages}_${_years}_$_delivery']!;
      feeDisplay = '${entry['fee']} ${isBn ? 'টাকা (ভ্যাটসহ)' : 'BDT (incl. VAT)'}';
      timeDisplay = isBn ? entry['daysBn']! : entry['daysEn']!;
    } else {
      final variants = _variantsForService(sid);
      final safeIdx = _variantIdx < variants.length ? _variantIdx : 0;
      final v = variants[safeIdx];
      feeDisplay = v['fee'] == '0'
          ? (isBn ? '০ টাকা (সম্পূর্ণ বিনামূল্যে)' : 'BDT 0 (Free)')
          : '${v['fee']} ${isBn ? 'টাকা' : 'BDT'}';
      timeDisplay = isBn ? v['daysBn']! : v['daysEn']!;
    }

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.blue.shade50.withValues(alpha: 0.55),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.blue.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.calculate_outlined, color: Colors.blue.shade800, size: 19),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  isBn ? 'ফি ও সময় ক্যালকুলেটর' : 'Fee & Processing-Time Calculator',
                  style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.bold, color: Colors.blue.shade900),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          if (sid == 3) ...[
            Text(isBn ? 'পৃষ্ঠা সংখ্যা:' : 'Pages:', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
            const SizedBox(height: 4),
            Wrap(
              spacing: 8,
              children: [48, 64].map((p) {
                return ChoiceChip(
                  label: Text(isBn ? '$p পৃষ্ঠা' : '$p Pages', style: const TextStyle(fontSize: 12)),
                  selected: _pages == p,
                  onSelected: (_) => setState(() => _pages = p),
                );
              }).toList(),
            ),
            const SizedBox(height: 8),
            Text(isBn ? 'মেয়াদ:' : 'Validity:', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
            const SizedBox(height: 4),
            Wrap(
              spacing: 8,
              children: [5, 10].map((y) {
                return ChoiceChip(
                  label: Text(isBn ? '$y বছর' : '$y Years', style: const TextStyle(fontSize: 12)),
                  selected: _years == y,
                  onSelected: (_) => setState(() => _years = y),
                );
              }).toList(),
            ),
            const SizedBox(height: 8),
            Text(isBn ? 'ডেলিভারির ধরন:' : 'Delivery Speed:', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
            const SizedBox(height: 4),
            Wrap(
              spacing: 8,
              children: [
                {'k': 'regular', 'bn': 'সাধারণ', 'en': 'Regular'},
                {'k': 'express', 'bn': 'জরুরি', 'en': 'Express'},
                {'k': 'super', 'bn': 'অতি জরুরি', 'en': 'Super Express'},
              ].map((d) {
                return ChoiceChip(
                  label: Text(isBn ? d['bn']! : d['en']!, style: const TextStyle(fontSize: 12)),
                  selected: _delivery == d['k'],
                  onSelected: (_) => setState(() => _delivery = d['k']!),
                );
              }).toList(),
            ),
          ] else ...[
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: _variantsForService(sid).asMap().entries.map((entry) {
                return ChoiceChip(
                  label: Text(isBn ? entry.value['labelBn']! : entry.value['labelEn']!,
                      style: const TextStyle(fontSize: 12)),
                  selected: _variantIdx == entry.key,
                  onSelected: (_) => setState(() => _variantIdx = entry.key),
                );
              }).toList(),
            ),
          ],
          const SizedBox(height: 12),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: Colors.blue.shade200),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(isBn ? 'সরকারি ফি' : 'Official Fee',
                          style: TextStyle(fontSize: 11, color: Colors.grey.shade600)),
                      Text(feeDisplay,
                          style: const TextStyle(
                              fontSize: 14, fontWeight: FontWeight.bold, color: Color(0xFF006A4E))),
                    ],
                  ),
                ),
                Container(width: 1, height: 28, color: Colors.grey.shade300),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(isBn ? 'সম্ভাব্য সময়' : 'Est. Processing Time',
                          style: TextStyle(fontSize: 11, color: Colors.grey.shade600)),
                      Text(timeDisplay, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
