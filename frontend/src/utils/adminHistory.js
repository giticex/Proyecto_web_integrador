const KEY='tz_admin_historial_v1';
export function readAdminHistory(){try{const rows=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(rows)?rows:[];}catch{return [];}}
export function recordAdminHistory(event){try{const session=JSON.parse(localStorage.getItem('sesion')||'null');const rows=readAdminHistory();rows.unshift({...event,fecha:new Date().toISOString(),actor:session?.usuario||'No identificado',id:globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`});localStorage.setItem(KEY,JSON.stringify(rows));return true;}catch{return false;}}
