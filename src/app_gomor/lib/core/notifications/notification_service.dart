import 'dart:typed_data';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
final _plugin = FlutterLocalNotificationsPlugin();

const _primary = Color(0xFF6B5DD3);

final _channels = <AndroidNotificationChannel>[
  AndroidNotificationChannel(
    'gomor_urgence', 'Urgences (santé, sanction)',
    description: 'Alertes importantes concernant votre enfant',
    importance: Importance.max,
    playSound: true,
    enableVibration: true,
    vibrationPattern: Int64List.fromList([0, 400, 200, 400]),
    ledColor: const Color(0xFFFF5757),
  ),
  const AndroidNotificationChannel(
    'gomor_scolaire', 'Vie scolaire',
    description: 'Absences, retards, convocations, bulletins, devoirs',
    importance: Importance.high,
  ),
  const AndroidNotificationChannel(
    'gomor_finance', 'Paiements',
    description: 'Échéances et validations de paiement',
    importance: Importance.high,
  ),
  const AndroidNotificationChannel(
    'gomor_general', 'Général',
    description: 'Autres notifications',
    importance: Importance.defaultImportance,
  ),
];

Future<void> initNotifications() async {
  if (kIsWeb) return;
  await _plugin.initialize(
    const InitializationSettings(
      android: AndroidInitializationSettings('ic_stat_gomor'),
      iOS: DarwinInitializationSettings(),
    ),
    onDidReceiveNotificationResponse: (r) {
      // r.payload = route, ex: "/parent/child/123/finances" -> router.go(...)
    },
  );

  final android = _plugin.resolvePlatformSpecificImplementation<
      AndroidFlutterLocalNotificationsPlugin>();
  for (final c in _channels) {
    await android?.createNotificationChannel(c);
  }
  await android?.requestNotificationsPermission(); // Android 13+
  await FirebaseMessaging.instance.requestPermission();

  // App au premier plan : FCM n'affiche rien tout seul → on l'affiche nous-mêmes
  FirebaseMessaging.onMessage.listen(showFromRemote);
}

Future<void> showFromRemote(RemoteMessage m) async {
  final n = m.notification;
  if (n == null) return;
  final type = m.data['type'] ?? '';
  final channel = _channelFor(type);

  await _plugin.show(
    m.messageId.hashCode,
    n.title,
    n.body,
    NotificationDetails(
      android: AndroidNotificationDetails(
        channel.id, channel.name,
        channelDescription: channel.description,
        importance: channel.importance,
        priority: Priority.high,
        icon: 'ic_stat_gomor',
        color: _primary,
        styleInformation: BigTextStyleInformation(
          n.body ?? '',
          contentTitle: n.title,
          summaryText: 'Gomor',
        ),
        groupKey: 'gomor_${m.data['eleve_id'] ?? 'all'}',
        category: AndroidNotificationCategory.message,
      ),
    ),
    payload: m.data['route'],
  );
}

AndroidNotificationChannel _channelFor(String type) => switch (type) {
      'urgence_sante' || 'sanction' => _channels[0],
      'paiement_valide' || 'paiement_rejete' || 'impaye' => _channels[2],
      'absence' || 'retard' || 'convocation' || 'bulletin_disponible' ||
      'devoir' || 'evenement' => _channels[1],
      _ => _channels[3],
    };