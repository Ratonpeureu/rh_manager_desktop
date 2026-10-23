import type { LucideIcon } from 'lucide-react';

export type Role = {
  title: string;
  detail: string;
  icon: LucideIcon;
  optional?: boolean;
};

export type RoleCategory = {
  id: string;
  label: string;
  short: string;
  color: string;
  illustration: string;
  icon: LucideIcon;
  roles: Role[];
};

export type RoleNode = {
  key: string;
  index: number;
  categoryId: string;
  roleIndex: number;
  x: number;
  y: number;
  r: number;
};

export type HubNode = {
  categoryId: string;
  x: number;
  y: number;
  r: number;
  angle: number;
};