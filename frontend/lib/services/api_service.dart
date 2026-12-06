import 'dart:convert';
import 'dart:async';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:http/http.dart' as http;
import '../config.dart';

class ApiException implements Exception {
  final int? status;
  final String message;
  final Map<String, String> fieldErrors;
  ApiException(this.message, {this.status, this.fieldErrors = const {}});
  @override
  String toString() => message;
}

class ApiService {
  static const _timeout = Duration(seconds: 15);
  static const _json = {'Content-Type': 'application/json'};

  Uri _u(String path) => Uri.parse('${AppConfig.apiBaseUrl}$path');

  Future<Map<String, dynamic>> register({
    required String fullName,
    required String phone,
    String? email,
    required String password,
    required String confirmPassword,
    required String preferredLanguage,
    required bool consent,
  }) =>
      _send(() => http.post(
            _u('/auth/register'),
            headers: _json,
            body: jsonEncode({
              'fullName': fullName,
              'phone': phone,
              if (email != null && email.isNotEmpty) 'email': email,
              'password': password,
              'confirmPassword': confirmPassword,
              'preferredLanguage': preferredLanguage,
              'consent': consent,
            }),
          ));

  Future<Map<String, dynamic>> login(String identifier, String password) =>
      _send(() => http.post(
            _u('/auth/login'),
            headers: _json,
            body: jsonEncode({'identifier': identifier, 'password': password}),
          ));

  Future<Map<String, dynamic>> sendOtp(String phone) =>
      _send(() => http.post(
            _u('/auth/otp/send'),
            headers: _json,
            body: jsonEncode({'phone': phone}),
          ));

  Future<Map<String, dynamic>> verifyOtp(String phone, String otp) =>
      _send(() => http.post(
            _u('/auth/otp/verify'),
            headers: _json,
            body: jsonEncode({'phone': phone, 'otp': otp}),
          ));

  // Password Reset / Change Password APIs
  Future<Map<String, dynamic>> verifyResetOtp(String phone, String otp) =>
      _send(() => http.post(
            _u('/auth/reset-password/verify-otp'),
            headers: _json,
            body: jsonEncode({'phone': phone, 'otp': otp}),
          ));

  Future<Map<String, dynamic>> resetPassword({
    required String phone,
    String? resetToken,
    String? otp,
    required String newPassword,
    required String confirmPassword,
  }) =>
      _send(() => http.post(
            _u('/auth/reset-password'),
            headers: _json,
            body: jsonEncode({
              'phone': phone,
              if (resetToken != null) 'resetToken': resetToken,
              if (otp != null) 'otp': otp,
              'newPassword': newPassword,
              'confirmPassword': confirmPassword,
            }),
          ));

  Future<Map<String, dynamic>> me(String token) =>
      _send(() => http.get(_u('/auth/me'), headers: {'Authorization': 'Bearer $token'}));

  Future<Map<String, dynamic>> services(String token, String query) => _send(() => http.get(
        _u('/services').replace(queryParameters: {if (query.isNotEmpty) 'q': query}),
        headers: {'Authorization': 'Bearer $token'},
      ));

  // FR4: Citizen Service Request
  Future<Map<String, dynamic>> submitServiceRequest(String token, String requestText, {String? language}) =>
      _send(() => http.post(
            _u('/requests'),
            headers: {..._json, 'Authorization': 'Bearer $token'},
            body: jsonEncode({
              'requestText': requestText,
              if (language != null) 'language': language,
            }),
          ));

  // FR6: Submit Follow-Up Answers to Refine Guidance
  Future<Map<String, dynamic>> submitFollowUpAnswer(
    String token,
    dynamic requestId,
    dynamic answers, {
    String? language,
  }) =>
      _send(() => http.post(
            _u('/requests/$requestId/follow-up'),
            headers: {..._json, 'Authorization': 'Bearer $token'},
            body: jsonEncode({
              'answers': answers,
              if (language != null) 'language': language,
            }),
          ));

