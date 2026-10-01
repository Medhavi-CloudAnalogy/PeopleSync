import Link from "next/link";
import ScrollReveal from "./ScrollReveal";

const FOOTER_LINKS = {
  Product: ["Payroll", "Core HR", "Hiring", "Performance"],
  Company: ["About Us", "Careers", "Contact Us"],
  Resources: ["Blog", "Help Center"],
  Legal: ["Terms & Conditions", "Privacy Policy"],
};

export default function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      <ScrollReveal className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {Object.entries(FOOTER_LINKS).map(([heading, links]) => (
            <div key={heading}>
              <h3 className="text-sm font-semibold">{heading}</h3>
              <ul className="mt-3 space-y-2">
                {links.map((link) => (
                  <li key={link}>
                    <span className="text-sm text-muted-foreground">{link}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border/60 pt-6 sm:flex-row">
          <Link href="/" className="text-sm font-semibold">
            People<span className="text-primary">Sync</span>
          </Link>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} PeopleSync. All rights reserved.
          </p>
        </div>
      </ScrollReveal>
    </footer>
  );
}
