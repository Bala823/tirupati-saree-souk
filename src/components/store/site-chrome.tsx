import { Clock, Heart, MapPin, MessageCircle, Navigation, Phone, Shirt, Store } from "lucide-react";

import heroImage from "@/assets/hero.jpg";
import { STORE, uniformsMessage, whatsappLink, type StoreInfo } from "@/lib/catalog";

export function SiteHeader({
  wishlistCount,
  onOpenWishlist,
  store = STORE,
}: {
  wishlistCount: number;
  onOpenWishlist: () => void;
  store?: StoreInfo;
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
            <span className="truncate">{store.address}</span>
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
            {wishlistCount > 0 && (
              <span
                data-testid="wishlist-count"
                aria-label={`${wishlistCount} saved items`}
                className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-5 tabular-nums text-primary-foreground"
              >
                {wishlistCount}
              </span>
            )}
          </button>
          <a href="#contact" className={navLink}>
            Contact Us
          </a>
        </nav>
      </div>
    </header>
  );
}

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <img
        src={heroImage}
        alt="Traditional silk sarees and textiles displayed at Srivalli Textiles in Tirupati"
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
          Festive silk sarees, fine suiting and shirting, dhotis, kurtas and dresses. Browse here, save what
          you love, and see it in person at our store.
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

/** The in-store purchase notice, with a link to reserve on WhatsApp. */
export function InStoreNotice({
  className = "",
  store = STORE,
}: {
  className?: string;
  store?: StoreInfo;
}) {
  return (
    <p
      className={`flex items-start gap-2.5 rounded-md border border-gold/60 bg-gold/10 px-4 py-3 text-sm font-semibold text-foreground ${className}`}
    >
      <Store className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <span>
        In-store purchase only —{" "}
        <a
          href={store.whatsappBase}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline underline-offset-4 hover:text-primary/80"
        >
          contact us on WhatsApp
        </a>{" "}
        to reserve.
      </span>
    </p>
  );
}

/** The single place the site mentions uniforms, which are sold in store and not listed online. */
export function UniformsInfo({
  className = "",
  store = STORE,
}: {
  className?: string;
  store?: StoreInfo;
}) {
  return (
    <section
      aria-labelledby="uniforms-heading"
      className={`grid gap-4 rounded-lg border border-border bg-secondary/60 p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center ${className}`}
    >
      <div className="flex min-w-0 items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Shirt className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 id="uniforms-heading" className="text-2xl font-semibold">
            Uniforms
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{store.uniforms}</p>
        </div>
      </div>
      <a
        href={whatsappLink(uniformsMessage(), store.whatsappBase)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-primary px-5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <MessageCircle className="size-4" aria-hidden />
        Ask about uniforms
      </a>
    </section>
  );
}

/** Phone-only bar fixed to the bottom of the screen with one-tap WhatsApp and call buttons. */
export function MobileContactBar({ store = STORE }: { store?: StoreInfo }) {
  const btn =
    "inline-flex h-14 items-center justify-center gap-2 text-sm font-bold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
  return (
    <nav
      aria-label="Quick contact"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 border-t border-border shadow-[0_-4px_16px_rgb(0_0_0/0.12)] sm:hidden"
    >
      <a
        href={store.whatsappBase}
        target="_blank"
        rel="noopener noreferrer"
        className={`${btn} bg-gold text-gold-foreground`}
      >
        <MessageCircle className="size-5" aria-hidden />
        Chat on WhatsApp
      </a>
      <a href={store.phoneHref} className={`${btn} bg-primary text-primary-foreground`}>
        <Phone className="size-5" aria-hidden />
        Call Now
      </a>
    </nav>
  );
}

export function ContactFooter({ store = STORE }: { store?: StoreInfo }) {
  const actionBtn =
    "inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gold";
  return (
    <footer id="contact" className="scroll-mt-28 bg-primary pb-14 text-primary-foreground sm:pb-0">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Get in touch</p>
        <h2 className="mt-3 text-4xl font-semibold sm:text-5xl">Contact Us</h2>
        <section className="mt-8 max-w-3xl border-l-2 border-gold pl-5">
          <h3 className="text-2xl font-semibold">About Srivalli Textiles</h3>
          <p className="mt-2 text-base leading-relaxed text-primary-foreground/85">{store.about}</p>
        </section>
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          <section>
            <h3 className="text-2xl font-semibold">Online Inquiries &amp; WhatsApp</h3>
            <p className="mt-3 text-sm leading-relaxed text-primary-foreground/85">
              Contact {store.contactName} for prices, availability and more photos.
            </p>
            <a
              href={store.phoneHref}
              className="mt-4 inline-flex items-center gap-2 text-xl font-bold tabular-nums underline-offset-4 hover:underline"
            >
              <Phone className="size-5 text-gold" aria-hidden />
              {store.phoneDisplay}
            </a>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={store.whatsappBase}
                target="_blank"
                rel="noopener noreferrer"
                className={`${actionBtn} bg-gold text-gold-foreground hover:bg-gold/90`}
              >
                <MessageCircle className="size-4" aria-hidden />
                Chat on WhatsApp
              </a>
              <a
                href={store.phoneHref}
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
              Visit our store at {store.address}
            </p>
            <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-primary-foreground/85">
              <Clock className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
              Store hours: {store.hours}
            </p>
            <a
              href={store.mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`${actionBtn} mt-5 bg-primary-foreground text-primary hover:bg-primary-foreground/90`}
            >
              <Navigation className="size-4" aria-hidden />
              Get Directions on Google Maps
            </a>
          </section>
        </div>
        <div className="mt-10 overflow-hidden rounded-lg border border-primary-foreground/25 bg-primary-foreground/10">
          <iframe
            title="Map showing Srivalli Textiles in Tirupati"
            src={store.mapEmbedSrc}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="block h-80 w-full border-0 sm:h-96"
          />
        </div>
        <p className="mt-10 border-t border-primary-foreground/20 pt-6 text-xs text-primary-foreground/70">
          © {store.name}, Tirupati. Products are sold at our store only; this website does not take
          payments.
        </p>
      </div>
    </footer>
  );
}
