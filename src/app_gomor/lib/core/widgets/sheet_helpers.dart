// lib/core/widgets/sheet_helpers.dart
import 'package:flutter/material.dart';

/// Hauteur totale de la pill nav flottante = 66 + 12 (marge haute) + 12 (marge basse)
const double kFloatingNavHeight = 66;
const double kFloatingNavMargin = 12;
const double kFloatingNavReserved = kFloatingNavHeight + kFloatingNavMargin * 2; // = 90

/// Padding à appliquer en bas du contenu de toute bottom sheet
/// pour qu'il ne soit jamais masqué par la pill nav flottante.
EdgeInsets sheetBottomPadding(BuildContext context, {double extra = 16}) {
  final safeBottom = MediaQuery.of(context).padding.bottom;
  return EdgeInsets.only(bottom: kFloatingNavReserved + safeBottom + extra);
}

/// Raccourci : renvoie directement la valeur en pixels.
double sheetBottomInset(BuildContext context, {double extra = 16}) {
  final safeBottom = MediaQuery.of(context).padding.bottom;
  return kFloatingNavReserved + safeBottom + extra;
}

double kNavBottomInset(BuildContext context) {
  final safeBottom = MediaQuery.of(context).padding.bottom;
  return kFloatingNavReserved + safeBottom;
}



