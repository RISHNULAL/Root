import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config.dart';

class ApiException implements Exception {
  final int status;
  final String message;
  ApiException(this.status, this.message);
  @override
  String toString() => message;
}

class ApiService {
  final String baseUrl;
  String? token;

  ApiService({String? baseUrl, this.token})
      : baseUrl = (baseUrl ?? apiBaseUrl).replaceAll(RegExp(r'/$'), '');

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (token != null && token!.isNotEmpty) 'Authorization': 'Bearer $token',
      };

  Future<dynamic> get(String path) => _request('GET', path);

  Future<dynamic> post(String path, [Map<String, dynamic>? body]) =>
      _request('POST', path, body);

  Future<dynamic> put(String path, [Map<String, dynamic>? body]) =>
      _request('PUT', path, body);

  Future<dynamic> patch(String path, [Map<String, dynamic>? body]) =>
      _request('PATCH', path, body);

  Future<dynamic> delete(String path) => _request('DELETE', path);

  Future<dynamic> _request(
    String method,
    String path, [
    Map<String, dynamic>? body,
  ]) async {
    final uri = Uri.parse('$baseUrl/api$path');
    final encoded = body != null ? jsonEncode(body) : null;
    http.Response res;
    switch (method) {
      case 'POST':
        res = await http.post(uri, headers: _headers, body: encoded);
        break;
      case 'PUT':
        res = await http.put(uri, headers: _headers, body: encoded);
        break;
      case 'PATCH':
        res = await http.patch(uri, headers: _headers, body: encoded);
        break;
      case 'DELETE':
        res = await http.delete(uri, headers: _headers);
        break;
      default:
        res = await http.get(uri, headers: _headers);
    }
    dynamic data;
    try {
      data = res.body.isEmpty ? {} : jsonDecode(res.body);
    } catch (_) {
      data = {};
    }
    if (res.statusCode < 200 || res.statusCode >= 300) {
      final msg = data is Map && data['error'] != null
          ? '${data['error']}'
          : 'Request failed (${res.statusCode})';
      throw ApiException(res.statusCode, msg);
    }
    return data;
  }
}
