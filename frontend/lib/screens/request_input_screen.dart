import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../l10n/strings.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../theme/gov_theme.dart';
import '../widgets/guidance_extras_cards.dart';
import 'document_upload_screen.dart';

/// FR4 + AI Service Identification Screen
/// Accepts citizen requests in Bangla/English and displays Gemini AI service identification.
class RequestInputScreen extends StatefulWidget {
  const RequestInputScreen({super.key});

  @override
  State<RequestInputScreen> createState() => _RequestInputScreenState();
}

class _RequestInputScreenState extends State<RequestInputScreen> {
  final _controller = TextEditingController();
  bool _submitting = false;
  bool _loadingHistory = true;
  String? _error;
  List<Map<String, dynamic>> _myRequests = [];

  @override
  void initState() {
    super.initState();
    _loadHistory();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _loadHistory() async {
    final auth = context.read<AuthProvider>();
    try {
      final list = await auth.fetchMyRequests();
      if (!mounted) return;
      setState(() {
        _myRequests = list;
        _loadingHistory = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _loadingHistory = false);
    }
  }

  Future<void> _submit({
    String? prerequisiteForServiceName,
    VoidCallback? onPrerequisiteCompleted,
  }) async {
    final text = _controller.text.trim();
    final auth = context.read<AuthProvider>();
    final s = auth.s;

    if (text.length < 3) {
      setState(() => _error = s.reqTextMinError);
      return;
    }

    setState(() {
      _submitting = true;
      _error = null;
    });

    try {
      final res = await auth.submitServiceRequest(text);
      if (!mounted) return;
      _controller.clear();
      setState(() => _submitting = false);

      final reqData = res['request'] as Map<String, dynamic>?;
      final trackingId = reqData?['id']?.toString() ?? '–';
      final aiDiagnosis = reqData?['aiDiagnosis'] as Map<String, dynamic>?;

      _showGuidanceBottomSheet(
        trackingId,
        aiDiagnosis,
        prerequisiteForServiceName: prerequisiteForServiceName,
        onPrerequisiteCompleted: onPrerequisiteCompleted,
      );
      _loadHistory();
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _submitting = false;
        _error = e.message == 'network' ? s.networkError : e.message;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _submitting = false;
        _error = e.toString();
      });
    }
  }

