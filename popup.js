document.addEventListener('DOMContentLoaded', async () => {
  // 1. Handle Tab Switching
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Remove active states
      tabBtns.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      
      // Add active state to clicked tab
      btn.classList.add('active');
      document.getElementById(btn.dataset.target).classList.add('active');
    });
  });

  // 2. Query Background Script for Redirect Data (v1.3)
  let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  // Ask background.js for redirect info for this tab
  chrome.runtime.sendMessage({ action: "get_redirect_data", tabId: tab.id }, (response) => {
    if (response) {
      displayRedirectData(response);
    }
  });

  // 3. Execute Script on Page for other SEO Data
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    function: extractPageData,
  }, (results) => {
    if (results && results[0] && results[0].result) {
      displayPageData(results[0].result);
    }
  });
});

// Runs IN THE CONTEXT OF THE WEBPAGE
function extractPageData() {
  const getMeta = (name) => document.querySelector(`meta[name="${name}" i]`)?.content || null;
  const getMetaProperty = (property) => document.querySelector(`meta[property="${property}" i]`)?.content || null;

  const getHreflangs = () => Array.from(document.querySelectorAll('link[rel="alternate"][hreflang]')).map(tag => `${tag.hreflang}: ${tag.href}`);
  const getRobots = () => Array.from(document.querySelectorAll('meta[name="robots" i]')).map(tag => tag.content);

  const images = document.querySelectorAll('img');
  let imgsWithAlt = 0;
  let imgsWithoutAlt = 0;
  images.forEach(img => {
    if (img.hasAttribute('alt') && img.getAttribute('alt').trim() !== '') {
      imgsWithAlt++;
    } else {
      imgsWithoutAlt++; 
    }
  });

  const schemas = [];
  document.querySelectorAll('script[type="application/ld+json"]').forEach(script => {
    try {
      const parsed = JSON.parse(script.innerText);
      
      if (parsed['@graph'] && Array.isArray(parsed['@graph'])) {
        parsed['@graph'].forEach(item => schemas.push(item));
      } 
      else if (Array.isArray(parsed)) {
        parsed.forEach(item => schemas.push(item));
      } 
      else {
        schemas.push(parsed);
      }
    } catch (e) {
      schemas.push({ "@type": "Parse Error", "message": "Invalid JSON-LD format found on page." });
    }
  });

  const ogData = {
    title: getMetaProperty('og:title') || getMeta('twitter:title') || document.title,
    description: getMetaProperty('og:description') || getMeta('twitter:description') || getMeta('description'),
    image: getMetaProperty('og:image') || getMeta('twitter:image'),
    domain: document.location.hostname,
    raw: []
  };
  
  document.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"]').forEach(tag => {
    const propertyName = tag.getAttribute('property') || tag.getAttribute('name');
    ogData.raw.push(`<strong>${propertyName}</strong>: ${tag.content}`);
  });

  return {
    title: document.title || 'No Title Found',
    description: getMeta('description') || 'No Meta Description Found',
    headings: {
      h1: document.querySelectorAll('h1').length,
      h2: document.querySelectorAll('h2').length,
      h3: document.querySelectorAll('h3').length,
      h4: document.querySelectorAll('h4').length,
      h5: document.querySelectorAll('h5').length,
      h6: document.querySelectorAll('h6').length
    },
    robots: getRobots(),
    canonical: document.querySelector('link[rel="canonical"]')?.href || 'No Canonical Tag Found',
    hreflangs: getHreflangs(),
    images: { total: images.length, withAlt: imgsWithAlt, withoutAlt: imgsWithoutAlt },
    schemas: schemas,
    ogData: ogData
  };
}

