/* ---------- dati incorporati e strumenti per la pagina (DOM, testo sicuro, SVG) ---------- */
"use strict";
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
const note = (text, warn) => `<p class="note${warn ? ' warn' : ''}">${text}</p>`;
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
