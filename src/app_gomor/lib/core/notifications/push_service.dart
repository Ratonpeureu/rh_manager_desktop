// lib/core/notifications/push_service.dart
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import '../network/dio_client.dart';
import '../storage/secure_storage_service.dart';

/// Handler background — top-level obligatoire.
@pragma('vm:entry-point')
Future<void> _onBackgroundMessage(RemoteMessage message) async {
  await Firebase.initializeApp();
  // L'OS affiche déjà la notification (bloc "notification" du payload FCM).
}

class PushService {
  PushService._();
  static final PushService instance = PushService._();

  static const _parentPath = '/api/parent-portail/push-token';
  static const _teacherPath = '/api/maitre-portail/push-token';
  static const _primary = Color(0xFF6B5DD3);

  final _local = FlutterLocalNotificationsPlugin();
  DioClient? _parentClient;
  DioClient? _teacherClient;
  void Function(Map<String, dynamic> data)? _onForeground;
  bool _initialized = false;

  static final _channels = <AndroidNotificationChannel>[
    AndroidNotificationChannel(
      'gomor_urgence', 'Urgences (santé, discipline)',
      description: 'Alertes importantes concernant votre enfant',
      importance: Importance.max,
      vibrationPattern: Int64List.fromList([0, 400, 200, 400]),
      ledColor: const Color(0xFFFF5757),
    ),
    const AndroidNotificationChannel('gomor_scolaire', 'Vie scolaire',
        description: 'Absences, retards, convocations, bulletins, devoirs, messages',
        importance: Importance.high),
    const AndroidNotificationChannel('gomor_finance', 'Paiements',
        description: 'Échéances et validations de paiement',
        importance: Importance.high),
    const AndroidNotificationChannel('gomor_general', 'Général',
        description: 'Autres notifications',
        importance: Importance.defaultImportance),
  ];

  /// À appeler UNE seule fois (main.dart), après auth résolue.
  Future<void> init({
    required DioClient parentClient,
    required DioClient teacherClient,
    required void Function(Map<String, dynamic> data) onTap,
    void Function(Map<String, dynamic> data)? onForeground,
  }) async {
    if (kIsWeb || _initialized) return;
    _initialized = true;
    _parentClient = parentClient;
    _teacherClient = teacherClient;
    _onForeground = onForeground;

    await FirebaseMessaging.instance.requestPermission(
      alert: true, badge: true, sound: true, provisional: false,
    );

    const androidInit = AndroidInitializationSettings('ic_stat_gomor');
    const iosInit = DarwinInitializationSettings(
      requestAlertPermission: false,
      requestBadgePermission: false,
      requestSoundPermission: false,
    );
    await _local.initialize(
      const InitializationSettings(android: androidInit, iOS: iosInit),
      onDidReceiveNotificationResponse: (resp) {
        final payload = resp.payload;
        if (payload == null || payload.isEmpty) return;
        try {
          onTap(jsonDecode(payload) as Map<String, dynamic>);
        } catch (_) {}
      },
    );

    final android = _local.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    for (final c in _channels) {
      await android?.createNotificationChannel(c);
    }
    await android?.requestNotificationsPermission(); // Android 13+

    FirebaseMessaging.onBackgroundMessage(_onBackgroundMessage);

    FirebaseMessaging.onMessage.listen((msg) {
      _showLocal(msg);
      _onForeground?.call(msg.data);
    });
    FirebaseMessaging.onMessageOpenedApp.listen((msg) => onTap(msg.data));

    final initial = await FirebaseMessaging.instance.getInitialMessage();
    if (initial != null) onTap(initial.data);

    // Token : enregistré pour CHAQUE portail actuellement connecté.
    final token = await FirebaseMessaging.instance.getToken();
    if (token != null) await _syncAll(token);
    FirebaseMessaging.instance.onTokenRefresh.listen(_syncAll);
  }

  // ── Enregistrement du token ─────────────────────────────────────
  Future<void> _syncAll(String token) async {
    for (final p in [PortalType.parent, PortalType.teacher]) {
      if (await SecureStorageService.instance.hasToken(p)) {
        await _post(p, token);
      }
    }
  }

  /// À appeler juste APRÈS l'entrée dans un établissement (token scopé dispo).
  Future<void> syncFor(PortalType portal) async {
    if (kIsWeb || !_initialized) return;
    final token = await FirebaseMessaging.instance.getToken();
    if (token == null) return;
    await _post(portal, token);
  }

  Future<void> _post(PortalType portal, String token) async {
    final isTeacher = portal == PortalType.teacher;
    final client = isTeacher ? _teacherClient : _parentClient;
    if (client == null) return;
    try {
      await client.postJson(isTeacher ? _teacherPath : _parentPath, body: {
        'token': token,
        'platform': Platform.isIOS ? 'ios' : 'android',
      });
    } catch (_) {
      // Silencieux : retenté au prochain login / démarrage.
    }
  }

  /// À appeler AVANT de vider le token scopé du portail concerné.
  Future<void> unregister({PortalType portal = PortalType.parent}) async {
    if (kIsWeb) return;
    final isTeacher = portal == PortalType.teacher;
    final client = isTeacher ? _teacherClient : _parentClient;
    if (client == null) return;
    try {
      final token = await FirebaseMessaging.instance.getToken();
      if (token == null) return;
      await client.deleteJson(isTeacher ? _teacherPath : _parentPath, body: {
        'token': token,
        'platform': Platform.isIOS ? 'ios' : 'android',
      });
    } catch (_) {}
  }

  Future<bool> requestPermission() async {
    final s = await FirebaseMessaging.instance.requestPermission();
    return s.authorizationStatus == AuthorizationStatus.authorized ||
        s.authorizationStatus == AuthorizationStatus.provisional;
  }

  // ── Affichage foreground ────────────────────────────────────────
  Future<void> _showLocal(RemoteMessage msg) async {
    final n = msg.notification;
    if (n == null) return;
    final type = msg.data['type'] ?? '';
    final ch = switch (type) {
      'urgence_sante' || 'sanction' => _channels[0],
      'paiement_valide' || 'paiement_rejete' || 'impaye' => _channels[2],
      'absence' || 'retard' || 'convocation' || 'bulletin_disponible' ||
      'devoir' || 'evenement' || 'vaccination' ||
      'message_enseignant' || 'message_parent' => _channels[1],
      _ => _channels[3],
    };
    await _local.show(
      (msg.messageId ?? '${DateTime.now().microsecondsSinceEpoch}').hashCode,
      n.title, n.body,
      NotificationDetails(
        android: AndroidNotificationDetails(
          ch.id, ch.name,
          channelDescription: ch.description,
          importance: ch.importance,
          priority: Priority.high,
          icon: 'ic_stat_gomor',
          color: _primary,
          styleInformation:
              BigTextStyleInformation(n.body ?? '', contentTitle: n.title),
          groupKey: 'gomor_${msg.data['eleve_id'] ?? 'all'}',
          category: AndroidNotificationCategory.message,
        ),
        iOS: const DarwinNotificationDetails(),
      ),
      payload: jsonEncode(msg.data),
    );
  }
}