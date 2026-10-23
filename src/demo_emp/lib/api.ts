import { useCallback, useRef, useEffect } from 'react';

export type ApiOptions = RequestInit & {
  raw?: boolean;
  skipPrefix?: boolean;
};

/* ─── TYPES BACKEND ─────────────────────────────────────────────── */
export type EmailFolder = 'inbox' | 'unread' | 'sent' | 'all';

export interface RhEmail {
  id: string;
  sender: string;
  recipient: string;
  subject: string;
  body: string;
  timestamp: string;
  is_read: boolean;
  has_attachments?: boolean;
}

export interface AttachmentMeta {
  id: string;
  filename: string;
  size: number;
  size_human?: string;
  mime_type?: string;
}

export interface SecurePackageMeta {
  id: string;
  sender: string;
  recipient: string;
  subject_hint: string;
  sent_at: string;
  expires_at?: string | null;
  is_opened: boolean;
  opened_at?: string | null;
  download_count: number;
  max_downloads: number;
  downloads_remaining: number;
  failed_attempts: number;
  is_revoked: boolean;
  is_expired?: boolean;
  status: 'envoyé' | 'ouvert' | 'révoqué' | 'expiré' | 'verrouillé' | 'épuisé';
}

export interface SecureAttachment {
  filename: string;
  mime_type: string;
  size_bytes: number;
  content_b64?: string;
  download_required?: boolean;
}

export interface OpenedPackage {
  package_id: string;
  sender: string;
  recipient: string;
  subject: string;
  body: string;
  sent_at: string;
  attachments: SecureAttachment[];
  downloads_remaining: number;
  warning?: string;
}

export interface HeuresSupDetail {
  date_jour: string;
  heures_travaillees: number;
  heures_sup: number;
  heure_arrivee?: string;
  heure_depart?: string;
}

export interface HeuresSupMois {
  periode: string;
  total_heures_travaillees: number;
  total_heures_sup: number;
  details: HeuresSupDetail[];
}

export interface SuiviTemps {
  periode: string;
  total_heures_travaillees: number;
  total_heures_sup: number;
  jours_travailles: number;
  jours_absence: number;
  details: HeuresSupDetail[];
}

export interface MoyenPaiement {
  mode_principal?: string;
  banque_nom?: string;
  numero_compte?: string;
  operateur_mobile?: string;
  numero_mobile_money?: string;
  valide: boolean;
  date_validation?: string;
}

export interface RegimePaie {
  regime_id?: string;
  code?: string;
  libelle?: string;
  date_debut?: string;
  date_fin?: string;
}

export interface BulletinResume {
  id: string;
  periode: string;
  salaire_base: number;
  total_primes_imposables: number;
  total_indemnites_exo: number;
  salaire_brut: number;
  total_cotis_sal: number;
  net_a_payer: number;
  statut: string;
  created_at: string;
}

/* ─── HELPERS UTILITAIRES ───────────────────────────────────────── */
export function validateDecryptCode(code: string): boolean {
  return /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code.trim());
}

