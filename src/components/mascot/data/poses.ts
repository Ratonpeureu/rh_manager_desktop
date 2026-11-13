import type { AraForce, Mood } from '../types/mascot';
import { tt } from '@/i18n/translate';

export const poses: {id: Mood;label: string;}[] = [
{ id: 'idle', label: tt("Repos") },
{ id: 'hop', label: tt("Sautille") },
{ id: 'fly', label: tt("Vole") },
{ id: 'hover', label: tt("Plane") },
{ id: 'wave', label: tt("Salue") },
{ id: 'dance', label: tt("Danse") },
{ id: 'talk', label: tt("Parle") },
{ id: 'look', label: tt("Regarde") },
{ id: 'think', label: tt("Réfléchit") },
{ id: 'happy', label: tt("Content") },
{ id: 'alert', label: tt("Alerte") },
{ id: 'error', label: tt("Oups") },
{ id: 'ruffle', label: tt("S’ébouriffe") },
{ id: 'sleep', label: tt("Dort") }];


export const forces: {id: Exclude<AraForce, null>;label: string;}[] = [
{ id: 'greet', label: tt("Saluer") },
{ id: 'think', label: tt("Réfléchir") },
{ id: 'happy', label: tt("Succès") },
{ id: 'error', label: tt("Erreur") },
{ id: 'alert', label: tt("Nouveau message") }];


export const realSizes = [
{ size: 48, label: tt("En-tête du chat") },
{ size: 68, label: tt("Autour du bouton") },
{ size: 96, label: tt("Écran d’accueil") }];


export const launcherLines = ['Salut !', 'Besoin d’un coup de main ?', 'Psst… par ici !', 'Une question ?', 'Rrraa !'];

export const aviaryLines = ['Coucou !', 'On discute ?', 'Je suis Rubi !', 'Rrraa !', 'Pose-moi une question !'];