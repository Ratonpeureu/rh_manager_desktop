export const BASE_URL = 'https://rhmanager.site';

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('admin_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    let errorMsg = 'Une erreur est survenue';
    try {
      const errorData = await response.json();
      errorMsg = errorData.detail || errorMsg;
    } catch (e) {

      // Ignore JSON parse error
    }throw new Error(errorMsg);
  }

  return response.json();
}



export interface Categorie {
  id: string
  label: string
}

// Garder synchronisé avec rh_manager/services/blog_categories.py
export const CATEGORIES_BLOG: Categorie[] = [
  { id: 'guide', label: 'Guide pratique' },
  { id: 'actualite', label: 'Actualité RH' },
  { id: 'analyse-marche', label: 'Analyse de marché' },
  { id: 'reglementation', label: 'Réglementation & droit du travail' },
  { id: 'recrutement', label: 'Recrutement' },
  { id: 'temoignage', label: "Témoignage / retour d'expérience" },
  { id: 'produit', label: 'RH Manager — produit & nouveautés' },
]

export const TYPES_CONTRAT_EMPLOI: Categorie[] = [
  { id: 'CDI', label: 'CDI' },
  { id: 'CDD', label: 'CDD' },
  { id: 'Stage', label: 'Stage' },
  { id: 'Freelance', label: 'Freelance' },
  { id: 'Alternance', label: 'Alternance' },
]



/** Variante de apiFetch pour FormData (multipart). Ne pas définir Content-Type. */
export async function apiFetchForm(endpoint: string, formData: FormData, method: 'POST' | 'PATCH' = 'POST') {
  const token = localStorage.getItem('admin_token');
  const headers: HeadersInit = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    body: formData,
  });

  if (!res.ok) {
    let msg = 'Une erreur est survenue';
    try {
      const data = await res.json();
      msg = data.detail || msg;
    } catch { /* ignore */ }
    throw new Error(msg);
  }
  return res.json();
}

