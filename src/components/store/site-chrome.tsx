import { Link } from "@tanstack/react-router";
import { Clock, Heart, MapPin, MessageCircle, Navigation, Phone, Shirt } from "lucide-react";
import { useEffect, useState } from "react";

import heroImage from "@/assets/hero.jpg";
import { STORE, isStoreOpen } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export function SiteHeader({
  wishlistCount,
  onOpenWishlist,
}: {
  wishlistCount: number;
  onOpenWishlist: () => void;
}) {
  const navLink =
    "rounded-md px-2.5 py-2 text-sm font-medium text-foreground/80 transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <p className="font-display text-4xl font-bold leading-none tracking-tight text-primary sm:text-5xl">
            Srivalli <span className="italic text-gold-foreground">Textiles</span>
          </p>
          <span aria-hidden className="mt-2 block h-0.5 w-24 rounded-full bg-gold" />
          <p className="mt-2 inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <MapPin className="size-3.5 shrink-0 text-gold" aria-hidden />
            <span className="truncate">{STORE.address}</span>
          </p>
        </div>
        <nav aria-label="Main" className="-mx-2.5 flex items-center gap-1 sm:mx-0">
          <a href="#collections" className={navLink}>
            Collections
          </a>
          <button
            type="button"
            onClick={onOpenWishlist}
            className={`${navLink} inline-flex cursor-pointer items-center gap-1.5`}
          >
            <Heart className="size-4" aria-hidden />
            Wishlist
            <span
              data-testid="wishlist-count"
              aria-label={`${wishlistCount} saved items`}
              className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-5 tabular-nums text-primary-foreground"
            >
              {wishlistCount}
            </span>
          </button>
          <a href="#contact" className={navLink}>
            Contact Us
          </a>
        </nav>
      </div>
    </header>
  );
}

/** Slim bar: live open/closed status (India time), hours, tap-to-call and directions. */
export function StoreInfoBar() {
  // Compute open/closed only after mount so the server and browser never disagree (no flicker),
  // and refresh every minute so the badge flips at opening/closing time.
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    const tick = () => setOpen(isStoreOpen());
    tick();
    const t = setInterval(tick, 60_000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-1.5 px-4 py-2 text-xs sm:px-6 sm:text-sm">
        {open !== null && (
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className={cn("size-2 rounded-full", open ? "bg-success" : "bg-soldout")} aria-hidden />
            <span className={open ? "text-success" : "text-soldout"}>{open ? "Open now" : "Closed now"}</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <Clock className="size-3.5 shrink-0 text-gold" aria-hidden />
          {STORE.hoursText}
        </span>
        <a
          href={STORE.phoneHref}
          className="inline-flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-primary"
        >
          <Phone className="size-3.5 shrink-0 text-gold" aria-hidden />
          {STORE.phoneDisplay}
        </a>
        <a
          href={STORE.mapsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-primary"
        >
          <Navigation className="size-3.5 shrink-0 text-gold" aria-hidden />
          Directions
        </a>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <img
        src={heroImage}
        alt=""
        fetchPriority="high"
        width={1792}
        height={1008}
        className="absolute inset-0 -z-20 size-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-foreground/90 via-foreground/65 to-foreground/20" />
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <p className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-gold sm:text-sm sm:tracking-[0.25em]">
          <span aria-hidden className="hidden h-px w-10 bg-gold sm:block" />
          Saree &amp; textile store · Tirupati
        </p>
        <h1 className="mt-5 max-w-3xl text-5xl font-bold leading-[1.02] text-background sm:text-7xl">
          Traditional weaves for <span className="italic text-gold">every occasion</span>
        </h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-background/85 sm:text-lg">
          Festive silk sarees, fine suiting and shirting, dresses and more. Browse here, save what you
          love, and see it in person at our store.
        </p>
        <p className="mt-5 inline-flex max-w-full items-center gap-2 rounded-md border border-gold/70 bg-foreground/50 px-4 py-2.5 text-sm font-semibold text-background">
          <Shirt className="size-4 shrink-0 text-gold" aria-hidden />
          All uniforms are available at our store
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href="#collections"
            className="inline-flex h-11 items-center justify-center rounded-md bg-gold px-6 text-sm font-semibold text-gold-foreground transition-colors hover:bg-gold/90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-background"
          >
            Browse Collections
          </a>
          <a
            href="#contact"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-background/60 px-6 text-sm font-semibold text-background transition-colors hover:bg-background/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-background"
          >
            <MapPin className="size-4" aria-hidden />
            Visit the Tirupati Store
          </a>
        </div>
      </div>
    </section>
  );
}

export function ContactFooter() {
  const actionBtn =
    "inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gold";
  return (
    <footer id="contact" className="scroll-mt-28 bg-primary text-primary-foreground">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Get in touch</p>
        <h2 className="mt-3 text-4xl font-semibold sm:text-5xl">Contact Us</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          <section>
            <h3 className="text-2xl font-semibold">Online Inquiries &amp; WhatsApp</h3>
            <p className="mt-3 text-sm leading-relaxed text-primary-foreground/85">
              Contact {STORE.contactName} for prices, availability and more photos.
            </p>
            <a
              href={STORE.phoneHref}
              className="mt-4 inline-flex items-center gap-2 text-xl font-bold tabular-nums underline-offset-4 hover:underline"
            >
              <Phone className="size-5 text-gold" aria-hidden />
              {STORE.phoneDisplay}
            </a>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={STORE.whatsappBase}
                target="_blank"
                rel="noopener noreferrer"
                className={`${actionBtn} bg-gold text-gold-foreground hover:bg-gold/90`}
              >
                <MessageCircle className="size-4" aria-hidden />
                Chat on WhatsApp
              </a>
              <a
                href={STORE.phoneHref}
                className={`${actionBtn} border border-primary-foreground/50 hover:bg-primary-foreground/10`}
              >
                <Phone className="size-4" aria-hidden />
                Call Now
              </a>
            </div>
          </section>
          <section>
            <h3 className="text-2xl font-semibold">Offline Store Visit</h3>
            <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-primary-foreground/85">
              <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
              Visit our store at {STORE.address}
            </p>
            <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-primary-foreground/85">
              <Shirt className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
              All uniforms are available at our store.
            </p>
            <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-primary-foreground/85">
              <Clock className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
              {STORE.hoursText}. Please call before visiting.
            </p>
            <a
              href={STORE.mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`${actionBtn} mt-5 bg-primary-foreground text-primary hover:bg-primary-foreground/90`}
            >
              <Navigation className="size-4" aria-hidden />
              Get Directions on Google Maps
            </a>
          </section>
        </div>
        <div className="mt-14 flex flex-col gap-2 border-t border-primary-foreground/20 pt-6 text-xs text-primary-foreground/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {STORE.name}, Tirupati. Products are sold at our store only; this website does not
            take payments.
          </p>
          <Link to="/admin" className="shrink-0 text-sm font-bold text-primary-foreground underline underline-offset-4 hover:text-gold">
            Admin Login
          </Link>
        </div>
      </div>
    </footer>
  );
}
