class ApiException implements Exception {
  final String message;
  final int? statusCode;
  ApiException(this.message, {this.statusCode});

  @override
  String toString() => message;

  factory ApiException.fromDioError(dynamic error, dynamic response) {
    if (response?.data is Map && response.data['detail'] != null) {
      final detail = response.data['detail'];
      if (detail is String) return ApiException(detail, statusCode: response.statusCode);
      if (detail is Map && detail['message'] != null) {
        return ApiException(detail['message'].toString(), statusCode: response.statusCode);
      }
      return ApiException(detail.toString(), statusCode: response.statusCode);
    }
    return ApiException('Une erreur est survenue. Vérifiez votre connexion.', statusCode: response?.statusCode);
  }
}