import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../widgets/fee_calculator_card.dart';
import '../widgets/guidance_extras_cards.dart';

/// Personal Step-by-Step Plan, Progress Tracking, Next Action & Reminders.
class PersonalPlanScreen extends StatefulWidget {
  final String? requestId;
  final int? serviceId;
  final String? serviceName;
  final String caseType;
  final List<dynamic>? uploadedDocs;
  final Map<String, dynamic>? readinessReport;
  final String? prerequisiteForServiceName;

  const PersonalPlanScreen({
    super.key,
    this.requestId,
    this.serviceId,
    this.serviceName,
    this.caseType = 'new',
    this.uploadedDocs,
    this.readinessReport,
    this.prerequisiteForServiceName,
  });

  @override
  State<PersonalPlanScreen> createState() => _PersonalPlanScreenState();
}

class _PersonalPlanScreenState extends State<PersonalPlanScreen> {
  bool _loading = true;
  bool _savingRef = false;
  bool _completing = false;
  List<Map<String, dynamic>> _plans = [];
  Map<String, dynamic>? _activePlan;
  final TextEditingController _refCtrl = TextEditingController();

  bool get _isStandalonePage => widget.requestId != null;

  @override
  void initState() {
    super.initState();
    _initLoad();
  }

  @override
  void dispose() {
    _refCtrl.dispose();
    super.dispose();
  }

