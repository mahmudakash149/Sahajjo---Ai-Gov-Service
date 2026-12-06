import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../l10n/strings.dart';
import '../services/api_service.dart';

class AuthProvider extends ChangeNotifier {
  AuthProvider({ApiService? api}) : _api = api ?? ApiService();

  final ApiService _api;
  // Token lives in Android Keystore-backed encrypted storage, not plain prefs.
  final _storage = const FlutterSecureStorage();
  static const _tokenKey = 'sahajjo_token';

  String? _token;
  Map<String, dynamic>? _user;
  String _lang = 'bn';
  bool _initialising = true;

  bool get initialising => _initialising;
  bool get isAuthenticated => _token != null && _user != null;
  bool get isAdmin => _user != null && _user!['role'] == 'admin';
  Map<String, dynamic>? get user => _user;
  String get lang => _lang;
  S get s => S(_lang);

  void setLanguage(String lang) {
    _lang = lang;
    notifyListeners();
  }

  /// Restore session on app start.
  Future<void> init() async {
    try {
      final saved = await _storage.read(key: _tokenKey);
      if (saved != null) {
        final res = await _api.me(saved);
        _token = saved;
        _user = Map<String, dynamic>.from(res['user']);
        _lang = _user!['preferredLanguage'] ?? _lang;
      }
    } catch (_) {
      await _storage.delete(key: _tokenKey);
      _token = null;
      _user = null;
    }
    _initialising = false;
    notifyListeners();
  }

  Future<void> _startSession(Map<String, dynamic> res) async {
    _token = res['token'] as String;
    _user = Map<String, dynamic>.from(res['user']);
    _lang = _user!['preferredLanguage'] ?? _lang;
    await _storage.write(key: _tokenKey, value: _token);
    notifyListeners();
  }

  Future<void> login(String identifier, String password) async =>
      _startSession(await _api.login(identifier.trim(), password));

  Future<Map<String, dynamic>> sendOtp(String phone) async =>
      await _api.sendOtp(phone.trim());

  Future<void> loginWithOtp(String phone, String otp) async =>
      _startSession(await _api.verifyOtp(phone.trim(), otp.trim()));

  // Password Reset / Change Password flow
  Future<Map<String, dynamic>> verifyResetOtp(String phone, String otp) async =>
      await _api.verifyResetOtp(phone.trim(), otp.trim());

  Future<Map<String, dynamic>> resetPassword({
    required String phone,
    String? resetToken,
    String? otp,
    required String newPassword,
    required String confirmPassword,
  }) async =>
      await _api.resetPassword(
        phone: phone.trim(),
        resetToken: resetToken,
        otp: otp?.trim(),
        newPassword: newPassword,
        confirmPassword: confirmPassword,
      );

  Future<void> register({
    required String fullName,
    required String phone,
    String? email,
    required String password,
    required String confirmPassword,
    required bool consent,
  }) async =>
      _startSession(await _api.register(
        fullName: fullName.trim(),
        phone: phone,
        email: email?.trim(),
        password: password,
        confirmPassword: confirmPassword,
        preferredLanguage: _lang,
        consent: consent,
      ));

  /// FR3: load the service catalog (optionally filtered by a search text).
  Future<List<Map<String, dynamic>>> fetchServices(String query) async {
    if (_token == null) return [];
    final res = await _api.services(_token!, query);
    return (res['services'] as List).map((e) => Map<String, dynamic>.from(e)).toList();
  }

