import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../l10n/strings.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';

/// FR8-FR10: Verified Knowledge Base Q&A Screen
/// - FR8: Answers strictly from verified SERVICE_RECORD entries
/// - FR9: Displays source name, clickable official link, and last verification date
/// - FR10: Displays "Not Verified" without guessing when no matching record exists
class AskQuestionScreen extends StatefulWidget {
  const AskQuestionScreen({super.key, this.onOpenCatalog});

  final VoidCallback? onOpenCatalog;

  @override
  State<AskQuestionScreen> createState() => _AskQuestionScreenState();
}

class _AskQuestionScreenState extends State<AskQuestionScreen> {
  final _controller = TextEditingController();
  bool _loading = false;
  String? _error;
  Map<String, dynamic>? _currentQa;
  List<Map<String, dynamic>> _history = [];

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
    try {
      final list = await context.read<AuthProvider>().fetchQaHistory();
      if (mounted) setState(() => _history = list);
    } catch (_) {}
  }

  Future<void> _submitQuestion() async {
    final q = _controller.text.trim();
    if (q.length < 3) {
      setState(() => _error = context.read<AuthProvider>().s.reqField);
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final qa = await context.read<AuthProvider>().askVerifiedQuestion(q);
      if (!mounted) return;
      setState(() {
        _currentQa = qa;
        _history = [qa, ..._history.where((h) => h['id'] != qa['id'])];
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } catch (_) {
      if (mounted) setState(() => _error = context.read<AuthProvider>().s.networkError);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final s = auth.s;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(
          s.askQaTitle,
          style: const TextStyle(fontSize: 19, fontWeight: FontWeight.bold, color: Color(0xFF006A4E)),
        ),
        const SizedBox(height: 4),
        Text(
          s.askQaSubtitle,
          style: TextStyle(fontSize: 13, color: Colors.grey.shade700),
        ),
        const SizedBox(height: 14),

        // Sample quick questions
        Wrap(
          spacing: 8,
          runSpacing: 6,
          children: [s.qaSample1, s.qaSample2, s.qaSample3].map((sample) {
            return ActionChip(
              label: Text(sample, style: const TextStyle(fontSize: 12)),
              backgroundColor: const Color(0xFFF0FDF4),
              side: BorderSide(color: const Color(0xFF006A4E).withValues(alpha: 0.3)),
              onPressed: () {
                _controller.text = sample;
                _submitQuestion();
              },
            );
          }).toList(),
        ),
        const SizedBox(height: 12),

        // Question Input
        TextField(
          controller: _controller,
          maxLines: 3,
          minLines: 2,
          decoration: InputDecoration(
            hintText: s.askQaHint,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFF006A4E), width: 1.5),
            ),
            errorText: _error,
          ),
        ),
        const SizedBox(height: 10),

        SizedBox(
          width: double.infinity,
          child: FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFF006A4E),
              padding: const EdgeInsets.symmetric(vertical: 13),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            onPressed: _loading ? null : _submitQuestion,
            icon: _loading
                ? const SizedBox(
                    width: 16,
                    height: 16,
                    child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                  )
                : const Icon(Icons.verified_user_rounded, size: 18),
            label: Text(
              _loading ? s.askingQa : s.askQaBtn,
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
          ),
        ),

        if (_currentQa != null) ...[
          const SizedBox(height: 18),
          _buildAnswerCard(_currentQa!, s),
        ],

        if (_history.isNotEmpty) ...[
          const SizedBox(height: 24),
          Text(
            s.qaHistoryTitle,
            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),
          ..._history.take(5).map((item) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _buildAnswerCard(item, s, compact: true),
              )),
        ],
      ],
    );
  }

  Future<void> _reportWrongAnswer(Map<String, dynamic> qa, S s) async {
    final auth = context.read<AuthProvider>();
    final messenger = ScaffoldMessenger.of(context);
    try {
      await auth.submitQaFeedback(
        answerId: qa['id'],
        question: qa['question']?.toString() ?? '',
        answer: qa['answer']?.toString() ?? '',
        reason: 'User flagged as wrong answer',
      );
      messenger.showSnackBar(SnackBar(content: Text(s.wrongAnswerThanks)));
    } catch (_) {
      messenger.showSnackBar(SnackBar(content: Text(s.networkError)));
    }
  }

  Widget _buildAnswerCard(Map<String, dynamic> qa, S s, {bool compact = false}) {
    final isVerified = qa['isVerified'] == true;
    final question = qa['question']?.toString() ?? '';
    final answer = qa['answer']?.toString() ?? '';
    final sources = (qa['sources'] as List? ?? []).whereType<Map>().toList();
    final disclaimer = qa['disclaimer']?.toString() ?? '';

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: isVerified ? Colors.white : Colors.amber.shade50,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: isVerified ? const Color(0xFF006A4E).withValues(alpha: 0.35) : Colors.amber.shade400,
          width: 1.2,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                isVerified ? Icons.verified_rounded : Icons.warning_amber_rounded,
                size: 18,
                color: isVerified ? const Color(0xFF006A4E) : Colors.amber.shade800,
              ),
              const SizedBox(width: 6),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: isVerified ? const Color(0xFFF0FDF4) : Colors.amber.shade100,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  isVerified ? s.verifiedAnswerBadge : s.unverifiedAnswerBadge,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: isVerified ? const Color(0xFF006A4E) : Colors.amber.shade900,
                  ),
                ),
              ),
            ],
          ),
          if (question.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              question,
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Colors.black87),
            ),
          ],
          const SizedBox(height: 6),
          Text(
            answer,
            style: TextStyle(fontSize: compact ? 12.5 : 13.5, color: Colors.grey.shade900, height: 1.4),
          ),

          // FR9: Source Name, Clickable Official Link, Last Verification Date
          if (sources.isNotEmpty) ...[
            const Divider(height: 18),
            ...sources.map((src) {
              final sourceName = src['sourceName']?.toString() ?? '';
              final officialLink = src['officialLink']?.toString() ?? '';
              final verificationDate = src['verificationDate']?.toString() ?? '';
              return Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (sourceName.isNotEmpty)
                      Text(
                        '${s.verifiedSourceLabel} $sourceName',
                        style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: Colors.grey.shade700),
                      ),
                    if (officialLink.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: InkWell(
                          onTap: () async {
                            final uri = Uri.tryParse(officialLink);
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
                                  officialLink,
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
                    if (verificationDate.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text(
                          '${s.lastVerifiedLabel} $verificationDate',
                          style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                        ),
                      ),
                  ],
                ),
              );
            }),
          ],

          if (!compact && disclaimer.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(
              disclaimer,
              style: TextStyle(fontSize: 11, color: Colors.grey.shade600, fontStyle: FontStyle.italic),
            ),
          ],
          if (!compact) ...[
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 4,
              children: [
                if (!isVerified && widget.onOpenCatalog != null)
                  OutlinedButton.icon(
                    onPressed: widget.onOpenCatalog,
                    icon: const Icon(Icons.grid_view_rounded, size: 15),
                    label: Text(s.browseCatalogBtn, style: const TextStyle(fontSize: 12)),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: const Color(0xFF006A4E),
                      side: const BorderSide(color: Color(0xFF006A4E)),
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      minimumSize: Size.zero,
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                  ),
                if (isVerified)
                  TextButton.icon(
                    onPressed: () => _reportWrongAnswer(qa, s),
                    icon: Icon(Icons.flag_outlined, size: 14, color: Colors.grey.shade700),
                    label: Text(
                      s.wrongAnswerBtn,
                      style: TextStyle(fontSize: 12, color: Colors.grey.shade700),
                    ),
                    style: TextButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      minimumSize: Size.zero,
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