  Future<void> _initLoad() async {
    setState(() => _loading = true);
    final auth = context.read<AuthProvider>();
    try {
      if (widget.requestId != null) {
        final plan = await auth.generatePlan(
          requestId: int.tryParse(widget.requestId!) ?? widget.requestId,
          serviceId: widget.serviceId ?? 0,
          serviceNameBn: widget.serviceName,
          serviceNameEn: widget.serviceName,
          caseType: widget.caseType,
          uploadedDocs: widget.uploadedDocs,
          readinessReport: widget.readinessReport,
        );
        if (!mounted) return;
        _setActivePlan(plan);
        _plans = [plan];
      } else {
        final plans = await auth.fetchMyPlans();
        if (!mounted) return;
        final activePlans = plans.where((p) => !_isCompletedAndDone(p)).toList();
        _plans = activePlans;
        if (activePlans.isNotEmpty) {
          _setActivePlan(activePlans.first);
        } else {
          _activePlan = null;
        }
      }
    } on ApiException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    } catch (_) {
      // Ignore transient load error
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  bool _isCompletedAndDone(Map<String, dynamic> plan) {
    final pct = (plan['progressPercent'] as num?)?.toInt() ?? 0;
    return plan['isCompleted'] == true && pct >= 100;
  }

  void _setActivePlan(Map<String, dynamic> plan) {
    _activePlan = plan;
    _refCtrl.text = (plan['referenceNumber'] ?? '').toString();
  }

  void _showSnack(String msg, {bool isError = false}) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        backgroundColor: isError ? Colors.red.shade700 : const Color(0xFF006A4E),
      ),
    );
  }

  Future<void> _toggleStep(Map<String, dynamic> step, bool newValue) async {
    final plan = _activePlan;
    if (plan == null) return;
    final auth = context.read<AuthProvider>();
    try {
      final updated = await auth.togglePlanStep(
        planId: plan['id'],
        stepId: step['id'],
        isCompleted: newValue,
      );
      if (!mounted) return;
      setState(() {
        if (!_isStandalonePage && _isCompletedAndDone(updated)) {
          _plans.removeWhere((p) => p['id'] == updated['id']);
          if (_plans.isNotEmpty) {
            _setActivePlan(_plans.first);
          } else {
            _activePlan = null;
          }
        } else {
          _setActivePlan(updated);
          final idx = _plans.indexWhere((p) => p['id'] == updated['id']);
          if (idx != -1) _plans[idx] = updated;
        }
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      final msg = e.status == 409 && e.message.isEmpty ? auth.s.dependencyBlockedFallback : e.message;
      _showSnack(msg, isError: true);
    }
  }

  Future<void> _saveReferenceNumber() async {
    final plan = _activePlan;
    if (plan == null) return;
    setState(() => _savingRef = true);
    final auth = context.read<AuthProvider>();
    try {
      final updated = await auth.updatePlanSettings(
        planId: plan['id'],
        referenceNumber: _refCtrl.text.trim(),
      );
      if (!mounted) return;
      setState(() {
        if (!_isStandalonePage && _isCompletedAndDone(updated)) {
          _plans.removeWhere((p) => p['id'] == updated['id']);
          if (_plans.isNotEmpty) {
            _setActivePlan(_plans.first);
          } else {
            _activePlan = null;
          }
        } else {
          _setActivePlan(updated);
          final idx = _plans.indexWhere((p) => p['id'] == updated['id']);
          if (idx != -1) _plans[idx] = updated;
        }
      });
      _showSnack(auth.s.referenceSavedMsg);
    } on ApiException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    } finally {
      if (mounted) setState(() => _savingRef = false);
    }
  }

  Future<void> _toggleNotifications(bool enabled) async {
    final plan = _activePlan;
    if (plan == null) return;
    final auth = context.read<AuthProvider>();
    try {
      final updated = await auth.updatePlanSettings(
        planId: plan['id'],
        notificationsEnabled: enabled,
      );
      if (!mounted) return;
      setState(() {
        if (!_isStandalonePage && _isCompletedAndDone(updated)) {
          _plans.removeWhere((p) => p['id'] == updated['id']);
          if (_plans.isNotEmpty) {
            _setActivePlan(_plans.first);
          } else {
            _activePlan = null;
          }
        } else {
          _setActivePlan(updated);
          final idx = _plans.indexWhere((p) => p['id'] == updated['id']);
          if (idx != -1) _plans[idx] = updated;
        }
      });
    } on ApiException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    }
  }

  Future<void> _completePlan() async {
    final plan = _activePlan;
    if (plan == null) return;
    setState(() => _completing = true);
    final auth = context.read<AuthProvider>();
    try {
      final updated = await auth.completePlan(plan['id']);
      if (!mounted) return;
      setState(() {
        if (!_isStandalonePage && _isCompletedAndDone(updated)) {
          _plans.removeWhere((p) => p['id'] == updated['id']);
          if (_plans.isNotEmpty) {
            _setActivePlan(_plans.first);
          } else {
            _activePlan = null;
          }
        } else {
          _setActivePlan(updated);
          final idx = _plans.indexWhere((p) => p['id'] == updated['id']);
          if (idx != -1) _plans[idx] = updated;
        }
      });
      if (widget.prerequisiteForServiceName != null && widget.prerequisiteForServiceName!.isNotEmpty) {
        _showSnack(auth.s.prerequisiteCompletedReturnMsg);
        Navigator.of(context).pop({'prerequisiteCompleted': true});
        return;
      }
      _showSnack(auth.s.planCompletedSuccessMsg);
    } on ApiException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    } finally {
      if (mounted) setState(() => _completing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final s = auth.s;
    final isBn = auth.lang == 'bn';

    final body = _loading
        ? const Center(child: CircularProgressIndicator(color: Color(0xFF006A4E)))
        : _activePlan == null
            ? _buildEmptyState(s)
            : RefreshIndicator(
                onRefresh: _initLoad,
                child: ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    if (widget.prerequisiteForServiceName != null && widget.prerequisiteForServiceName!.isNotEmpty)
                      Container(
                        margin: const EdgeInsets.only(bottom: 12),
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        decoration: BoxDecoration(
                          color: Colors.indigo.shade50,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: Colors.indigo.shade200),
                        ),
                        child: Row(
                          children: [
                            Icon(Icons.account_tree_outlined, size: 16, color: Colors.indigo.shade800),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                '${s.prerequisiteForPrefix} ${widget.prerequisiteForServiceName}',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.indigo.shade900,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    if (_plans.length > 1) _buildPlanSelector(isBn),
                    _buildProgressCard(_activePlan!, isBn, s),
                    const SizedBox(height: 14),
                    _buildNextActionCard(_activePlan!, isBn, s),
                    const SizedBox(height: 14),
                    FeeCalculatorCard(
                      serviceId: (_activePlan!['serviceId'] as num?)?.toInt() ?? 0,
                      isBn: isBn,
                    ),
                    const SizedBox(height: 14),
                    _buildRemindersCard(_activePlan!, isBn, s),
                    const SizedBox(height: 14),
                    _buildStepsList(_activePlan!, isBn, s),
                    const SizedBox(height: 14),
                    _buildReferenceCard(s),
                    const SizedBox(height: 12),
                    _buildDisclaimer(s),
                    const SizedBox(height: 16),
                    _buildCompleteButton(_activePlan!, s),
                    const SizedBox(height: 24),
                  ],
                ),
              );

    if (_isStandalonePage) {
      return Scaffold(
        appBar: AppBar(
          title: Text(s.myPlanTitle),
          backgroundColor: const Color(0xFF006A4E),
          foregroundColor: Colors.white,
        ),
        body: body,
      );
    }
    return body;
  }

  Widget _buildEmptyState(dynamic s) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.checklist_rtl_rounded, size: 64, color: Colors.grey.shade400),
            const SizedBox(height: 16),
            Text(
              s.myPlanTitle,
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Text(
              s.noPlansYet,
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.grey.shade600, fontSize: 14),
            ),
            const SizedBox(height: 16),
            OutlinedButton.icon(
              onPressed: _initLoad,
              icon: const Icon(Icons.refresh),
              label: Text(s.lang == 'bn' ? 'রিফ্রেশ করুন' : 'Refresh'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPlanSelector(bool isBn) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: _plans.map((p) {
            final selected = p['id'] == _activePlan?['id'];
            final label = isBn ? (p['serviceNameBn'] ?? '') : (p['serviceNameEn'] ?? '');
            return Padding(
              padding: const EdgeInsets.only(right: 8),
              child: ChoiceChip(
                label: Text('$label (${p['progressPercent'] ?? 0}%)'),
                selected: selected,
                selectedColor: const Color(0xFF006A4E).withValues(alpha: 0.18),
                onSelected: (_) => setState(() => _setActivePlan(p)),
              ),
            );
          }).toList(),
        ),
      ),
    );
  }

  Widget _buildProgressCard(Map<String, dynamic> plan, bool isBn, dynamic s) {
    final serviceName = isBn ? (plan['serviceNameBn'] ?? '') : (plan['serviceNameEn'] ?? '');
    final pct = (plan['progressPercent'] as num?)?.toInt() ?? 0;
    return Card(
      elevation: 0,
      color: const Color(0xFF006A4E).withValues(alpha: 0.08),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: const Color(0xFF006A4E).withValues(alpha: 0.25)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    serviceName,
                    style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: Color(0xFF004D38)),
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: const Color(0xFF006A4E),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    '$pct%',
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(s.progressLabel, style: TextStyle(fontSize: 12, color: Colors.grey.shade700)),
            const SizedBox(height: 8),
            ClipRRect(
              borderRadius: BorderRadius.circular(6),
              child: LinearProgressIndicator(
                value: pct / 100.0,
                minHeight: 8,
                backgroundColor: Colors.white,
                valueColor: const AlwaysStoppedAnimation<Color>(Color(0xFF006A4E)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildNextActionCard(Map<String, dynamic> plan, bool isBn, dynamic s) {
    final next = plan['nextAction'] as Map<String, dynamic>?;
    if (next == null) return const SizedBox.shrink();
    final isDone = next['isAllDone'] == true;
    final title = isBn ? (next['titleBn'] ?? '') : (next['titleEn'] ?? '');
    final desc = isBn ? (next['descriptionBn'] ?? '') : (next['descriptionEn'] ?? '');
    final portal = next['portalUrl']?.toString();

    return Card(
      elevation: 1,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: isDone ? Colors.green.shade300 : Colors.amber.shade400, width: 1.2),
      ),
      color: isDone ? Colors.green.shade50 : Colors.amber.shade50,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  isDone ? Icons.celebration_rounded : Icons.bolt_rounded,
                  color: isDone ? Colors.green.shade700 : Colors.amber.shade800,
                ),
                const SizedBox(width: 8),
                Text(
                  s.nextActionLabel,
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 13,
                    color: isDone ? Colors.green.shade800 : Colors.amber.shade900,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            Text(desc, style: TextStyle(fontSize: 13, color: Colors.grey.shade800)),
            if (portal != null && portal.isNotEmpty) ...[
              const SizedBox(height: 8),
              SelectableText(
                portal,
                style: const TextStyle(fontSize: 12, color: Color(0xFF006A4E), decoration: TextDecoration.underline),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildRemindersCard(Map<String, dynamic> plan, bool isBn, dynamic s) {
    final reminders = (plan['reminders'] as List? ?? []).cast<Map<String, dynamic>>();
    final notifOn = plan['notificationsEnabled'] != false;

    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: Colors.grey.shade300),
      ),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              activeThumbColor: const Color(0xFF006A4E),
              title: Text(s.remindersTitle, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
              subtitle: Text(
                notifOn ? s.notificationsToggle : s.notificationsInAppNote,
                style: TextStyle(fontSize: 12, color: Colors.grey.shade700),
              ),
              value: notifOn,
              onChanged: _toggleNotifications,
            ),
            if (reminders.isNotEmpty) ...[
              const Divider(height: 12),
              ...reminders.take(3).map((r) {
                final msg = isBn ? (r['messageBn'] ?? '') : (r['messageEn'] ?? '');
                final isNext = r['isNextAction'] == true;
                return Padding(
                  padding: const EdgeInsets.symmetric(vertical: 3),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(
                        isNext ? Icons.notifications_active_outlined : Icons.schedule_outlined,
                        size: 16,
                        color: isNext ? const Color(0xFF006A4E) : Colors.grey.shade600,
                      ),
                      const SizedBox(width: 8),
                      Expanded(child: Text(msg, style: const TextStyle(fontSize: 12.5))),
                    ],
                  ),
                );
              }),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildStepsList(Map<String, dynamic> plan, bool isBn, dynamic s) {
    final steps = (plan['steps'] as List? ?? []).cast<Map<String, dynamic>>();
    final paymentGuidance = plan['paymentGuidance'] is Map
        ? Map<String, dynamic>.from(plan['paymentGuidance'] as Map)
        : null;
    final nextOrder = (plan['nextAction'] is Map) ? plan['nextAction']['stepOrder'] : null;

    return Column(
      children: steps.map((step) {
        final order = step['stepOrder'] ?? 0;
        final done = step['isCompleted'] == true;
        final title = isBn ? (step['titleBn'] ?? '') : (step['titleEn'] ?? '');
        final desc = isBn ? (step['descriptionBn'] ?? '') : (step['descriptionEn'] ?? '');
        final due = step['dueDate']?.toString();
        final portal = step['portalUrl']?.toString();
        final miniSteps = ((isBn ? step['miniStepsBn'] : step['miniStepsEn']) as List? ?? [])
            .map((e) => e.toString())
            .toList();
        final isPaymentStep = step['isPaymentStep'] == true;
        final hasSubContent = miniSteps.isNotEmpty || (isPaymentStep && paymentGuidance != null);
        final expandByDefault = !done && (order == nextOrder || isPaymentStep);

        return Card(
          margin: const EdgeInsets.only(bottom: 10),
          elevation: 0,
          color: done ? Colors.green.shade50.withValues(alpha: 0.6) : Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: BorderSide(color: done ? Colors.green.shade300 : Colors.grey.shade300),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              CheckboxListTile(
                value: done,
                activeColor: const Color(0xFF006A4E),
                controlAffinity: ListTileControlAffinity.leading,
                onChanged: (val) => _toggleStep(step, val ?? false),
                title: Text(
                  '$order. $title',
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 14,
                    decoration: done ? TextDecoration.lineThrough : null,
                    color: done ? Colors.grey.shade700 : Colors.black87,
                  ),
                ),
                subtitle: Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(desc, style: TextStyle(fontSize: 12.5, color: Colors.grey.shade800)),
                      if (due != null && due.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 4),
                          child: Text(
                            '${isBn ? 'সম্ভাব্য তারিখ' : 'Target'}: $due',
                            style: TextStyle(fontSize: 11.5, color: Colors.grey.shade600),
                          ),
                        ),
                      if (portal != null && portal.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 2),
                          child: SelectableText(
                            portal,
                            style: const TextStyle(fontSize: 11.5, color: Color(0xFF006A4E)),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              if (hasSubContent)
                Theme(
                  data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
                  child: ExpansionTile(
                    initiallyExpanded: expandByDefault,
                    tilePadding: const EdgeInsets.symmetric(horizontal: 14),
                    childrenPadding: const EdgeInsets.fromLTRB(14, 0, 14, 12),
                    dense: true,
                    leading: const Icon(Icons.subdirectory_arrow_right, size: 18, color: Color(0xFF006A4E)),
                    title: Text(
                      isBn
                          ? 'ধাপের বিস্তারিত নির্দেশনা (${miniSteps.length})'
                          : 'Step Mini-Guidelines (${miniSteps.length})',
                      style: const TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF006A4E),
                      ),
                    ),
                    children: [
                      if (miniSteps.isNotEmpty)
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: Colors.grey.shade50,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: Colors.grey.shade200),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: miniSteps.asMap().entries.map((entry) {
                              return Padding(
                                padding: const EdgeInsets.only(bottom: 5),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      '$order.${entry.key + 1}',
                                      style: const TextStyle(
                                        fontSize: 11.5,
                                        fontWeight: FontWeight.bold,
                                        color: Color(0xFF006A4E),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Text(
                                        entry.value,
                                        style: TextStyle(fontSize: 12, color: Colors.grey.shade800, height: 1.3),
                                      ),
                                    ),
                                  ],
                                ),
                              );
                            }).toList(),
                          ),
                        ),
                      if (isPaymentStep && paymentGuidance != null) ...[
                        const SizedBox(height: 10),
                        PaymentGuidanceCard(
                          paymentGuidance: paymentGuidance,
                          strings: s,
                          isBn: isBn,
                        ),
                      ],
                    ],
                  ),
                ),
            ],
          ),
        );
      }).toList(),
    );
  }

  Widget _buildReferenceCard(dynamic s) {
    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: Colors.grey.shade300),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(s.referenceNumberLabel, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5)),
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _refCtrl,
                    decoration: InputDecoration(
                      hintText: s.referenceNumberHint,
                      isDense: true,
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  style: FilledButton.styleFrom(backgroundColor: const Color(0xFF006A4E)),
                  onPressed: _savingRef ? null : _saveReferenceNumber,
                  child: _savingRef
                      ? const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                        )
                      : Text(s.saveReferenceBtn),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildCompleteButton(Map<String, dynamic> plan, dynamic s) {
    final steps = (plan['steps'] as List? ?? []).cast<Map<String, dynamic>>();
    final allStepsDone = steps.isNotEmpty && steps.every((st) => st['isCompleted'] == true);
    final isPlanCompleted = plan['isCompleted'] == true;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        FilledButton.icon(
          style: FilledButton.styleFrom(
            backgroundColor: isPlanCompleted ? Colors.green.shade700 : const Color(0xFF006A4E),
            disabledBackgroundColor: isPlanCompleted ? Colors.green.shade100 : Colors.grey.shade300,
            disabledForegroundColor: isPlanCompleted ? Colors.green.shade900 : Colors.grey.shade600,
            padding: const EdgeInsets.symmetric(vertical: 15),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
          onPressed: (allStepsDone && !isPlanCompleted && !_completing) ? _completePlan : null,
          icon: _completing
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                )
              : Icon(isPlanCompleted ? Icons.check_circle : Icons.task_alt_rounded),
          label: Text(
            isPlanCompleted ? s.planCompletedLabel : s.completePlanBtn,
            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
          ),
        ),
        if (!allStepsDone && !isPlanCompleted) ...[
          const SizedBox(height: 6),
          Text(
            s.completeAllStepsHint,
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
          ),
        ],
      ],
    );
  }

  Widget _buildDisclaimer(dynamic s) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.grey.shade100,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: Colors.grey.shade300),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.info_outline, size: 18, color: Colors.grey.shade700),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              s.selfSubmitDisclaimer,
              style: TextStyle(fontSize: 12, color: Colors.grey.shade700),
            ),
          ),
        ],
      ),
    );
  }
}
