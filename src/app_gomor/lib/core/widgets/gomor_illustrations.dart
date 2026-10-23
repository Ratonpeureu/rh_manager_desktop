// lib/core/widgets/gomor_illustrations.dart
// Toutes les illustrations du design system Gomor.
// Par défaut : AUCUNE animation (static).

import 'package:flutter/material.dart';
import 'common_widgets.dart';

// ═══════════════════════════════════════════════════════════════════
//  BASE — chemin centralisé
// ═══════════════════════════════════════════════════════════════════
class GomorAsset {
  GomorAsset._();

  static const _base = 'assets/images';

  // ── PNG illustrations ─────────────────────────────────────────
  static const rocketPng            = '$_base/rocket/rocket.png';
  static const trophyPng            = '$_base/trophy/trophy.png';
  static const teacherPng           = '$_base/teacher/teacher.png';
  static const crayonsPng           = '$_base/crayons/crayons.png';
  static const issSatelitePng       = '$_base/iss_satelite/iss_satelite.png';
  static const startAlonePng        = '$_base/start_alone/start_alone.png';
  static const parentIllustrPng     = '$_base/parent_illustr/parent_illustr.png';
  static const tablettePeinturePng  = '$_base/tablette_peinture/tablette_peinture.png';
  static const youngGirlPng         = '$_base/young_girl_learning_in_class/young_girl_learning_in_class.png';
  static const bookStackLargeurPng  = '$_base/book_stack_largeur/book_stack_largeur.png';
  static const booksFaceAlonePng    = '$_base/books_face_alone/books_face_alone.png';
  static const booksFaceKeyPng      = '$_base/books_face_alon_w_key/books_face_alon_w_key.png';
  static const booksStackLongPng    = '$_base/books_stack_longeur/books_stack_longeur.png';
  static const boyUnderPcPng         = '$_base/boy_under_pc/boy_under_pc.png';
  static const bulletinNotesPng      = '$_base/bulletin_notes/bulletin_notes.png';
  static const busSchoolPng          = '$_base/bus_school/bus_school.png';
  static const eventSchoolPng        = '$_base/event_school/event_school.png';
  static const kidWithCostumePng     = '$_base/kid_with_costume/kid_with_costume.png';
  static const kidsWithBacPng        = '$_base/kids_with_bac_going_to_school/kids_with_bac_going_to_school.png';
  static const manageFinancePng      = '$_base/manage_finance/manage_finance.png';
  static const messageriePng         = '$_base/messagerie/messagerie.png';
  static const notificationPng       = '$_base/notification/notification.png';
  static const settingPng            = '$_base/setting/setting.png';
  static const youngGirlGoSchoolPng  = '$_base/young_girl_go_to_school/young_girl_go_to_school.png';
  static const youngGirlWBookPng     = '$_base/young_girl_w_book/young_girl_w_book.png';
  static const youngWBigBookPng      = '$_base/young_w_big_book/young_w_big_book.png';

  // ── JPG photos ────────────────────────────────────────────────
  static const diplomeJpg           = '$_base/diplome_illustrator/diplome_illustrator.jpg';
  static const famillyBlackJpg      = '$_base/familly_black/familly_black.jpg';
  static const leadBoardJpg         = '$_base/lead_board/lead_board.jpg';
  static const loginIllustratorJpg  = '$_base/login_illustrator/login_illustrator.jpg';
  static const parentFamilyJpg      = '$_base/parent_family/parent_family.jpg';
  static const teacherIllustratorJpg = '$_base/teacher_illustrator/teacher_illustrator.jpg';
  static const teacherProfilJpg     = '$_base/teacher_profil/teacher_profil.jpg';
  static const treeWBoardJpg        = '$_base/tree_w_board/tree_w_board.jpg';
  static const tinyPeopleKeyJpg     = '$_base/tiny_people_carrying_key_to_open_padlock/tiny_people_carrying_key_to_open_padlock.jpg';
  static const teacherStudentsJpg   = '$_base/teacher-students-wearing-face-mask-class/teacher-students-wearing-face-mask-class.jpg';
  static const womanDisapprovalJpg  = '$_base/american-woman-with-pursed-lips-givin/american-woman-with-pursed-lips-givin.jpg';
  static const manWithBooksJpg      = '$_base/photo-dissatisfied-young-black-man-holds-pile/photo-dissatisfied-young-black-man-holds-pile.jpg';
}

/// Base illustrée — l'animation est désactivée par défaut.
class GomorIllustration extends StatelessWidget {
  final String asset;
  final double size;
  final bool animated;
  final double floatAmplitude;
  final double? cornerRadius;
  final BoxFit fit;

