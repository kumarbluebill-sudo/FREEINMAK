import Link from "next/link";

/** Dark top bar in the MK Solutions style, shared by both free tools. */
export default function SiteHeader({ active }: { active: "invoice" | "itinerary" }) {
  const tab = (href: string, key: typeof active, label: string) => (
    <Link href={href} className="mk-nav-link" aria-current={active === key ? "page" : undefined}>
      {label}
    </Link>
  );
  return (
    <header className="no-print mk-top">
      <div className="mk-top-in">
        <a href="https://www.mksolutionsind.com" className="mk-brand" target="_blank" rel="noopener">
          <span className="mk-mono" aria-hidden="true">MK</span>
          <span className="mk-brand-name">MK Solutions</span>
        </a>
        <nav className="mk-nav" aria-label="Free tools">
          {tab("/", "invoice", "Invoice maker")}
          {tab("/itinerary", "itinerary", "Itinerary maker")}
        </nav>
        <a className="mk-top-cta" href="https://www.mksolutionsind.com/travel-crm" target="_blank" rel="noopener">
          Travel CRM
        </a>
      </div>
    </header>
  );
}

export function Hero({ badge, title, accent, text }: { badge: string; title: string; accent: string; text: string }) {
  return (
    <section className="no-print mk-hero">
      <div className="mk-hero-in">
        <p className="mk-badge">{badge}</p>
        <h1 className="mk-h1">
          {title} <em>{accent}</em>
        </h1>
        <p className="mk-hero-text">{text}</p>
      </div>
    </section>
  );
}