  void _showGuidanceBottomSheet(
    String trackingId,
    Map<String, dynamic>? aiDiagnosis, {
    String? prerequisiteForServiceName,
    VoidCallback? onPrerequisiteCompleted,
  }) {
    if (aiDiagnosis == null) return;
    final isBn = context.read<AuthProvider>().lang == 'bn';
    final originServiceName = (isBn
            ? (aiDiagnosis['serviceNameBn'] ?? aiDiagnosis['serviceName'])
            : (aiDiagnosis['serviceName'] ?? aiDiagnosis['serviceNameBn']))
        ?.toString() ??
        '';

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => GuidanceBottomSheetWidget(
        trackingId: trackingId,
        initialAiDiagnosis: aiDiagnosis,
        onRefined: _loadHistory,
        prerequisiteForServiceName: prerequisiteForServiceName,
        onPrerequisiteCompleted: onPrerequisiteCompleted,
        onApplyPrerequisite: (serviceId, title) {
          Navigator.of(ctx).pop();
          _startPrerequisiteRequest(
            serviceId,
            title,
            originTrackingId: trackingId,
            originServiceName: originServiceName,
            originAiDiagnosis: aiDiagnosis,
          );
        },
      ),
    );
  }

  Future<void> _startPrerequisiteRequest(
    int serviceId,
    String title, {
    required String originTrackingId,
    required String originServiceName,
    required Map<String, dynamic> originAiDiagnosis,
  }) async {
    final isBn = context.read<AuthProvider>().lang == 'bn';
    const promptsBn = <int, String>{
      1: 'নতুন জন্ম নিবন্ধন সনদ আবেদন',
      2: 'জাতীয় পরিচয়পত্র (NID) সেবা ও সংশোধন',
      3: 'ই-পাসপোর্ট আবেদন',
      4: 'ই-নামজারি (e-Mutation) আবেদন',
      5: 'ট্রেড লাইসেন্স আবেদন',
      6: 'মৃত্যু নিবন্ধন সনদ আবেদন',
      7: 'ড্রাইভিং লাইসেন্স আবেদন',
      8: 'ই-টিআইএন (e-TIN) নিবন্ধন আবেদন',
    };
    const promptsEn = <int, String>{
      1: 'New Birth Registration Certificate application',
      2: 'National ID (NID) registration or correction',
      3: 'e-Passport application',
      4: 'e-Mutation land record application',
      5: 'Trade License application',
      6: 'Death Registration Certificate application',
      7: 'Driving License application',
      8: 'e-TIN Registration application',
    };
    final query = (isBn ? promptsBn[serviceId] : promptsEn[serviceId]) ?? title;
    _controller.text = query;
    await _submit(
      prerequisiteForServiceName: originServiceName.isNotEmpty ? originServiceName : title,
      onPrerequisiteCompleted: () {
        if (!mounted) return;
        _showGuidanceBottomSheet(originTrackingId, originAiDiagnosis);
      },
    );
  }

  void _applySuggestion(String text) {
    setState(() {
      _controller.text = text;
      _error = null;
    });
  }

  Widget _buildStatusChip(String status, AuthProvider auth) {
    final isCompleted = status.toLowerCase() == 'completed';
    final bg = isCompleted ? Colors.green.shade100 : Colors.amber.shade100;
    final fg = isCompleted ? Colors.green.shade900 : Colors.amber.shade900;
    final label = isCompleted ? auth.s.statusCompleted : auth.s.statusInProgress;
    final icon = isCompleted ? Icons.check_circle_outline : Icons.timelapse_rounded;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(12)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: fg),
          const SizedBox(width: 4),
          Text(label, style: TextStyle(color: fg, fontSize: 11, fontWeight: FontWeight.w600)),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final s = auth.s;
    final isBn = auth.lang == 'bn';

    return RefreshIndicator(
      onRefresh: _loadHistory,
      child: ListView(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        children: [
          // Balanced White-and-Green GovTech Hero Card
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: GovTheme.surface,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: GovTheme.border),
              boxShadow: GovTheme.cardShadow,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: GovTheme.background,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: GovTheme.border),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: GovTheme.accentMint,
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: const Icon(Icons.auto_awesome, color: GovTheme.primary, size: 20),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              s.requestHeader,
                              style: const TextStyle(
                                fontSize: 16.5,
                                fontWeight: FontWeight.w800,
                                color: GovTheme.textPrimary,
                              ),
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: GovTheme.accentMint,
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                              isBn ? 'বাংলা' : 'English',
                              style: const TextStyle(
                                fontSize: 11,
                                color: GovTheme.primary,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        s.requestSubheader,
                        style: const TextStyle(fontSize: 13, color: GovTheme.textSecondary, height: 1.4),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),

                // Multi-line Text Field
                TextField(
                  controller: _controller,
                  maxLines: 4,
                  minLines: 3,
                  maxLength: 1500,
                  onChanged: (_) {
                    if (_error != null) setState(() => _error = null);
                  },
                  decoration: InputDecoration(
                    hintText: s.requestHint,
                    hintStyle: TextStyle(fontSize: 13, color: Colors.grey.shade400),
                    filled: true,
                    fillColor: Colors.white,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: BorderSide(color: Colors.grey.shade300),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: const BorderSide(color: Color(0xFF006A4E), width: 1.8),
                    ),
                  ),
                ),

                if (_error != null)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Text(
                      _error!,
                      style: const TextStyle(color: Colors.red, fontSize: 13),
                    ),
                  ),

                // Quick Suggestions
                Text(
                  s.suggestionsTitle,
                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Colors.grey.shade700),
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: [
                    ActionChip(
                      avatar: const Icon(Icons.flight_takeoff, size: 16),
                      label: Text(s.chipPassport, style: const TextStyle(fontSize: 12)),
                      onPressed: () => _applySuggestion(
                        isBn
                            ? 'আমি নতুন পাসপোর্টের আবেদন করতে চাই। প্রয়োজনীয় কাগজপত্র ও ফি সম্পর্কে জানতে চাই।'
                            : 'I want to apply for a new passport. What are the required documents and fees?',
                      ),
                    ),
                    ActionChip(
                      avatar: const Icon(Icons.badge_outlined, size: 16),
                      label: Text(s.chipNid, style: const TextStyle(fontSize: 12)),
                      onPressed: () => _applySuggestion(
                        isBn
                            ? 'আমার জাতীয় পরিচয়পত্রে নামের বানান ভুল হয়েছে, কীভাবে সংশোধন করব?'
                            : 'My name is misspelled on my National ID card, how can I correct it?',
                      ),
                    ),
                    ActionChip(
                      avatar: const Icon(Icons.storefront_outlined, size: 16),
                      label: Text(s.chipTrade, style: const TextStyle(fontSize: 12)),
                      onPressed: () => _applySuggestion(
                        isBn
                            ? 'আমি একটি নতুন ব্যবসা প্রতিষ্ঠান চালু করতে চাই। ট্রেড লাইসেন্স পাওয়ার প্রক্রিয়া কী?'
                            : 'I want to register a new trade license for my business. What is the procedure?',
                      ),
                    ),
                    ActionChip(
                      avatar: const Icon(Icons.landscape_outlined, size: 16),
                      label: Text(s.chipMutation, style: const TextStyle(fontSize: 12)),
                      onPressed: () => _applySuggestion(
                        isBn
                            ? 'জমি কেনার পর অনলাইনে ই-নামজারি (খারিজ) আবেদনের নিয়ম জানতে চাই।'
                            : 'How do I apply online for land mutation (e-Mutation)?',
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),

                // Submit Button
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: const Color(0xFF006A4E),
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    onPressed: _submitting ? null : _submit,
                    icon: _submitting
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                          )
                        : const Icon(Icons.auto_awesome, size: 18),
                    label: Text(_submitting ? s.submitting : s.submitRequest),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 24),

          // Previous Requests Header
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                s.myRequestsTitle,
                style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
              ),
              IconButton(
                icon: const Icon(Icons.refresh, size: 20),
                onPressed: _loadHistory,
                tooltip: s.retry,
              ),
            ],
          ),

          const SizedBox(height: 8),

          // Previous Requests List
          if (_loadingHistory)
            const Center(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: CircularProgressIndicator(),
              ),
            )
          else if (_myRequests.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 24),
              child: Center(
                child: Text(
                  s.noRequestsYet,
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
                ),
              ),
            )
          else
            ..._myRequests.map((req) {
              final reqId = req['id']?.toString() ?? '–';
              final text = req['requestText']?.toString() ?? '';
              final status = req['status']?.toString() ?? 'submitted';
              final lang = req['language']?.toString().toUpperCase() ?? 'BN';
              final ai = req['aiDiagnosis'] as Map<String, dynamic>?;

              final matchedServiceName = ai != null
                  ? (isBn ? (ai['serviceNameBn'] ?? ai['serviceName']) : (ai['serviceName'] ?? ai['serviceNameBn']))
                  : null;
              final isOutOfScope = ai != null &&
                  (ai['outOfScope'] == true || ai['serviceId'] == 0 || ai['isVerified'] == false);

              return Card(
                elevation: 0.5,
                margin: const EdgeInsets.only(bottom: 10),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: BorderSide(
                    color: isOutOfScope
                        ? Colors.amber.shade400
                        : (ai != null ? const Color(0xFF006A4E).withValues(alpha: 0.3) : Colors.grey.shade200),
                  ),
                ),
                child: InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () {
                    if (ai != null) {
                      _showGuidanceBottomSheet(reqId, ai);
                    }
                  },
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Row(
                              children: [
                                Text(
                                  '#REQ-$reqId',
                                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                                ),
                                const SizedBox(width: 6),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: Colors.grey.shade100,
                                    borderRadius: BorderRadius.circular(4),
                                  ),
                                  child: Text(lang, style: TextStyle(fontSize: 10, color: Colors.grey.shade700)),
                                ),
                              ],
                            ),
                            _buildStatusChip(status, auth),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(text, style: const TextStyle(fontSize: 14)),
                        if (matchedServiceName != null) ...[
                          const SizedBox(height: 10),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                            decoration: BoxDecoration(
                              color: isOutOfScope
                                  ? Colors.amber.shade50
                                  : const Color(0xFF006A4E).withValues(alpha: 0.06),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Row(
                              children: [
                                Icon(
                                  isOutOfScope ? Icons.warning_amber_rounded : Icons.auto_awesome,
                                  color: isOutOfScope ? Colors.amber.shade800 : const Color(0xFF006A4E),
                                  size: 16,
                                ),
                                const SizedBox(width: 6),
                                Expanded(
                                  child: Text(
                                    '$matchedServiceName',
                                    style: TextStyle(
                                      fontWeight: FontWeight.bold,
                                      fontSize: 12.5,
                                      color: isOutOfScope ? Colors.amber.shade900 : const Color(0xFF006A4E),
                                    ),
                                  ),
                                ),
                                Text(
                                  s.tapToViewGuidance,
                                  style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                                ),
                                const Icon(Icons.chevron_right, size: 16, color: Colors.grey),
                              ],
                            ),
                          ),
                          if (!isOutOfScope) ...[
                            const SizedBox(height: 8),
                            SizedBox(
                              width: double.infinity,
                              child: OutlinedButton.icon(
                                style: OutlinedButton.styleFrom(
                                  foregroundColor: const Color(0xFF006A4E),
                                  side: const BorderSide(color: Color(0xFF006A4E), width: 1.2),
                                  padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 12),
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                                ),
                                onPressed: () {
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder: (_) => DocumentUploadScreen(
                                        requestId: reqId,
                                        requestText: text,
                                        serviceId: (ai != null && ai['serviceId'] is int) ? ai['serviceId'] : 0,
                                        serviceName: matchedServiceName,
                                        requiredDocuments: (ai != null && ai['requiredDocuments'] is List)
                                            ? (ai['requiredDocuments'] as List).map((e) => e.toString()).toList()
                                            : [],
                                      ),
                                    ),
                                  );
                                },
                                icon: const Icon(Icons.upload_file_outlined, size: 16),
                                label: Text(
                                  s.uploadDocsBtn,
                                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
                                ),
                              ),
                            ),
                          ],
                        ],
                      ],
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }
}