  /// FR4: Citizen Service Request submission
  Future<Map<String, dynamic>> submitServiceRequest(String text) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.submitServiceRequest(_token!, text, language: _lang);
  }

  /// FR6: Submit follow-up answers to refine guidance
  Future<Map<String, dynamic>> submitFollowUpAnswer(dynamic requestId, dynamic answers) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.submitFollowUpAnswer(_token!, requestId, answers, language: _lang);
  }

  /// FR4: Load citizen's submitted requests
  Future<List<Map<String, dynamic>>> fetchMyRequests() async {
    if (_token == null) return [];
    return await _api.getMyServiceRequests(_token!);
  }

  /// FR7: Fetch verified document, fee & office checklist for a request
  Future<Map<String, dynamic>?> fetchRequestChecklist(dynamic requestId, {String? caseType}) async {
    if (_token == null) return null;
    final res = await _api.getRequestChecklist(
      _token!,
      requestId,
      language: _lang,
      caseType: caseType,
    );
    final checklist = res['checklist'];
    return checklist is Map ? Map<String, dynamic>.from(checklist) : null;
  }

  /// FR8-FR10: Ask a verified knowledge-base question
  Future<Map<String, dynamic>> askVerifiedQuestion(String question) async {
    if (_token == null) throw ApiException('Not authenticated');
    final res = await _api.askVerifiedQuestion(_token!, question, language: _lang);
    return Map<String, dynamic>.from(res['qa'] as Map);
  }

  Future<List<Map<String, dynamic>>> fetchQaHistory() async {
    if (_token == null) return [];
    return await _api.getQaHistory(_token!);
  }

  /// FR11-FR15: Document upload, OCR & readiness check
  Future<List<Map<String, dynamic>>> fetchRequestDocuments(String requestId) async {
    if (_token == null) return [];
    return await _api.getRequestDocuments(_token!, requestId);
  }

  Future<Map<String, dynamic>> uploadDocument({
    required String requestId,
    required String docType,
    required String fileName,
    required List<int> bytes,
    required String mimeType,
  }) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.uploadDocument(
      _token!,
      requestId: requestId,
      docType: docType,
      fileName: fileName,
      bytes: bytes,
      mimeType: mimeType,
      language: _lang,
    );
  }

  Future<void> deleteDocument(dynamic docId) async {
    if (_token == null) throw ApiException('Not authenticated');
    await _api.deleteDocument(_token!, docId);
  }

  Future<Map<String, dynamic>> submitQaFeedback({
    dynamic answerId,
    required String question,
    required String answer,
    String? reason,
  }) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.submitQaFeedback(
      _token!,
      answerId: answerId,
      question: question,
      answer: answer,
      reason: reason,
    );
  }

  Future<Map<String, dynamic>> generateReadinessReport({
    required String requestId,
    required List<String> requiredDocuments,
  }) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.getReadinessReport(
      _token!,
      requestId,
      requiredDocuments: requiredDocuments,
    );
  }

  // FR27 Admin Methods
  Future<List<Map<String, dynamic>>> fetchAdminRecords({
    int? serviceId,
    String status = 'all',
    String query = '',
  }) async {
    if (_token == null) return [];
    return await _api.getAdminRecords(_token!, serviceId: serviceId, status: status, query: query);
  }

  Future<Map<String, dynamic>> createAdminRecord(Map<String, dynamic> payload) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.createAdminRecord(_token!, payload);
  }

  Future<Map<String, dynamic>> updateAdminRecord(dynamic id, Map<String, dynamic> payload) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.updateAdminRecord(_token!, id, payload);
  }

  Future<Map<String, dynamic>> setAdminRecordStatus(dynamic id, String status) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.setAdminRecordStatus(_token!, id, status);
  }

  Future<List<Map<String, dynamic>>> fetchAdminFeedback() async {
    if (_token == null) return [];
    return await _api.getAdminFeedback(_token!);
  }

  Future<Map<String, dynamic>> reviewAdminFeedback(dynamic id) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.reviewAdminFeedback(_token!, id);
  }

  Future<Map<String, dynamic>> fetchAdminUsers() async {
    if (_token == null) return {'summary': {}, 'users': []};
    return await _api.getAdminUsers(_token!);
  }

  Future<void> updateAdminUserRole({required dynamic userId, required String role}) async {
    if (_token == null) throw ApiException('Not authenticated');
    await _api.updateAdminUserRole(_token!, userId: userId, role: role);
  }

  Future<void> toggleAdminUserLock({required dynamic userId, required bool locked}) async {
    if (_token == null) throw ApiException('Not authenticated');
    await _api.toggleAdminUserLock(_token!, userId: userId, locked: locked);
  }

  Future<Map<String, dynamic>> fetchAdminChecklists({int? serviceId, String? caseType}) async {
    if (_token == null) return {'documents': [], 'fees': [], 'offices': []};
    return await _api.getAdminChecklists(_token!, serviceId: serviceId, caseType: caseType);
  }

  Future<void> saveAdminChecklistDoc({dynamic id, required Map<String, dynamic> payload}) async {
    if (_token == null) throw ApiException('Not authenticated');
    await _api.saveAdminChecklistDoc(_token!, id: id, payload: payload);
  }

  Future<void> deleteAdminChecklistDoc(dynamic id) async {
    if (_token == null) throw ApiException('Not authenticated');
    await _api.deleteAdminChecklistDoc(_token!, id);
  }

  Future<void> saveAdminChecklistFee({dynamic id, required Map<String, dynamic> payload}) async {
    if (_token == null) throw ApiException('Not authenticated');
    await _api.saveAdminChecklistFee(_token!, id: id, payload: payload);
  }

  Future<void> saveAdminChecklistOffice({dynamic id, required Map<String, dynamic> payload}) async {
    if (_token == null) throw ApiException('Not authenticated');
    await _api.saveAdminChecklistOffice(_token!, id: id, payload: payload);
  }

  Future<List<Map<String, dynamic>>> fetchAdminUnverifiedQuestions() async {
    if (_token == null) return [];
    return await _api.getAdminUnverifiedQuestions(_token!);
  }

  Future<void> updateProfile({
    required String fullName,
    required String phone,
    String? email,
    required String preferredLanguage,
    String? currentPassword,
    String? newPassword,
    String? confirmNewPassword,
  }) async {
    if (_token == null) throw ApiException('Not authenticated');
    final res = await _api.updateProfile(
      _token!,
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email?.trim(),
      preferredLanguage: preferredLanguage,
      currentPassword: currentPassword,
      newPassword: newPassword,
      confirmNewPassword: confirmNewPassword,
    );
    if (res['user'] is Map) {
      _user = Map<String, dynamic>.from(res['user'] as Map);
      _lang = _user?['preferredLanguage']?.toString() ?? preferredLanguage;
      notifyListeners();
    }
  }

  /// FR16-FR19: Personal Plan, Progress Tracking, Next Action & Reminders
  Future<Map<String, dynamic>> generatePlan({
    dynamic requestId,
    int serviceId = 0,
    String? serviceNameBn,
    String? serviceNameEn,
    String caseType = 'new',
    Map<String, dynamic>? userAnswers,
    List<dynamic>? uploadedDocs,
    Map<String, dynamic>? readinessReport,
    bool regenerate = false,
  }) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.generatePlan(
      _token!,
      requestId: requestId,
      serviceId: serviceId,
      serviceNameBn: serviceNameBn,
      serviceNameEn: serviceNameEn,
      caseType: caseType,
      userAnswers: userAnswers,
      uploadedDocs: uploadedDocs,
      readinessReport: readinessReport,
      regenerate: regenerate,
    );
  }

  Future<List<Map<String, dynamic>>> fetchMyPlans() async {
    if (_token == null) return [];
    return await _api.getMyPlans(_token!);
  }

  Future<Map<String, dynamic>> fetchPlanByRequest(dynamic requestId) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.getPlanByRequest(_token!, requestId);
  }

  Future<Map<String, dynamic>> togglePlanStep({
    required dynamic planId,
    required dynamic stepId,
    required bool isCompleted,
  }) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.togglePlanStep(
      _token!,
      planId: planId,
      stepId: stepId,
      isCompleted: isCompleted,
      language: _lang,
    );
  }

  Future<Map<String, dynamic>> updatePlanSettings({
    required dynamic planId,
    String? referenceNumber,
    bool? notificationsEnabled,
  }) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.updatePlanSettings(
      _token!,
      planId: planId,
      referenceNumber: referenceNumber,
      notificationsEnabled: notificationsEnabled,
    );
  }

  Future<Map<String, dynamic>> completePlan(dynamic planId) async {
    if (_token == null) throw ApiException('Not authenticated');
    return await _api.completePlan(_token!, planId);
  }

  /// FR30: Delete all uploaded documents for current user
  Future<void> deleteAllMyDocuments() async {
    if (_token == null) throw ApiException('Not authenticated');
    await _api.deleteAllMyDocuments(_token!);
  }

  Future<void> logout() async {
    await _storage.delete(key: _tokenKey);
    _token = null;
    _user = null;
    notifyListeners();
  }

  Future<void> deleteAccount() async {
    if (_token == null) return;
    await _api.deleteAccount(_token!);
    await logout();
  }
}
