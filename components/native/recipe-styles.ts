// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#1b2a3a;--surface:#243648;--text:#f4f1ea;--accent:#e7a13a;--secondary:#d7cbb8;--on-accent:#1b2a3a;--surface-alt:#2c4156;--line:#3e5670;--radius:12px}html,body{background:var(--background);color:var(--text);font-family:var(--font)}h1,h2,h3{font-family:var(--headingFont);font-weight:650;letter-spacing:0}.ss-primary{background:var(--accent);color:var(--on-accent);min-height:48px;border-radius:10px;border:0}.ss-primary[aria-disabled=true]{opacity:.55}.ss-tool{background:var(--surface);border-radius:var(--radius);color:var(--text)}";