/// FR6: Interactive Guidance Bottom Sheet Widget with Follow-Up Questions and Refinement
class GuidanceBottomSheetWidget extends StatefulWidget {
  final String trackingId;
  final Map<String, dynamic> initialAiDiagnosis;
  final VoidCallback onRefined;
  final void Function(int serviceId, String title)? onApplyPrerequisite;
  final String? prerequisiteForServiceName;
  final VoidCallback? onPrerequisiteCompleted;

  const GuidanceBottomSheetWidget({
    super.key,
    required this.trackingId,
    required this.initialAiDiagnosis,
    required this.onRefined,
    this.onApplyPrerequisite,
    this.prerequisiteForServiceName,
    this.onPrerequisiteCompleted,
  });

  @override
  State<GuidanceBottomSheetWidget> createState() => _GuidanceBottomSheetWidgetState();
}

class _GuidanceBottomSheetWidgetState extends State<GuidanceBottomSheetWidget> {
  late Map<String, dynamic> _ai = Map<String, dynamic>.from(widget.initialAiDiagnosis);
  final Map<String, String> _selectedAnswers = {};
  bool _refining = false;
  String? _refineError;
  Map<String, dynamic>? _checklist;
  bool _loadingChecklist = false;
  String? _loadedChecklistLang;

  @override
  void initState() {
    super.initState();
    final existing = _ai['verifiedChecklist'];
    if (existing is Map) {
      _checklist = Map<String, dynamic>.from(existing);
    }
    WidgetsBinding.instance.addPostFrameCallback((_) => _loadChecklist());
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final lang = context.read<AuthProvider>().lang;
    if (_loadedChecklistLang != null && _loadedChecklistLang != lang) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _loadChecklist());
    }
  }

  Future<void> _loadChecklist() async {
    if (!mounted) return;
    final auth = context.read<AuthProvider>();
    final lang = auth.lang;
    _loadedChecklistLang = lang;
    setState(() => _loadingChecklist = true);
    try {
      final fetched = await auth.fetchRequestChecklist(widget.trackingId);
      if (mounted && fetched != null) {
        setState(() => _checklist = fetched);
      }
    } catch (_) {
      // Non-fatal: keep existing AI guidance visible
    } finally {
      if (mounted) setState(() => _loadingChecklist = false);
    }
  }

  Future<void> _submitRefinement(AuthProvider auth) async {
    if (_selectedAnswers.isEmpty) {
      setState(() => _refineError = auth.s.selectAnswerPrompt);
      return;
    }

    setState(() {
      _refining = true;
      _refineError = null;
    });

    final rawQuestions = _ai['followUpQuestions'] as List? ?? [];
    final followUpQuestions = rawQuestions.whereType<Map>().toList();

    // Collect all question texts (including sub-questions) for accurate refinement payloads
    final questionTextMap = <String, String>{};
    for (final q in followUpQuestions) {
      final id = q['id']?.toString() ?? '';
      final text = q['question']?.toString() ?? '';
      if (id.isNotEmpty) questionTextMap[id] = text;
      final subMap = q['subQuestionsByOption'] as Map?;
      if (subMap != null) {
        subMap.forEach((_, subList) {
          if (subList is List) {
            for (final sq in subList) {
              if (sq is Map) {
                final sqId = sq['id']?.toString() ?? '';
                final sqText = sq['question']?.toString() ?? '';
                if (sqId.isNotEmpty) questionTextMap[sqId] = sqText;
              }
            }
          }
        });
      }
    }

    final answersList = _selectedAnswers.entries.map((entry) {
      final qId = entry.key;
      final answer = entry.value;
      final questionText = questionTextMap[qId] ?? qId;
      return {
        'questionId': qId,
        'question': questionText,
        'answer': answer,
      };
    }).toList();

    try {
      final res = await auth.submitFollowUpAnswer(widget.trackingId, answersList);
      if (!mounted) return;

      final updatedReq = res['request'] as Map<String, dynamic>?;
      final newAi = updatedReq?['aiDiagnosis'] as Map<String, dynamic>?;

      if (newAi != null) {
        setState(() {
          _ai = Map<String, dynamic>.from(newAi);
          if (newAi['verifiedChecklist'] is Map) {
            _checklist = Map<String, dynamic>.from(newAi['verifiedChecklist'] as Map);
          }
          _selectedAnswers.clear();
        });
      }

      widget.onRefined();

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(auth.s.guidanceRefinedSuccess),
          backgroundColor: const Color(0xFF006A4E),
          behavior: SnackBarBehavior.floating,
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _refineError = e.toString());
    } finally {
      if (mounted) setState(() => _refining = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final s = auth.s;
    final isBn = auth.lang == 'bn';

    final serviceName = isBn
        ? (_ai['serviceNameBn'] ?? _ai['serviceName'] ?? '')
        : (_ai['serviceName'] ?? _ai['serviceNameBn'] ?? '');
    final isOutOfScope = _ai['outOfScope'] == true || _ai['serviceId'] == 0 || _ai['isVerified'] == false;
    final confidence = ((_ai['confidence'] ?? 0.9) * 100).toInt();
    final summary = _ai['summary']?.toString() ?? '';
    final docs = (_ai['requiredDocuments'] as List? ?? []).map((e) => e.toString()).toList();

    final rawQuestions = _ai['followUpQuestions'] as List? ?? [];
    final followUpQuestions = rawQuestions.whereType<Map>().toList();

    final isRefined = _ai['refined'] == true || _ai['clarifiedDetails'] != null;
    final clarifiedDetails = _ai['clarifiedDetails'] as List? ?? [];

    return DraggableScrollableSheet(
      initialChildSize: 0.88,
      maxChildSize: 0.95,
      minChildSize: 0.5,
      expand: false,
      builder: (_, scrollController) => ListView(
        controller: scrollController,
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 30),
        children: [
          // Drag handle
          Center(
            child: Container(
              width: 40,
              height: 4,
              margin: const EdgeInsets.only(bottom: 16),
              decoration: BoxDecoration(
                color: Colors.grey.shade300,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),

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

          // Top Header: AI Badge / Refined Badge & Tracking ID
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: (isRefined ? Colors.green : const Color(0xFF006A4E)).withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      isRefined ? Icons.verified : Icons.auto_awesome,
                      color: isRefined ? Colors.green.shade800 : const Color(0xFF006A4E),
                      size: 16,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      isRefined ? s.refinedBadge : s.aiPoweredBadge,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: isRefined ? Colors.green.shade800 : const Color(0xFF006A4E),
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                '#REQ-${widget.trackingId}',
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.grey),
              ),
            ],
          ),

          const SizedBox(height: 16),

          // Identified Service Card
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: const Color(0xFF006A4E).withValues(alpha: 0.06),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFF006A4E).withValues(alpha: 0.25)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  s.identifiedService,
                  style: TextStyle(fontSize: 12, color: Colors.grey.shade700, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        serviceName,
                        style: const TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                          color: Color(0xFF006A4E),
                        ),
                      ),
                    ),
                    if (!isOutOfScope)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: Colors.green.shade100,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          '$confidence% ${s.matchConfidence}',
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.green.shade900),
                        ),
                      ),
                  ],
                ),
                if (summary.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Text(
                    summary,
                    style: TextStyle(fontSize: 14, color: Colors.grey.shade800, height: 1.4),
                  ),
                ],
              ],
            ),
          ),

          // Refined summary banner if already answered
          if (isRefined && clarifiedDetails.isNotEmpty) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.green.shade50,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.green.shade300),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.check_circle, color: Color(0xFF006A4E), size: 16),
                      const SizedBox(width: 6),
                      Text(
                        s.guidanceRefinedSuccess,
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5, color: Color(0xFF006A4E)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  ...clarifiedDetails.map((detail) {
                    final q = (detail is Map ? (detail['question'] ?? '') : '').toString();
                    final a = (detail is Map ? (detail['answer'] ?? '') : '').toString();
                    return Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Text(
                        '• ${q.isNotEmpty ? '$q: ' : ''}$a',
                        style: TextStyle(fontSize: 12, color: Colors.grey.shade800),
                      ),
                    );
                  }),
                ],
              ),
            ),
          ],

          // FR6: Interactive Follow-up Questions Card
          if (followUpQuestions.isNotEmpty) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFFF0FDF4), // light emerald
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFF006A4E).withValues(alpha: 0.35), width: 1.5),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: const Color(0xFF006A4E).withValues(alpha: 0.12),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.help_outline_rounded, color: Color(0xFF006A4E), size: 18),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              s.followUpTitle,
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 14.5,
                                color: Color(0xFF006A4E),
                              ),
                            ),
                            Text(
                              s.followUpSubtitle,
                              style: TextStyle(fontSize: 11.5, color: Colors.grey.shade700),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  const Divider(height: 1, thickness: 0.8),
                  const SizedBox(height: 10),

                  // Questions & Choice Chips
                  ...followUpQuestions.map((q) {
                    final qId = q['id']?.toString() ?? 'q1';
                    final qText = q['question']?.toString() ?? '';
                    final options = (q['options'] as List? ?? []).map((e) => e.toString()).toList();
                    final selectedVal = _selectedAnswers[qId];

                    // Check for dynamic sub-questions based on selected option (e.g. Final NID Question Bank)
                    final subQuestionsMap = q['subQuestionsByOption'] as Map?;
                    List<dynamic>? activeSubQuestions;
                    if (subQuestionsMap != null && selectedVal != null) {
                      activeSubQuestions = subQuestionsMap[selectedVal] as List?;
                    }

                    return Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            qText,
                            style: const TextStyle(
                              fontWeight: FontWeight.w600,
                              fontSize: 13,
                              color: Colors.black87,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Wrap(
                            spacing: 8,
                            runSpacing: 4,
                            children: options.map((opt) {
                              final isSelected = selectedVal == opt;
                              return ChoiceChip(
                                label: Text(
                                  opt,
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                                    color: isSelected ? Colors.white : Colors.black87,
                                  ),
                                ),
                                selected: isSelected,
                                selectedColor: const Color(0xFF006A4E),
                                backgroundColor: Colors.white,
                                side: BorderSide(
                                  color: isSelected ? const Color(0xFF006A4E) : Colors.grey.shade300,
                                ),
                                onSelected: (bool selected) {
                                  setState(() {
                                    if (selected) {
                                      _selectedAnswers[qId] = opt;
                                    } else {
                                      _selectedAnswers.remove(qId);
                                      // Clean any previous sub-answers if parent question changed
                                      if (subQuestionsMap != null) {
                                        subQuestionsMap.forEach((_, subs) {
                                          if (subs is List) {
                                            for (final sq in subs) {
                                              if (sq is Map && sq['id'] != null) {
                                                _selectedAnswers.remove(sq['id'].toString());
                                              }
                                            }
                                          }
                                        });
                                      }
                                    }
                                  });
                                },
                              );
                            }).toList(),
                          ),
                          if (activeSubQuestions != null && activeSubQuestions.isNotEmpty) ...[
                            const SizedBox(height: 10),
                            Container(
                              margin: const EdgeInsets.only(top: 4, left: 4),
                              padding: const EdgeInsets.fromLTRB(12, 10, 10, 10),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(10),
                                border: Border(
                                  left: const BorderSide(color: Color(0xFF006A4E), width: 3.5),
                                  top: BorderSide(color: Colors.grey.shade200),
                                  right: BorderSide(color: Colors.grey.shade200),
                                  bottom: BorderSide(color: Colors.grey.shade200),
                                ),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: activeSubQuestions.whereType<Map>().map((sq) {
                                  final sqId = sq['id']?.toString() ?? 'sq1';
                                  final sqText = sq['question']?.toString() ?? '';
                                  final sqOptions = (sq['options'] as List? ?? []).map((e) => e.toString()).toList();
                                  final sqSelected = _selectedAnswers[sqId];

                                  return Padding(
                                    padding: const EdgeInsets.only(bottom: 10),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          sqText,
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w600,
                                            fontSize: 12.5,
                                            color: Colors.black87,
                                          ),
                                        ),
                                        const SizedBox(height: 5),
                                        Wrap(
                                          spacing: 6,
                                          runSpacing: 4,
                                          children: sqOptions.map((sopt) {
                                            final isSqSelected = sqSelected == sopt;
                                            return ChoiceChip(
                                              label: Text(
                                                sopt,
                                                style: TextStyle(
                                                  fontSize: 11.5,
                                                  fontWeight: isSqSelected ? FontWeight.bold : FontWeight.normal,
                                                  color: isSqSelected ? Colors.white : Colors.black87,
                                                ),
                                              ),
                                              selected: isSqSelected,
                                              selectedColor: const Color(0xFF006A4E),
                                              backgroundColor: Colors.grey.shade50,
                                              side: BorderSide(
                                                color: isSqSelected ? const Color(0xFF006A4E) : Colors.grey.shade300,
                                              ),
                                              onSelected: (bool selected) {
                                                setState(() {
                                                  if (selected) {
                                                    _selectedAnswers[sqId] = sopt;
                                                  } else {
                                                    _selectedAnswers.remove(sqId);
                                                  }
                                                });
                                              },
                                            );
                                          }).toList(),
                                        ),
                                      ],
                                    ),
                                  );
                                }).toList(),
                              ),
                            ),
                          ],
                        ],
                      ),
                    );
                  }),

                  if (_refineError != null) ...[
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Text(
                        _refineError!,
                        style: const TextStyle(color: Colors.red, fontSize: 12, fontWeight: FontWeight.w500),
                      ),
                    ),
                  ],

                  // Refine action button
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: const Color(0xFF006A4E),
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      onPressed: _refining ? null : () => _submitRefinement(auth),
                      icon: _refining
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                            )
                          : const Icon(Icons.tune_rounded, size: 18),
                      label: Text(
                        _refining ? s.refining : s.refineGuidance,
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],

          const SizedBox(height: 20),

          // FR7: Verified Document, Fee, and Office Checklist from Verified Database
          if (_loadingChecklist) ...[
            const Center(
              child: Padding(
                padding: EdgeInsets.symmetric(vertical: 12),
                child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF006A4E)),
              ),
            ),
          ] else if (_checklist != null) ...[
            _buildVerifiedChecklistSection(_checklist!, s, isBn),
            const SizedBox(height: 20),
          ],

          // Upload Documents shortcut (required documents & step-by-step plan are shown on the next screens)
          if (docs.isNotEmpty) ...[
            SizedBox(
              width: double.infinity,
              child: FilledButton.tonalIcon(
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFF006A4E).withValues(alpha: 0.12),
                  foregroundColor: const Color(0xFF006A4E),
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                onPressed: () async {
                  final navigator = Navigator.of(context);
                  final onDone = widget.onPrerequisiteCompleted;
                  final prereqFor = widget.prerequisiteForServiceName;
                  navigator.pop();
                  final result = await navigator.push(
                    MaterialPageRoute(
                      builder: (_) => DocumentUploadScreen(
                        requestId: widget.trackingId,
                        requestText: '',
                        serviceId: _ai['serviceId'] ?? 0,
                        serviceName: serviceName,
                        requiredDocuments: docs,
                        prerequisiteForServiceName: prereqFor,
                      ),
                    ),
                  );
                  if (result is Map && result['prerequisiteCompleted'] == true) {
                    onDone?.call();
                  }
                },
                icon: const Icon(Icons.upload_file_outlined, size: 18),
                label: Text(
                  s.uploadDocsBtn,
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                ),
              ),
            ),
          ],

          const SizedBox(height: 20),

          // Close Button
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFF006A4E),
              padding: const EdgeInsets.symmetric(vertical: 14),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            onPressed: () => Navigator.pop(context),
            child: Text(s.close),
          ),
        ],
      ),
    );
  }

  Widget _buildVerifiedChecklistSection(Map<String, dynamic> checklist, S s, bool isBn) {
    final isVerified = checklist['isVerified'] == true;
    final notVerifiedMsg = checklist['notVerifiedMessage']?.toString() ?? '';
    final caseType = checklist['caseType']?.toString() ?? 'new';
    final docs = (checklist['documents'] as List? ?? []).whereType<Map>().toList();
    final fees = (checklist['fees'] as List? ?? []).whereType<Map>().toList();
    final offices = (checklist['offices'] as List? ?? []).whereType<Map>().toList();
    final verification = (checklist['verification'] as Map?) ?? {};
    final sourceName = verification['sourceName']?.toString() ?? '';
    final sourceLink = verification['sourceLink']?.toString() ?? '';
    final lastVerifiedAt = verification['lastVerifiedAt']?.toString() ?? '';

    if (!isVerified) {
      return Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.amber.shade50,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.amber.shade400),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(Icons.warning_amber_rounded, color: Colors.amber.shade800, size: 22),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    s.notVerifiedTitle,
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 13.5,
                      color: Colors.amber.shade900,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    notVerifiedMsg,
                    style: TextStyle(fontSize: 12.5, color: Colors.grey.shade800, height: 1.35),
                  ),
                ],
              ),
            ),
          ],
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFF006A4E).withValues(alpha: 0.35), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.verified_rounded, color: Color(0xFF006A4E), size: 20),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  s.verifiedChecklistTitle,
                  style: const TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF006A4E),
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: const Color(0xFF006A4E).withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  '${s.caseTypeLabel} ${caseType.toUpperCase()}',
                  style: const TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF006A4E),
                  ),
                ),
              ),
            ],
          ),
          const Divider(height: 18),

          // Verified Documents
          ...docs.map((doc) {
            final name = doc['name']?.toString() ?? '';
            final isMandatory = doc['isMandatory'] == true;
            final notes = doc['notes']?.toString() ?? '';
            return Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(
                    isMandatory ? Icons.check_box_rounded : Icons.check_box_outline_blank_rounded,
                    color: isMandatory ? const Color(0xFF006A4E) : Colors.grey.shade600,
                    size: 18,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                name,
                                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: isMandatory ? Colors.red.shade50 : Colors.grey.shade100,
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: Text(
                                isMandatory ? s.mandatoryBadge : s.optionalBadge,
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w600,
                                  color: isMandatory ? Colors.red.shade700 : Colors.grey.shade700,
                                ),
                              ),
                            ),
                          ],
                        ),
                        if (notes.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 2),
                            child: Text(
                              notes,
                              style: TextStyle(fontSize: 11.5, color: Colors.grey.shade600),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            );
          }),

          // Official Fees
          if (fees.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              s.officialFeesTitle,
              style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.bold, color: Colors.black87),
            ),
            const SizedBox(height: 6),
            ...fees.map((fee) {
              final label = fee['label']?.toString() ?? '';
              final desc = fee['description']?.toString() ?? '';
              return Container(
                margin: const EdgeInsets.only(bottom: 6),
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: const Color(0xFFF0FDF4),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF006A4E),
                      ),
                    ),
                    if (desc.isNotEmpty) ...[
                      const SizedBox(height: 3),
                      Text(desc, style: TextStyle(fontSize: 12, color: Colors.grey.shade800, height: 1.3)),
                    ],
                  ],
                ),
              );
            }),
          ],

          // Responsible Office
          if (offices.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              s.responsibleOfficeTitle,
              style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.bold, color: Colors.black87),
            ),
            const SizedBox(height: 6),
            ...offices.map((office) {
              final name = office['name']?.toString() ?? '';
              final address = office['address']?.toString() ?? '';
              final contact = office['contactInfo']?.toString() ?? '';
              return Container(
                margin: const EdgeInsets.only(bottom: 6),
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: Colors.grey.shade50,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: Colors.grey.shade200),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(name, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold)),
                    if (address.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text(address, style: TextStyle(fontSize: 11.5, color: Colors.grey.shade700)),
                      ),
                    if (contact.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text(
                          contact,
                          style: const TextStyle(fontSize: 11.5, color: Color(0xFF006A4E), fontWeight: FontWeight.w600),
                        ),
                      ),
                  ],
                ),
              );
            }),
          ],

          // FR28: Cross-Service Prerequisites
          if ((checklist['prerequisites'] as List? ?? []).isNotEmpty) ...[
            const SizedBox(height: 10),
            PrerequisitesCard(
              prerequisites: (checklist['prerequisites'] as List)
                  .whereType<Map>()
                  .map((e) => Map<String, dynamic>.from(e))
                  .toList(),
              strings: s,
              isBn: isBn,
              onApplyService: widget.onApplyPrerequisite,
            ),
          ],

          // Verification Footer (Source Name, Link & Last Verification Date)
          if (sourceName.isNotEmpty || sourceLink.isNotEmpty || lastVerifiedAt.isNotEmpty) ...[
            const Divider(height: 16),
            if (sourceName.isNotEmpty)
              Text(
                '${s.verifiedSourceLabel} $sourceName',
                style: TextStyle(fontSize: 11.5, color: Colors.grey.shade700, fontWeight: FontWeight.w600),
              ),
            if (sourceLink.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: InkWell(
                  onTap: () async {
                    final uri = Uri.tryParse(sourceLink);
                    if (uri != null && await canLaunchUrl(uri)) {
                      await launchUrl(
                        uri,
                        mode: LaunchMode.platformDefault,
                        webOnlyWindowName: '_blank',
                      );
                    }
                  },
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Flexible(
                        child: Text(
                          sourceLink,
                          style: const TextStyle(
                            fontSize: 11.5,
                            color: Colors.blue,
                            decoration: TextDecoration.underline,
                          ),
                        ),
                      ),
                      const SizedBox(width: 4),
                      const Icon(Icons.open_in_new_rounded, size: 13, color: Colors.blue),
                    ],
                  ),
                ),
              ),
            if (lastVerifiedAt.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 2),
                child: Text(
                  '${s.lastVerifiedLabel} $lastVerifiedAt',
                  style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                ),
              ),
          ],
        ],
      ),
    );
  }
}
