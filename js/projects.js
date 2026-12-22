// Renders projects.html from window.PROJECTS_DATA (js/projects-data.js).
(function () {
  'use strict';

  // Shown first, in this order, under the "Highlights first" sort.
  const HIGHLIGHTS = [
    'component-document-maker',
    'ai-work-assistant',
    'translation-process',
    'rainfocus-data-integrity',
    'insight-xtras-dashboard',
    'sitescope-v0-nextjs',
    'attendee-activity-report',
    'ai-vs-human-metadata',
    'bynder-upload-form'
  ];

  const list = document.getElementById('project-list');
  const type = document.getElementById('project-type');
  const sort = document.getElementById('project-sort');
  const count = document.getElementById('project-count');
  const projects = window.PROJECTS_DATA;
  if (!list || !Array.isArray(projects)) return;

  const firstYear = Math.min.apply(null, projects.map(function (p) { return p.startedYear; }));
  const lastYear = Math.max.apply(null, projects.map(function (p) { return p.updatedYear; }));

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function bullets(items, className) {
    const ul = el('ul', className);
    items.forEach(function (item) { ul.append(el('li', '', item)); });
    return ul;
  }
  // Category names carry a leading emoji in the data.
  function category(p) { return p.category.replace(/^[^\p{L}]+/u, ''); }
  function rank(p) {
    const i = HIGHLIGHTS.indexOf(p.id);
    return i < 0 ? HIGHLIGHTS.length : i;
  }

  const newest = function (a, b) {
    return b.updatedYear - a.updatedYear || b.startedYear - a.startedYear || a.title.localeCompare(b.title);
  };
  const orders = {
    highlights: function (a, b) { return rank(a) - rank(b) || newest(a, b); },
    updated: newest,
    started: function (a, b) { return b.startedYear - a.startedYear || newest(a, b); }
  };

  function card(p) {
    const item = el('li', 'project');
    item.id = p.id;

    const when = el('div', 'when');
    const span = el('div', 'span');
    span.setAttribute('aria-hidden', 'true');
    const bar = el('i');
    const years = lastYear - firstYear + 1;
    bar.style.left = (p.startedYear - firstYear) / years * 100 + '%';
    bar.style.right = (lastYear - p.updatedYear) / years * 100 + '%';
    span.append(bar);
    const label = p.started === p.lastUpdated ? p.started : p.started + '–' + p.lastUpdated;
    when.append(span, el('div', '', label));

    const body = el('div');
    body.append(el('h2', '', p.title), el('p', 'tag', p.tagline));
    if (p.metrics.length) body.append(bullets(p.metrics, 'wins'));

    const details = el('details');
    details.append(el('summary', '', 'Features and stack'), bullets(p.highlights));
    const stack = p.stack.map(function (s) {
      return s.replace(/^(Frontend|Backend|Tools\/APIs):\s*/, '').replace(/`/g, '');
    });
    details.append(el('p', 'stack', category(p) + '. Built with ' + stack.join(', ') + '.'));
    body.append(details);

    item.append(when, body);
    return item;
  }

  function render() {
    const shown = projects
      .filter(function (p) { return !type.value || category(p) === type.value; })
      .sort(orders[sort.value]);
    list.replaceChildren.apply(list, shown.map(card));
    count.textContent = shown.length + (shown.length === 1 ? ' project' : ' projects');
  }

  function openLinked() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !target.classList.contains('project')) return;
    target.querySelector('details').open = true;
    target.scrollIntoView({ behavior: 'instant' });
  }

  Array.from(new Set(projects.map(category))).sort().forEach(function (name) {
    type.append(new Option(name, name));
  });
  type.addEventListener('change', render);
  sort.addEventListener('change', render);
  window.addEventListener('hashchange', openLinked);
  render();
  // Re-setting the hash makes :target match, since the item did not exist at load.
  if (location.hash) {
    location.replace(location.hash);
    openLinked();
  }
})();
