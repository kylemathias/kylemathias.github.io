// Copies the resume from the resume-builder project into this site:
// the PDF, and the text of resume.html between its two markers.
//
//   npm run sync:resume
//   RESUME_BUILDER_DIR=/path/to/resume-builder npm run sync:resume
//
// Run "npm run export" in the builder first, so the PDF is current.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const builder = path.resolve(process.env.RESUME_BUILDER_DIR || path.join(site, '..', 'resume-builder'));
const working = path.join(builder, 'output/working/current-resume.json');
const pdf = path.join(builder, 'output/KyleMathiasResume.pdf');

for (const file of [working, pdf]) {
  if (!fs.existsSync(file)) {
    console.error(`Not found: ${file}\nSet RESUME_BUILDER_DIR to your resume-builder folder.`);
    process.exit(1);
  }
}
if (fs.statSync(pdf).mtimeMs < fs.statSync(working).mtimeMs) {
  console.error('The PDF is older than the resume. Run "npm run export" in the builder, then try again.');
  process.exit(1);
}

const { resume } = JSON.parse(fs.readFileSync(working, 'utf8'));
const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const list = (items) => items.map((item) => `              <li>${item}</li>`).join('\n');
const section = (title, body) => `      <section class="cv-section">\n        <h2>${title}</h2>\n${body}\n      </section>`;

const jobs = resume.experience.map((job) => `          <article class="job">
            <div class="job-top"><h3>${esc(job.title)}</h3><p class="when">${esc(job.start)} – ${esc(job.end)}</p></div>
            <p>${esc([job.company, job.location].filter(Boolean).join(', '))}</p>
            <ul>
${list(job.bullets.map(esc))}
            </ul>
          </article>`).join('\n');
const projects = (resume.projects || []).map((p) =>
  `<b>${p.url ? `<a href="${esc(p.url)}">${esc(p.name)}</a>` : esc(p.name)}:</b> ${esc(p.description)}`);
const skills = Object.entries(resume.skills).map(([name, values]) =>
  `          <div><dt>${esc(name)}</dt><dd>${esc([].concat(values).join(', '))}</dd></div>`).join('\n');
const education = resume.education.map((e) =>
  `          <div class="job-top"><h3>${esc(e.degree)}</h3><p class="when">${esc(e.date)}</p></div>\n          <p class="dim">${esc([e.school, e.location].filter(Boolean).join(', '))}</p>`).join('\n');

const html = [
  section('Work history', `        <div class="jobs">\n${jobs}\n        </div>`),
  projects.length ? section('Projects', `        <div class="job">\n            <ul class="flush">\n${list(projects)}\n            </ul>\n        </div>`) : '',
  section('Skills', `        <dl class="skills">\n${skills}\n        </dl>`),
  section('Education', `        <div>\n${education}\n        </div>`),
].filter(Boolean).join('\n');

const page = path.join(site, 'resume.html');
const before = fs.readFileSync(page, 'utf8');
const pattern = /(<!-- resume:start -->\n)[\s\S]*?( *<!-- resume:end -->)/;
if (!pattern.test(before)) throw new Error('resume.html is missing its resume:start and resume:end markers.');
fs.writeFileSync(page, before.replace(pattern, (_, start, end) => `${start}${html}\n${end}`));
fs.copyFileSync(pdf, path.join(site, 'assets/KyleMathiasResume.pdf'));
console.log('Updated resume.html and assets/KyleMathiasResume.pdf');
