/* ============================================
   AI Test Case Generator
   Author: Himanshu Kala
   Stack: Vanilla JS + Google Gemini API
   ============================================ */

// Quick fill examples
const EXAMPLES = {
  login: "Login page with email and password fields. Users can log in with valid credentials. Includes 'forgot password' link and 'remember me' checkbox.",
  cart: "Add to Cart button on a product page. Users can add a product with selected quantity and variant to their shopping cart.",
  reg: "User registration form with name, email, password, and confirm password fields. Includes email verification step.",
  search: "Site-wide search bar that returns relevant results based on user query. Supports auto-suggestions and recent searches."
};

// Cache last results for downloads
let lastResults = null;

// ============================================
// EVENT BINDINGS
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  // Quick fill buttons
  document.querySelectorAll('.qf-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.example;
      document.getElementById('feature').value = EXAMPLES[key];
      document.getElementById('feature').focus();
    });
  });

  // Slider live update
  const slider = document.getElementById('count');
  const sliderValue = document.getElementById('countValue');
  slider.addEventListener('input', () => {
    sliderValue.textContent = slider.value;
  });

  // Generate button
  document.getElementById('generateBtn').addEventListener('click', generateTestCases);

  // Restore API key from sessionStorage if user pasted earlier this session
  const savedKey = sessionStorage.getItem('gemini_api_key');
  if (savedKey) document.getElementById('apiKey').value = savedKey;

  // Save key to session as user types (cleared on tab close)
  document.getElementById('apiKey').addEventListener('input', (e) => {
    sessionStorage.setItem('gemini_api_key', e.target.value);
  });
});

// ============================================
// PROMPT BUILDER
// ============================================
function buildPrompt(feature, types, count) {
  const typesStr = types.join(', ');
  return `You are a senior QA engineer. Generate exactly ${count} test cases for the following feature.

FEATURE DESCRIPTION:
${feature}

REQUIREMENTS:
- Generate test cases ONLY of these types: ${typesStr}
- Distribute the ${count} test cases reasonably across the requested types
- Each test case must be realistic, specific, and executable
- Avoid duplicates and trivial variations

OUTPUT FORMAT:
Return ONLY a valid JSON array (no markdown, no code fences, no explanations).
Each item must follow this exact schema:

[
  {
    "type": "Positive" | "Negative" | "Edge Case",
    "title": "Short descriptive test case title",
    "steps": "Numbered or comma-separated steps to execute the test",
    "expected": "Clear expected result"
  }
]

Generate the JSON now:`;
}

// ============================================
// MAIN GENERATE FUNCTION
// ============================================
async function generateTestCases() {
  const apiKey = document.getElementById('apiKey').value.trim();
  const feature = document.getElementById('feature').value.trim();
  const count = document.getElementById('count').value;
  const format = document.getElementById('format').value;
  const output = document.getElementById('output');

  // Collect selected types
  const types = [];
  if (document.getElementById('positive').checked) types.push('Positive');
  if (document.getElementById('negative').checked) types.push('Negative');
  if (document.getElementById('edge').checked) types.push('Edge Case');

  // Validation
  if (!apiKey) {
    showError(output, 'Please paste your Gemini API key at the top.');
    return;
  }
  if (!feature) {
    showError(output, 'Please describe a feature first.');
    return;
  }
  if (types.length === 0) {
    showError(output, 'Select at least one test case type.');
    return;
  }

  // Loading state
  const btn = document.getElementById('generateBtn');
  btn.disabled = true;
  btn.querySelector('span').textContent = 'Generating';
  output.innerHTML = '<div class="loading">⚡ GENERATING TEST CASES</div>';

  try {
    const prompt = buildPrompt(feature, types, count);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error?.message || `API error: ${response.status}`);
    }

    const data = await response.json();
    let rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    if (!rawText) throw new Error('Empty response from Gemini.');

    // Strip markdown code fences if Gemini wraps the JSON
    if (rawText.startsWith('```')) {
      rawText = rawText.replace(/^```(json)?/i, '').replace(/```$/, '').trim();
    }

    const testCases = JSON.parse(rawText);
    if (!Array.isArray(testCases)) throw new Error('Response was not a JSON array.');

    lastResults = testCases;
    renderOutput(testCases, format);

  } catch (err) {
    showError(output, err.message);
  } finally {
    btn.disabled = false;
    btn.querySelector('span').textContent = 'Generate Test Cases';
  }
}

