import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

/// District / Upazila Office Finder & Helpline Quick-Dial Directory.
class OfficeDirectorySheet extends StatefulWidget {
  final bool isBn;

  const OfficeDirectorySheet({super.key, required this.isBn});

  @override
  State<OfficeDirectorySheet> createState() => _OfficeDirectorySheetState();
}

class _OfficeDirectorySheetState extends State<OfficeDirectorySheet> {
  final TextEditingController _searchCtrl = TextEditingController();
  String _selectedDivision = 'All';

  static const List<Map<String, String>> _helplines = [
    {'code': '105', 'bn': 'এনআইডি হেল্পলাইন', 'en': 'NID Helpline'},
    {'code': '16445', 'bn': 'পাসপোর্ট কল সেন্টার', 'en': 'Passport Call Center'},
    {'code': '16122', 'bn': 'ভূমি ও ই-নামজারি', 'en': 'Land & e-Mutation'},
    {'code': '16163', 'bn': 'জন্ম নিবন্ধন (BDRIS)', 'en': 'Birth Reg (BDRIS)'},
    {'code': '16106', 'bn': 'ঢাকা উত্তর সিটি (DNCC)', 'en': 'DNCC Trade License'},
  ];

  static const List<String> _divisions = [
    'All',
    'Dhaka',
    'Chattogram',
    'Rajshahi',
    'Sylhet',
    'Khulna',
    'Barishal',
    'Rangpur',
    'Mymensingh',
  ];