export function currentPeriode(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function fmtFcfa(n: number | null | undefined): string {
  if (n == null || isNaN(n)) return '—';
  return new Intl.NumberFormat('fr-FR').format(Math.round(n)) + ' FCFA';
}

/* ─── MOCK DATA & API LAYER ─────────────────────────────────────── */

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const DEMO_USER_EMAIL = 'fatou.diop@entreprise.sn';

// Fixtures
const MOCK_DB = {
  profil: {
    id: 'EMP-2023-042',
    prenom: 'Fatou',
    nom: 'Diop',
    email: 'fatou.diop.perso@gmail.com',
    email_interne: DEMO_USER_EMAIL,
    telephone: '+221 77 123 45 67',
    poste: 'Développeuse Frontend',
    departement: 'Ingénierie',
    type_contrat: 'CDI',
    date_embauche: '2023-03-15',
    adresse: 'Sacré Cœur 3, Dakar',
    date_naissance: '1995-08-22',
    lieu_naissance: 'Dakar',
    nationalite: 'Sénégalaise',
    contact_urgence_nom: 'Mamadou Diop',
    contact_urgence_tel: '+221 76 987 65 43',
    contact_urgence_lien: 'Frère',
    horaire: '08:00 - 17:00',
    jours_off: 'Samedi, Dimanche',
    droit_conge: '24 jours / an',
    heure_arrivee_prevue: '08:00',
    heure_pause_prevue: '12:30',
    duree_pause_min: 60,
    heure_depart_prevue: '17:00',
    photo_b64: null
  },
  moyen_paiement: {
    mode_principal: 'virement_bancaire',
    banque_nom: 'Ecobank Sénégal',
    numero_compte: 'SN010 01234 12345678901 12',
    valide: true,
    date_validation: '2023-03-20'
  },
  regime_paie: {
    regime_id: 'REG-CADRE',
    code: 'CADRE-TECH',
    libelle: 'Cadre Technique',
    date_debut: '2023-03-15'
  },
  bulletins: [
  {
    id: 'BUL-2024-05',
    periode: '2024-05',
    salaire_base: 800000,
    total_primes_imposables: 150000,
    total_indemnites_exo: 50000,
    salaire_brut: 950000,
    total_cotis_sal: 142500,
    net_a_payer: 857500,
    statut: 'paye',
    created_at: '2024-05-28T10:00:00Z'
  },
  {
    id: 'BUL-2024-04',
    periode: '2024-04',
    salaire_base: 800000,
    total_primes_imposables: 100000,
    total_indemnites_exo: 50000,
    salaire_brut: 900000,
    total_cotis_sal: 135000,
    net_a_payer: 815000,
    statut: 'paye',
    created_at: '2024-04-28T10:00:00Z'
  }],

  bulletin_detail: {
    id: 'BUL-2024-05',
    periode: '2024-05',
    salaire_base: 800000,
    total_primes_imposables: 150000,
    total_indemnites_exo: 50000,
    salaire_brut: 950000,
    total_cotis_sal: 142500,
    net_a_payer: 857500,
    statut: 'paye',
    created_at: '2024-05-28T10:00:00Z',
    jours_ouvres_theoriques: 22,
    jours_travailles: 22,
    jours_absence: 0,
    jours_conge_pris: 0,
    taux_presence_pct: 100,
    heures_normales: 173.33,
    heures_sup_25: 10,
    heures_sup_50: 0,
    total_retards_min: 15,
    retenue_retards: 0,
    prime_hs_25: 50000,
    prime_hs_50: 0,
    regles_appliquees: [
    {
      code: 'PRIME_PERF',
      libelle: 'Prime de performance',
      montant: 100000,
      imposable: true,
      categorie: 'prime'
    },
    {
      code: 'IND_TRANSPORT',
      libelle: 'Indemnité de transport',
      montant: 50000,
      imposable: false,
      categorie: 'indemnite'
    }],

    regles_rejetees: [],
    cotis_ipres_a_sal: 34200,
    cotis_ipres_b_sal: 0,
    cotis_css_sal: 0,
    trimf: 3500,
    ir: 104800,
    cotis_ipres_a_pat: 51300,
    cotis_ipres_b_pat: 0,
    cotis_css_pat: 42000,
    total_cotis_pat: 93300,
    avances_deduites: 0,
    autres_retenues: 0,
    elements_manuels_detail: [],
    salaire_imposable: 915800,
    prix_heure: 4615,
    date_paiement: '2024-05-30'
  },
  demandes: [
  {
    id: 'DEM-001',
    type_demande: 'congé',
    description: 'Congés annuels',
    date_debut: '2024-08-12',
    date_fin: '2024-08-23',
    statut: 'approuvé',
    reponse: 'Bonnes vacances !'
  },
  {
    id: 'DEM-002',
    type_demande: 'télétravail',
    description: 'Problème de plomberie à la maison',
    date_debut: '2024-06-05',
    date_fin: '2024-06-05',
    statut: 'en_attente'
  }],

  disciplinaire: {
    total: 1,
    en_attente: 1,
    demandes: [
    {
      id: 'DISC-001',
      type: "Demande d'explication",
      motif: 'Retards répétés la semaine dernière',
      date_faits: '2024-05-20',
      statut: 'en_attente',
      delai_reponse: '2024-06-10'
    }]

  },
  forms_pending: [
  {
    assignment_id: 'ASG-001',
    form_id: 'FRM-001',
    form_name: 'Évaluation trimestrielle',
    form_type: 'RH',
    is_anonymous: false,
    is_public: false,
    assigned_at: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    assignment_id: 'ASG-002',
    form_id: 'FRM-002',
    form_name: 'Sondage QVT',
    form_type: 'QVT',
    is_anonymous: true,
    is_public: false,
    assigned_at: new Date(Date.now() - 86400000 * 5).toISOString()
  }],

  form_schema: {
    id: 'FRM-001',
    name: 'Évaluation trimestrielle',
    description:
    'Veuillez remplir cette auto-évaluation avant votre entretien.',
    fields: [
    {
      id: 'f1',
      type: 'mood',
      label: 'Comment vous sentez-vous ce trimestre ?',
      required: true
    },
    {
      id: 'f2',
      type: 'scale',
      label:
      'Évaluez votre charge de travail (1 = très faible, 10 = excessive)',
      min: 1,
      max: 10,
      required: true
    },
    {
      id: 'f3',
      type: 'text',
      label: 'Quelles ont été vos principales réalisations ?',
      required: true
    },
    {
      id: 'f4',
      type: 'choice',
      label: 'Avez-vous besoin de formation ?',
      options: ['Oui', 'Non'],
      required: true
    }]

  },
  meets: [
  {
    id: 'MEET-001',
    titre: 'Point Hebdo Tech',
    status: 'planned',
    scheduled_at: new Date(Date.now() + 3600000 * 2).toISOString(),
    duration_min: 45,
    is_moderator: false,
    participants: ['fatou.diop', 'moussa.fall', 'amina.sarr']
  },
  {
    id: 'MEET-002',
    titre: 'Revue de sprint',
    status: 'planned',
    scheduled_at: new Date(Date.now() + 86400000).toISOString(),
    duration_min: 60,
    is_moderator: true,
    participants: ['fatou.diop', 'equipe.tech']
  }],

  emails: [
  {
    id: 'EML-001',
    sender: 'rh@entreprise.sn',
    recipient: DEMO_USER_EMAIL,
    subject: 'Mise à jour de la mutuelle',
    body: "Bonjour Fatou,\n\nVeuillez trouver ci-joint les nouvelles conditions de la mutuelle santé applicables à partir du mois prochain.\n\nCordialement,\nL'équipe RH",
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
    is_read: false,
    has_attachments: true
  },
  {
    id: 'EML-002',
    sender: 'moussa.fall@entreprise.sn',
    recipient: DEMO_USER_EMAIL,
    subject: 'Re: Specs API',
    body: "Salut Fatou,\n\nC'est tout bon pour moi, on peut partir sur cette structure.\n\nA+",
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    is_read: true,
    has_attachments: false
  }],

  secure_received: [
  {
    id: 'SEC-001',
    sender: 'rh@entreprise.sn',
    recipient: DEMO_USER_EMAIL,
    subject_hint: 'Avenant contrat',
    sent_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    expires_at: new Date(Date.now() + 86400000 * 5).toISOString(),
    is_opened: false,
    download_count: 0,
    max_downloads: 3,
    downloads_remaining: 3,
    failed_attempts: 0,
    is_revoked: false,
    status: 'envoyé'
  }],

  secure_sent: [],
  kpi: {
    employe_id: 'EMP-2023-042',
    score_evaluation: 4.2,
    kpi_atteint: true,
    impact_primes: 'Prime trimestrielle débloquée',
    note: 'Excellente progression sur les objectifs techniques.'
  }
};

// Generates realistic pointages for the current month
function generatePointages() {
  const [y, m] = currentPeriode().split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const pointages = [];
  const details = [];
  let totalTrav = 0;
  let totalSup = 0;
  let joursTrav = 0;
  let joursAbs = 0;

  for (let i = 1; i <= daysInMonth; i++) {
    const date = new Date(y, m - 1, i);
    const dateStr = date.toISOString().slice(0, 10);
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const isToday = date.toDateString() === new Date().toDateString();
    const isFuture = date > new Date();

    if (isFuture) continue;

    if (isWeekend) {
      details.push({ date_jour: dateStr, heures_travaillees: 0, heures_sup: 0 });
      continue;
    }

    // Random absence (5% chance)
    if (Math.random() < 0.05 && !isToday) {
      joursAbs++;
      details.push({ date_jour: dateStr, heures_travaillees: 0, heures_sup: 0 });
      continue;
    }

    // Normal day
    joursTrav++;
    const arriveeMin = 450 + Math.floor(Math.random() * 45); // 07:30 - 08:15
    const departMin = 1020 + Math.floor(Math.random() * 90); // 17:00 - 18:30

    const arrivee = `${String(Math.floor(arriveeMin / 60)).padStart(2, '0')}:${String(arriveeMin % 60).padStart(2, '0')}`;
    let depart = `${String(Math.floor(departMin / 60)).padStart(2, '0')}:${String(departMin % 60).padStart(2, '0')}`;

    if (isToday) {
      depart = undefined as any; // Not departed yet
    }

    const isRetard = arriveeMin > 480; // After 08:00
    const trav = isToday ? 4 : Math.max(0, (departMin - arriveeMin - 60) / 60); // 1h pause
    const sup = Math.max(0, trav - 8);

    totalTrav += trav;
    totalSup += sup;

    pointages.push({
      date_jour: dateStr,
      heure_arrivee: arrivee,
      heure_depart: depart,
      statut: isRetard ? 'retard' : 'present',
      temps_travail_min: isToday ? 240 : departMin - arriveeMin - 60
    });

    details.push({
      date_jour: dateStr,
      heures_travaillees: trav,
      heures_sup: sup,
      heure_arrivee: arrivee,
      heure_depart: depart
    });
  }

  return {
    pointages,
    suivi: {
      periode: currentPeriode(),
      total_heures_travaillees: totalTrav,
      total_heures_sup: totalSup,
      jours_travailles: joursTrav,
      jours_absence: joursAbs,
      details
    }
  };
}

const { pointages: MOCK_POINTAGES, suivi: MOCK_SUIVI } = generatePointages();

function generatePlanningEnrichi(annee: number, mois: number) {
  const daysInMonth = new Date(annee, mois, 0).getDate();
  const jours = [];
  const weekdays = [
  'dimanche',
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi'];


  for (let i = 1; i <= daysInMonth; i++) {
    const date = new Date(annee, mois - 1, i);
    const dateStr = date.toISOString().slice(0, 10);
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;

    const p = MOCK_POINTAGES.find((p) => p.date_jour === dateStr);

    jours.push({
      date: dateStr,
      jour_semaine: weekdays[date.getDay()],
      est_off: isWeekend,
      est_suspension: false,
      statut_pointage: p ?
      p.statut :
      isWeekend ?
      null :
      date < new Date() ?
      'absent' :
      null,
      heure_arrivee: p?.heure_arrivee || null,
      heure_depart: p?.heure_depart || null,
      horaire_prevu: isWeekend ?
      { debut: 'OFF', fin: 'OFF', pause: 'OFF' } :
      { debut: '08:00', fin: '17:00', pause: '12:30-13:30' }
    });
  }

  return {
    annee,
    mois,
    source_planning: 'Standard',
    nb_jours_suspension: 0,
    jours
  };
}

export function useApi() {
  const apiFetch = useCallback(
    async <T = any,>(path: string, opts: ApiOptions = {}): Promise<T> => {
      // Simulate network delay
      await delay(300 + Math.random() * 400);

      // Parse path
      const url = new URL(path, 'http://mock');
      const pathname = url.pathname;

      // Route matching
      if (pathname === '/profil') return MOCK_DB.profil as T;
      if (pathname === '/moyen-paiement') return MOCK_DB.moyen_paiement as T;
      if (pathname === '/regime-paie') return MOCK_DB.regime_paie as T;
      if (pathname === '/bulletins') return MOCK_DB.bulletins as T;
      if (pathname.startsWith('/bulletins/')) {
        if (pathname.endsWith('/excel')) {
          // Mock excel blob
          if (opts.raw) {
            const blob = new Blob(['mock excel data'], {
              type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            });
            return new Response(blob, {
              headers: {
                'content-disposition': 'attachment; filename="bulletin.xlsx"'
              }
            }) as T;
          }
        }
        return MOCK_DB.bulletin_detail as T;
      }
      if (pathname.startsWith('/suivi-temps')) return MOCK_SUIVI as T;
      if (pathname.startsWith('/heures-sup')) return MOCK_SUIVI as T;
      if (pathname.startsWith('/pointages')) return MOCK_POINTAGES as T;
      if (pathname === '/kpi') return MOCK_DB.kpi as T;
      if (pathname.startsWith('/planning/mois-enrichi')) {
        const annee = parseInt(
          url.searchParams.get('annee') || String(new Date().getFullYear())
        );
        const mois = parseInt(
          url.searchParams.get('mois') || String(new Date().getMonth() + 1)
        );
        return generatePlanningEnrichi(annee, mois) as T;
      }
      if (pathname === '/demandes') {
        if (opts.method === 'POST') return { success: true } as T;
        return MOCK_DB.demandes as T;
      }
      if (pathname === '/disciplinaire/demandes')
      return MOCK_DB.disciplinaire as T;
      if (pathname.startsWith('/disciplinaire/demandes/')) {
        if (pathname.endsWith('/repondre')) return { success: true } as T;
        return MOCK_DB.disciplinaire.demandes[0] as T;
      }
      if (pathname === '/forms/pending') return MOCK_DB.forms_pending as T;
      if (pathname.startsWith('/forms/')) {
        if (pathname.endsWith('/respond')) return { success: true } as T;
        return MOCK_DB.form_schema as T;
      }
      if (pathname.startsWith('/e/demo/forms/anonymous/')) {
        if (pathname.endsWith('/respond')) {
          if (opts.raw)
          return new Response(JSON.stringify({ success: true })) as T;
          return { success: true } as T;
        }
        if (opts.raw)
        return new Response(JSON.stringify(MOCK_DB.form_schema)) as T;
        return MOCK_DB.form_schema as T;
      }
      if (pathname === '/meets') return MOCK_DB.meets as T;
      if (pathname === '/emails') return MOCK_DB.emails as T;
      if (pathname.startsWith('/emails/')) {
        if (pathname.endsWith('/read')) return { success: true } as T;
        if (pathname.endsWith('/attachments')) {
          return [
          {
            id: 'ATT-1',
            filename: 'document.pdf',
            size: 1024000,
            size_human: '1 Mo',
            mime_type: 'application/pdf'
          }] as
          T;
        }
        if (pathname.endsWith('/send') || pathname.endsWith('/send-with-files'))
        return { success: true } as T;
      }
      if (pathname.startsWith('/attachments/')) {
        if (pathname.endsWith('/download') && opts.raw) {
          const blob = new Blob(['mock pdf data'], { type: 'application/pdf' });
          return new Response(blob, {
            headers: {
              'content-disposition': 'attachment; filename="document.pdf"'
            }
          }) as T;
        }
      }
      if (pathname === '/secure-send/received')
      return MOCK_DB.secure_received as T;
      if (pathname === '/secure-send/sent') return MOCK_DB.secure_sent as T;
      if (pathname === '/secure-send/send') {
        return {
          package_id: 'SEC-NEW',
          decrypt_code: 'A1B2-C3D4-E5F6-G7H8',
          expires_at: new Date(Date.now() + 86400000).toISOString(),
          max_downloads: 3,
          warning: 'Conservez ce code, il ne sera plus affiché.'
        } as T;
      }
      if (
      pathname.startsWith('/secure-send/received/') &&
      pathname.endsWith('/open'))
      {
        return {
          package_id: 'SEC-001',
          sender: 'rh@entreprise.sn',
          recipient: DEMO_USER_EMAIL,
          subject: 'Avenant contrat',
          body: 'Veuillez trouver ci-joint votre avenant.',
          sent_at: MOCK_DB.secure_received[0].sent_at,
          attachments: [
          {
            filename: 'avenant.pdf',
            mime_type: 'application/pdf',
            size_bytes: 500000,
            download_required: true
          }],

          downloads_remaining: 2
        } as T;
      }
      if (
      pathname.startsWith('/secure-send/received/') &&
      pathname.endsWith('/attachment') &&
      opts.raw)
      {
        const blob = new Blob(['mock secure pdf'], { type: 'application/pdf' });
        return new Response(blob, {
          headers: {
            'content-disposition': 'attachment; filename="avenant.pdf"'
          }
        }) as T;
      }
      if (pathname === '/rh-email') return { rh_email: 'rh@entreprise.sn' } as T;
      if (pathname === '/change-password') return { success: true } as T;

      // Fallback
      console.warn('Mock API unhandled path:', pathname);
      return {} as T;
    },
    []
  );

  return apiFetch;
}

export function useEmployeeApi() {
  const apiFetch = useApi();
  // We don't need to implement all of these for the demo since the pages use useApi directly mostly,
  // but we export an empty object to satisfy any imports if they exist.
  return {} as any;
}