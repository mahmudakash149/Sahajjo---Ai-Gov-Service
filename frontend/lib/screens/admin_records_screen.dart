import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';

/// FR27: Service Record Administration Screen (Admin role only).
/// Lets system administrators add, edit, and archive verified service records
/// and review flagged "Wrong answer?" feedback without accessing private citizen uploads.
class AdminRecordsScreen extends StatefulWidget {
  const AdminRecordsScreen({super.key});

  @override
  State<AdminRecordsScreen> createState() => _AdminRecordsScreenState();
}

class _AdminRecordsScreenState extends State<AdminRecordsScreen> {
  static const Map<int, String> _serviceNamesEn = {
    1: 'Birth Registration',
    2: 'NID Correction',
    3: 'Passport Services',
    4: 'e-Mutation',
    5: 'Trade License',
    6: 'Death Registration',
    7: 'Driving License',
    8: 'TIN Registration',
  };

  int _subTab = 0; // 0 = Service Records, 1 = Flagged Answers, 2 = Users & Usage
  String _statusFilter = 'all';
  int? _serviceFilter;
  final _searchCtrl = TextEditingController();

  bool _loading = true;
  String? _error;
  List<Map<String, dynamic>> _records = [];
  List<Map<String, dynamic>> _feedback = [];
  Map<String, dynamic> _userSummary = {};
  List<Map<String, dynamic>> _usersOverview = [];
  List<Map<String, dynamic>> _checklistDocs = [];
  List<Map<String, dynamic>> _checklistFees = [];
  List<Map<String, dynamic>> _checklistOffices = [];
  List<Map<String, dynamic>> _unverifiedQuestions = [];

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    final auth = context.read<AuthProvider>();
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final recs = await auth.fetchAdminRecords(
        serviceId: _serviceFilter,
        status: _statusFilter,
        query: _searchCtrl.text.trim(),
      );
      final fb = await auth.fetchAdminFeedback();
      final usersData = await auth.fetchAdminUsers();
      final checklistsData = await auth.fetchAdminChecklists(serviceId: _serviceFilter);
      final unverifiedData = await auth.fetchAdminUnverifiedQuestions();
      if (!mounted) return;
      setState(() {
        _records = recs;
        _feedback = fb;
        _userSummary = Map<String, dynamic>.from(usersData['summary'] as Map? ?? {});
        _usersOverview = (usersData['users'] as List? ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
        _checklistDocs = (checklistsData['documents'] as List? ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
        _checklistFees = (checklistsData['fees'] as List? ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
        _checklistOffices = (checklistsData['offices'] as List? ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
        _unverifiedQuestions = unverifiedData;
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message == 'network' ? auth.s.networkError : e.message;
        _loading = false;
      });
    }
  }

  Future<void> _openRecordEditor([Map<String, dynamic>? existing]) async {
    final auth = context.read<AuthProvider>();
    final s = auth.s;
    final isEdit = existing != null && existing['id'] != null;

    int selectedService = existing?['serviceId'] as int? ?? 1;
    String caseType = existing?['caseType']?.toString() ?? 'all';
    final keywordsCtrl = TextEditingController(text: existing?['keywords']?.toString() ?? '');
    final contentBnCtrl = TextEditingController(text: existing?['contentBn']?.toString() ?? '');
    final contentEnCtrl = TextEditingController(text: existing?['contentEn']?.toString() ?? '');
    final sourceCtrl = TextEditingController(text: existing?['sourceName']?.toString() ?? '');
    final linkCtrl = TextEditingController(text: existing?['officialLink']?.toString() ?? 'https://');
    final dateCtrl = TextEditingController(
      text: existing?['verificationDate']?.toString() ?? DateTime.now().toIso8601String().substring(0, 10),
    );
    String? formErr;

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => AlertDialog(
          title: Text(isEdit ? '${s.editRecordTitle} #${existing['id']}' : s.addRecordBtn),
          content: SizedBox(
            width: 480,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  DropdownButtonFormField<int>(
                    initialValue: selectedService,
                    decoration: const InputDecoration(labelText: 'Service'),
                    items: _serviceNamesEn.entries
                        .map((e) => DropdownMenuItem(value: e.key, child: Text('${e.key}. ${e.value}')))
                        .toList(),
                    onChanged: (v) => setModalState(() => selectedService = v ?? 1),
                  ),
                  const SizedBox(height: 8),
                  DropdownButtonFormField<String>(
                    initialValue: caseType,
                    decoration: const InputDecoration(labelText: 'Case Type'),
                    items: const ['all', 'new', 'correction', 'renewal']
                        .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                        .toList(),
                    onChanged: (v) => setModalState(() => caseType = v ?? 'all'),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: keywordsCtrl,
                    decoration: const InputDecoration(labelText: 'Keywords (Bn/En)'),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: contentBnCtrl,
                    maxLines: 3,
                    decoration: const InputDecoration(labelText: 'Verified Content (Bangla) *'),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: contentEnCtrl,
                    maxLines: 3,
                    decoration: const InputDecoration(labelText: 'Verified Content (English) *'),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: sourceCtrl,
                    decoration: const InputDecoration(labelText: 'Source Authority Name *'),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: linkCtrl,
                    decoration: const InputDecoration(labelText: 'Official Link (https://...) *'),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: dateCtrl,
                    decoration: const InputDecoration(labelText: 'Verification Date (YYYY-MM-DD) *'),
                  ),
                  if (formErr != null) ...[
                    const SizedBox(height: 8),
                    Text(formErr!, style: const TextStyle(color: Colors.red, fontSize: 12)),
                  ],
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(s.cancel)),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: const Color(0xFF006A4E)),
              onPressed: () async {
                final payload = {
                  'serviceId': selectedService,
                  'caseType': caseType,
                  'recordType': existing?['recordType'] ?? 'rule',
                  'keywords': keywordsCtrl.text.trim(),
                  'contentBn': contentBnCtrl.text.trim(),
                  'contentEn': contentEnCtrl.text.trim(),
                  'sourceName': sourceCtrl.text.trim(),
                  'officialLink': linkCtrl.text.trim(),
                  'verificationDate': dateCtrl.text.trim(),
                };
                try {
                  if (isEdit) {
                    await auth.updateAdminRecord(existing['id'], payload);
                  } else {
                    await auth.createAdminRecord(payload);
                  }
                  if (ctx.mounted) Navigator.pop(ctx, true);
                } on ApiException catch (e) {
                  setModalState(() => formErr = e.message);
                }
              },
              child: const Text('Save'),
            ),
          ],
        ),
      ),
    );

    if (saved == true) _loadData();
  }

  Future<void> _toggleArchive(Map<String, dynamic> rec) async {
    final auth = context.read<AuthProvider>();
    final nextStatus = rec['status'] == 'archived' ? 'active' : 'archived';
    try {
      await auth.setAdminRecordStatus(rec['id'], nextStatus);
      _loadData();
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  Future<void> _markReviewed(dynamic id) async {
    final auth = context.read<AuthProvider>();
    try {
      await auth.reviewAdminFeedback(id);
      _loadData();
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final s = auth.s;
    final isBn = auth.lang == 'bn';

    return Scaffold(
      floatingActionButton: _subTab == 0
          ? FloatingActionButton.extended(
              backgroundColor: const Color(0xFF006A4E),
              foregroundColor: Colors.white,
              onPressed: () => _openRecordEditor(),
              icon: const Icon(Icons.add),
              label: Text(s.addRecordBtn),
            )
          : null,
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: Row(
              children: [
                const Icon(Icons.admin_panel_settings, color: Color(0xFF006A4E)),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    s.adminPanelTitle,
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                ),
                IconButton(icon: const Icon(Icons.refresh), onPressed: _loadData),
              ],
            ),
          ),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: SegmentedButton<int>(
              segments: [
                ButtonSegment(value: 0, label: Text('${s.adminRecordsTab} (${_records.length})')),
                ButtonSegment(value: 1, label: Text('${s.adminFeedbackTab} (${_feedback.length})')),
                ButtonSegment(value: 2, label: Text('${s.adminUsersTab} (${_usersOverview.length})')),
                ButtonSegment(value: 3, label: Text(isBn ? 'চেকলিস্ট ও ফি' : 'Checklists & Fees')),
                ButtonSegment(value: 4, label: Text(isBn ? 'অযাচাইকৃত প্রশ্ন (${_unverifiedQuestions.length})' : 'Not Verified (${_unverifiedQuestions.length})')),
              ],
              selected: {_subTab},
              onSelectionChanged: (sel) => setState(() => _subTab = sel.first),
            ),
          ),
          if (_subTab == 0)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 6),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _searchCtrl,
                      decoration: InputDecoration(
                        hintText: s.searchHint,
                        prefixIcon: const Icon(Icons.search, size: 18),
                        isDense: true,
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      onSubmitted: (_) => _loadData(),
                    ),
                  ),
                  const SizedBox(width: 8),
                  DropdownButton<String>(
                    value: _statusFilter,
                    items: [
                      DropdownMenuItem(value: 'all', child: Text(isBn ? 'সব' : 'All')),
                      DropdownMenuItem(value: 'active', child: Text(s.activeBadge)),
                      DropdownMenuItem(value: 'archived', child: Text(s.archivedBadge)),
                    ],
                    onChanged: (v) {
                      setState(() => _statusFilter = v ?? 'all');
                      _loadData();
                    },
                  ),
                ],
              ),
            ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(child: Text(_error!))
                    : _subTab == 0
                        ? _buildRecordsList(s, isBn)
                        : _subTab == 1
                            ? _buildFeedbackList(s)
                            : _subTab == 2
                                ? _buildUsersOverview(s, isBn)
                                : _subTab == 3
                                    ? _buildChecklistsEditor(isBn)
                                    : _buildUnverifiedInsights(isBn),
          ),
        ],
      ),
    );
  }

  Widget _buildRecordsList(dynamic s, bool isBn) {
    if (_records.isEmpty) return Center(child: Text(s.noServices));
    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(16, 6, 16, 80),
      itemCount: _records.length,
      itemBuilder: (_, i) {
        final r = _records[i];
        final isArchived = r['status'] == 'archived';
        final svcName = _serviceNamesEn[r['serviceId']] ?? 'Service ${r['serviceId']}';
        return Card(
          margin: const EdgeInsets.only(bottom: 8),
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text('#${r['id']} • $svcName', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5)),
                    const Spacer(),
                    Chip(
                      label: Text(
                        isArchived ? s.archivedBadge : s.activeBadge,
                        style: const TextStyle(fontSize: 10.5),
                      ),
                      backgroundColor: isArchived ? Colors.grey.shade200 : Colors.green.shade50,
                      padding: EdgeInsets.zero,
                      visualDensity: VisualDensity.compact,
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  isBn ? (r['contentBn'] ?? '').toString() : (r['contentEn'] ?? '').toString(),
                  style: const TextStyle(fontSize: 13),
                ),
                const SizedBox(height: 6),
                Text(
                  '${r['sourceName']} • ${r['verificationDate']}\n${r['officialLink']}',
                  style: TextStyle(fontSize: 11, color: Colors.grey.shade700),
                ),
                const SizedBox(height: 6),
                Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    TextButton.icon(
                      onPressed: () => _openRecordEditor(r),
                      icon: const Icon(Icons.edit_outlined, size: 16),
                      label: Text(isBn ? 'সম্পাদনা' : 'Edit'),
                    ),
                    TextButton.icon(
                      onPressed: () => _toggleArchive(r),
                      icon: Icon(isArchived ? Icons.unarchive_outlined : Icons.archive_outlined, size: 16),
                      label: Text(isArchived ? s.restoreRecordBtn : s.archiveRecordBtn),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildFeedbackList(dynamic s) {
    if (_feedback.isEmpty) {
      return const Center(child: Text('No flagged answers yet.'));
    }
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _feedback.length,
      itemBuilder: (_, i) {
        final f = _feedback[i];
        final isReviewed = f['status'] == 'reviewed';
        return Card(
          margin: const EdgeInsets.only(bottom: 8),
          child: ListTile(
            title: Text((f['question'] ?? '').toString(), style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
            subtitle: Text('${f['answer'] ?? ''}\nStatus: ${f['status']}'),
            isThreeLine: true,
            trailing: isReviewed
                ? const Icon(Icons.check_circle, color: Color(0xFF006A4E))
                : TextButton(
                    onPressed: () => _markReviewed(f['id']),
                    child: Text(s.markReviewedBtn),
                  ),
          ),
        );
      },
    );
  }

  Future<void> _toggleUserRole(Map<String, dynamic> user, bool isBn) async {
    final currentRole = (user['role'] ?? 'citizen').toString();
    final nextRole = currentRole == 'admin' ? 'citizen' : 'admin';
    final auth = context.read<AuthProvider>();
    try {
      await auth.updateAdminUserRole(userId: user['id'], role: nextRole);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(isBn
              ? 'ইউজারের রোল "$nextRole" হিসেবে হালনাগাদ হয়েছে'
              : 'User role updated to $nextRole'),
          backgroundColor: const Color(0xFF006A4E),
        ),
      );
      _loadData();
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message), backgroundColor: Colors.red.shade700),
        );
      }
    }
  }

  Future<void> _toggleUserLock(Map<String, dynamic> user, bool currentlyLocked, bool isBn) async {
    final auth = context.read<AuthProvider>();
    try {
      await auth.toggleAdminUserLock(userId: user['id'], locked: !currentlyLocked);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(!currentlyLocked
              ? (isBn ? 'অ্যাকাউন্ট লক করা হয়েছে' : 'User account locked')
              : (isBn ? 'অ্যাকাউন্ট আনলক করা হয়েছে' : 'User account unlocked')),
          backgroundColor: const Color(0xFF006A4E),
        ),
      );
      _loadData();
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message), backgroundColor: Colors.red.shade700),
        );
      }
    }
  }

  Widget _buildUsersOverview(dynamic s, bool isBn) {
    final totalUsers = _userSummary['totalUsers'] ?? _usersOverview.length;
    final totalReqs = _userSummary['totalRequests'] ?? 0;
    final breakdown = (_userSummary['serviceBreakdown'] as List? ?? []).whereType<Map>().toList();

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Top Stats Row
        Row(
          children: [
            Expanded(
              child: Card(
                color: const Color(0xFFF0FDF4),
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(s.totalUsersLabel, style: TextStyle(fontSize: 12, color: Colors.grey.shade700)),
                      const SizedBox(height: 4),
                      Text(
                        '$totalUsers',
                        style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: Color(0xFF006A4E)),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Card(
                color: Colors.indigo.shade50,
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(s.totalRequestsLabel, style: TextStyle(fontSize: 12, color: Colors.grey.shade700)),
                      const SizedBox(height: 4),
                      Text(
                        '$totalReqs',
                        style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: Colors.indigo.shade800),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),

        if (breakdown.isNotEmpty) ...[
          const SizedBox(height: 12),
          Text(
            isBn ? 'কোন সেবা কোন ইউজার নিয়েছে' : 'Users by Service',
            style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 6),
          ...breakdown.map((b) {
            final name = isBn ? (b['serviceNameBn'] ?? b['serviceNameEn']) : (b['serviceNameEn'] ?? b['serviceNameBn']);
            final svcUsers = (b['users'] as List? ?? []).whereType<Map>().toList();
            return Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ExpansionTile(
                leading: const Icon(Icons.account_balance_outlined, color: Color(0xFF006A4E), size: 20),
                title: Text('$name (${b['count']})', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5)),
                subtitle: Text(
                  isBn ? '${svcUsers.length} জন ইউজার ব্যবহার করেছে' : 'Used by ${svcUsers.length} user(s)',
                  style: TextStyle(fontSize: 11.5, color: Colors.grey.shade700),
                ),
                children: svcUsers
                    .map(
                      (su) => ListTile(
                        dense: true,
                        leading: const Icon(Icons.person, size: 17, color: Color(0xFF006A4E)),
                        title: Text(
                          '${su['fullName'] ?? 'User'} ${(su['phone'] ?? '').toString().isNotEmpty ? '(${su['phone']})' : ''}',
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                        ),
                        trailing: Chip(
                          label: Text(
                            isBn ? '${su['count']} বার' : '${su['count']}x',
                            style: const TextStyle(fontSize: 11),
                          ),
                          visualDensity: VisualDensity.compact,
                          padding: EdgeInsets.zero,
                          backgroundColor: const Color(0xFFF0FDF4),
                        ),
                      ),
                    )
                    .toList(),
              ),
            );
          }),
        ],

        const SizedBox(height: 14),
        Text(
          isBn ? 'সকল ইউজার ও ব্যবহৃত সেবা' : 'All Users & Services Used',
          style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 6),

        ..._usersOverview.map((u) {
          final servicesUsed = (u['servicesUsed'] as List? ?? []).whereType<Map>().toList();
          final email = (u['email'] ?? '').toString();
          final role = (u['role'] ?? 'citizen').toString();
          final isSelf = u['id']?.toString() == context.read<AuthProvider>().user?['id']?.toString();
          final lockedRaw = u['lockedUntil']?.toString();
          final lockedDt = lockedRaw != null ? DateTime.tryParse(lockedRaw) : null;
          final isLocked = lockedDt != null && lockedDt.isAfter(DateTime.now().toUtc());

          return Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.person_outline, size: 18, color: Color(0xFF006A4E)),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          '${u['fullName'] ?? 'User'} (${u['phone'] ?? ''})',
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5),
                        ),
                      ),
                      if (isLocked) ...[
                        Chip(
                          label: Text(isBn ? 'লকড' : 'LOCKED',
                              style: TextStyle(fontSize: 10, color: Colors.red.shade900)),
                          backgroundColor: Colors.red.shade100,
                          visualDensity: VisualDensity.compact,
                          padding: EdgeInsets.zero,
                        ),
                        const SizedBox(width: 4),
                      ],
                      Chip(
                        label: Text(role.toUpperCase(), style: const TextStyle(fontSize: 10)),
                        visualDensity: VisualDensity.compact,
                        padding: EdgeInsets.zero,
                      ),
                    ],
                  ),
                  if (email.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Text(email, style: TextStyle(fontSize: 12, color: Colors.grey.shade700)),
                    ),
                  const SizedBox(height: 6),
                  if (servicesUsed.isEmpty)
                    Text(
                      isBn ? 'এখনো কোনো সেবা ব্যবহার করেনি' : 'No services used yet',
                      style: TextStyle(fontSize: 11.5, color: Colors.grey.shade600),
                    )
                  else ...[
                    Text(s.servicesUsedLabel, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 4),
                    Wrap(
                      spacing: 6,
                      runSpacing: 4,
                      children: servicesUsed.map((su) {
                        final sName = isBn
                            ? (su['serviceNameBn'] ?? su['serviceNameEn'])
                            : (su['serviceNameEn'] ?? su['serviceNameBn']);
                        return Chip(
                          label: Text('$sName (${su['count']})', style: const TextStyle(fontSize: 11)),
                          backgroundColor: const Color(0xFFF0FDF4),
                          visualDensity: VisualDensity.compact,
                          padding: EdgeInsets.zero,
                        );
                      }).toList(),
                    ),
                  ],
                  if (!isSelf && u['id'] != null) ...[
                    const Divider(height: 14),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        TextButton.icon(
                          onPressed: () => _toggleUserRole(u, isBn),
                          icon: const Icon(Icons.admin_panel_settings_outlined, size: 16),
                          label: Text(
                            role == 'admin'
                                ? (isBn ? 'সিটিজেন করুন' : 'Make Citizen')
                                : (isBn ? 'অ্যাডমিন করুন' : 'Make Admin'),
                            style: const TextStyle(fontSize: 12),
                          ),
                        ),
                        const SizedBox(width: 6),
                        TextButton.icon(
                          onPressed: () => _toggleUserLock(u, isLocked, isBn),
                          style: TextButton.styleFrom(
                            foregroundColor: isLocked ? const Color(0xFF006A4E) : Colors.red.shade700,
                          ),
                          icon: Icon(isLocked ? Icons.lock_open_outlined : Icons.lock_outline, size: 16),
                          label: Text(
                            isLocked
                                ? (isBn ? 'আনলক' : 'Unlock')
                                : (isBn ? 'লক করুন' : 'Lock'),
                            style: const TextStyle(fontSize: 12),
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          );
        }),
      ],
    );
  }

  Widget _buildChecklistsEditor(bool isBn) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 80),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              isBn ? 'প্রয়োজনীয় কাগজপত্র (${_checklistDocs.length})' : 'Verified Documents (${_checklistDocs.length})',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14.5),
            ),
            TextButton.icon(
              onPressed: () => _openDocDialog(isBn: isBn),
              icon: const Icon(Icons.add, size: 18),
              label: Text(isBn ? 'যোগ করুন' : 'Add Doc'),
            ),
          ],
        ),
        ..._checklistDocs.map((d) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text(isBn ? (d['nameBn'] ?? '') : (d['nameEn'] ?? ''),
                    style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                subtitle: Text('${_serviceNamesEn[d['serviceId']] ?? 'Service ${d['serviceId']}'} • ${d['caseType']}',
                    style: const TextStyle(fontSize: 11.5)),
                trailing: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    IconButton(
                      icon: const Icon(Icons.edit_outlined, size: 18),
                      onPressed: () => _openDocDialog(existing: d, isBn: isBn),
                    ),
                    IconButton(
                      icon: const Icon(Icons.delete_outline, size: 18, color: Colors.red),
                      onPressed: () async {
                        await context.read<AuthProvider>().deleteAdminChecklistDoc(d['id']);
                        _loadData();
                      },
                    ),
                  ],
                ),
              ),
            )),
        const SizedBox(height: 14),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              isBn ? 'সরকারি ফি (${_checklistFees.length})' : 'Verified Fees (${_checklistFees.length})',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14.5),
            ),
            TextButton.icon(
              onPressed: () => _openFeeDialog(isBn: isBn),
              icon: const Icon(Icons.add, size: 18),
              label: Text(isBn ? 'যোগ করুন' : 'Add Fee'),
            ),
          ],
        ),
        ..._checklistFees.map((f) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text(isBn ? (f['labelBn'] ?? '') : (f['labelEn'] ?? ''),
                    style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                subtitle: Text('${_serviceNamesEn[f['serviceId']] ?? 'Service ${f['serviceId']}'} • ${f['caseType']} • BDT ${f['amountBdt']}',
                    style: const TextStyle(fontSize: 11.5)),
                trailing: IconButton(
                  icon: const Icon(Icons.edit_outlined, size: 18),
                  onPressed: () => _openFeeDialog(existing: f, isBn: isBn),
                ),
              ),
            )),
        const SizedBox(height: 14),
        Text(
          isBn ? 'সরকারি অফিস (${_checklistOffices.length})' : 'Verified Offices (${_checklistOffices.length})',
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14.5),
        ),
        const SizedBox(height: 6),
        ..._checklistOffices.map((o) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text(isBn ? (o['nameBn'] ?? '') : (o['nameEn'] ?? ''),
                    style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                subtitle: Text('${isBn ? (o['addressBn'] ?? '') : (o['addressEn'] ?? '')}\n${o['contactInfo'] ?? ''}',
                    style: const TextStyle(fontSize: 11.5)),
                isThreeLine: true,
                trailing: IconButton(
                  icon: const Icon(Icons.edit_outlined, size: 18),
                  onPressed: () => _openOfficeDialog(existing: o, isBn: isBn),
                ),
              ),
            )),
      ],
    );
  }

  Widget _buildUnverifiedInsights(bool isBn) {
    if (_unverifiedQuestions.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            isBn
                ? 'সাম্প্রতিক কোনো "অযাচাইকৃত" প্রশ্ন নেই।'
                : 'No recent "Not Verified" citizen questions.',
            style: TextStyle(color: Colors.grey.shade600),
          ),
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 80),
      itemCount: _unverifiedQuestions.length,
      itemBuilder: (_, i) {
        final q = _unverifiedQuestions[i];
        final questionText = (q['question'] ?? '').toString();
        final dateStr = (q['createdAt'] ?? '').toString();
        return Card(
          margin: const EdgeInsets.only(bottom: 8),
          child: ListTile(
            leading: Icon(Icons.help_outline, color: Colors.amber.shade800),
            title: Text(questionText, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
            subtitle: dateStr.isNotEmpty
                ? Text(dateStr.length >= 10 ? dateStr.substring(0, 10) : dateStr,
                    style: const TextStyle(fontSize: 11))
                : null,
            trailing: FilledButton.tonal(
              onPressed: () {
                _openRecordEditor({
                  'serviceId': 1,
                  'caseType': 'all',
                  'keywords': questionText,
                  'contentBn': '',
                  'contentEn': '',
                  'sourceName': '',
                  'officialLink': 'https://bangladesh.gov.bd',
                  'verificationDate': DateTime.now().toIso8601String().substring(0, 10),
                });
              },
              child: Text(isBn ? 'রেকর্ড যোগ' : 'Create Record', style: const TextStyle(fontSize: 11.5)),
            ),
          ),
        );
      },
    );
  }

  Future<void> _openDocDialog({Map<String, dynamic>? existing, required bool isBn}) async {
    int serviceId = (existing?['serviceId'] as num?)?.toInt() ?? 1;
    String caseType = (existing?['caseType'] ?? 'new').toString();
    final nameBnCtrl = TextEditingController(text: existing?['nameBn'] ?? '');
    final nameEnCtrl = TextEditingController(text: existing?['nameEn'] ?? '');
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setS) => AlertDialog(
          title: Text(existing == null ? (isBn ? 'নতুন নথি যোগ' : 'Add Document') : (isBn ? 'নথি সম্পাদনা' : 'Edit Document')),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              DropdownButtonFormField<int>(
                value: serviceId,
                decoration: InputDecoration(labelText: isBn ? 'সেবা' : 'Service'),
                items: [1, 2, 3, 4, 5]
                    .map((id) => DropdownMenuItem(value: id, child: Text(_serviceNamesEn[id] ?? '$id')))
                    .toList(),
                onChanged: (v) => setS(() => serviceId = v ?? 1),
              ),
              DropdownButtonFormField<String>(
                value: caseType,
                decoration: InputDecoration(labelText: isBn ? 'ধরন' : 'Case Type'),
                items: ['new', 'correction', 'renewal']
                    .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                    .toList(),
                onChanged: (v) => setS(() => caseType = v ?? 'new'),
              ),
              TextField(controller: nameBnCtrl, decoration: const InputDecoration(labelText: 'Name (Bangla)')),
              TextField(controller: nameEnCtrl, decoration: const InputDecoration(labelText: 'Name (English)')),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Save')),
          ],
        ),
      ),
    );
    if (ok == true && mounted) {
      await context.read<AuthProvider>().saveAdminChecklistDoc(
            id: existing?['id'],
            payload: {
              'serviceId': serviceId,
              'caseType': caseType,
              'nameBn': nameBnCtrl.text.trim(),
              'nameEn': nameEnCtrl.text.trim(),
              'isMandatory': true,
            },
          );
      _loadData();
    }
  }

  Future<void> _openFeeDialog({Map<String, dynamic>? existing, required bool isBn}) async {
    int serviceId = (existing?['serviceId'] as num?)?.toInt() ?? 1;
    String caseType = (existing?['caseType'] ?? 'new').toString();
    final amountCtrl = TextEditingController(text: (existing?['amountBdt'] ?? 0).toString());
    final labelBnCtrl = TextEditingController(text: existing?['labelBn'] ?? '');
    final labelEnCtrl = TextEditingController(text: existing?['labelEn'] ?? '');
    final linkCtrl = TextEditingController(text: existing?['sourceLink'] ?? 'https://bangladesh.gov.bd');
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setS) => AlertDialog(
          title: Text(existing == null ? (isBn ? 'নতুন ফি যোগ' : 'Add Fee') : (isBn ? 'ফি সম্পাদনা' : 'Edit Fee')),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<int>(
                  value: serviceId,
                  decoration: InputDecoration(labelText: isBn ? 'সেবা' : 'Service'),
                  items: [1, 2, 3, 4, 5]
                      .map((id) => DropdownMenuItem(value: id, child: Text(_serviceNamesEn[id] ?? '$id')))
                      .toList(),
                  onChanged: (v) => setS(() => serviceId = v ?? 1),
                ),
                DropdownButtonFormField<String>(
                  value: caseType,
                  decoration: InputDecoration(labelText: isBn ? 'ধরন' : 'Case Type'),
                  items: ['new', 'correction', 'renewal']
                      .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                      .toList(),
                  onChanged: (v) => setS(() => caseType = v ?? 'new'),
                ),
                TextField(controller: amountCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Amount (BDT)')),
                TextField(controller: labelBnCtrl, decoration: const InputDecoration(labelText: 'Label (Bangla)')),
                TextField(controller: labelEnCtrl, decoration: const InputDecoration(labelText: 'Label (English)')),
                TextField(controller: linkCtrl, decoration: const InputDecoration(labelText: 'Source Link')),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Save')),
          ],
        ),
      ),
    );
    if (ok == true && mounted) {
      await context.read<AuthProvider>().saveAdminChecklistFee(
            id: existing?['id'],
            payload: {
              'serviceId': serviceId,
              'caseType': caseType,
              'amountBdt': num.tryParse(amountCtrl.text.trim()) ?? 0,
              'labelBn': labelBnCtrl.text.trim(),
              'labelEn': labelEnCtrl.text.trim(),
              'sourceLink': linkCtrl.text.trim(),
            },
          );
      _loadData();
    }
  }

  Future<void> _openOfficeDialog({required Map<String, dynamic> existing, required bool isBn}) async {
    final nameBnCtrl = TextEditingController(text: existing['nameBn'] ?? '');
    final nameEnCtrl = TextEditingController(text: existing['nameEn'] ?? '');
    final addrBnCtrl = TextEditingController(text: existing['addressBn'] ?? '');
    final addrEnCtrl = TextEditingController(text: existing['addressEn'] ?? '');
    final contactCtrl = TextEditingController(text: existing['contactInfo'] ?? '');
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(isBn ? 'অফিস সম্পাদনা' : 'Edit Office'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: nameBnCtrl, decoration: const InputDecoration(labelText: 'Name (Bangla)')),
              TextField(controller: nameEnCtrl, decoration: const InputDecoration(labelText: 'Name (English)')),
              TextField(controller: addrBnCtrl, decoration: const InputDecoration(labelText: 'Address (Bangla)')),
              TextField(controller: addrEnCtrl, decoration: const InputDecoration(labelText: 'Address (English)')),
              TextField(controller: contactCtrl, decoration: const InputDecoration(labelText: 'Contact / Helpline')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Save')),
        ],
      ),
    );
    if (ok == true && mounted) {
      await context.read<AuthProvider>().saveAdminChecklistOffice(
            id: existing['id'],
            payload: {
              'nameBn': nameBnCtrl.text.trim(),
              'nameEn': nameEnCtrl.text.trim(),
              'addressBn': addrBnCtrl.text.trim(),
              'addressEn': addrEnCtrl.text.trim(),
              'contactInfo': contactCtrl.text.trim(),
            },
          );
      _loadData();
    }
  }
}
