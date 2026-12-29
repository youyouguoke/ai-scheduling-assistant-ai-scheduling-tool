// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = `
:root{
  --background:#1b2a3a;--surface:#243648;--field-line:#7289a0;--text:#f4f1ea;--text-muted:#d7cbb8;
  --accent:#e7a13a;--on-accent:#1b2a3a;--secondary:#d7cbb8;--surface-alt:#2c4156;
  --line:#3e5670;--radius:12px;--radius-control:10px;
  --paper:#f4f1ea;--paper-ink:#1b2a3a;--conflict:#c45c26;--gap:#c8d4c0;
}
html,body{background:var(--background);color:var(--text);font-family:var(--font)}
h1,h2,h3{font-family:var(--headingFont);font-weight:650;letter-spacing:0}
.skip{position:absolute;left:12px;top:-40px;background:var(--accent);color:var(--on-accent);padding:8px 12px;z-index:9}
.skip:focus{top:8px}
.bar{display:flex;align-items:center;gap:16px;padding:12px 20px;background:var(--surface)}
.brand{display:flex;align-items:center;gap:8px;color:var(--text);text-decoration:none;font-weight:650;min-height:44px}
.nav{display:flex;gap:16px}
.nav a{color:var(--secondary);text-decoration:none;min-height:44px;display:inline-flex;align-items:center}
.menu{display:none}
.desk{max-width:920px;margin:0 auto;padding:20px 16px 32px}
.desk h1{font-size:1.35rem;margin:0 0 12px;text-wrap:balance}
.desk-field{display:block}
.desk-field span{display:block;margin-bottom:6px}
.desk-field textarea{width:100%;min-height:148px;background:var(--surface-alt);color:var(--text);border:2px solid var(--field-line);border-radius:10px;padding:12px;font:inherit}
.desk-actions{display:flex;gap:12px;align-items:center;margin-top:12px;flex-wrap:wrap}
.desk-actions button{min-height:48px;border-radius:10px;border:0;padding:0 18px;font:inherit;cursor:pointer}
.desk-run{background:var(--accent);color:var(--on-accent);font-weight:650}
.desk-run[aria-disabled=true]{opacity:.55}
.desk-quiet{background:transparent;color:var(--secondary);text-decoration:underline}
.desk-status{margin:10px 0 0}
.desk-progress{height:8px;background:var(--surface-alt);border-radius:99px;margin-top:10px}
.desk-progress span{display:block;height:100%;width:40%;background:var(--accent);border-radius:99px}
.week{margin-top:16px}
.week-meta{color:var(--secondary);margin:0 0 8px}
.week-day{margin:0 0 10px}
.week-day h3{margin:0 0 4px;font-size:1rem}
.week-day ul{list-style:none;margin:0;padding:0}
.week-day li{display:grid;grid-template-columns:118px 42px 1fr;gap:8px;background:var(--paper);color:var(--paper-ink);padding:8px 10px;border-radius:8px;margin:4px 0}
.week-day li.gap{background:var(--gap)}
.week-day li.conflict{outline:2px solid var(--conflict)}
.unplaced{margin-top:8px}
.unplaced li{background:#f3ddd2}
@media(max-width:720px){.nav,.bar-account{display:none}.menu{display:block;margin-left:auto}.week-day li{grid-template-columns:1fr}}
`;
