import type { Target, Transition } from 'framer-motion';
import type { AccentKey, MotionPresetKey } from '../types/mascot';

interface MotionPreset {
  animate: Target;
  transition: Transition;
  origin: string;
}

const loop = (duration: number): Transition => ({
  duration,
  repeat: Infinity,
  ease: 'easeInOut'
});

export const motionPresets: Record<MotionPresetKey, MotionPreset> = {
  wave: {
    animate: { y: [0, -10, 0], rotate: [-1.5, 1.5, -1.5] },
    transition: loop(3.2),
    origin: '50% 100%'
  },
  tap: {
    animate: { y: [0, -6, 0], scale: [1, 1.02, 1] },
    transition: loop(2.4),
    origin: '50% 100%'
  },
  drop: {
    animate: { y: [0, -12, 0] },
    transition: loop(2.8),
    origin: '50% 100%'
  },
  guard: {
    animate: { scale: [1, 1.035, 1] },
    transition: loop(2.6),
    origin: '50% 90%'
  },
  weigh: {
    animate: { rotate: [-2.2, 2.2, -2.2] },
    transition: loop(3.6),
    origin: '50% 100%'
  },
  lounge: {
    animate: { y: [0, -5, 0], rotate: [0.8, -0.8, 0.8] },
    transition: loop(4.2),
    origin: '50% 100%'
  },
  unroll: {
    animate: { y: [0, -8, 0], rotate: [1.2, -1.2, 1.2] },
    transition: loop(3),
    origin: '50% 100%'
  },
  present: {
    animate: { x: [-6, 6, -6], y: [0, -5, 0] },
    transition: loop(3.4),
    origin: '50% 100%'
  },
  ponder: {
    animate: { rotate: [-2.5, 2.5, -2.5] },
    transition: loop(3.8),
    origin: '50% 100%'
  },
  cheer: {
    animate: { y: [0, -16, 0], scale: [1, 1.03, 1] },
    transition: loop(1.6),
    origin: '50% 100%'
  },
  brief: {
    animate: { y: [0, -7, 0], rotate: [-1.2, 1.2, -1.2] },
    transition: loop(3),
    origin: '50% 100%'
  },
  stand: {
    animate: { y: [0, -5, 0], scale: [1, 1.015, 1] },
    transition: loop(4),
    origin: '50% 100%'
  },
  heart: {
    animate: { scale: [1, 1.04, 1], y: [0, -6, 0] },
    transition: loop(2.2),
    origin: '50% 100%'
  },
  invite: {
    animate: { y: [0, -9, 0], rotate: [1, -1, 1] },
    transition: loop(2.9),
    origin: '50% 100%'
  }
};

export const accentStyles: Record<
  AccentKey,
  {stage: string;chip: string;text: string;ring: string;}> =
{
  brand: {
    stage: 'bg-brand-50',
    chip: 'bg-brand-100 text-brand-700',
    text: 'text-brand-600',
    ring: 'group-hover:ring-brand-200'
  },
  mane: {
    stage: 'bg-mane-50',
    chip: 'bg-mane-100 text-mane-600',
    text: 'text-mane-600',
    ring: 'group-hover:ring-mane-100'
  },
  leaf: {
    stage: 'bg-leaf-50',
    chip: 'bg-leaf-50 text-leaf-600',
    text: 'text-leaf-600',
    ring: 'group-hover:ring-leaf-500/20'
  },
  berry: {
    stage: 'bg-berry-50',
    chip: 'bg-berry-50 text-berry-600',
    text: 'text-berry-600',
    ring: 'group-hover:ring-berry-500/20'
  },
  violet: {
    stage: 'bg-violet-50',
    chip: 'bg-violet-50 text-violet-600',
    text: 'text-violet-600',
    ring: 'group-hover:ring-violet-500/20'
  }
};