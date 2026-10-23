import 'package:dio/dio.dart';
import '../config/api_config.dart';
import '../storage/secure_storage_service.dart';
import 'api_exception.dart';

/// Un client Dio PAR portail — l'interceptor pose automatiquement le
/// bon token (Bearer) selon le portail, et déconnecte proprement en cas
/// de 401 (token expiré/invalide) sans jamais fuiter vers l'autre portail.
class DioClient {
  final PortalType portal;
  late final Dio dio;
  Future<bool> Function()? onUnauthorized;

  DioClient(this.portal) {
    dio = Dio(BaseOptions(
      baseUrl: ApiConfig.baseUrl,
      connectTimeout: ApiConfig.connectTimeout,
      receiveTimeout: ApiConfig.receiveTimeout,
      headers: {'Content-Type': 'application/json'},
    ));

    dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await SecureStorageService.instance.readToken(portal);
        if (token != null) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
            onError: (error, handler) async {
        final status = error.response?.statusCode;
        final path = error.requestOptions.path;
        final isPublicRoute =
            path.contains('/auth/') || path.contains('/etablissements');

        if (status == 401 && !isPublicRoute) {
          // Marqueur anti-boucle : un renouvellement a déjà été tenté pour
          // cette requête précise → on n'insiste pas.
          final alreadyRetried =
              error.requestOptions.extra['__retried_401'] == true;

          // ── Tentative de renouvellement silencieux ────────────────
          if (!alreadyRetried && onUnauthorized != null) {
            final renewed = await onUnauthorized!();
            if (renewed) {
              final opts = error.requestOptions;
              opts.extra['__retried_401'] = true;
              final token =
                  await SecureStorageService.instance.readToken(portal);
              if (token != null) {
                opts.headers['Authorization'] = 'Bearer $token';
              }
              try {
                final resp = await dio.fetch(opts);
                handler.resolve(resp);
                return;
              } catch (_) {
                // Retry échoué → on tombe dans le nettoyage ci-dessous
              }
            }
          }

          // ── Session définitivement expirée : nettoyer le BON portail ──
          if (portal == PortalType.parentGlobal) {
            await SecureStorageService.instance.clearParentComplet();
          } else {
            // Utilise `portal` → teacher nettoie teacher, parent nettoie parent
            await SecureStorageService.instance.clearPortal(portal);
          }

          handler.next(error);
          return;
        }

        handler.next(error);
      },
    ));
  }

  Future<Map<String, dynamic>> getJson(String path, {Map<String, dynamic>? query}) async {
    try {
      final resp = await dio.get(path, queryParameters: query);
      return _asMap(resp.data);
    } on DioException catch (e) {
      throw ApiException.fromDioError(e, e.response);
    }
  }
  Future<void> download(String path, String savePath) async {
    try {
      await dio.download(path, savePath);
    } on DioException catch (e) {
      throw ApiException.fromDioError(e, e.response);
    }
  }

  Future<List<dynamic>> getList(String path, {Map<String, dynamic>? query}) async {
    try {
      final resp = await dio.get(path, queryParameters: query);
      return resp.data is List ? resp.data as List : [];
    } on DioException catch (e) {
      throw ApiException.fromDioError(e, e.response);
    }
  }

  Future<Map<String, dynamic>> postJson(String path, {Map<String, dynamic>? body}) async {
    try {
      final resp = await dio.post(path, data: body);
      return _asMap(resp.data);
    } on DioException catch (e) {
      throw ApiException.fromDioError(e, e.response);
    }
  }

  Future<Map<String, dynamic>> putJson(String path, {Map<String, dynamic>? body}) async {
    try {
      final resp = await dio.put(path, data: body);
      return _asMap(resp.data);
    } on DioException catch (e) {
      throw ApiException.fromDioError(e, e.response);
    }
  }

  Future<Map<String, dynamic>> patchJson(String path,
      {Map<String, dynamic>? body}) async {
    try {
      final resp = await dio.patch(path, data: body);
      return _asMap(resp.data);
    } on DioException catch (e) {
      throw ApiException.fromDioError(e, e.response);
    }
  }

  Future<void> deleteReq(String path) async {
    try {
      await dio.delete(path);
    } on DioException catch (e) {
      throw ApiException.fromDioError(e, e.response);
    }
  }


  Future<Map<String, dynamic>> deleteJson(
    String path, {
    Map<String, dynamic>? body,
  }) async {
    try {
      final resp = await dio.delete(path, data: body);
      return _asMap(resp.data);
    } on DioException catch (e) {
      throw ApiException.fromDioError(e, e.response);
    }
  }

  Future<List<dynamic>> deleteList(
    String path, {
    Map<String, dynamic>? body,
  }) async {
    try {
      final resp = await dio.delete(path, data: body);
      return resp.data is List ? resp.data as List : [];
    } on DioException catch (e) {
      throw ApiException.fromDioError(e, e.response);
    }
  }

  Future<Map<String, dynamic>> postMultipart(String path, {required Map<String, dynamic> fields, String? filePath, String? fileFieldName}) async {
    try {
      final formMap = <String, dynamic>{...fields};
      if (filePath != null && fileFieldName != null) {
        formMap[fileFieldName] = await MultipartFile.fromFile(filePath);
      }
      final resp = await dio.post(path, data: FormData.fromMap(formMap));
      return _asMap(resp.data);
    } on DioException catch (e) {
      throw ApiException.fromDioError(e, e.response);
    }
  }

  Map<String, dynamic> _asMap(dynamic data) {
    if (data is Map<String, dynamic>) return data;
    if (data is List) return {'items': data};
    return {'value': data};
  }

  
}