  static const List<Map<String, String>> _offices = [
    {
      'division': 'Dhaka',
      'serviceBn': 'এনআইডি সেবা',
      'serviceEn': 'NID Services',
      'nameBn': 'নির্বাচন ভবন (প্রধান কার্যালয়), আগারগাঁও',
      'nameEn': 'Nirbachan Bhaban (EC HQ), Agargaon',
      'addressBn': 'প্লট ই-১৪/জেড, আগারগাঁও, ঢাকা-১২০৭',
      'addressEn': 'Plot E-14/Z, Agargaon, Sher-e-Bangla Nagar, Dhaka',
      'phone': '105',
    },
    {
      'division': 'Dhaka',
      'serviceBn': 'পাসপোর্ট সেবা',
      'serviceEn': 'Passport Services',
      'nameBn': 'বিভাগীয় পাসপোর্ট ও ভিসা অফিস, আগারগাঁও',
      'nameEn': 'Divisional Passport & Visa Office, Agargaon',
      'addressBn': 'আগারগাঁও, শেরেবাংলা নগর, ঢাকা-১২০৭',
      'addressEn': 'Agargaon, Sher-e-Bangla Nagar, Dhaka-1207',
      'phone': '16445',
    },
    {
      'division': 'Dhaka',
      'serviceBn': 'ট্রেড লাইসেন্স',
      'serviceEn': 'Trade License',
      'nameBn': 'ঢাকা উত্তর সিটি কর্পোরেশন (নগর ভবন)',
      'nameEn': 'Dhaka North City Corporation (Nagar Bhaban)',
      'addressBn': 'প্লট ২৩-২৬, রোড ৪৬, গুলশান-২, ঢাকা',
      'addressEn': 'Plot 23-26, Road 46, Gulshan-2, Dhaka',
      'phone': '16106',
    },
    {
      'division': 'Dhaka',
      'serviceBn': 'ই-নামজারি',
      'serviceEn': 'e-Mutation',
      'nameBn': 'উপজেলা ভূমি অফিস (এসিল্যান্ড), সাভার / তেজগাঁও',
      'nameEn': 'Upazila Land Office (AC Land), Dhaka Metro / Savar',
      'addressBn': 'সংশ্লিষ্ট উপজেলা/সার্কেল ভূমি অফিস, ঢাকা',
      'addressEn': 'Respective Upazila/Circle Land Office, Dhaka',
      'phone': '16122',
    },
    {
      'division': 'Chattogram',
      'serviceBn': 'পাসপোর্ট সেবা',
      'serviceEn': 'Passport Services',
      'nameBn': 'আঞ্চলিক পাসপোর্ট অফিস, পাঁচলাইশ / চান্দগাঁও',
      'nameEn': 'Regional Passport Office, Panchlaish / Chandgaon',
      'addressBn': 'পাঁচলাইশ, চট্টগ্রাম',
      'addressEn': 'Panchlaish, Chattogram',
      'phone': '16445',
    },
    {
      'division': 'Chattogram',
      'serviceBn': 'ট্রেড লাইসেন্স',
      'serviceEn': 'Trade License',
      'nameBn': 'চট্টগ্রাম সিটি কর্পোরেশন (নগর ভবন)',
      'nameEn': 'Chattogram City Corporation (Nagar Bhaban)',
      'addressBn': 'আন্দরকিল্লা, চট্টগ্রাম',
      'addressEn': 'Anderkilla, Chattogram',
      'phone': '16104',
    },
    {
      'division': 'Rajshahi',
      'serviceBn': 'পাসপোর্ট ও এনআইডি',
      'serviceEn': 'Passport & NID',
      'nameBn': 'আঞ্চলিক পাসপোর্ট ও জেলা নির্বাচন অফিস, রাজশাহী',
      'nameEn': 'Regional Passport & District Election Office, Rajshahi',
      'addressBn': 'সপুরা / রাজপাড়া, রাজশাহী',
      'addressEn': 'Sopura / Rajpara, Rajshahi',
      'phone': '16445',
    },
    {
      'division': 'Sylhet',
      'serviceBn': 'পাসপোর্ট ও জন্ম নিবন্ধন',
      'serviceEn': 'Passport & Birth Reg',
      'nameBn': 'বিভাগীয় পাসপোর্ট অফিস ও সিটি কর্পোরেশন, সিলেট',
      'nameEn': 'Divisional Passport Office & City Corp, Sylhet',
      'addressBn': 'আলমপুর / বন্দরবাজার, সিলেট',
      'addressEn': 'Alampur / Bondorbazar, Sylhet',
      'phone': '16445',
    },
    {
      'division': 'Khulna',
      'serviceBn': 'পাসপোর্ট ও ভূমি সেবা',
      'serviceEn': 'Passport & Land Services',
      'nameBn': 'আঞ্চলিক পাসপোর্ট অফিস ও ভূমি অফিস, খুলনা',
      'nameEn': 'Regional Passport & AC Land Office, Khulna',
      'addressBn': 'বয়রা / সোনাডাঙ্গা, খুলনা',
      'addressEn': 'Boyra / Sonadanga, Khulna',
      'phone': '16122',
    },
    {
      'division': 'Barishal',
      'serviceBn': 'জন্ম নিবন্ধন ও এনআইডি',
      'serviceEn': 'Birth Reg & NID',
      'nameBn': 'জেলা নির্বাচন অফিস ও সিটি কর্পোরেশন, বরিশাল',
      'nameEn': 'District Election Office & City Corp, Barishal',
      'addressBn': 'সদর রোড, বরিশাল',
      'addressEn': 'Sadar Road, Barishal',
      'phone': '105',
    },
    {
      'division': 'Rangpur',
      'serviceBn': 'এনআইডি ও ই-নামজারি',
      'serviceEn': 'NID & e-Mutation',
      'nameBn': 'আঞ্চলিক নির্বাচন ও উপজেলা ভূমি অফিস, রংপুর',
      'nameEn': 'Regional Election & AC Land Office, Rangpur',
      'addressBn': 'কাচারি বাজার, রংপুর',
      'addressEn': 'Kachari Bazar, Rangpur',
      'phone': '105',
    },
    {
      'division': 'Mymensingh',
      'serviceBn': 'পাসপোর্ট ও এনআইডি',
      'serviceEn': 'Passport & NID',
      'nameBn': 'আঞ্চলিক পাসপোর্ট ও জেলা নির্বাচন অফিস, ময়মনসিংহ',
      'nameEn': 'Regional Passport & District Election Office, Mymensingh',
      'addressBn': 'টাউন হল মোড় / চরপাড়া, ময়মনসিংহ',
      'addressEn': 'Town Hall / Charpara, Mymensingh',
      'phone': '16445',
    },
  ];

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _callNumber(String numStr) async {
    final uri = Uri(scheme: 'tel', path: numStr);
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isBn = widget.isBn;
    final q = _searchCtrl.text.trim().toLowerCase();

    final filtered = _offices.where((o) {
      if (_selectedDivision != 'All' && o['division'] != _selectedDivision) return false;
      if (q.isEmpty) return true;
      final hay = '${o['division']} ${o['serviceBn']} ${o['serviceEn']} ${o['nameBn']} ${o['nameEn']} ${o['addressBn']} ${o['addressEn']}'.toLowerCase();
      return hay.contains(q);
    }).toList();

    return Scaffold(
      appBar: AppBar(
        title: Text(isBn ? 'অফিস ও হেল্পলাইন ডিরেক্টরি' : 'Office & Helpline Directory'),
        backgroundColor: const Color(0xFF006A4E),
        foregroundColor: Colors.white,
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            isBn ? 'সরকারি জরুরি হেল্পলাইন (এক ট্যাপে কল করুন)' : 'Official Helplines (Tap to Call)',
            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: _helplines.map((h) {
              return ActionChip(
                avatar: const Icon(Icons.call, size: 16, color: Color(0xFF006A4E)),
                label: Text('${h['code']} • ${isBn ? h['bn'] : h['en']}',
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                backgroundColor: const Color(0xFFF0FDF4),
                onPressed: () => _callNumber(h['code']!),
              );
            }).toList(),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _searchCtrl,
            onChanged: (_) => setState(() {}),
            decoration: InputDecoration(
              hintText: isBn ? 'জেলা, উপজেলা বা অফিস খুঁজুন...' : 'Search district, upazila, or office...',
              prefixIcon: const Icon(Icons.search),
              isDense: true,
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
            ),
          ),
          const SizedBox(height: 10),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: _divisions.map((div) {
                return Padding(
                  padding: const EdgeInsets.only(right: 6),
                  child: ChoiceChip(
                    label: Text(div, style: const TextStyle(fontSize: 12)),
                    selected: _selectedDivision == div,
                    onSelected: (_) => setState(() => _selectedDivision = div),
                  ),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 12),
          ...filtered.map((o) {
            return Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: ListTile(
                leading: const CircleAvatar(
                  backgroundColor: Color(0xFFE6F4EF),
                  child: Icon(Icons.location_city_outlined, color: Color(0xFF006A4E)),
                ),
                title: Text(isBn ? o['nameBn']! : o['nameEn']!,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5)),
                subtitle: Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Text(
                    '${isBn ? o['serviceBn'] : o['serviceEn']} • ${o['division']}\n${isBn ? o['addressBn'] : o['addressEn']}',
                    style: TextStyle(fontSize: 12, color: Colors.grey.shade700),
                  ),
                ),
                isThreeLine: true,
                trailing: IconButton(
                  icon: const Icon(Icons.call, color: Color(0xFF006A4E)),
                  tooltip: o['phone'],
                  onPressed: () => _callNumber(o['phone']!),
                ),
              ),
            );
          }),
        ],
      ),
    );
  }
}
