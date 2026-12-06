import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';

/// User Profile screen allowing citizens/admins to view and edit all registration details
/// (full name, phone, email, language, optional password) and view previously used services.
class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  bool _loadingHistory = true;
  List<Map<String, dynamic>> _requests = [];

  @override
  void initState() {
    super.initState();
    _loadHistory();
  }

  Future<void> _loadHistory() async {
    final auth = context.read<AuthProvider>();
    setState(() => _loadingHistory = true);
    try {
      final list = await auth.fetchMyRequests();
      if (!mounted) return;
      setState(() {
        _requests = list;
        _loadingHistory = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _loadingHistory = false);
    }
  }

  Future<void> _openEditDialog() async {
    final auth = context.read<AuthProvider>();
    final s = auth.s;
    final user = auth.user ?? {};

    final nameCtrl = TextEditingController(text: user['fullName']?.toString() ?? '');
    final phoneCtrl = TextEditingController(text: user['phone']?.toString() ?? '');
    final emailCtrl = TextEditingController(text: user['email']?.toString() ?? '');
    final currPwCtrl = TextEditingController();
    final newPwCtrl = TextEditingController();
    final confirmPwCtrl = TextEditingController();
    String selectedLang = user['preferredLanguage']?.toString() == 'en' ? 'en' : 'bn';
    String? formErr;
    bool saving = false;

    final updated = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => AlertDialog(
          title: Text(s.editProfile),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextField(
                    controller: nameCtrl,
                    decoration: InputDecoration(labelText: s.fullName),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: phoneCtrl,
                    keyboardType: TextInputType.phone,
                    decoration: InputDecoration(labelText: s.phone, hintText: '01XXXXXXXXX'),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: emailCtrl,
                    keyboardType: TextInputType.emailAddress,
                    decoration: InputDecoration(labelText: s.emailOptional),
                  ),
                  const SizedBox(height: 8),
                  DropdownButtonFormField<String>(
                    initialValue: selectedLang,
                    decoration: InputDecoration(labelText: s.language),
                    items: const [
                      DropdownMenuItem(value: 'bn', child: Text('বাংলা (Bangla)')),
                      DropdownMenuItem(value: 'en', child: Text('English')),
                    ],
                    onChanged: (v) => setModalState(() => selectedLang = v ?? 'bn'),
                  ),
                  const Divider(height: 22),
                  TextField(
                    controller: currPwCtrl,
                    obscureText: true,
                    decoration: InputDecoration(labelText: s.currentPasswordLabel),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: newPwCtrl,
                    obscureText: true,
                    decoration: InputDecoration(labelText: s.newPassword),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: confirmPwCtrl,
                    obscureText: true,
                    decoration: InputDecoration(labelText: s.confirmNewPassword),
                  ),
                  if (formErr != null) ...[
                    const SizedBox(height: 10),
                    Text(formErr!, style: const TextStyle(color: Colors.red, fontSize: 12.5)),
                  ],
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: saving ? null : () => Navigator.pop(ctx, false),
              child: Text(s.cancel),
            ),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: const Color(0xFF006A4E)),
              onPressed: saving
                  ? null
                  : () async {
                      setModalState(() {
                        saving = true;
                        formErr = null;
                      });
                      try {
                        await auth.updateProfile(
                          fullName: nameCtrl.text,
                          phone: phoneCtrl.text,
                          email: emailCtrl.text,
                          preferredLanguage: selectedLang,
                          currentPassword: currPwCtrl.text,
                          newPassword: newPwCtrl.text,
                          confirmNewPassword: confirmPwCtrl.text,
                        );
                        if (ctx.mounted) Navigator.pop(ctx, true);
                      } on ApiException catch (e) {
                        final fieldMsg = e.fieldErrors.values.isNotEmpty ? e.fieldErrors.values.first : e.message;
                        setModalState(() {
                          saving = false;
                          formErr = fieldMsg == 'network' ? s.networkError : fieldMsg;
                        });
                      }
                    },
              child: Text(s.saveChanges),
            ),
          ],
        ),
      ),
    );

    if (updated == true && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(s.profileUpdated), backgroundColor: const Color(0xFF006A4E)),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final s = auth.s;
    final isBn = auth.lang == 'bn';
    final user = auth.user ?? {};
    final fullName = user['fullName']?.toString() ?? '';
    final phone = user['phone']?.toString() ?? '';
    final email = user['email']?.toString() ?? '';
    final role = user['role']?.toString() ?? 'citizen';

    return Scaffold(
      appBar: AppBar(
        title: Text(s.myProfile),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loadHistory,
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // User Profile Card
          Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      CircleAvatar(
                        radius: 26,
                        backgroundColor: const Color(0xFF006A4E).withValues(alpha: 0.14),
                        child: Text(
                          fullName.isNotEmpty ? fullName[0].toUpperCase() : 'U',
                          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Color(0xFF006A4E)),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(fullName, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
                            const SizedBox(height: 2),
                            Chip(
                              label: Text(role.toUpperCase(), style: const TextStyle(fontSize: 10.5)),
                              visualDensity: VisualDensity.compact,
                              padding: EdgeInsets.zero,
                              backgroundColor: role == 'admin' ? Colors.amber.shade100 : Colors.green.shade50,
                            ),
                          ],
                        ),
                      ),
                      FilledButton.icon(
                        style: FilledButton.styleFrom(backgroundColor: const Color(0xFF006A4E)),
                        onPressed: _openEditDialog,
                        icon: const Icon(Icons.edit_outlined, size: 16),
                        label: Text(isBn ? 'এডিট' : 'Edit'),
                      ),
                    ],
                  ),
                  const Divider(height: 22),
                  _infoRow(Icons.phone_outlined, s.phone, phone),
                  const SizedBox(height: 6),
                  _infoRow(Icons.email_outlined, s.emailOptional, email.isNotEmpty ? email : '—'),
                  const SizedBox(height: 6),
                  _infoRow(
                    Icons.language_outlined,
                    s.language,
                    (user['preferredLanguage'] == 'en') ? 'English' : 'বাংলা (Bangla)',
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 20),

          // Previously Used Services Section
          Text(
            '${s.serviceHistory} (${_requests.length})',
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),

          if (_loadingHistory)
            const Center(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: CircularProgressIndicator(),
              ),
            )
          else if (_requests.isEmpty)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Center(
                  child: Text(s.noServiceHistory, style: TextStyle(color: Colors.grey.shade600)),
                ),
              ),
            )
          else
            ..._requests.map((req) {
              final ai = req['aiDiagnosis'] as Map?;
              final svcName = ai != null
                  ? (isBn ? (ai['serviceNameBn'] ?? ai['serviceName']) : (ai['serviceName'] ?? ai['serviceNameBn']))
                  : null;
              final reqText = req['requestText']?.toString() ?? '';
              final status = req['status']?.toString() ?? 'submitted';
              final createdAt = (req['createdAt']?.toString() ?? '');
              final dateStr = createdAt.length >= 10 ? createdAt.substring(0, 10) : createdAt;

              return Card(
                margin: const EdgeInsets.only(bottom: 8),
                child: ListTile(
                  leading: const Icon(Icons.assignment_turned_in_outlined, color: Color(0xFF006A4E)),
                  title: Text(
                    svcName?.toString() ?? '#REQ-${req['id']}',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5),
                  ),
                  subtitle: Text('$reqText\n$dateStr', maxLines: 3, overflow: TextOverflow.ellipsis),
                  isThreeLine: true,
                  trailing: Chip(
                    label: Text(status, style: const TextStyle(fontSize: 10.5)),
                    visualDensity: VisualDensity.compact,
                    padding: EdgeInsets.zero,
                  ),
                ),
              );
            }),

          // FR30: Data Privacy & Document Controls (Citizen only — Admins do not upload documents)
          if (!auth.isAdmin) ...[
            const SizedBox(height: 18),
            Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
              side: BorderSide(color: Colors.red.shade200),
            ),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(Icons.privacy_tip_outlined, color: Colors.red.shade700, size: 19),
                      const SizedBox(width: 8),
                      Text(s.privacyControlsTitle,
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.red.shade900)),
                    ],
                  ),
                  const SizedBox(height: 10),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: Colors.red.shade700,
                        side: BorderSide(color: Colors.red.shade300),
                      ),
                      onPressed: () async {
                        final messenger = ScaffoldMessenger.of(context);
                        final ok = await showDialog<bool>(
                          context: context,
                          builder: (ctx) => AlertDialog(
                            title: Text(s.deleteAllDocsBtn),
                            content: Text(s.deleteAllDocsConfirm),
                            actions: [
                              TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(s.cancel)),
                              TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text(s.delete)),
                            ],
                          ),
                        );
                        if (ok != true) return;
                        try {
                          await auth.deleteAllMyDocuments();
                          messenger.showSnackBar(SnackBar(content: Text(s.allDocsDeletedMsg)));
                        } on ApiException catch (e) {
                          messenger.showSnackBar(SnackBar(content: Text(e.message)));
                        }
                      },
                      icon: const Icon(Icons.delete_sweep_outlined, size: 18),
                      label: Text(s.deleteAllDocsBtn),
                    ),
                  ),
                ],
              ),
            ),
          ),
          ],
        ],
      ),
    );
  }

  Widget _infoRow(IconData icon, String label, String value) {
    return Row(
      children: [
        Icon(icon, size: 17, color: Colors.grey.shade700),
        const SizedBox(width: 8),
        Text('$label: ', style: TextStyle(fontSize: 13, color: Colors.grey.shade700, fontWeight: FontWeight.w600)),
        Expanded(child: Text(value, style: const TextStyle(fontSize: 13))),
      ],
    );
  }
}
