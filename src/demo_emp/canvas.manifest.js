export const manifest = {
  screens: {
    scr_qye32d: { name: "Accueil · Tableau de bord", route: "/", position: { "x": 160, "y": 220 } },
    scr_j3rc40: { name: "Pointages & HS", route: "/pointages", position: { "x": 160, "y": 2200 } },
    scr_znjlan: { name: "Rémunération", route: "/bulletins", position: { "x": 160, "y": 4180 } },
    scr_933m88: { name: "Demandes", route: "/demandes", position: { "x": 1560, "y": 2200 } },
    scr_upb6ng: { name: "Formulaires", route: "/formulaires", position: { "x": 1560, "y": 6160 } },
    scr_48zzkt: { name: "Messagerie", route: "/messagerie", position: { "x": 160, "y": 6160 } },
    scr_tbhiuf: { name: "Réunions", route: "/reunions", position: { "x": 2960, "y": 2200 } },
    scr_s45ve5: { name: "Mon Profil", route: "/profil", position: { "x": 160, "y": 8140 } }
  },
  sections: {
    sec_63knwm: { name: "Home & Dashboard", x: 0, y: 0, width: 1520, height: 1180 },
    sec_b5d6ht: { name: "Work Management", x: 0, y: 1980, width: 4320, height: 1180 },
    sec_hitfxm: { name: "Compensation & Payroll", x: 0, y: 3960, width: 1520, height: 1180 },
    sec_xba927: { name: "Communication", x: 0, y: 5940, width: 2920, height: 1180 },
    sec_ucdxhu: { name: "Account & Settings", x: 0, y: 7920, width: 1520, height: 1180 }
  },
  layers: [
  { kind: "section", id: "sec_63knwm", children: [
    { kind: "screen", id: "scr_qye32d" }]
  },
  { kind: "section", id: "sec_b5d6ht", children: [
    { kind: "screen", id: "scr_j3rc40" },
    { kind: "screen", id: "scr_933m88" },
    { kind: "screen", id: "scr_tbhiuf" }]
  },
  { kind: "section", id: "sec_hitfxm", children: [
    { kind: "screen", id: "scr_znjlan" }]
  },
  { kind: "section", id: "sec_xba927", children: [
    { kind: "screen", id: "scr_48zzkt" },
    { kind: "screen", id: "scr_upb6ng" }]
  },
  { kind: "section", id: "sec_ucdxhu", children: [
    { kind: "screen", id: "scr_s45ve5" }]
  }]

};