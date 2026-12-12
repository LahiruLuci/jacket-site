"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CreditCard,
  MoveHorizontal,
  Pause,
  Play,
  RefreshCw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Wallet,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCart } from "@/lib/cart-store";

interface FeaturedProductProps {
  product?: {
    id: string;
    slug: string;
    name: string;
    description: string;
    price: number;
    images: string[];
    category?: { name: string };
  };
}

const VIEW_LABELS = ["Front", "Side", "Back", "Inside"];

function normalizeAngle(angle: number) {
  return ((angle % 360) + 360) % 360;
}

export default function FeaturedProduct({ product }: FeaturedProductProps) {
  const { addItem } = useCart();
  const [selectedSize, setSelectedSize] = useState("M");
  const [payment, setPayment] = useState<"cod" | "koko">("cod");
  const [angle, setAngle] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [zoomed, setZoomed] = useState(false);
  const [added, setAdded] = useState(false);

  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const targetRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const autoRotateRef = useRef(true);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);

  // Default data for fallback
  const defaultProduct = {
    id: "interceptor-nv",
    slug: "navy-guard-water-resistant-utility-jacket",
    name: "Navy Guard Water-Resistant Utility Jacket",
    description: "The ultimate aquatic-inspired defense layer. Engineered with 1000D Navy Ballistic Weave and integrated carbon-silicate sliders for high-velocity urban deployment.",
    price: 799,
    images: ["/assets/navy-blue-jacket/navy-blue-jacket.webp"],
    category: { name: "Elite Series" }
  };

  const activeProduct = product || defaultProduct;
  const sizes = ["S", "M", "L", "XL", "XXL"];

  const images = useMemo(() => {
    const list = (activeProduct.images || []).filter(Boolean);
    return list.length > 0 ? list : ["/assets/placeholder.webp"];
  }, [activeProduct.images]);

  const labels = useMemo(
    () =>
      images.map((_, i) =>
        images.length === 4 ? VIEW_LABELS[i] : `View ${i + 1}`
      ),
    [images]
  );

  const setAngleBoth = useCallback((next: number) => {
    angleRef.current = next;
    setAngle(normalizeAngle(next));
  }, []);

  const stopAuto = useCallback(() => {
    autoRotateRef.current = false;
    setAutoRotate(false);
  }, []);

  // Respect reduced-motion: do not auto-rotate for those users.
  const reducedMotion = useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );
  const effectiveAutoRotate = autoRotate && !reducedMotion;

  useEffect(() => {
    autoRotateRef.current = effectiveAutoRotate;
  }, [effectiveAutoRotate]);

  // Single animation loop: auto-rotate, jump-to-view easing, and drag inertia.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      let next = angleRef.current;
      let changed = false;

      if (targetRef.current !== null && !draggingRef.current) {
        const diff = targetRef.current - next;
        if (Math.abs(diff) < 0.15) {
          next = targetRef.current;
          targetRef.current = null;
        } else {
          next += diff * 0.12;
        }
        changed = true;
      } else if (!draggingRef.current && Math.abs(velocityRef.current) > 0.02) {
        next += velocityRef.current;
        velocityRef.current *= 0.95;
        changed = true;
      } else if (!draggingRef.current && autoRotateRef.current) {
        next += 0.18;
        changed = true;
      }

      if (changed) setAngleBoth(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [setAngleBoth]);

  const jumpToView = (index: number) => {
    stopAuto();
    velocityRef.current = 0;
    const step = 360 / images.length;
    const target = index * step;
    const current = normalizeAngle(angleRef.current);
    let diff = target - current;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    targetRef.current = angleRef.current + diff;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    targetRef.current = null;
    velocityRef.current = 0;
    lastXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
    stopAuto();
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const now = performance.now();
    const dx = e.clientX - lastXRef.current;
    const dt = Math.max(now - lastTimeRef.current, 1);
    const deltaAngle = dx * 0.5;
    setAngleBoth(angleRef.current + deltaAngle);
    // Degrees per frame (~16ms) for inertia after release.
    velocityRef.current = (deltaAngle / dt) * 16;
    lastXRef.current = e.clientX;
    lastTimeRef.current = now;
  };

  const endDrag = () => {
    draggingRef.current = false;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    stopAuto();
    targetRef.current = null;
    velocityRef.current = 0;
    setAngleBoth(angleRef.current + (e.key === "ArrowRight" ? 15 : -15));
  };

  const toggleAuto = () => {
    const next = !autoRotate;
    autoRotateRef.current = next;
    setAutoRotate(next);
    if (next) {
      targetRef.current = null;
      velocityRef.current = 0;
    }
  };

  const handleAddToCart = () => {
    addItem(activeProduct, selectedSize);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2000);
  };

  // Crossfade between the two nearest product images for the current angle.
  const position = (angle / 360) * images.length;
  const currentIndex = Math.floor(position) % images.length;
  const nextIndex = (currentIndex + 1) % images.length;
  const blend = position - Math.floor(position);
  const nearestIndex =
    blend > 0.5 ? nextIndex : currentIndex;
  const tilt = images.length === 1 ? Math.sin((angle * Math.PI) / 180) * 14 : 0;

  const specRows: Array<[string, string]> = [
    ["Category", activeProduct.category?.name || "Jacket"],
    ["Product views", `${images.length} image${images.length === 1 ? "" : "s"} · 360° viewer`],
    ["Delivery", "Island-wide · 2–4 days"],
    ["Size exchange", "7-day size exchange"],
  ];

  return (
    <section className="relative overflow-hidden bg-[#111111] py-20 text-white md:py-28">
      {/* Technical grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 h-[560px] w-[560px] -translate-x-1/2 rounded-full bg-accent opacity-[0.05] blur-[180px]"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 md:px-12">
        {/* Section header */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6 md:mb-14">
          <div>
            <span className="mb-3 block text-[10px] font-bold uppercase tracking-[0.5em] text-accent">
              Featured Product
            </span>
            <h2 className="text-3xl font-bold uppercase tracking-tight md:text-5xl">
              Technical <span className="text-accent">View.</span>
            </h2>
          </div>
          <p className="max-w-xs text-xs leading-relaxed text-white/45">
            Drag the jacket to turn it through a full 360°. Every angle,
            before you buy.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* ---------- 360 viewer ---------- */}
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161616] lg:col-span-7">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
              <span className="text-[10px] font-bold uppercase tracking-[0.35em] text-white/60">
                360° Viewer
              </span>
              <span
                className="font-mono text-xs tabular-nums text-accent"
                aria-live="off"
              >
                {String(Math.round(angle)).padStart(3, "0")}° / 360°
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAuto}
                  aria-label={effectiveAutoRotate ? "Pause auto-rotate" : "Play auto-rotate"}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-accent hover:text-white"
                >
                  {effectiveAutoRotate ? <Pause size={15} /> : <Play size={15} />}
                </button>
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  aria-label={zoomed ? "Zoom out" : "Zoom in"}
                  aria-pressed={zoomed}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-accent hover:text-white"
                >
                  {zoomed ? <ZoomOut size={15} /> : <ZoomIn size={15} />}
                </button>
              </div>
            </div>

            <div
              role="slider"
              tabIndex={0}
              aria-label={`Rotate ${activeProduct.name}. Use left and right arrow keys, or drag.`}
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={Math.round(angle)}
              aria-valuetext={`${Math.round(angle)} degrees, ${labels[nearestIndex]} view`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={onKeyDown}
              className="relative h-[420px] cursor-grab touch-pan-y select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-accent active:cursor-grabbing sm:h-[520px] lg:h-[600px]"
              style={{ perspective: "1100px" }}
            >
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent opacity-[0.07] blur-[90px]"
              />
              <div
                aria-hidden="true"
                className="absolute bottom-[9%] left-1/2 h-8 w-[58%] -translate-x-1/2 rounded-[100%] bg-black/70 blur-xl"
              />

              {images.map((src, i) => {
                const opacity =
                  images.length === 1
                    ? 1
                    : i === currentIndex
                      ? 1 - blend
                      : i === nextIndex
                        ? blend
                        : 0;
                if (opacity <= 0) return null;
                return (
                  <div
                    key={`${src}-${i}`}
                    className="absolute inset-0 p-6 sm:p-10"
                    style={{
                      opacity,
                      transform: `rotateY(${tilt}deg) scale(${zoomed ? 1.55 : 1})`,
                      transition: "transform 450ms cubic-bezier(0.22,1,0.36,1)",
                    }}
                  >
                    <Image
                      src={src}
                      alt={`${activeProduct.name} — ${labels[i]} view`}
                      fill
                      sizes="(max-width: 1024px) 100vw, 58vw"
                      className="pointer-events-none object-contain drop-shadow-[0_35px_45px_rgba(0,0,0,0.55)]"
                      draggable={false}
                      priority={i === 0}
                    />
                  </div>
                );
              })}

              <span className="absolute left-4 top-4 rounded-sm border border-white/15 bg-black/45 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.3em] text-white/75 backdrop-blur-sm">
                {labels[nearestIndex]}
              </span>
              <span className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-black/45 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.25em] text-white/65 backdrop-blur-sm">
                <MoveHorizontal size={13} className="text-accent" />
                Drag to rotate
              </span>
            </div>

            {/* Angle scrubber + dial */}
            <div className="flex items-center gap-4 border-t border-white/10 px-4 py-4 sm:px-5">
              <div className="relative h-12 w-12 shrink-0" aria-hidden="true">
                <svg viewBox="0 0 48 48" className="h-full w-full">
                  <circle cx="24" cy="24" r="21" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
                  {Array.from({ length: 12 }).map((_, i) => {
                    const a = (i * 30 * Math.PI) / 180;
                    return (
                      <line
                        key={i}
                        x1={24 + Math.sin(a) * 18}
                        y1={24 - Math.cos(a) * 18}
                        x2={24 + Math.sin(a) * 21}
                        y2={24 - Math.cos(a) * 21}
                        stroke="rgba(255,255,255,0.35)"
                        strokeWidth="1.5"
                      />
                    );
                  })}
                  <line
                    x1="24"
                    y1="24"
                    x2={24 + Math.sin((angle * Math.PI) / 180) * 16}
                    y2={24 - Math.cos((angle * Math.PI) / 180) * 16}
                    stroke="var(--accent)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <circle cx="24" cy="24" r="2.5" fill="var(--accent)" />
                </svg>
              </div>
              <input
                type="range"
                min={0}
                max={359}
                step={1}
                value={Math.round(angle) % 360}
                aria-label="Rotation angle"
                onChange={(e) => {
                  stopAuto();
                  targetRef.current = null;
                  velocityRef.current = 0;
                  setAngleBoth(Number(e.target.value));
                }}
                className="min-w-0 flex-1 accent-[#B08D57]"
              />
              <span className="w-14 shrink-0 text-right font-mono text-xs tabular-nums text-white/60">
                {Math.round(angle)}°
              </span>
            </div>

            {/* View thumbnails */}
            <div className="flex gap-2 overflow-x-auto border-t border-white/10 px-4 py-4 sm:px-5">
              {images.map((src, i) => (
                <button
                  key={`${src}-thumb-${i}`}
                  type="button"
                  onClick={() => jumpToView(i)}
                  aria-label={`Show ${labels[i]} view`}
                  aria-pressed={nearestIndex === i}
                  className={`group w-[76px] shrink-0 overflow-hidden rounded-lg border text-left transition ${
                    nearestIndex === i
                      ? "border-accent"
                      : "border-white/10 hover:border-white/35"
                  }`}
                >
                  <span className="relative block h-16 bg-[#111111]">
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes="76px"
                      className="object-contain p-1"
                    />
                  </span>
                  <span
                    className={`block px-2 py-1.5 text-center text-[9px] font-bold uppercase tracking-[0.2em] ${
                      nearestIndex === i ? "text-accent" : "text-white/50"
                    }`}
                  >
                    {labels[i]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* ---------- Buy / spec panel ---------- */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col rounded-2xl border border-white/10 bg-[#161616] p-6 sm:p-8 lg:col-span-5 lg:p-10"
          >
            <span className="mb-3 text-[10px] font-bold uppercase tracking-[0.4em] text-accent">
              {activeProduct.category?.name || "Featured"}
            </span>
            <Link href={`/jacket/${activeProduct.slug}`} className="group">
              <h3 className="text-2xl font-bold uppercase leading-[1.12] tracking-tight transition-colors group-hover:text-accent sm:text-3xl lg:text-4xl">
                {activeProduct.name}
              </h3>
            </Link>
            <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-white/50">
              {activeProduct.description}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-white/10 py-5">
              <span className="text-3xl font-bold tracking-tight">
                ${activeProduct.price}
              </span>
              <span className="rounded-sm border border-accent/25 bg-accent/5 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-accent">
                In Stock
              </span>
              <span className="w-full text-xs text-white/45">
                or 3 × ${(activeProduct.price / 3).toFixed(2)} with KOKO
              </span>
            </div>

            {/* Size selector */}
            <div className="mt-7">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest text-white/60">
                  Size — {selectedSize}
                </span>
                <Link
                  href="/sizing"
                  className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-white/40 transition hover:text-white"
                >
                  <Ruler size={12} />
                  Size Guide
                </Link>
              </div>
              <div className="flex gap-2" role="group" aria-label="Choose a size">
                {sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    aria-pressed={selectedSize === size}
                    className={`h-12 flex-1 border text-xs font-bold transition ${
                      selectedSize === size
                        ? "border-white bg-white text-black"
                        : "border-white/15 text-white/60 hover:border-white/45 hover:text-white"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Payment choice (display only) */}
            <div className="mt-6">
              <span className="mb-3 block text-xs font-bold uppercase tracking-widest text-white/60">
                Payment
              </span>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Choose payment method">
                <button
                  type="button"
                  onClick={() => setPayment("cod")}
                  aria-pressed={payment === "cod"}
                  className={`flex items-center gap-2.5 border px-3 py-3 text-left transition ${
                    payment === "cod"
                      ? "border-accent bg-accent/10 text-white"
                      : "border-white/15 text-white/55 hover:border-white/40"
                  }`}
                >
                  <Wallet size={17} className="shrink-0 text-accent" />
                  <span>
                    <span className="block text-[11px] font-bold uppercase tracking-wider">
                      Cash on Delivery
                    </span>
                    <span className="block text-[10px] text-white/40">
                      Pay when it arrives
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPayment("koko")}
                  aria-pressed={payment === "koko"}
                  className={`flex items-center gap-2.5 border px-3 py-3 text-left transition ${
                    payment === "koko"
                      ? "border-accent bg-accent/10 text-white"
                      : "border-white/15 text-white/55 hover:border-white/40"
                  }`}
                >
                  <CreditCard size={17} className="shrink-0 text-accent" />
                  <span>
                    <span className="block text-[11px] font-bold uppercase tracking-wider">
                      KOKO · Pay in 3
                    </span>
                    <span className="block text-[10px] text-white/40">
                      3 × ${(activeProduct.price / 3).toFixed(2)}
                    </span>
                  </span>
                </button>
              </div>
            </div>

            {/* Spec rows */}
            <dl className="mt-7 divide-y divide-white/[0.07] border-y border-white/10">
              {specRows.map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 py-3 text-xs"
                >
                  <dt className="font-bold uppercase tracking-[0.2em] text-white/40">
                    {label}
                  </dt>
                  <dd className="text-right font-medium text-white/80">{value}</dd>
                </div>
              ))}
            </dl>

            <button
              type="button"
              onClick={handleAddToCart}
              className="mt-7 flex h-16 w-full items-center justify-between rounded-lg bg-accent px-6 text-sm font-bold uppercase tracking-widest text-white shadow-xl transition hover:bg-white hover:text-black sm:px-8"
            >
              <span>{added ? "Added to Cart" : "Add to Cart"}</span>
              <span className="flex items-center gap-4">
                <span className="h-6 w-px bg-white/25" aria-hidden="true" />
                <ShoppingBag size={20} />
              </span>
            </button>
            <Link
              href={`/jacket/${activeProduct.slug}`}
              className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-white/15 text-[11px] font-bold uppercase tracking-widest text-white/70 transition hover:border-white/45 hover:text-white"
            >
              View Full Product
              <ArrowRight size={14} />
            </Link>
          </motion.div>
        </div>

        {/* Trust strip — claims already used elsewhere on the site */}
        <div className="mt-6 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-3">
          {[
            {
              icon: Truck,
              title: "Fast Delivery",
              text: "Island-wide delivery within 2–4 days across Sri Lanka.",
            },
            {
              icon: RefreshCw,
              title: "Easy Exchange",
              text: "7-day size exchange available for a perfect fit.",
            },
            {
              icon: ShieldCheck,
              title: "Secure Checkout",
              text: "Safe and reliable payment process for your order.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-4 bg-[#161616] p-5 sm:p-6">
              <Icon size={22} className="mt-0.5 shrink-0 text-accent" />
              <div>
                <h4 className="text-xs font-bold uppercase tracking-[0.25em]">
                  {title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-white/45">
                  {text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