  const GomorIllustration({
    super.key,
    required this.asset,
    this.size = 120,
    this.animated = false,
    this.floatAmplitude = 6,
    this.cornerRadius,
    this.fit = BoxFit.contain,
  });

  @override
  Widget build(BuildContext context) {
    Widget img = Image.asset(
      asset,
      width: size,
      height: size,
      fit: fit,
      filterQuality: FilterQuality.high,
      errorBuilder: (_, __, ___) => SizedBox(
        width: size,
        height: size,
        child: const Icon(Icons.image_not_supported_outlined),
      ),
    );

    if (cornerRadius != null && cornerRadius! > 0) {
      img = ClipRRect(
        borderRadius: BorderRadius.circular(cornerRadius!),
        child: img,
      );
    }

    if (animated) {
      return GomorFloat(amplitude: floatAmplitude, child: img);
    }
    return img;
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ILLUSTRATIONS PNG — toutes statiques par défaut
// ═══════════════════════════════════════════════════════════════════

class RocketIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const RocketIllustration({super.key, this.size = 120, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.rocketPng, size: size, animated: animated);
}

class TrophyIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const TrophyIllustration({super.key, this.size = 120, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.trophyPng, size: size, animated: animated);
}

class TeacherIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const TeacherIllustration({super.key, this.size = 120, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.teacherProfilJpg, size: size, animated: animated);
}

class CrayonsIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const CrayonsIllustration({super.key, this.size = 120, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.crayonsPng, size: size, animated: animated);
}

class IssSateliteIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const IssSateliteIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.issSatelitePng, size: size, animated: animated);
}

class StartAloneIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const StartAloneIllustration({super.key, this.size = 100, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.startAlonePng, size: size, animated: animated);
}

class ParentIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const ParentIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.parentIllustrPng, size: size, animated: animated);
}

class TablettePeintureIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const TablettePeintureIllustration({super.key, this.size = 120, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.tablettePeinturePng, size: size, animated: animated);
}

class YoungGirlLearningIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const YoungGirlLearningIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.youngGirlPng, size: size, animated: animated);
}

// ── Books ────────────────────────────────────────────────────────

class BookStackLargeurIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const BookStackLargeurIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.bookStackLargeurPng, size: size, animated: animated);
}

class BooksFaceAloneIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const BooksFaceAloneIllustration({super.key, this.size = 120, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.booksFaceAlonePng, size: size, animated: animated);
}

class BooksFaceKeyIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const BooksFaceKeyIllustration({super.key, this.size = 120, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.booksFaceKeyPng, size: size, animated: animated);
}

class BooksStackLongIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const BooksStackLongIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.booksStackLongPng, size: size, animated: animated);
}

// ═══════════════════════════════════════════════════════════════════
//  ILLUSTRATIONS JPG — photos
// ═══════════════════════════════════════════════════════════════════

class DiplomeIllustration extends StatelessWidget {
  final double size;
  final double radius;
  const DiplomeIllustration({super.key, this.size = 160, this.radius = 20});
  @override
  Widget build(BuildContext context) => GomorIllustration(
        asset: GomorAsset.diplomeJpg, size: size,
        cornerRadius: radius, fit: BoxFit.cover,
      );
}

class FamillyBlackIllustration extends StatelessWidget {
  final double size;
  final double radius;
  const FamillyBlackIllustration({super.key, this.size = 160, this.radius = 20});
  @override
  Widget build(BuildContext context) => GomorIllustration(
        asset: GomorAsset.famillyBlackJpg, size: size,
        cornerRadius: radius, fit: BoxFit.cover,
      );
}

class LeadBoardIllustration extends StatelessWidget {
  final double size;
  final double radius;
  const LeadBoardIllustration({super.key, this.size = 160, this.radius = 20});
  @override
  Widget build(BuildContext context) => GomorIllustration(
        asset: GomorAsset.leadBoardJpg, size: size,
        cornerRadius: radius, fit: BoxFit.cover,
      );
}

class LoginIllustrator extends StatelessWidget {
  final double size;
  final double radius;
  const LoginIllustrator({super.key, this.size = 180, this.radius = 24});
  @override
  Widget build(BuildContext context) => GomorIllustration(
        asset: GomorAsset.loginIllustratorJpg, size: size,
        cornerRadius: radius, fit: BoxFit.cover,
      );
}

class ParentFamilyIllustration extends StatelessWidget {
  final double size;
  final double radius;
  const ParentFamilyIllustration({super.key, this.size = 160, this.radius = 20});
  @override
  Widget build(BuildContext context) => GomorIllustration(
        asset: GomorAsset.parentFamilyJpg, size: size,
        cornerRadius: radius, fit: BoxFit.cover,
      );
}