  Future<List<Map<String, dynamic>>> getMyServiceRequests(String token) async {
    final res = await _send(() => http.get(
          _u('/requests/my'),
          headers: {'Authorization': 'Bearer $token'},
        ));
    return (res['requests'] as List? ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
  }

  // FR7: Fetch verified document, fee, and office checklist for a request
  Future<Map<String, dynamic>> getRequestChecklist(
    String token,
    dynamic requestId, {
    String? language,
    String? caseType,
  }) =>
      _send(() => http.get(
            _u('/requests/$requestId/checklist').replace(queryParameters: {
              if (language != null) 'lang': language,
              if (caseType != null) 'caseType': caseType,
            }),
            headers: {'Authorization': 'Bearer $token'},
          ));

  Future<void> deleteAccount(String token) async {
    await _send(() => http.delete(_u('/auth/me'), headers: {'Authorization': 'Bearer $token'}));
  }

  // FR8-FR10: Verified Knowledge Base Q&A
  Future<Map<String, dynamic>> askVerifiedQuestion(
    String token,
    String question, {
    String? language,
  }) =>
      _send(() => http.post(
            _u('/qa/ask'),
            headers: {..._json, 'Authorization': 'Bearer $token'},
            body: jsonEncode({
              'question': question,
              if (language != null) 'language': language,
            }),
          ));

  Future<List<Map<String, dynamic>>> getQaHistory(String token) async {
    final res = await _send(() => http.get(
          _u('/qa/history'),
          headers: {'Authorization': 'Bearer $token'},
        ));
    return (res['history'] as List? ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
  }

  // FR11-FR15: Document Upload, S3 Presigned URLs, OCR & Readiness
  Future<Map<String, dynamic>> presignDocumentUpload(
    String token, {
    required String requestId,
    required String docType,
    required String fileName,
    required String mimeType,
  }) =>
      _send(() => http.post(
            _u('/documents/presign'),
            headers: {..._json, 'Authorization': 'Bearer $token'},
            body: jsonEncode({
              'requestId': requestId,
              'docType': docType,
              'fileName': fileName,
              'mimeType': mimeType,
            }),
          ));

  Future<Map<String, dynamic>> confirmDocumentUpload(
    String token, {
    required String requestId,
    required String docType,
    required String objectKey,
    required String fileName,
    required int fileSize,
    required String mimeType,
    String? language,
  }) =>
      _send(
        () => http.post(
          _u('/documents/confirm'),
          headers: {..._json, 'Authorization': 'Bearer $token'},
          body: jsonEncode({
            'requestId': requestId,
            'docType': docType,
            'objectKey': objectKey,
            'fileName': fileName,
            'fileSize': fileSize,
            'mimeType': mimeType,
            if (language != null) 'language': language,
          }),
        ),
        timeout: const Duration(seconds: 150),
      );

  Future<Map<String, dynamic>> uploadDocumentMultipart(
    String token, {
    required String requestId,
    required String docType,
    required String fileName,
    required List<int> bytes,
    required String mimeType,
    String? language,
  }) async {
    try {
      final req = http.MultipartRequest('POST', _u('/documents/upload'))
        ..headers['Authorization'] = 'Bearer $token'
        ..fields['requestId'] = requestId
        ..fields['docType'] = docType
        ..fields['mimeType'] = mimeType;
      if (language != null) req.fields['language'] = language;
      req.files.add(http.MultipartFile.fromBytes('file', bytes, filename: fileName));

      final streamed = await req.send().timeout(const Duration(seconds: 150));
      final res = await http.Response.fromStream(streamed);
      final body = res.body.isEmpty ? <String, dynamic>{} : jsonDecode(res.body) as Map<String, dynamic>;
      if (res.statusCode >= 200 && res.statusCode < 300) return body;
      final msg = (body['message'] ?? 'Upload failed (${res.statusCode})').toString();
      throw ApiException(msg, status: res.statusCode);
    } on TimeoutException {
      throw ApiException('network');
    } on http.ClientException {
      throw ApiException('network');
    }
  }

  /// Uploads via S3 presigned URL on mobile/desktop; uses backend multipart S3 upload on Web (avoids SeaweedFS CORS).
  Future<Map<String, dynamic>> uploadDocument(
    String token, {
    required String requestId,
    required String docType,
    required String fileName,
    required List<int> bytes,
    required String mimeType,
    String? language,
  }) async {
    if (!kIsWeb) {
      String? objectKey;
      try {
        final presign = await presignDocumentUpload(
          token,
          requestId: requestId,
          docType: docType,
          fileName: fileName,
          mimeType: mimeType,
        );
        final uploadUrl = presign['uploadUrl']?.toString() ?? '';
        final key = presign['objectKey']?.toString() ?? '';
        if (uploadUrl.isNotEmpty && key.isNotEmpty) {
          final s3Res = await http
              .put(
                Uri.parse(uploadUrl),
                headers: {'Content-Type': mimeType},
                body: bytes,
              )
              .timeout(const Duration(seconds: 30));
          if (s3Res.statusCode >= 200 && s3Res.statusCode < 300) {
            objectKey = key;
          }
        }
      } catch (_) {
        // Fall back to backend multipart S3 upload if presign or direct S3 PUT failed
      }

      if (objectKey != null) {
        return confirmDocumentUpload(
          token,
          requestId: requestId,
          docType: docType,
          objectKey: objectKey,
          fileName: fileName,
          fileSize: bytes.length,
          mimeType: mimeType,
          language: language,
        );
      }
    }

    return uploadDocumentMultipart(
      token,
      requestId: requestId,
      docType: docType,
      fileName: fileName,
      bytes: bytes,
      mimeType: mimeType,
      language: language,
    );
  }

  Future<List<Map<String, dynamic>>> getRequestDocuments(String token, String requestId) async {
    final res = await _send(() => http.get(
          _u('/documents/request/$requestId'),
          headers: {'Authorization': 'Bearer $token'},
        ));
    return (res['documents'] as List? ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
  }

  Future<Map<String, dynamic>> getReadinessReport(
    String token,
    String requestId, {
    required List<String> requiredDocuments,
  }) async {
    final res = await _send(() => http.post(
          _u('/documents/request/$requestId/readiness'),
          headers: {..._json, 'Authorization': 'Bearer $token'},
          body: jsonEncode({'requiredDocuments': requiredDocuments}),
        ));
    return Map<String, dynamic>.from(res['report'] ?? {});
  }

  Future<void> deleteDocument(String token, dynamic docId) async {
    await _send(() => http.delete(
          _u('/documents/$docId'),
          headers: {'Authorization': 'Bearer $token'},
        ));
  }

  
  Future<Map<String, dynamic>> submitQaFeedback(
    String token, {
    dynamic answerId,
    required String question,
    required String answer,
    String? reason,
  }) async {
    final res = await _send(() => http.post(
          _u('/qa/feedback'),
          headers: {..._json, 'Authorization': 'Bearer $token'},
          body: jsonEncode({
            'answerId': answerId,
            'question': question,
            'answer': answer,
            'reason': reason,
          }),
        ));
    return Map<String, dynamic>.from(res['feedback'] ?? {});
  }

  // FR27 Admin Endpoints
  Future<List<Map<String, dynamic>>> getAdminRecords(
    String token, {
    int? serviceId,
    String status = 'all',
    String query = '',
  }) async {
    final params = <String, String>{'status': status};
    if (serviceId != null) params['serviceId'] = '$serviceId';
    if (query.trim().isNotEmpty) params['q'] = query.trim();
    final res = await _send(() => http.get(
          _u('/admin/records').replace(queryParameters: params),
          headers: {'Authorization': 'Bearer $token'},
        ));
    return (res['records'] as List? ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
  }

  Future<Map<String, dynamic>> createAdminRecord(
    String token,
    Map<String, dynamic> payload,
  ) async =>
      _send(() => http.post(
            _u('/admin/records'),
            headers: {..._json, 'Authorization': 'Bearer $token'},
            body: jsonEncode(payload),
          ));

  Future<Map<String, dynamic>> updateAdminRecord(
    String token,
    dynamic id,
    Map<String, dynamic> payload,
  ) async =>
      _send(() => http.put(
            _u('/admin/records/$id'),
            headers: {..._json, 'Authorization': 'Bearer $token'},
            body: jsonEncode(payload),
          ));

  Future<Map<String, dynamic>> setAdminRecordStatus(
    String token,
    dynamic id,
    String status,
  ) async =>
      _send(() => http.patch(
            _u('/admin/records/$id/archive'),
            headers: {..._json, 'Authorization': 'Bearer $token'},
            body: jsonEncode({'status': status}),
          ));

  Future<List<Map<String, dynamic>>> getAdminFeedback(String token) async {
    final res = await _send(() => http.get(
          _u('/admin/feedback'),
          headers: {'Authorization': 'Bearer $token'},
        ));
    return (res['feedback'] as List? ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
  }

  Future<Map<String, dynamic>> reviewAdminFeedback(token, dynamic id) async =>
      _send(() => http.patch(
            _u('/admin/feedback/$id'),
            headers: {..._json, 'Authorization': 'Bearer $token'},
            body: jsonEncode({'status': 'reviewed'}),
          ));

  Future<Map<String, dynamic>> getAdminUsers(String token) async =>
      _send(() => http.get(
            _u('/admin/users'),
            headers: {'Authorization': 'Bearer $token'},
          ));

  Future<Map<String, dynamic>> updateAdminUserRole(
    String token, {
    required dynamic userId,
    required String role,
  }) async =>
      _send(() => http.patch(
            _u('/admin/users/$userId/role'),
            headers: {..._json, 'Authorization': 'Bearer $token'},
            body: jsonEncode({'role': role}),
          ));

  Future<Map<String, dynamic>> toggleAdminUserLock(
    String token, {
    required dynamic userId,
    required bool locked,
  }) async =>
      _send(() => http.patch(
            _u('/admin/users/$userId/lock'),
            headers: {..._json, 'Authorization': 'Bearer $token'},
            body: jsonEncode({'locked': locked}),
          ));

  Future<Map<String, dynamic>> getAdminChecklists(
    String token, {
    int? serviceId,
    String? caseType,
  }) async {
    final params = <String, String>{};
    if (serviceId != null) params['serviceId'] = serviceId.toString();
    if (caseType != null && caseType.isNotEmpty) params['caseType'] = caseType;
    return _send(() => http.get(
          _u('/admin/checklists').replace(queryParameters: params.isEmpty ? null : params),
          headers: {'Authorization': 'Bearer $token'},
        ));
  }

  Future<Map<String, dynamic>> saveAdminChecklistDoc(
    String token, {
    dynamic id,
    required Map<String, dynamic> payload,
  }) async =>
      _send(() => id != null
          ? http.put(_u('/admin/checklists/documents/$id'),
              headers: {..._json, 'Authorization': 'Bearer $token'}, body: jsonEncode(payload))
          : http.post(_u('/admin/checklists/documents'),
              headers: {..._json, 'Authorization': 'Bearer $token'}, body: jsonEncode(payload)));

  Future<void> deleteAdminChecklistDoc(String token, dynamic id) async =>
      _send(() => http.delete(
            _u('/admin/checklists/documents/$id'),
            headers: {'Authorization': 'Bearer $token'},
          ));

  Future<Map<String, dynamic>> saveAdminChecklistFee(
    String token, {
    dynamic id,
    required Map<String, dynamic> payload,
  }) async =>
      _send(() => id != null
          ? http.put(_u('/admin/checklists/fees/$id'),
              headers: {..._json, 'Authorization': 'Bearer $token'}, body: jsonEncode(payload))
          : http.post(_u('/admin/checklists/fees'),
              headers: {..._json, 'Authorization': 'Bearer $token'}, body: jsonEncode(payload)));

  Future<Map<String, dynamic>> saveAdminChecklistOffice(
    String token, {
    dynamic id,
    required Map<String, dynamic> payload,
  }) async =>
      _send(() => id != null
          ? http.put(_u('/admin/checklists/offices/$id'),
              headers: {..._json, 'Authorization': 'Bearer $token'}, body: jsonEncode(payload))
          : http.post(_u('/admin/checklists/offices'),
              headers: {..._json, 'Authorization': 'Bearer $token'}, body: jsonEncode(payload)));

  Future<List<Map<String, dynamic>>> getAdminUnverifiedQuestions(String token) async {
    final res = await _send(() => http.get(
          _u('/admin/unverified-questions'),
          headers: {'Authorization': 'Bearer $token'},
        ));
    return (res['questions'] as List? ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
  }

  Future<Map<String, dynamic>> updateProfile(
    String token, {
    required String fullName,
    required String phone,
    String? email,
    required String preferredLanguage,
    String? currentPassword,
    String? newPassword,
    String? confirmNewPassword,
  }) async =>
      _send(() => http.patch(
            _u('/auth/me'),
            headers: {..._json, 'Authorization': 'Bearer $token'},
            body: jsonEncode({
              'fullName': fullName,
              'phone': phone,
              'email': email ?? '',
              'preferredLanguage': preferredLanguage,
              if (newPassword != null && newPassword.isNotEmpty) ...{
                'currentPassword': currentPassword ?? '',
                'newPassword': newPassword,
                'confirmNewPassword': confirmNewPassword ?? '',
              },
            }),
          ));

  // ── FR16-FR19: Personal Plan, Progress Tracking, Next Action & Reminders ──

  Future<Map<String, dynamic>> generatePlan(
    String token, {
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
    final res = await _send(() => http.post(
          _u('/plans/generate'),
          headers: {..._json, 'Authorization': 'Bearer $token'},
          body: jsonEncode({
            'requestId': requestId,
            'serviceId': serviceId,
            if (serviceNameBn != null) 'serviceNameBn': serviceNameBn,
            if (serviceNameEn != null) 'serviceNameEn': serviceNameEn,
            'caseType': caseType,
            if (userAnswers != null) 'userAnswers': userAnswers,
            if (uploadedDocs != null) 'uploadedDocs': uploadedDocs,
            if (readinessReport != null) 'readinessReport': readinessReport,
            'regenerate': regenerate,
          }),
        ));
    return Map<String, dynamic>.from(res['plan'] ?? {});
  }

  Future<List<Map<String, dynamic>>> getMyPlans(String token) async {
    final res = await _send(() => http.get(
          _u('/plans/my'),
          headers: {'Authorization': 'Bearer $token'},
        ));
    return (res['plans'] as List? ?? []).map((e) => Map<String, dynamic>.from(e)).toList();
  }

  Future<Map<String, dynamic>> getPlanByRequest(String token, dynamic requestId) async {
    final res = await _send(() => http.get(
          _u('/plans/request/$requestId'),
          headers: {'Authorization': 'Bearer $token'},
        ));
    return Map<String, dynamic>.from(res['plan'] ?? {});
  }

  Future<Map<String, dynamic>> togglePlanStep(
    String token, {
    required dynamic planId,
    required dynamic stepId,
    required bool isCompleted,
    String language = 'bn',
  }) async {
    try {
      final res = await _send(() => http.patch(
            _u('/plans/$planId/steps/$stepId'),
            headers: {..._json, 'Authorization': 'Bearer $token'},
            body: jsonEncode({'isCompleted': isCompleted}),
          ));
      return Map<String, dynamic>.from(res['plan'] ?? {});
    } on ApiException catch (e) {
      if (e.status == 409) {
        // Re-fetch raw message if needed or propagate friendly dependency error
        rethrow;
      }
      rethrow;
    }
  }

  Future<Map<String, dynamic>> updatePlanSettings(
    String token, {
    required dynamic planId,
    String? referenceNumber,
    bool? notificationsEnabled,
  }) async {
    final body = <String, dynamic>{};
    if (referenceNumber != null) body['referenceNumber'] = referenceNumber;
    if (notificationsEnabled != null) body['notificationsEnabled'] = notificationsEnabled;

    final res = await _send(() => http.patch(
          _u('/plans/$planId'),
          headers: {..._json, 'Authorization': 'Bearer $token'},
          body: jsonEncode(body),
        ));
    return Map<String, dynamic>.from(res['plan'] ?? {});
  }

  Future<Map<String, dynamic>> completePlan(String token, dynamic planId) async {
    final res = await _send(() => http.post(
          _u('/plans/$planId/complete'),
          headers: {..._json, 'Authorization': 'Bearer $token'},
        ));
    return Map<String, dynamic>.from(res['plan'] ?? {});
  }

  // ── FR30: Delete All My Documents ──

  Future<void> deleteAllMyDocuments(String token) async {
    await _send(() => http.delete(
          _u('/documents/my/all'),
          headers: {'Authorization': 'Bearer $token'},
        ));
  }

  Future<Map<String, dynamic>> _send(
    Future<http.Response> Function() call, {
    Duration timeout = _timeout,
  }) async {
    try {
      final res = await call().timeout(timeout);
      final body = res.body.isEmpty ? <String, dynamic>{} : jsonDecode(res.body) as Map<String, dynamic>;
      if (res.statusCode >= 200 && res.statusCode < 300) return body;
      final errs = <String, String>{};
      if (body['errors'] is Map) {
        (body['errors'] as Map).forEach((k, v) => errs[k.toString()] = v.toString());
      }
      final msg = (body['message'] ?? body['error'] ?? 'Request failed (${res.statusCode})').toString();
      throw ApiException(msg, status: res.statusCode, fieldErrors: errs);
    } on TimeoutException {
      throw ApiException('network');
    } on http.ClientException {
      throw ApiException('network');
    }
  }
}