// Runs IN THE CONTEXT OF THE POPUP - Renders other SEO data
function displayPageData(data) {
  const el = (id) => document.getElementById(id);
  const formatEmpty = (text) => (!text || text.includes('No ')) ? `<span class="empty">${text || 'Not Found'}</span>` : text;

  // --- TAB 1: PAGE DATA ---
  el('meta-title').innerHTML = formatEmpty(data.title);
  el('meta-desc').innerHTML = formatEmpty(data.description);
  el('canonical').innerHTML = formatEmpty(data.canonical);

  // Headings
  let headingsHtml = '';
  for (let i = 1; i <= 6; i++) {
    let count = data.headings[`h${i}`];
    let style = '';
    
    if (i === 1) {
      if (count === 1) {
        // Green
        style = 'color: #16a34a; border-color: #bbf7d0; background: #f0fdf4;';
      } else {
        // Red
        style = 'color: #dc2626; border-color: #fecaca; background: #fef2f2;';
      }
    }
    headingsHtml += `<div class="tag-box" style="${style}">H${i}: ${count}</div>`;
  }
  el('headings-grid').innerHTML = headingsHtml;

  // Images
  el('images-grid').innerHTML = `
    <div class="img-box" style="color: #334155;">Total<br><span style="font-size:16px;">${data.images.total}</span></div>
    <div class="img-box" style="color: #16a34a; border-color:#bbf7d0; background:#f0fdf4;">With Alt<br><span style="font-size:16px;">${data.images.withAlt}</span></div>
    <div class="img-box" style="color: #dc2626; border-color:#fecaca; background:#fef2f2;">No/Empty Alt<br><span style="font-size:16px;">${data.images.withoutAlt}</span></div>
  `;

  el('robots').innerHTML = data.robots.length > 0 ? data.robots.join('<br>') : '<span class="empty">No Meta Robots Found</span>';
  el('hreflang').innerHTML = data.hreflangs.length > 0 ? '<ul>' + data.hreflangs.map(h => `<li>${h}</li>`).join('') + '</ul>' : '<span class="empty">No Hreflang Tags Found</span>';

  // --- TAB 2: SCHEMA DATA ---
  const schemaContainer = el('schema-container');
  if (data.schemas.length === 0) {
    schemaContainer.innerHTML = '<div class="section"><span class="empty">No Schema Data found on this page.</span></div>';
  } else {
    schemaContainer.innerHTML = '';
    data.schemas.forEach((schema) => {
      let rawType = schema['@type'] || 'Unknown Schema Type';
      let type = Array.isArray(rawType) ? rawType.join(' / ') : rawType;
      const btn = document.createElement('button');
      btn.className = 'accordion';
      btn.textContent = `+ ${type}`;
      const panel = document.createElement('div');
      panel.className = 'panel';
      const pre = document.createElement('pre');
      pre.textContent = JSON.stringify(schema, null, 2);
      panel.appendChild(pre);
      btn.addEventListener('click', function() {
        this.classList.toggle('active-acc');
        if (panel.style.display === 'block') { panel.style.display = 'none'; this.textContent = `+ ${type}`; } 
        else { panel.style.display = 'block'; this.textContent = `- ${type}`; }
      });
      schemaContainer.appendChild(btn);
      schemaContainer.appendChild(panel);
    });
  }

  // --- TAB 3: SOCIAL DATA ---
  el('og-domain').textContent = data.ogData.domain;
  el('og-title').textContent = data.ogData.title || 'No Title Found';
  el('og-desc').textContent = data.ogData.description || 'No Description Found';
  if (data.ogData.image) {
    el('og-image').style.backgroundImage = `url('${data.ogData.image}')`;
    el('og-image').textContent = '';
  } else {
    el('og-image').style.backgroundImage = 'none';
    el('og-image').textContent = 'No Image Provided';
  }
  el('og-raw').innerHTML = data.ogData.raw.length > 0 ? '<ul>' + data.ogData.raw.map(tag => `<li style="margin-bottom:4px;">${tag}</li>`).join('') + '</ul>' : '<span class="empty">No Open Graph or Twitter tags found.</span>';
}

// v1.3 - Runs IN THE CONTEXT OF THE POPUP - Renders redirect data
function displayRedirectData(data) {
  const el = (id) => document.getElementById(id);
  const formatEmpty = (text) => (!text || text.includes('No ')) ? `<span class="empty">${text || 'Not Found'}</span>` : text;

  // --- TAB 4: RESPONSE CODES ---
  const statusEl = el('main-status');
  const redirectEl = el('redirect-list');

  // Find the color family based on the first digit
  const statusGroup = ('' + data.finalStatus)[0] + 'xx';

  statusEl.innerHTML = `<span class="redirect-status status-${statusGroup}">${data.finalStatus}</span> <span style="font-size:14px; font-weight:400;">(Final)</span>`;

  if (data.redirects && data.redirects.length > 0) {
    let listHtml = '';
    data.redirects.forEach(redir => {
      const redirGroup = ('' + redir.statusCode)[0] + 'xx';
      listHtml += `
        <div class="redirect-row">
          <div class="redirect-url">${redir.url}</div>
          <div><span class="redirect-status status-${redirGroup}">${redir.statusCode}</span></div>
        </div>`;
    });
    redirectEl.innerHTML = listHtml;
  } else {
    redirectEl.innerHTML = '<span class="empty">No redirects found in the current chain.</span>';
  }
}