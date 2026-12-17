/** Page size in CSS px at 96 dpi (A4). */
export const PAGE_W = 794;
export const PAGE_H = 1123;
/** Height left for content blocks on an inner page, after margins, header and footer. */
export const CONTENT_H = 905;

/**
 * Styles for the itinerary document. Kept as one string so the same look is used
 * on screen, in the PDF and image captures, and inside the downloadable HTML file.
 */
export const DOC_CSS = `
.it-doc{--it-ink:#1d1a15;--it-muted:#6b6457;--it-line:#e7e0d2;--it-serif:var(--font-fraunces,"Fraunces"),Georgia,"Times New Roman",serif;--it-sans:var(--font-jakarta,"Plus Jakarta Sans"),system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--it-ink);font-family:var(--it-sans);font-size:12.5px;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.it-doc *{box-sizing:border-box;margin:0;padding:0}
.it-doc img{display:block}
.it-page{position:relative;width:${PAGE_W}px;height:${PAGE_H}px;background:#fff;overflow:hidden;display:flex;flex-direction:column;padding:40px 52px 30px}
.it-page+.it-page{margin-top:24px}
.it-head{height:48px;display:flex;align-items:center;justify-content:space-between;gap:16px;border-bottom:1px solid var(--it-line);margin-bottom:22px}
.it-brand{display:flex;align-items:center;gap:10px;min-width:0}
.it-brand img{height:30px;width:auto;max-width:120px;object-fit:contain}
.it-brand b{font-family:var(--it-serif);font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.it-head-trip{font-size:11px;color:var(--it-muted);text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.it-body{flex:1;overflow:hidden}
.it-foot{height:30px;margin-top:18px;border-top:1px solid var(--it-line);display:flex;align-items:flex-end;justify-content:space-between;gap:12px;font-size:10.5px;color:var(--it-muted)}
.it-foot span+span{margin-left:14px}
.it-block{padding-bottom:16px}

/* cover */
.it-cover{padding:0}
.it-band{position:relative;height:610px;background:var(--it-primary);color:var(--it-on-primary);overflow:hidden}
.it-band img.it-cover-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.it-band .it-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.28) 0%,rgba(0,0,0,0) 32%,rgba(0,0,0,.08) 55%,rgba(0,0,0,.66) 100%)}
.it-band svg.it-contours{position:absolute;inset:0;width:100%;height:100%;color:var(--it-accent);opacity:.65}
.it-band-top{position:absolute;top:36px;left:52px;right:52px;display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
.it-logo-chip{background:#fff;border-radius:10px;padding:10px 14px;display:flex;align-items:center;gap:10px;color:var(--it-ink);max-width:330px}
.it-logo-chip img{height:40px;width:auto;max-width:150px;object-fit:contain}
.it-logo-chip b{font-family:var(--it-serif);font-weight:600;font-size:16px;line-height:1.15}
.it-ref{font-size:11px;letter-spacing:.04em;opacity:.85;text-align:right;color:#fff}
.it-band-text{position:absolute;left:52px;right:52px;bottom:44px;color:#fff}
.it-for{font-size:13px;opacity:.9;margin-bottom:10px}
.it-title{font-family:var(--it-serif);font-weight:600;font-size:50px;line-height:1.02;letter-spacing:-.01em;max-width:620px}
.it-sub{margin-top:12px;font-family:var(--it-serif);font-style:italic;font-size:19px;color:var(--it-on-primary)}
.it-cover-body{padding:34px 52px 0}
.it-facts{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;padding-bottom:22px;border-bottom:1px solid var(--it-line)}
.it-fact dt{font-size:10.5px;color:var(--it-muted);margin-bottom:3px}
.it-fact dd{font-family:var(--it-serif);font-size:16px;font-weight:600;line-height:1.25}
.it-route{display:flex;flex-wrap:wrap;align-items:center;gap:6px 0;margin:22px 0 0}
.it-stop{display:flex;align-items:center;font-size:13px;font-weight:600}
.it-stop i{width:9px;height:9px;border-radius:50%;border:2px solid var(--it-accent);background:#fff;margin-right:7px}
.it-stop+.it-stop:before{content:"";width:34px;height:0;border-top:2px dotted var(--it-accent);margin:0 9px}
.it-intro{margin-top:20px;font-size:14px;line-height:1.65;color:#3d382f;max-width:610px}
.it-cover-foot{position:absolute;left:52px;right:52px;bottom:34px;display:flex;justify-content:space-between;align-items:flex-end;gap:20px;font-size:11px;color:var(--it-muted);border-top:1px solid var(--it-line);padding-top:14px}
.it-cover-foot b{display:block;color:var(--it-ink);font-size:12.5px}

/* headings */
.it-h2{padding-top:6px}
.it-h2 h2{font-family:var(--it-serif);font-weight:600;font-size:27px;line-height:1.15;color:var(--it-primary)}
.it-h2 p{color:var(--it-muted);margin-top:4px}
.it-h2:after{content:"";display:block;width:44px;height:3px;background:var(--it-accent);border-radius:2px;margin-top:10px}

/* days */
.it-day{display:grid;grid-template-columns:62px minmax(0,1fr);column-gap:16px}
.it-day.has-photo{grid-template-columns:62px minmax(0,1fr) 190px}
.it-dnum{position:relative;text-align:center;padding-top:2px}
.it-dnum small{display:block;font-size:10px;color:var(--it-muted)}
.it-dnum b{display:block;font-family:var(--it-serif);font-size:34px;line-height:1;color:var(--it-accent);font-weight:600}
.it-dnum:after{content:"";position:absolute;left:50%;top:58px;bottom:-14px;border-left:1px dashed var(--it-line)}
.it-day.last .it-dnum:after{display:none}
.it-ddate{font-size:11px;color:var(--it-muted)}
.it-day h3{font-family:var(--it-serif);font-size:18px;font-weight:600;line-height:1.25;margin:2px 0 6px}
.it-day p{white-space:pre-line;color:#35312a}
.it-dmeta{display:flex;flex-wrap:wrap;gap:6px 8px;margin-top:9px}
.it-tag{background:var(--it-tint);border-radius:999px;padding:3px 10px;font-size:10.5px;color:#3d382f}
.it-tag em{font-style:normal;color:var(--it-muted);margin-right:4px}
.it-dphoto{width:190px;height:128px;border-radius:8px;object-fit:cover}

/* tables */
.it-table{width:100%;border-collapse:collapse;font-size:12px}
.it-table th{text-align:left;font-weight:600;font-size:10.5px;color:var(--it-muted);padding:0 8px 7px;border-bottom:1.5px solid var(--it-primary)}
.it-table td{padding:9px 8px;border-bottom:1px solid var(--it-line);vertical-align:top}
.it-table th:first-child,.it-table td:first-child{padding-left:0}
.it-table th:last-child,.it-table td:last-child{padding-right:0}
.it-table .num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.it-table td b{font-weight:600}
.it-table td small{display:block;color:var(--it-muted);font-size:10.5px}
.it-sub-h{font-family:var(--it-serif);font-size:16px;font-weight:600;margin-bottom:8px;color:var(--it-primary)}

/* price */
.it-totals{margin:14px 0 0 auto;width:300px;font-size:12.5px}
.it-totals div{display:flex;justify-content:space-between;padding:4px 0;font-variant-numeric:tabular-nums}
.it-totals .grand{margin-top:6px;padding:11px 14px;background:var(--it-primary);color:var(--it-on-primary);border-radius:8px;font-size:15px;font-weight:700}
.it-totals .pp{color:var(--it-muted);font-size:11.5px;padding:6px 14px 0}
.it-valid{margin-top:10px;font-size:11px;color:var(--it-muted);text-align:right}

/* lists */
.it-two{display:grid;grid-template-columns:1fr 1fr;gap:26px}
.it-list{list-style:none}
.it-list li{position:relative;padding:5px 0 5px 22px;border-bottom:1px solid var(--it-line)}
.it-list li:last-child{border-bottom:0}
.it-list.yes li:before{content:"";position:absolute;left:2px;top:9px;width:9px;height:5px;border-left:2px solid #2f7d4f;border-bottom:2px solid #2f7d4f;transform:rotate(-45deg)}
.it-list.no li:before,.it-list.no li:after{content:"";position:absolute;left:2px;top:12px;width:11px;height:2px;background:#b2453b;transform:rotate(45deg)}
.it-list.no li:after{transform:rotate(-45deg)}
.it-list.plain li:before{content:"";position:absolute;left:4px;top:12px;width:6px;height:6px;border-radius:50%;background:var(--it-accent)}
.it-policy{background:var(--it-tint);border-radius:10px;padding:16px 18px}
.it-policy p{white-space:pre-line}
.it-close{display:grid;grid-template-columns:1.1fr 1fr;gap:22px;border:1px solid var(--it-line);border-radius:12px;padding:18px 20px}
.it-close h4{font-family:var(--it-serif);font-size:16px;font-weight:600;margin-bottom:6px;color:var(--it-primary)}
.it-close dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;font-size:11.5px}
.it-close dt{color:var(--it-muted)}
.it-thanks{font-family:var(--it-serif);font-style:italic;font-size:20px;color:var(--it-primary);margin-top:6px}

/* flowing web version: share link and HTML file */
.it-flow{max-width:820px;margin:0 auto;background:#fff}
.it-flow .it-band{height:auto;min-height:440px}
.it-flow .it-band-text{position:relative;left:auto;right:auto;bottom:auto;padding:150px 40px 40px}
.it-flow .it-band-top{left:40px;right:40px;top:28px}
.it-flow .it-cover-body{padding:28px 40px 8px}
.it-flow .it-sections{padding:10px 40px 40px}
.it-flow .it-block{padding-bottom:22px}
.it-flow .it-h2{padding-top:18px}
.it-flow .it-foot-web{padding:22px 40px 34px;border-top:1px solid var(--it-line);font-size:12px;color:var(--it-muted);display:flex;flex-wrap:wrap;gap:6px 18px}
@media (max-width:640px){
  .it-flow .it-band{min-height:360px}
  .it-flow .it-band-text{padding:130px 20px 26px}
  .it-flow .it-band-top{left:20px;right:20px;top:18px}
  .it-flow .it-title{font-size:34px}
  .it-flow .it-cover-body,.it-flow .it-sections{padding-left:20px;padding-right:20px}
  .it-flow .it-foot-web{padding-left:20px;padding-right:20px}
  .it-flow .it-facts{grid-template-columns:1fr 1fr}
  .it-flow .it-day,.it-flow .it-day.has-photo{grid-template-columns:46px minmax(0,1fr)}
  .it-flow .it-day.has-photo .it-dphoto{grid-column:2;width:100%;height:170px;margin-top:10px}
  .it-flow .it-dnum b{font-size:26px}
  .it-flow .it-two,.it-flow .it-close{grid-template-columns:1fr}
  .it-flow .it-totals{width:100%}
  .it-flow .it-table{font-size:11.5px}
  .it-flow .it-hide-sm{display:none}
}
@media print{
  .it-page{break-after:page;page-break-after:always;margin:0!important;box-shadow:none!important}
  .it-page:last-child{break-after:auto;page-break-after:auto}
}
`;