// ============================================
// RENDERING
// ============================================
function renderOutput(testCases, format) {
  const output = document.getElementById('output');
  let html = '';

  if (format === 'cards') {
    testCases.forEach((tc, i) => {
      const id = String(i + 1).padStart(3, '0');
      const typeClass = getTypeClass(tc.type);
      html += `
        <div class="tc-card">
          <div class="tc-id">TC-${id} · <span class="${typeClass}">${escapeHtml((tc.type || '').toUpperCase())}</span></div>
          <div class="tc-title">${escapeHtml(tc.title || '')}</div>
          <div class="tc-row"><span class="key">STEPS:</span>${escapeHtml(tc.steps || '')}</div>
          <div class="tc-row"><span class="key">EXPECTED:</span>${escapeHtml(tc.expected || '')}</div>
        </div>
      `;
    });
  } else if (format === 'json') {
    html = `<div class="json-output">${escapeHtml(JSON.stringify(testCases, null, 2))}</div>`;
  } else if (format === 'table') {
    html = '<table class="md-table"><thead><tr><th>ID</th><th>Type</th><th>Title</th><th>Steps</th><th>Expected</th></tr></thead><tbody>';
    testCases.forEach((tc, i) => {
      const id = String(i + 1).padStart(3, '0');
      html += `<tr>
        <td>TC-${id}</td>
        <td>${escapeHtml(tc.type || '')}</td>
        <td>${escapeHtml(tc.title || '')}</td>
        <td>${escapeHtml(tc.steps || '')}</td>
        <td>${escapeHtml(tc.expected || '')}</td>
      </tr>`;
    });
    html += '</tbody></table>';
  }

  // Download buttons
  html += `
    <div class="downloads">
      <button class="download-btn" id="dlJson">⬇ DOWNLOAD JSON</button>
      <button class="download-btn" id="dlCsv">⬇ DOWNLOAD CSV</button>
    </div>
  `;

  output.innerHTML = html;

  // Re-bind download buttons (since innerHTML wipes listeners)
  document.getElementById('dlJson').addEventListener('click', downloadJSON);
  document.getElementById('dlCsv').addEventListener('click', downloadCSV);
}

function getTypeClass(type) {
  const t = (type || '').toLowerCase();
  if (t.includes('positive')) return 'type-positive';
  if (t.includes('negative')) return 'type-negative';
  if (t.includes('edge')) return 'type-edge';
  return '';
}

function showError(output, msg) {
  output.innerHTML = `<div class="error">⚠ ${escapeHtml(msg)}</div>`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

// ============================================
// DOWNLOADS
// ============================================
function downloadJSON() {
  if (!lastResults) return;
  const blob = new Blob([JSON.stringify(lastResults, null, 2)], { type: 'application/json' });
  triggerDownload(blob, 'test_cases.json');
}

function downloadCSV() {
  if (!lastResults) return;
  let csv = 'ID,Type,Title,Steps,Expected\n';
  lastResults.forEach((tc, i) => {
    const id = `TC-${String(i + 1).padStart(3, '0')}`;
    const row = [id, tc.type || '', tc.title || '', tc.steps || '', tc.expected || '']
      .map(v => `"${String(v).replace(/"/g, '""')}"`)
      .join(',');
    csv += row + '\n';
  });
  const blob = new Blob([csv], { type: 'text/csv' });
  triggerDownload(blob, 'test_cases.csv');
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
