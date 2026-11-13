// portofolio/src/components/portfolio/RoleGraph.tsx
import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { roleCategories, totalRoles } from '../../data/roles';
import { buildConstellation, VIEW } from '../../utils/constellation';
import { tt } from '@/i18n/translate';

export type Selection = { categoryId: string; roleIndex: number } | null;

type RoleGraphProps = {
  selectedRole: Selection;
  focusCategory: string | null;
  onSelectRole: (selection: Selection) => void;
  onSelectCategory: (categoryId: string | null) => void;
};

const EASE = [0.23, 1, 0.32, 1] as const;

export function RoleGraph({
  selectedRole,
  focusCategory,
  onSelectRole,
  onSelectCategory
}: RoleGraphProps) {
  const reduce = useReducedMotion();

  // Construction sécurisée
  const { hubs, nodes, center } = useMemo(() => {
    try {
      return buildConstellation(roleCategories || []);
    } catch (e) {
      console.warn('Erreur buildConstellation:', e);
      return { hubs: [], nodes: [], center: { x: 600, y: 600 } };
    }
  }, []);

  const byId = useMemo(
    () => Object.fromEntries((roleCategories || []).map((c) => [c.id, c])),
    []
  );

  const isDimmed = (categoryId: string) =>
    focusCategory !== null && focusCategory !== categoryId;

  if (!nodes || nodes.length === 0) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px] bg-ink-50 rounded-xl">
        <p className="text-ink-500">{tt("Chargement du graphe...")}</p>
      </div>
    );
  }

  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      className="h-auto w-full select-none overflow-visible"
      role="group"
      aria-label={tt("Graphe des {{totalRoles}} métiers, regroupés en {{length}} pôles", { totalRoles, length: roleCategories.length })}
    >
      {/* Orbites */}
      <g aria-hidden="true">
        {[180, 322, 470].map((r) => (
          <circle
            key={r}
            cx={center.x || 600}
            cy={center.y || 600}
            r={r}
            fill="none"
            stroke="#D9D6C6"
            strokeWidth={1}
            strokeDasharray="2 8"
          />
        ))}
      </g>

      {/* Liens */}
      <g aria-hidden="true">
        {hubs.map((hub) => {
          const category = byId[hub.categoryId];
          if (!category) return null;
          return (
            <line
              key={hub.categoryId}
              x1={center.x || 600}
              y1={center.y || 600}
              x2={hub.x || 600}
              y2={hub.y || 600}
              stroke={category.color || '#666'}
              strokeWidth={1.5}
              strokeOpacity={isDimmed(hub.categoryId) ? 0.12 : 0.45}
            />
          );
        })}
      </g>

      {/* Cercles des métiers */}
      <g style={{ mixBlendMode: 'multiply' }}>
        {nodes.map((node) => {
          const category = byId[node.categoryId];
          if (!category) return null;

          const role = category.roles?.[node.roleIndex];
          if (!role) return null;

          const selected =
            selectedRole?.categoryId === node.categoryId &&
            selectedRole?.roleIndex === node.roleIndex;
          const dim = isDimmed(node.categoryId);

          const cx =
            typeof node.x === 'number' && !isNaN(node.x) ? node.x : 600;
          const cy =
            typeof node.y === 'number' && !isNaN(node.y) ? node.y : 600;
          const r =
            typeof node.r === 'number' && !isNaN(node.r) && node.r > 0
              ? node.r
              : 20;

          return (
            <motion.g
              key={node.key}
              role="button"
              tabIndex={0}
              aria-label={`${role.title} — ${category.label}`}
              aria-pressed={selected}
              className="cursor-pointer focus:outline-none"
              onClick={() =>
                onSelectRole({
                  categoryId: node.categoryId,
                  roleIndex: node.roleIndex
                })
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectRole({
                    categoryId: node.categoryId,
                    roleIndex: node.roleIndex
                  });
                }
              }}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: dim ? 0.22 : 1, scale: 1 }}
              transition={{
                duration: 0.24,
                delay: Math.min(node.index * 0.012, 0.4),
                ease: EASE
              }}
              whileHover={{ scale: 1.12 }}
              whileFocus={{ scale: 1.12 }}
              style={{ transformOrigin: `${cx}px ${cy}px` }}
            >
              {/* Flottement via transform (jamais via l'attribut cy) */}
              <motion.g
                animate={
                  reduce ? undefined : { y: [0, -5 - (node.index % 3), 0] }
                }
                transition={{
                  duration: 5 + (node.index % 5) * 0.7,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: node.index * 0.09
                }}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={category.color || '#666'}
                  fillOpacity={selected ? 0.95 : 0.62}
                  stroke="#1C1B15"
                  strokeWidth={selected ? 2.5 : 1.2}
                />
                <text
                  x={cx}
                  y={cy + 4}
                  textAnchor="middle"
                  className="pointer-events-none font-mono"
                  style={{ fontSize: 12, fill: '#0F0E0A', fontWeight: 500 }}
                >
                  {String(node.index + 1).padStart(2, '0')}
                </text>
              </motion.g>
            </motion.g>
          );
        })}
      </g>

      {/* Pôles */}
      <g>
        {hubs.map((hub) => {
          const category = byId[hub.categoryId];
          if (!category) return null;

          const active = focusCategory === hub.categoryId;
          const dim = isDimmed(hub.categoryId);

          const hx = typeof hub.x === 'number' && !isNaN(hub.x) ? hub.x : 600;
          const hy = typeof hub.y === 'number' && !isNaN(hub.y) ? hub.y : 600;
          const hr =
            typeof hub.r === 'number' && !isNaN(hub.r) && hub.r > 0
              ? hub.r
              : 40;

          const labelOffset =
            Math.sin(hub.angle || 0) >= 0 ? hr + 24 : -(hr + 14);

          return (
            <motion.g
              key={hub.categoryId}
              role="button"
              tabIndex={0}
              aria-label={`Pôle ${category.label}, ${category.roles?.length || 0} métiers`}
              aria-pressed={active}
              className="cursor-pointer focus:outline-none"
              onClick={() => onSelectCategory(active ? null : hub.categoryId)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectCategory(active ? null : hub.categoryId);
                }
              }}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: dim ? 0.3 : 1, scale: 1 }}
              transition={{ duration: 0.24, ease: EASE }}
              whileHover={{ scale: 1.08 }}
              whileFocus={{ scale: 1.08 }}
              style={{ transformOrigin: `${hx}px ${hy}px` }}
            >
              <circle
                cx={hx}
                cy={hy}
                r={hr}
                fill="#F6F5EE"
                stroke="#1C1B15"
                strokeWidth={2}
              />
              <circle
                cx={hx}
                cy={hy}
                r={Math.max(hr - 9, 1)}
                fill={category.color || '#666'}
                fillOpacity={0.9}
              />
              <text
                x={hx}
                y={hy + 5}
                textAnchor="middle"
                className="pointer-events-none font-mono"
                style={{ fontSize: 14, fill: '#0F0E0A', fontWeight: 500 }}
              >
                {String(category.roles?.length || 0).padStart(2, '0')}
              </text>
              <text
                x={hx}
                y={hy + labelOffset}
                textAnchor="middle"
                className="pointer-events-none font-mono uppercase"
                style={{ fontSize: 13, fill: '#2F2D24', letterSpacing: '0.12em' }}
              >
                {category.short}
              </text>
            </motion.g>
          );
        })}
      </g>

      {/* Noyau central */}
      <g aria-hidden="true">
        <circle
          cx={center.x || 600}
          cy={center.y || 600}
          r={82}
          fill="#FFD43B"
          stroke="#1C1B15"
          strokeWidth={2}
        />
        <text
          x={center.x || 600}
          y={(center.y || 600) + 4}
          textAnchor="middle"
          className="font-display"
          style={{ fontSize: 56, fill: '#0F0E0A' }}
        >
          {totalRoles}
        </text>
        <text
          x={center.x || 600}
          y={(center.y || 600) + 30}
          textAnchor="middle"
          className="font-mono uppercase"
          style={{ fontSize: 11, fill: '#2F2D24', letterSpacing: '0.2em' }}
        >{tt("métiers")}</text>
      </g>
    </svg>
  );
}
