// En-têtes de sécurité (fichier _headers, 30/11/2026) : fait tourner n'importe quel test du dépôt avec les en-têtes que
// Cloudflare Pages envoie en ligne, Content-Security-Policy compris, et fait échouer le test si le navigateur refuse quoi
// que ce soit (script, style, image, police, appel à la base...). Aucun test n'est modifié : on le charge avant lui.
//   node -r ./tests/entetes-env.cjs tests/taches.cjs
//   APPARENCE=pixel node -r ./tests/entetes-env.cjs tests/taches.cjs
// Les en-têtes sont lus dans _headers (bloc « /* ») et ajoutés par le serveur de test lui-même à chaque réponse HTML
// (comme Cloudflare, sans intercepter le navigateur). Seule différence avec le site : connect-src accepte aussi
// http://localhost:* (et 127.0.0.1), où tournent le faux Firebase et la fausse connexion des tests (en ligne, la base est
// en https://…firebasedatabase.app). La CSP d'une page vaut pour tout ce qu'elle charge : les autres fichiers ne sont pas
// touchés.
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

function lireEntetes(fichier) {
  const e = {};
  let dansBloc = false;
  for (const l of fs.readFileSync(fichier, 'utf8').split('\n')) {
    if (/^\S/.test(l) && !l.startsWith('#')) { dansBloc = l.trim() === '/*'; continue; }
    const m = dansBloc && /^\s+([A-Za-z-]+):\s*(.+)$/.exec(l);
    if (m) e[m[1]] = m[2].trim();
  }
  return e;
}

const ENTETES = lireEntetes(path.join(__dirname, '..', '_headers'));
const POUR_TEST = { ...ENTETES };
if (POUR_TEST['Content-Security-Policy']) POUR_TEST['Content-Security-Policy'] = POUR_TEST['Content-Security-Policy'].replace(/connect-src ([^;]*)/, 'connect-src $1 http://localhost:* http://127.0.0.1:*');

const refus = [];
let pages = 0, navigateurs = 0;

if (!http.__entetes) {
  http.__entetes = true;
  // Côté serveur de test : chaque réponse HTML reçoit les en-têtes (writeHead est aussi appelé quand le test ne l'appelle pas).
  const ecrire = http.ServerResponse.prototype.writeHead;
  http.ServerResponse.prototype.writeHead = function (code, ...a) {
    const h = a.find((x) => x && typeof x === 'object' && !Array.isArray(x)) || {};
    const type = String(h['Content-Type'] || h['content-type'] || this.getHeader('content-type') || '');
    if (/text\/html/i.test(type)) { pages++; for (const k of Object.keys(POUR_TEST)) if (!(k in h)) this.setHeader(k, POUR_TEST[k]); }
    return ecrire.call(this, code, ...a);
  };
  // Côté navigateur : chaque refus est écrit dans la console, puis compté.
  const lancer = chromium.launch.bind(chromium);
  chromium.launch = async (...a) => {
    const nav = await lancer(...a);
    navigateurs++;
    const nouveau = nav.newContext.bind(nav);
    nav.newContext = async (...o) => {
      const ctx = await nouveau(...o);
      await ctx.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (e) => console.error('CSP-REFUS ' + e.effectiveDirective + ' ' + e.blockedURI));
      });
      ctx.on('console', (m) => {
        const t = m.text();
        if (t.startsWith('CSP-REFUS ') || /Content Security Policy|Permissions-Policy/.test(t)) refus.push((m.page() ? new URL(m.page().url()).pathname + ' : ' : '') + (t.length > 300 ? t.slice(0, 300) + '…' : t));
      });
      return ctx;
    };
    nav.newPage = async (...o) => (await nav.newContext(...o)).newPage();
    return nav;
  };
  console.log('En-têtes de _headers posés sur chaque page HTML du serveur de test (entetes-env)');
  process.on('exit', (code) => {
    const uniques = [...new Set(refus)];
    console.log(`En-têtes : ${pages} page(s) HTML servie(s) avec les en-têtes ; ${uniques.length} refus du navigateur`);
    uniques.slice(0, 30).forEach((r) => console.log('  REFUS ' + r));
    if (uniques.length || (navigateurs && !pages)) { console.log('ÉCHEC en-têtes de sécurité' + (uniques.length ? '' : ' (navigateur ouvert, mais aucune page servie avec les en-têtes)')); if (!code) process.exitCode = 1; }
  });
}

module.exports = { ENTETES, lireEntetes };
