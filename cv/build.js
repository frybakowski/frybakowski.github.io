// Generates a print-ready CV (HTML + PDF) from _data/cv.json.
// Company names (and extra tech) live in cv/companies.private.json (git-ignored), keyed by experience period.
// Usage: node cv/build.js [applications/<client>/variant.json]
// A variant (private, git-ignored) overrides role, summary, location, per-period points/tech and output location.
// In variant.experience[period].points, a number picks (and orders) an original point; a string is custom text.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const cv = JSON.parse(fs.readFileSync(path.join(root, '_data/cv.json'), 'utf8'));
const companiesFile = path.join(__dirname, 'companies.private.json');
const companies = fs.existsSync(companiesFile) ? JSON.parse(fs.readFileSync(companiesFile, 'utf8')) : {};

const variantFile = process.argv[2] && path.resolve(process.argv[2]);
const variant = variantFile ? JSON.parse(fs.readFileSync(variantFile, 'utf8')) : {};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = s => s.replace(/\[|\]/g, '');

// Older roles are shown compactly so the CV stays on two pages.
const COMPACT_FROM = 4;
const MAX_POINTS = 7;

const p = { ...cv.profile, ...(variant.profile || {}) };
const WEBSITE = variant.website || 'frybakowski.github.io';
const LANGUAGES = variant.languages || [['Polish', 'native'], ['English', 'B2, used daily with international clients']];
const L = { lang: 'en', present: 'Present', summary: 'Summary', experience: 'Experience', projects: 'Personal projects', skills: 'Skills', education: 'Education', languages: 'Languages', technologies: 'Technologies:', ...(variant.labels || {}) };
const education = { ...cv.education, ...(variant.education || {}) };
// Dated tools that add noise to a 2026 CV (still listed on the website).
const CV_SKILLS_DROP = new Set(['Karma', 'Protractor', 'Webpack', 'Rollup', 'Technical decisions', 'Asset creation', 'Store releases']);

const experience = cv.experience.map((e, i) => {
  const extra = companies[e.period] || {};
  const v = (variant.experience || {})[e.period] || {};
  const meta = [extra.company && `<b>${esc(extra.company)}</b>`, esc(v.project || e.project)].filter(Boolean).join(' · ');
  const tech = v.tech || [...e.tech, ...(extra.tech || [])];
  const compact = v.compact !== undefined ? v.compact : i >= COMPACT_FROM;
  const chosen = v.points ? v.points.map(x => (typeof x === 'number' ? e.points[x] : x)) : e.points;
  const points = chosen.slice(0, compact ? 1 : MAX_POINTS);
  return `
  <article>
    <div class="row"><h3>${esc(v.role || e.role)}</h3><span class="period">${esc((extra.period || e.period).replace(' - ', ' – ').replace('Present', L.present))}</span></div>
    <p class="meta">${meta}</p>
    <ul>${points.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    ${compact ? '' : `<p class="tech"><b>${esc(L.technologies)}</b> ${tech.map(esc).join(', ')}</p>`}
  </article>`;
}).join('');

const skills = (variant.skills
  ? variant.skills.map(([title, list]) => `<tr><th>${esc(title)}</th><td>${esc(list)}</td></tr>`)
  : cv.skills.map(g =>
    `<tr><th>${esc(g.title)}</th><td>${[...g.core, ...g.more].filter(s => !CV_SKILLS_DROP.has(s)).map(esc).join(', ')}</td></tr>`)).join('');

const projectsHtml = (variant.projects || []).length ? `${variant.projectsInExperience ? '' : `<h2>${esc(L.projects)}</h2>`}${variant.projects.map(pr => `
  <article>
    <div class="row"><h3>${esc(pr.title)}</h3><span class="period">${esc(pr.status || '')}</span></div>
    <p class="meta">${pr.kind || ''}</p>
    <ul>${pr.points.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    ${pr.tech ? `<p class="tech"><b>${esc(L.technologies)}</b> ${pr.tech.map(esc).join(', ')}</p>` : ''}
  </article>`).join('')}` : '';

const html = `<!doctype html>
<html lang="${L.lang}"><head><meta charset="utf-8"><title>${esc(p.name)} - CV</title>
<style>
  @page { size: A4; margin: 9mm 14mm; }
  * { box-sizing: border-box; }
  body { font: 10pt/1.3 -apple-system, "Helvetica Neue", Arial, sans-serif; color: #1c2230; margin: 0; }
  header { border-bottom: 2.5px solid #2563c9; padding-bottom: 8px; }
  h1 { font-size: 24pt; margin: 0; letter-spacing: -.01em; }
  .role { color: #2563c9; font-size: 11pt; margin: 2px 0 6px; }
  .contact { color: #444; font-size: 9pt; display: flex; flex-wrap: wrap; gap: 2px 16px; }
  h2 { font-size: 10.5pt; text-transform: uppercase; letter-spacing: .08em; color: #2563c9;
       border-bottom: 1px solid #cfd6e4; padding-bottom: 3px; margin: 11px 0 6px; }
  article { margin-bottom: 7px; break-inside: avoid; }
  .row { display: flex; justify-content: space-between; align-items: baseline; }
  h3 { font-size: 10.5pt; margin: 0; }
  .period { color: #555; font-size: 9pt; white-space: nowrap; }
  .meta { margin: 0 0 3px; color: #555; }
  .meta b { color: #2563c9; }
  ul { margin: 0; padding-left: 16px; } li { margin-bottom: 1.5px; }
  .tech { margin: 3px 0 0; font-size: 8.8pt; color: #444; }
  table { border-collapse: collapse; width: 100%; font-size: 9.2pt; }
  th { text-align: left; vertical-align: top; width: 27%; padding: 2px 8px 2px 0; }
  td { padding: 2px 0; }
  .footer { margin: 10px 0 0; font-size: 7.5pt; color: #777; }
  .edu { display: flex; justify-content: space-between; }
</style></head><body>
<header><h1>${esc(p.name)}</h1>
<div class="role">${esc(p.role)}</div>
<div class="contact"><span>${esc(p.email)}</span><span>${esc(p.phone)}</span><span>${esc(WEBSITE)}</span><span>${esc(p.location)}</span></div></header>
<h2>${esc(L.summary)}</h2><p style="margin:0">${esc((variant.summary || p.cvSummary))}</p>
<h2>${esc(L.experience)}</h2>${variant.projectsInExperience ? projectsHtml : ''}${experience}
${variant.projectsInExperience ? '' : projectsHtml}<h2>${esc(L.skills)}</h2><table>${skills}</table>
<h2>${esc(L.education)}</h2>
<div class="edu"><span><b>${esc(education.degree)}</b>, ${esc(education.school)}</span><span class="period">${esc(education.period.replace(' - ', ' – '))}</span></div>
<h2>${esc(L.languages)}</h2>
<p style="margin:0">${LANGUAGES.map(([l, d]) => `<b>${l}</b> (${d})`).join(' · ')}</p>
${variant.footer ? `<p class="footer">${esc(variant.footer)}</p>` : ''}
</body></html>`;

const out = variantFile ? path.dirname(variantFile) : path.join(__dirname, 'out');
fs.mkdirSync(out, { recursive: true });
const htmlPath = path.join(out, 'Filip_Rybakowski_CV.html');
const pdfPath = path.join(out, 'Filip_Rybakowski_CV.pdf');
fs.writeFileSync(htmlPath, html);
execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${pdfPath}`, `file://${htmlPath}`],
  { stdio: 'ignore' });
console.log('Wrote', pdfPath);