class TeacherIllustrator extends StatelessWidget {
  final double size;
  final double radius;
  const TeacherIllustrator({super.key, this.size = 160, this.radius = 20});
  @override
  Widget build(BuildContext context) => GomorIllustration(
        asset: GomorAsset.teacherIllustratorJpg, size: size,
        cornerRadius: radius, fit: BoxFit.cover,
      );
}

class TeacherProfilIllustration extends StatelessWidget {
  final double size;
  final double radius;
  const TeacherProfilIllustration({super.key, this.size = 120, this.radius = 60});
  @override
  Widget build(BuildContext context) => GomorIllustration(
        asset: GomorAsset.teacherProfilJpg, size: size,
        cornerRadius: radius, fit: BoxFit.cover,
      );
}

class TeacherStudentsIllustration extends StatelessWidget {
  final double size;
  final double radius;
  const TeacherStudentsIllustration({super.key, this.size = 160, this.radius = 20});
  @override
  Widget build(BuildContext context) => GomorIllustration(
        asset: GomorAsset.teacherStudentsJpg, size: size,
        cornerRadius: radius, fit: BoxFit.cover,
      );
}

class TreeWBoardIllustration extends StatelessWidget {
  final double size;
  final double radius;
  const TreeWBoardIllustration({super.key, this.size = 160, this.radius = 20});
  @override
  Widget build(BuildContext context) => GomorIllustration(
        asset: GomorAsset.treeWBoardJpg, size: size,
        cornerRadius: radius, fit: BoxFit.cover,
      );
}

class TinyPeopleKeyIllustration extends StatelessWidget {
  final double size;
  final double radius;
  const TinyPeopleKeyIllustration({super.key, this.size = 160, this.radius = 20});
  @override
  Widget build(BuildContext context) => GomorIllustration(
        asset: GomorAsset.tinyPeopleKeyJpg, size: size,
        cornerRadius: radius, fit: BoxFit.cover,
      );
}

class WomanDisapprovalIllustration extends StatelessWidget {
  final double size;
  final double radius;
  const WomanDisapprovalIllustration({super.key, this.size = 140, this.radius = 20});
  @override
  Widget build(BuildContext context) => GomorIllustration(
        asset: GomorAsset.womanDisapprovalJpg, size: size,
        cornerRadius: radius, fit: BoxFit.cover,
      );
}

class ManWithBooksIllustration extends StatelessWidget {
  final double size;
  final double radius;
  const ManWithBooksIllustration({super.key, this.size = 140, this.radius = 20});
  @override
  Widget build(BuildContext context) => GomorIllustration(
        asset: GomorAsset.manWithBooksJpg, size: size,
        cornerRadius: radius, fit: BoxFit.cover,
      );
}

// ═══════════════════════════════════════════════════════════════════
//  NOUVELLES ILLUSTRATIONS — toutes statiques
// ═══════════════════════════════════════════════════════════════════

class BoyUnderPcIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const BoyUnderPcIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.boyUnderPcPng, size: size, animated: animated);
}

class BulletinNotesIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const BulletinNotesIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.bulletinNotesPng, size: size, animated: animated);
}

class BusSchoolIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const BusSchoolIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.busSchoolPng, size: size, animated: animated);
}

class EventSchoolIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const EventSchoolIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.eventSchoolPng, size: size, animated: animated);
}

class KidWithCostumeIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const KidWithCostumeIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.kidWithCostumePng, size: size, animated: animated);
}

class KidsWithBacIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const KidsWithBacIllustration({super.key, this.size = 160, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.kidsWithBacPng, size: size, animated: animated);
}

class ManageFinanceIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const ManageFinanceIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.manageFinancePng, size: size, animated: animated);
}

class MessagerieIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const MessagerieIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.messageriePng, size: size, animated: animated);
}

class NotificationIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const NotificationIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.notificationPng, size: size, animated: animated);
}

class SettingIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const SettingIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.settingPng, size: size, animated: animated);
}

class YoungGirlGoSchoolIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const YoungGirlGoSchoolIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.youngGirlGoSchoolPng, size: size, animated: animated);
}

class YoungGirlWBookIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const YoungGirlWBookIllustration({super.key, this.size = 140, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.youngGirlWBookPng, size: size, animated: animated);
}

class YoungWBigBookIllustration extends StatelessWidget {
  final double size;
  final bool animated;
  const YoungWBigBookIllustration({super.key, this.size = 160, this.animated = false});
  @override
  Widget build(BuildContext context) =>
      GomorIllustration(asset: GomorAsset.youngWBigBookPng, size: size, animated: animated);
}

