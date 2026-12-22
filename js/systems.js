// The systems map on the home page. Add a project by adding its systems to NODES
// (column, row), an icon to ICONS, and its links to FLOWS.
(function () {
  'use strict';
  // name: [column, row]
  const NODES = {
    'Upload form': [0, 0], 'Salesforce': [0, 1], 'GARD': [0, 2], 'Marketo': [0, 3], 'RainFocus': [0, 4], 'netapp.com': [0, 5], 'Google Analytics': [0, 6], 'Search Console': [0, 7],
    'Tray.io': [1, 0], 'SFTP export': [1, 2], 'OpenAI embeddings': [1, 5],
    'Bynder': [2, 0], 'Asana': [2, 1], 'DSS': [2, 2], 'Azure OpenAI': [2, 3], 'Cosmos DB': [2, 5],
    'Power BI': [3, 2], 'Translated records': [3, 3], 'Integrity dashboard': [3, 4], 'AI agent': [3, 5], 'SiteScope': [3, 6.5]
  };
  const FLOWS = [
    { name: 'Event attendance', result: 'Near-real-time attendance dashboards', text: 'Event data for NetApp INSIGHT used to be processed by hand. Automated exports now combine three sources and feed Power BI.', route: 'Salesforce, Marketo, and GARD to an SFTP export, then DSS, then Power BI', links: [['Salesforce', 'SFTP export'], ['GARD', 'SFTP export'], ['Marketo', 'SFTP export'], ['SFTP export', 'DSS'], ['DSS', 'Power BI']] },
    { name: 'Asset uploads', result: '15–20 minutes saved per upload', text: 'A form checks the metadata, Tray.io files the asset in Bynder, and a review task opens in Asana.', route: 'Upload form to Tray.io, then Bynder and Asana', links: [['Upload form', 'Tray.io'], ['Tray.io', 'Bynder'], ['Tray.io', 'Asana']] },
    { name: 'Record translation', result: 'About 500,000 records translated', text: 'Job titles and company names arrive in many languages. Translating them made records usable that couldn’t be processed before.', route: 'Marketo to Azure OpenAI, then translated records', links: [['Marketo', 'Azure OpenAI'], ['Azure OpenAI', 'Translated records']] },
    { name: 'Event data checks', result: '30 minutes saved per event audit', text: 'Compares attendees in both systems across 15 events and shows which records didn’t sync.', route: 'RainFocus and Marketo to the integrity dashboard', links: [['RainFocus', 'Integrity dashboard'], ['Marketo', 'Integrity dashboard']] },
    { name: 'Page knowledge', result: 'About 7,500 pages in 9 languages', text: 'Web pages are split up, embedded, and stored for vector search, so an internal AI agent can answer from them.', route: 'netapp.com to OpenAI embeddings, then Cosmos DB, then the AI agent', links: [['netapp.com', 'OpenAI embeddings'], ['OpenAI embeddings', 'Cosmos DB'], ['Cosmos DB', 'AI agent']] },
    { name: 'Web reporting', result: '3 days saved per reporting cycle', text: 'SiteScope replaced ten separate reports with one dashboard for netapp.com performance.', route: 'Google Analytics and Search Console to SiteScope', links: [['Google Analytics', 'SiteScope'], ['Search Console', 'SiteScope']] }
  ];
  const ICONS = {
    'Upload form': 'ui-form', 'Salesforce': 'salesforce', 'GARD': 'ui-database', 'Marketo': 'marketo', 'RainFocus': 'rainfocus', 'netapp.com': 'netapp', 'Google Analytics': 'google-analytics',
    'Search Console': 'search-console', 'Tray.io': 'tray', 'SFTP export': 'ui-transfer', 'OpenAI embeddings': 'openai', 'Bynder': 'bynder', 'Asana': 'asana', 'DSS': 'ui-database',
    'Azure OpenAI': 'azure', 'Cosmos DB': 'cosmos-db', 'Power BI': 'power-bi', 'Translated records': 'ui-translate', 'Integrity dashboard': 'ui-check', 'AI agent': 'ui-agent', 'SiteScope': 'ui-dashboard'
  };
  const W = 230, H = 52, NS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('diagram');
  const at = function (n) { return [2 + NODES[n][0] * 322, 6 + NODES[n][1] * 70]; };
  const make = function (tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e; };
  const wires = [], boxes = {};
  const lines = make('g', {}, svg), lit = make('g', {}, svg);
  FLOWS.forEach(function (f, i) { f.links.forEach(function (l) {
    const a = at(l[0]), b = at(l[1]), x1 = a[0] + W, y1 = a[1] + H / 2, x2 = b[0], y2 = b[1] + H / 2, bend = Math.min(130, (x2 - x1) / 2);
    const d = 'M' + x1 + ' ' + y1 + 'C' + (x1 + bend) + ' ' + y1 + ' ' + (x2 - bend) + ' ' + y2 + ' ' + x2 + ' ' + y2;
    make('path', { d: d }, lines);
    wires.push([i, make('path', { d: d, class: 'wire' }, lit), make('path', { d: d, class: 'data' }, lit)]);
  }); });
  Object.keys(NODES).forEach(function (n) {
    const p = at(n), g = make('g', {}, svg);
    make('rect', { x: p[0], y: p[1], width: W, height: H, rx: 8 }, g);
    make('image', { href: 'assets/icons/' + ICONS[n] + '.svg', x: p[0] + 14, y: p[1] + 12, width: 28, height: 28 }, g);
    make('text', { x: p[0] + 54, y: p[1] + H / 2 + 1 }, g).textContent = n;
    boxes[n] = g;
  });
  const pick = document.getElementById('pick');
  function show(i) {
    const f = FLOWS[i], used = new Set(f.links.flat());
    Array.from(pick.children).forEach(function (b, j) { b.setAttribute('aria-pressed', i === j); });
    wires.forEach(function (w) { w[1].classList.toggle('on', w[0] === i); w[2].classList.toggle('on', w[0] === i); });
    for (const n in boxes) boxes[n].classList.toggle('on', used.has(n));
    ['name', 'result', 'text', 'route'].forEach(function (k) { document.getElementById('flow-' + k).textContent = f[k]; });
    // Phones get the same path as a vertical list, one step per column of the map.
    const steps = document.getElementById('steps');
    steps.replaceChildren();
    [0, 1, 2, 3].forEach(function (col) {
      const here = Array.from(used).filter(function (n) { return NODES[n][0] === col; });
      if (!here.length) return;
      const li = document.createElement('li');
      here.forEach(function (n) { const s = document.createElement('span'), pic = new Image(24, 24); pic.src = 'assets/icons/' + ICONS[n] + '.svg'; pic.alt = ''; s.append(pic, n); li.append(s); });
      steps.append(li);
    });
  }
  FLOWS.forEach(function (f, i) { const b = document.createElement('button'); b.type = 'button'; b.textContent = f.name; b.addEventListener('click', function () { show(i); }); pick.append(b); });
  show(0);
})();
