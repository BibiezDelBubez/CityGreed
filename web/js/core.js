"use strict";
/* ---------- dati incorporati e utilità comuni ---------- */
const D = JSON.parse(document.getElementById('gamedata').textContent);
const IC = JSON.parse(document.getElementById('icondata').textContent);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const Y = z => -z;                                   // nord in alto
const path = rings => rings.map(r => 'M' + r.map(p => p[0] + ' ' + Y(p[1])).join('L') + 'Z').join('');

/* ---------- nomi ---------- */
const nm = k => D.names[k] || String(k || '').replace(/^ba:[a-z]+_/, '');
const NB = x => 'ba:neighborhood_' + x;
const addrId = (street, number) => street + '|' + number;
const addrName = b => b.n + ' ' + (D.streets[b.s] || b.s);
const bizKey = t => String(t || '').replace('ba:businesstype_', '');
const bizIcon = t => IC.biz[bizKey(t)] || 'store';
const svgIcon = n => `<svg class="ic" viewBox="0 0 24 24">${IC.svg[n]}</svg>`;

/* ---------- chi compare sulla mappa ---------- */
const SPECIAL = [
  {key: 'huang',   name: 'Huang Guo',         slug: 'huang_guo',              nb: NB('midtown'),        color: '#ee3ee0'},
  {key: 'ingrid',  name: 'Ingrid Schneider',  slug: 'ingrid_schneider',       nb: NB('garmentdistrict'), color: '#3fe02a'},
  {key: 'jessica', name: 'Jessica Johnson',   slug: 'jessica_johnson',        nb: NB('hellskitchen'),   color: '#3d6bff'},
  {key: 'thierry', name: 'Thierry L. Moreau', slug: 'thierry_laurent_moreau', nb: NB('murrayhill'),     color: '#ff3b3b'}];
const OWNERS = [...SPECIAL, {key: 'me', name: 'Le mie', color: '#ffffff'}, {key: 'other', name: 'Altri rivali', color: '#e0b84c', off: true}];
const color = Object.fromEntries(OWNERS.map(o => [o.key, o.color]));
const shown = Object.fromEntries(OWNERS.map(o => [o.key, !o.off]));
const ownerName = key => !key ? '—' : key === 'me' ? 'Tu' : key === 'other' ? 'Altro rivale' : OWNERS.find(o => o.key === key).name;

/* ---------- ruoli di un edificio e livelli visibili ---------- */
const ROLES = [
  {key: 'prop',   layer: 'Di proprietà', plural: 'Proprietà', mark: 'sw'},
  {key: 'tenant', layer: 'In affitto',   plural: 'Affitti',   mark: 'sw striped'},
  {key: 'biz',    layer: 'Attività',     plural: 'Attività',  mark: 'sw round'}];

/* ---------- aspetto della mappa ---------- */
const STYLE = {
  building: '#6a7176', outline: '#23272c', highlight: '#ffe14d',
  background: {hland: '#4c7040', base: '#2f333b', walk: '#8a908f', grass: '#4c7040', road: '#2f333b', bld: '#555c60'}};
const BACKGROUND_ORDER = ['hland', 'base', 'walk', 'grass', 'road', 'bld'];
const AREAS = {all: [-3420, -1760, 520, 600], mh: [-620, -460, 460, 530], ic: [-1900, -1570, -1320, -680], ha: [-3380, -1760, -2300, -950]};

let state = null;   // {regs, rivals, specials, owned, unknown}: compilato da save.js
