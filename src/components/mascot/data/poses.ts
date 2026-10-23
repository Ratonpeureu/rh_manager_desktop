import type { AraForce, Mood } from '../types/mascot';

export const poses: {id: Mood;label: string;}[] = [
{ id: 'idle', label: 'Repos' },
{ id: 'hop', label: 'Sautille' },
{ id: 'fly', label: 'Vole' },
{ id: 'hover', label: 'Plane' },
{ id: 'wave', label: 'Salue' },
{ id: 'dance', label: 'Danse' },
{ id: 'talk', label: 'Parle' },
{ id: 'look', label: 'Regarde' },
{ id: 'think', label: 'Réfléchit' },
{ id: 'happy', label: 'Content' },
{ id: 'alert', label: 'Alerte' },
{ id: 'error', label: 'Oups' },
{ id: 'ruffle', label: 'S’ébouriffe' },
{ id: 'sleep', label: 'Dort' }];


export const forces: {id: Exclude<AraForce, null>;label: string;}[] = [
{ id: 'greet', label: 'Saluer' },
{ id: 'think', label: 'Réfléchir' },
{ id: 'happy', label: 'Succès' },
{ id: 'error', label: 'Erreur' },
{ id: 'alert', label: 'Nouveau message' }];


export const realSizes = [
{ size: 48, label: 'En-tête du chat' },
{ size: 68, label: 'Autour du bouton' },
{ size: 96, label: 'Écran d’accueil' }];


export const launcherLines = ['Salut !', 'Besoin d’un coup de main ?', 'Psst… par ici !', 'Une question ?', 'Rrraa !'];

export const aviaryLines = ['Coucou !', 'On discute ?', 'Je suis Rubi !', 'Rrraa !', 'Pose-moi une question !'];