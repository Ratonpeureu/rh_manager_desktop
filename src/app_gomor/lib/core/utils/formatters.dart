import 'package:intl/intl.dart';

class Formatters {
  static final _dateFmt = DateFormat('dd/MM/yyyy', 'fr_FR');
  static final _dateTimeFmt = DateFormat('dd/MM/yyyy à HH:mm', 'fr_FR');
  static final _monthFmt = DateFormat('MMMM yyyy', 'fr_FR');
  static final _fcfaFmt = NumberFormat.currency(locale: 'fr_FR', symbol: '', decimalDigits: 0);

  static String date(String? iso) {
    if (iso == null || iso.isEmpty) return '—';
    try {
      return _dateFmt.format(DateTime.parse(iso));
    } catch (_) {
      return iso;
    }
  }

  static String dateTime(String? iso) {
    if (iso == null || iso.isEmpty) return '—';
    try {
      return _dateTimeFmt.format(DateTime.parse(iso));
    } catch (_) {
      return iso;
    }
  }

  static String month(String? iso) {
    if (iso == null || iso.isEmpty) return '—';
    try {
      return _monthFmt.format(DateTime.parse(iso));
    } catch (_) {
      return iso;
    }
  }

  static String fcfa(num? value) {
    if (value == null) return '0 FCFA';
    return '${_fcfaFmt.format(value)} FCFA';
  }

  static String noteSur20(num? value, num max) {
    if (value == null) return '—';
    return '${value.toStringAsFixed(1)}/${max.toStringAsFixed(0)}';
  }

  static String joursSemaine(int j) {
    const jours = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
    if (j < 0 || j > 6) return '';
    return jours[j];
  }

  static String initiales(String prenom, String nom) {
    final p = prenom.isNotEmpty ? prenom[0] : '';
    final n = nom.isNotEmpty ? nom[0] : '';
    return '$p$n'.toUpperCase();
  }



  static String fcfaCourt(num? v) {
    if (v == null) return '—';
    if (v >= 1000000) return '${(v / 1000000).toStringAsFixed(1)}M F';
    if (v >= 1000) return '${(v / 1000).toStringAsFixed(0)}k F';
    return '${v.toStringAsFixed(0)} F';
  }
}