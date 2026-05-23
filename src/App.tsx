import { useEffect, useMemo, useRef, useState } from "react";
import { useContent } from "./hooks/useContent";
import { useToast } from "./hooks/useToast";
import { detectCurrentAddress } from "./services/locationService";
import { createOrder, findOrCreateCustomerId } from "./services/orderService";
import { clearUser, loadUser, saveUser } from "./services/userStorage";
import { formatUserName, type AddressMode, type Product, type SiteContent, type User } from "./types/domain";
import { formatPrice } from "./utils/format";
import {
  formatUzbekPhoneInput,
  isValidUzbekPhone,
  toTelHref,
  UZBEK_PHONE_PLACEHOLDER,
} from "./utils/phone";

function App() {
  const [user, setUser] = useState<User | null>(() => loadUser());
  const [showRegister, setShowRegister] = useState(false);
  const [showOrder, setShowOrder] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const { products, siteContent } = useContent();
  const { toast, showToast } = useToast();
  const [imagePreview, setImagePreview] = useState<{ src: string; alt: string } | null>(null);

  const handleOrderClick = (product?: Product) => {
    const fallback =
      products.find((p) => /\b19\b/.test(p.name) || /\b19\b/.test(p.volume)) ??
      products[0] ??
      null;
    setSelectedProduct(product ?? fallback);
    if (!fallback && !product) {
      showToast("Mahsulot topilmadi. products.json faylini tekshiring.");
      return;
    }
    if (!user) {
      setShowRegister(true);
    } else {
      setShowOrder(true);
    }
  };

  const handleRegistered = (u: User) => {
    setUser(u);
    saveUser(u);
    setShowRegister(false);
    setShowOrder(true);
    showToast("Ro'yxatdan o'tish muvaffaqiyatli!");
  };

  const handleLogout = () => {
    clearUser();
    setUser(null);
    setShowRegister(false);
    setShowOrder(false);
    showToast("Tizimdan chiqdingiz.");
  };

  const handleOrderSubmit = async ({
    address,
    productId,
    quantity,
    sum,
    latitude,
    longitude,
  }: {
    address: string;
    productId: number;
    quantity: number;
    sum: number;
    latitude?: number;
    longitude?: number;
  }) => {
    if (!user) return;
    const customerId = await findOrCreateCustomerId(user);

    await createOrder({
      customer_id: customerId,
      product_id: productId,
      source_id: 3,
      quantity,
      sum,
      date: new Date().toISOString().slice(0, 10),
      address,
      latitude,
      longitude,
    });

    setShowOrder(false);
    showToast(`Buyurtmangiz qabul qilindi! Manzil: ${address}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        companyName={siteContent.companyName}
        phoneNumber={siteContent.phoneNumber}
        user={user}
        onLogin={() => setShowRegister(true)}
        onLogout={handleLogout}
        onOrder={() => handleOrderClick()}
      />

      <Hero
        siteContent={siteContent}
        onOrder={() => handleOrderClick()}
        onCall={() => window.location.href = toTelHref(siteContent.phoneNumber)}
      />

      <Products
        products={products}
        siteContent={siteContent}
        onPreviewImage={(src, alt) => setImagePreview({ src, alt })}
        onOrder={handleOrderClick}
      />

      <OrderChannels />

      <Features />

      <About siteContent={siteContent} />

      <CTASection
        phoneNumber={siteContent.phoneNumber}
        onOrder={() => handleOrderClick()}
      />

      <Footer companyName={siteContent.companyName} phoneNumber={siteContent.phoneNumber} />

      {showRegister && (
        <RegisterModal
          initial={user}
          onClose={() => setShowRegister(false)}
          onSubmit={handleRegistered}
        />
      )}

      {showOrder && user && selectedProduct && (
        <OrderModal
          user={user}
          product={selectedProduct}
          onClose={() => setShowOrder(false)}
          onSubmit={handleOrderSubmit}
        />
      )}

      {toast && <Toast message={toast} />}

      {imagePreview && (
        <ImagePreviewModal
          src={imagePreview.src}
          alt={imagePreview.alt}
          onClose={() => setImagePreview(null)}
        />
      )}
    </div>
  );
}

function Header({
  companyName,
  phoneNumber,
  user,
  onLogin,
  onLogout,
  onOrder,
}: {
  companyName: string;
  phoneNumber: string;
  user: User | null;
  onLogin: () => void;
  onLogout: () => void;
  onOrder: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/60 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#home" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/30">
            <DropletIcon className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            {companyName}
          </span>
        </a>

        <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
          <a href="#products" className="transition hover:text-sky-600">
            Mahsulotlar
          </a>
          <a href="#features" className="transition hover:text-sky-600">
            Afzalliklar
          </a>
          <a href="#order-channels" className="transition hover:text-sky-600">
            Buyurtma
          </a>
          <a href="#about" className="transition hover:text-sky-600">
            Biz haqimizda
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={toTelHref(phoneNumber)}
            className="hidden rounded-full border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-50 md:inline-block"
          >
            Qo'ng'iroq qilish
          </a>
          {user ? (
            <ProfileMenu user={user} onLogout={onLogout} />
          ) : (
            <button
              onClick={onLogin}
              className="rounded-full px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Ro'yxatdan o'tish
            </button>
          )}
          <button
            onClick={onOrder}
            className="rounded-full bg-gradient-to-r from-sky-500 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-500/30 transition hover:from-sky-600 hover:to-blue-700"
          >
            Buyurtma berish
          </button>
        </div>
      </div>
    </header>
  );
}

function ProfileMenu({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1.5 text-sm font-medium text-sky-700 transition hover:bg-sky-100"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <UserIcon className="h-4 w-4" />
        {formatUserName(user)}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute top-full right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-xl shadow-slate-200/60"
        >
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">{formatUserName(user)}</p>
            <p className="mt-0.5 text-xs text-slate-500">{user.phone}</p>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
          >
            <LogoutIcon className="h-4 w-4" />
            Chiqish
          </button>
        </div>
      )}
    </div>
  );
}

function Hero({
  siteContent,
  onOrder,
  onCall,
}: {
  siteContent: SiteContent;
  onOrder: () => void;
  onCall: () => void;
}) {
  const [firstTitle, secondTitle] = siteContent.heroTitle.split("—");

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-gradient-to-br from-sky-50 via-white to-blue-50"
    >
      <div className="pointer-events-none absolute -top-32 -right-24 h-96 w-96 rounded-full bg-sky-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-blue-200/40 blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 md:grid-cols-2 md:py-28">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-sky-700 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
            {siteContent.heroBadge}
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight text-slate-900 sm:text-5xl md:text-6xl">
            {firstTitle?.trim() || siteContent.heroTitle}{" "}
            <span className="bg-gradient-to-r from-sky-500 to-blue-600 bg-clip-text text-transparent">
              {secondTitle?.trim() || ""}
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-slate-600 sm:text-lg">
            {siteContent.heroDescription}
          </p>
          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            {siteContent.heroPoints.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckIcon className="h-4 w-4 text-sky-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={onOrder}
              className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 px-6 py-3 text-base font-semibold text-white shadow-xl shadow-sky-500/30 transition hover:-translate-y-0.5 hover:shadow-sky-500/50"
            >
              Buyurtma berish
              <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-1" />
            </button>
            <a
              href="#products"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3 text-base font-semibold text-slate-700 transition hover:border-sky-300 hover:text-sky-700"
            >
              Mahsulotlarni ko'rish
            </a>
            <button
              onClick={onCall}
              className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-6 py-3 text-base font-semibold text-sky-700 transition hover:bg-sky-100"
            >
              Qo'ng'iroq qilish
            </button>
          </div>

          <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
            {[
              { v: "15+", l: "yil tajriba" },
              { v: "12", l: "bosqich tozalash" },
              { v: "24/7", l: "qo'llab-quvvatlash" },
            ].map((s) => (
              <div key={s.l}>
                <dt className="text-2xl font-extrabold text-slate-900">
                  {s.v}
                </dt>
                <dd className="text-xs text-slate-500">{s.l}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative animate-fade-up">
          <div className="absolute inset-0 -z-10 rounded-[2rem] bg-gradient-to-br from-sky-400/30 to-blue-500/20 blur-2xl" />
          <div className="rounded-[2rem] border border-white/60 bg-white/70 p-6 shadow-2xl shadow-sky-500/10 backdrop-blur-md sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-sky-600">
                  {siteContent.todayOfferLabel}
                </p>
                <h3 className="mt-1 text-xl font-bold text-slate-900">
                  {siteContent.todayOfferTitle}
                </h3>
              </div>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg">
                <DropletIcon className="h-6 w-6" />
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              {siteContent.todayOfferDescription}
            </p>
            <div className="mt-4 overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 to-blue-50 p-3">
              <img
                src="/images/bottle-19l.png"
                alt="Bugungi taklif uchun 19 litrli suv"
                className="h-40 w-full rounded-xl object-cover object-center"
                loading="lazy"
              />
            </div>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              {siteContent.todayOfferItems.map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <CheckIcon className="mt-0.5 h-5 w-5 flex-none text-sky-500" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function Products({
  products,
  siteContent,
  onPreviewImage,
  onOrder,
}: {
  products: Product[];
  siteContent: SiteContent;
  onPreviewImage: (src: string, alt: string) => void;
  onOrder: (p: Product) => void;
}) {
  return (
    <section id="products" className="py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-600">
              Mahsulotlar
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              {siteContent.productsSectionTitle}
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-600">
            5 litrlik kichkina idishdan 19 litrlik kattagacha — sizga qulay
            hajmni tanlang.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <article
              key={p.id}
              className="group relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-200/60 transition duration-300 hover:-translate-y-1 hover:border-sky-300 hover:shadow-2xl hover:shadow-sky-500/15"
            >
              <div
                className={`mb-5 grid h-64 place-items-center rounded-2xl bg-gradient-to-br ${p.gradient}`}
              >
                {p.image ? (
                  <button
                    type="button"
                    onClick={() => onPreviewImage(p.image!, p.name)}
                    className="group/image relative overflow-hidden rounded-2xl"
                    aria-label={`${p.name} rasmini kattalashtirish`}
                  >
                    <img
                      src={p.image}
                      alt={p.name}
                      className="h-52 w-auto object-contain transition duration-300 group-hover:scale-105 group-hover/image:scale-110"
                    />
                    <span className="absolute inset-0 grid place-items-center bg-slate-900/0 text-xs font-semibold text-white opacity-0 transition group-hover/image:bg-slate-900/30 group-hover/image:opacity-100">
                      Kattalashtirish
                    </span>
                  </button>
                ) : (
                  <BottleIcon className="h-24 w-24 text-sky-600/80 transition group-hover:scale-110" />
                )}
              </div>
              {p.badge && (
                <span className="absolute top-3 right-3 rounded-full bg-sky-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  {p.badge}
                </span>
              )}
              <h3 className="text-[1.95rem] font-extrabold tracking-tight text-slate-900">{p.name}</h3>
              <p className="mt-1 text-lg text-slate-500">{p.volume}</p>
              <div className="mt-5 flex items-end justify-between gap-3">
                <span className="text-3xl font-extrabold leading-none tracking-tight text-slate-900 sm:text-4xl">
                  {formatPrice(p.price)}
                </span>
                <button
                  onClick={() => onOrder(p)}
                  className="inline-flex flex-none items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-600 sm:px-5 sm:py-3 sm:text-base"
                >
                  Buyurtma
                  <ArrowRightIcon className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ImagePreviewModal({
  src,
  alt,
  onClose,
}: {
  src: string;
  alt: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Mahsulot rasmi"
    >
      <div
        className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-white/20 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-slate-900/70 text-white transition hover:bg-slate-900"
          aria-label="Yopish"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
        <div className="bg-gradient-to-br from-sky-50 to-blue-50 p-5 sm:p-7">
          <img
            src={src}
            alt={alt}
            className="mx-auto max-h-[75vh] w-auto rounded-2xl object-contain shadow-xl"
          />
        </div>
      </div>
    </div>
  );
}

const TELEGRAM_BOT_URL = "https://t.me/samarqand_suvlar_bot";
const TELEGRAM_BOT_USERNAME = "@samarqand_suvlar_bot";
const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.fozilashurov.zilolwater&pli=1";

function OrderChannels() {
  return (
    <section
      id="order-channels"
      className="relative overflow-hidden py-20 sm:py-28"
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950" />
      <div className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl" />
      <div className="pointer-events-none absolute right-0 -bottom-32 h-96 w-96 rounded-full bg-cyan-400/15 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
          backgroundSize: "28px 28px",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-sky-200 backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-400" />
            Qulay buyurtma kanallari
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
            Saytdan tashqari ham{" "}
            <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-blue-300 bg-clip-text text-transparent">
              buyurtma bering
            </span>
          </h2>
          <p className="mt-4 text-base text-slate-300 sm:text-lg">
            Telegram bot yoki mobil ilova orqali — bir necha bosqichda suv
            buyurtmasi, tezkor yetkazib berish va qo&apos;llab-quvvatlash.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2 lg:gap-8">
          <a
            href={TELEGRAM_BOT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-[#229ED9]/20 via-slate-800/80 to-slate-900/90 p-6 shadow-2xl shadow-sky-900/40 transition duration-500 hover:-translate-y-1 hover:border-sky-400/40 hover:shadow-sky-500/25 sm:p-8"
          >
            <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#229ED9]/30 blur-3xl transition duration-500 group-hover:bg-[#229ED9]/45" />
            <div className="relative flex h-full flex-col">
              <div className="flex items-start justify-between gap-4">
                <span className="inline-grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#229ED9] to-[#1a7fb5] text-white shadow-lg shadow-sky-500/40">
                  <TelegramIcon className="h-7 w-7" />
                </span>
                <span className="rounded-full border border-sky-300/30 bg-sky-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-200">
                  Tez va oson
                </span>
              </div>

              <h3 className="mt-6 text-2xl font-extrabold text-white sm:text-3xl">
                Telegram bot
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
                Chatda mahsulot tanlang, manzil va miqdorni yuboring — operator
                siz bilan darhol bog&apos;lanadi.
              </p>

              <ul className="mt-5 space-y-2.5">
                {[
                  "Ro'yxatdan o'tish shart emas",
                  "Buyurtma holatini kuzatish",
                  "24/7 qo'llab-quvvatlash",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 text-sm text-slate-200"
                  >
                    <span className="grid h-5 w-5 flex-none place-items-center rounded-full bg-sky-400/20 text-sky-300">
                      <CheckIcon className="h-3 w-3" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-8">
                <span className="mb-3 block font-mono text-sm text-sky-300/90">
                  {TELEGRAM_BOT_USERNAME}
                </span>
                <span className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#229ED9] to-[#1a8ec4] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-600/30 transition group-hover:shadow-sky-500/50 sm:w-auto sm:justify-start">
                  Botni ochish
                  <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          </a>

          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-indigo-500/20 via-slate-800/80 to-slate-900/90 p-6 shadow-2xl shadow-indigo-900/40 transition duration-500 hover:-translate-y-1 hover:border-indigo-400/40 hover:shadow-indigo-500/25 sm:p-8"
          >
            <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-indigo-500/25 blur-3xl transition duration-500 group-hover:bg-indigo-500/40" />
            <div className="relative flex h-full flex-col">
              <div className="flex items-start justify-between gap-4">
                <span className="inline-grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-lg shadow-indigo-500/40">
                  <SmartphoneIcon className="h-7 w-7" />
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-200 backdrop-blur">
                  <AndroidIcon className="h-3.5 w-3.5 text-[#3DDC84]" />
                  Android
                </span>
              </div>

              <h3 className="mt-6 text-2xl font-extrabold text-white sm:text-3xl">
                Zilol Water ilovasi
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
                Google Play&apos;dagi rasmiy ilova — turli hajmdagi idishlar,
                tezkor yetkazish va qulay buyurtma tarixi.
              </p>

              <ul className="mt-5 space-y-2.5">
                {[
                  "Bir necha bosqichda buyurtma",
                  "Mahsulotlar katalogi",
                  "Telefonda doim qo'lingizda",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 text-sm text-slate-200"
                  >
                    <span className="grid h-5 w-5 flex-none place-items-center rounded-full bg-indigo-400/20 text-indigo-300">
                      <CheckIcon className="h-3 w-3" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-auto flex flex-col gap-4 pt-8 sm:flex-row sm:items-end sm:justify-between">
                <GooglePlayBadge className="hidden sm:flex" />
                <span className="inline-flex w-full flex-col items-stretch gap-3 sm:w-auto sm:items-end">
                  <GooglePlayBadge className="sm:hidden" />
                  <span className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/30 transition group-hover:shadow-indigo-500/40">
                    Ilovani yuklab olish
                    <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-1" />
                  </span>
                </span>
              </div>
            </div>
          </a>
        </div>

        <p className="mt-10 text-center text-sm text-slate-400">
          Veb-sayt, Telegram va mobil ilova — barchasi bir xil sifatli suv va
          tezkor yetkazib berish xizmati.
        </p>
      </div>
    </section>
  );
}

function Features() {
  const items = [
    {
      icon: <DropletIcon className="h-6 w-6" />,
      title: "Artezian quduq",
      text: "150-160 metr chuqurlikdagi xususiy manbadan toza suv.",
    },
    {
      icon: <SparklesIcon className="h-6 w-6" />,
      title: "12 bosqich tozalash",
      text: "Nanofiltr, membrana va mineral boyitish texnologiyalari.",
    },
    {
      icon: <TruckIcon className="h-6 w-6" />,
      title: "Tezkor yetkazish",
      text: "Buyurtmangiz 1 soat ichida eshigingiz oldida.",
    },
    {
      icon: <ShieldIcon className="h-6 w-6" />,
      title: "Sertifikatlar",
      text: "Milliy va xalqaro sifat standartlariga muvofiq.",
    },
  ];

  return (
    <section id="features" className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-sky-600">
            Nega bizni tanlashadi
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Murosasiz toza suv
          </h2>
          <p className="mt-3 text-slate-600">
            Sifat, tezlik va xizmat — biz uchun eng asosiy qadriyatlar.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-100 bg-gradient-to-b from-slate-50 to-white p-6 transition hover:border-sky-200 hover:shadow-lg hover:shadow-sky-500/5"
            >
              <span className="inline-grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/30">
                {f.icon}
              </span>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                {f.title}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function About({ siteContent }: { siteContent: SiteContent }) {
  return (
    <section id="about" className="py-20 sm:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 md:grid-cols-2">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-sky-600">
            Biz haqimizda
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {siteContent.aboutTitle}
          </h2>
          <p className="mt-4 text-slate-600">
            {siteContent.aboutDescription}
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4">
            {siteContent.aboutHighlights.map((text) => (
              <div
                key={text}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <p className="text-sm font-semibold text-slate-900">{text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="absolute inset-0 -z-10 rounded-[2rem] bg-gradient-to-br from-sky-200/50 to-blue-300/30 blur-2xl" />
          <div className="grid h-80 place-items-center overflow-hidden rounded-[2rem] border border-white/60 bg-gradient-to-br from-sky-100 via-white to-blue-100 shadow-xl">
            <img
              src={siteContent.aboutImage}
              alt="Suvni yetkazib berish xizmati"
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function CTASection({
  phoneNumber,
  onOrder,
}: {
  phoneNumber: string;
  onOrder: () => void;
}) {
  return (
    <section className="px-4 pb-20 sm:px-6">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-sky-500 to-blue-700 px-6 py-14 text-white shadow-2xl shadow-sky-500/30 sm:px-12">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h3 className="text-2xl font-extrabold sm:text-3xl">
              Buyurtma berishga tayyormisiz?
            </h3>
            <p className="mt-2 max-w-xl text-sky-100">
              Atigi 2 daqiqada buyurtma bering — qolganini biz uddalaymiz.
            </p>
          </div>
          <button
            onClick={onOrder}
            className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-base font-bold text-sky-700 shadow-lg transition hover:-translate-y-0.5"
          >
            Buyurtma berish
            <ArrowRightIcon className="h-4 w-4" />
          </button>
          <a
            href={toTelHref(phoneNumber)}
            className="inline-flex items-center gap-2 rounded-full border border-white/50 px-6 py-3 text-base font-bold text-white transition hover:bg-white/10"
          >
            Qo'ng'iroq qilish
          </a>
        </div>
      </div>
    </section>
  );
}

function Footer({
  companyName,
  phoneNumber,
}: {
  companyName: string;
  phoneNumber: string;
}) {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-white">
            <DropletIcon className="h-4 w-4" />
          </span>
          <span className="font-semibold text-slate-700">{companyName}</span>
        </div>
        <a
          href={toTelHref(phoneNumber)}
          className="text-sky-600 hover:underline"
        >
          {phoneNumber}
        </a>
        <p>© {new Date().getFullYear()} {companyName}. Barcha huquqlar himoyalangan.</p>
      </div>
    </footer>
  );
}

/* ============================== MODALS ============================== */

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        className="animate-fade-up w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-5">
          <div>
            <h3 className="text-xl font-extrabold text-slate-900">{title}</h3>
            {subtitle && (
              <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 flex-none place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Yopish"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="px-6 pb-6 pt-5">{children}</div>
      </div>
    </div>
  );
}

function RegisterModal({
  initial,
  onClose,
  onSubmit,
}: {
  initial: User | null;
  onClose: () => void;
  onSubmit: (u: User) => void;
}) {
  const [firstName, setFirstName] = useState(initial?.firstName ?? "");
  const [phone, setPhone] = useState(() =>
    initial?.phone ? formatUzbekPhoneInput(initial.phone) : formatUzbekPhoneInput(""),
  );
  const [homeAddress, setHomeAddress] = useState(initial?.homeAddress ?? "");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (firstName.trim().length < 2) {
      setError("Ismni to'liq kiriting");
      return;
    }
    if (!isValidUzbekPhone(phone)) {
      setError("Telefon raqamni to'liq kiriting");
      return;
    }
    if (homeAddress.trim().length < 4) {
      setError("Uy manzilini kiriting");
      return;
    }
    onSubmit({
      firstName: firstName.trim(),
      lastName: "",
      phone: phone.trim(),
      homeAddress: homeAddress.trim(),
    });
  };

  return (
    <ModalShell
      title="Ro'yxatdan o'tish"
      subtitle="Ma'lumotlaringiz faqat shu brauzerda saqlanadi."
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Ism">
          <input
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="Masalan: Aziz"
            className="input"
            autoFocus
          />
        </Field>

        <Field label="Telefon raqam">
          <input
            value={phone}
            onChange={(e) => setPhone(formatUzbekPhoneInput(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && phone.replace(/\D/g, "").length <= 3) {
                e.preventDefault();
                setPhone(formatUzbekPhoneInput(""));
              }
            }}
            inputMode="tel"
            autoComplete="tel"
            placeholder={UZBEK_PHONE_PLACEHOLDER}
            className="input"
          />
        </Field>

        <Field label="Uy manzili">
          <textarea
            value={homeAddress}
            onChange={(e) => setHomeAddress(e.target.value)}
            placeholder="Tuman, mahalla/qishloq, ko'cha, uy raqami"
            rows={3}
            className="input resize-none"
          />
        </Field>

        {error && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/30 transition hover:-translate-y-0.5"
        >
          Saqlash va davom etish
        </button>
        <p className="text-center text-xs text-slate-400">
          Ma'lumotlar ushbu qurilmada doimiy saqlanadi
        </p>
      </form>
    </ModalShell>
  );
}

function OrderModal({
  user,
  product,
  onClose,
  onSubmit,
}: {
  user: User;
  product: Product;
  onClose: () => void;
  onSubmit: (payload: {
    address: string;
    productId: number;
    quantity: number;
    sum: number;
    latitude?: number;
    longitude?: number;
  }) => Promise<void>;
}) {
  const [mode, setMode] = useState<AddressMode>("home");
  const [manual, setManual] = useState("");
  const [geo, setGeo] = useState<{
    address: string;
    loading: boolean;
    error?: string;
    latitude?: number;
    longitude?: number;
  }>({
    address: "",
    loading: false,
  });
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const total = useMemo(() => product.price * qty, [product, qty]);

  const detectLocation = () => {
    setError(null);
    setGeo({ address: "", loading: true });
    detectCurrentAddress().then(setGeo);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    let address = "";
    let latitude: number | undefined;
    let longitude: number | undefined;
    if (mode === "home") address = user.homeAddress;
    if (mode === "manual") address = manual.trim();
    if (mode === "location") {
      address = geo.address;
      latitude = geo.latitude;
      longitude = geo.longitude;
    }

    if (!address || address.length < 3) {
      setError("Iltimos, manzilni tanlang yoki kiriting");
      return;
    }
    if (!product.product_id) {
      setError("Mahsulot product_id topilmadi. products.json ni tekshiring.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        address,
        productId: product.product_id,
        quantity: qty,
        sum: total,
        latitude,
        longitude,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Buyurtmani yuborishda xatolik yuz berdi. Qayta urinib ko'ring.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const TabBtn = ({
    id,
    icon,
    label,
  }: {
    id: AddressMode;
    icon: React.ReactNode;
    label: string;
  }) => {
    const active = mode === id;
    return (
      <button
        type="button"
        onClick={() => setMode(id)}
        className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-semibold transition ${
          active
            ? "border-sky-500 bg-sky-50 text-sky-700 shadow-sm shadow-sky-500/20"
            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
        }`}
      >
        <span
          className={`grid h-9 w-9 place-items-center rounded-xl transition ${
            active ? "bg-sky-500 text-white" : "bg-slate-100 text-slate-500"
          }`}
        >
          {icon}
        </span>
        {label}
      </button>
    );
  };

  return (
    <ModalShell
      title="Buyurtma berish"
      subtitle={`${formatUserName(user)} • ${user.phone}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-sky-100 to-blue-100 text-sky-600">
                {product.image ? (
                  <img src={product.image} alt={product.name} className="h-10 w-auto object-contain" />
                ) : (
                  <BottleIcon className="h-8 w-8" />
                )}
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {product.name}
                </p>
                <p className="text-xs text-slate-500">{product.volume}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="grid h-8 w-8 place-items-center rounded-full text-slate-600 transition hover:bg-slate-100"
                aria-label="Kamaytirish"
              >
                −
              </button>
              <span className="w-6 text-center text-sm font-bold text-slate-900">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="grid h-8 w-8 place-items-center rounded-full text-slate-600 transition hover:bg-slate-100"
                aria-label="Ko'paytirish"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-slate-700">
            Yetkazib berish manzili
          </p>
          <div className="grid grid-cols-3 gap-2">
            <TabBtn
              id="home"
              icon={<HomeIcon className="h-4 w-4" />}
              label="Uy manzili"
            />
            <TabBtn
              id="manual"
              icon={<PenIcon className="h-4 w-4" />}
              label="Qo'lda"
            />
            <TabBtn
              id="location"
              icon={<PinIcon className="h-4 w-4" />}
              label="Lokatsiya"
            />
          </div>
        </div>

        {mode === "home" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Saqlangan uy manzili
            </p>
            <p className="mt-1.5 text-sm font-medium text-slate-800">
              {user.homeAddress}
            </p>
          </div>
        )}

        {mode === "manual" && (
          <Field label="Manzilni kiriting">
            <textarea
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              placeholder="Tuman, mahalla/qishloq, ko'cha, uy raqami"
              rows={3}
              className="input resize-none"
            />
          </Field>
        )}

        {mode === "location" && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={detectLocation}
              disabled={geo.loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-700 transition hover:bg-sky-100 disabled:opacity-60"
            >
              {geo.loading ? (
                <>
                  <SpinnerIcon className="h-4 w-4 animate-spin" />
                  Aniqlanmoqda...
                </>
              ) : (
                <>
                  <PinIcon className="h-4 w-4" />
                  Joriy lokatsiyani aniqlash
                </>
              )}
            </button>
            {geo.address && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                  Aniqlangan manzil
                </p>
                <p className="mt-1.5 text-sm font-medium text-emerald-900">
                  {geo.address}
                </p>
              </div>
            )}
            {geo.error && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
                {geo.error}
              </p>
            )}
          </div>
        )}

        {error && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <span className="text-sm text-slate-500">Jami</span>
          <span className="text-lg font-extrabold text-slate-900">
            {formatPrice(total)}
          </span>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/30 transition hover:-translate-y-0.5"
        >
          {submitting ? "Yuborilmoqda..." : "Buyurtmani tasdiqlash"}
        </button>
      </form>
    </ModalShell>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </span>
      {children}
      <style>{`
        .input {
          width: 100%;
          border-radius: 14px;
          border: 1px solid rgb(226 232 240);
          background: #fff;
          padding: 12px 14px;
          font-size: 0.95rem;
          color: rgb(15 23 42);
          outline: none;
          transition: border-color .15s, box-shadow .15s, background .15s;
        }
        .input:focus {
          border-color: rgb(14 165 233);
          box-shadow: 0 0 0 4px rgba(14, 165, 233, 0.15);
        }
        .input::placeholder { color: rgb(148 163 184); }
      `}</style>
    </label>
  );
}

function Toast({ message }: { message: string }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
      <div className="animate-fade-up pointer-events-auto flex items-center gap-3 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-2xl">
        <CheckIcon className="h-5 w-5 text-emerald-400" />
        {message}
      </div>
    </div>
  );
}

/* ============================== ICONS ============================== */

type IconProps = { className?: string };

function DropletIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M12 3s6 6.5 6 11a6 6 0 1 1-12 0c0-4.5 6-11 6-11Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.15"
      />
    </svg>
  );
}

function ArrowRightIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M5 12h14m0 0-6-6m6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="m5 12 4.5 4.5L19 7"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M6 6l12 12M18 6 6 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function UserIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M4 20c1.5-4 5-5 8-5s6.5 1 8 5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LogoutIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HomeIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M3 11 12 4l9 7v8a2 2 0 0 1-2 2h-4v-6h-6v6H5a2 2 0 0 1-2-2v-8Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PenIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M4 20h4l10-10-4-4L4 16v4Zm10-14 4 4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PinIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function SparklesIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="m12 3 1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3Zm6 12 .9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z"
        fill="currentColor"
      />
    </svg>
  );
}

function TruckIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M3 6h11v10H3V6Zm11 3h4l3 3v4h-7V9Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="7" cy="18" r="2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17" cy="18" r="2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function ShieldIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="m9 12 2 2 4-4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BottleIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
      <rect x="26" y="4" width="12" height="6" rx="1.5" fill="currentColor" opacity="0.55" />
      <rect x="24" y="10" width="16" height="4" rx="1" fill="currentColor" opacity="0.7" />
      <path
        d="M22 18c0-2 2-4 4-4h12c2 0 4 2 4 4v3c0 2 4 5 4 10v23c0 3-2 5-5 5H23c-3 0-5-2-5-5V31c0-5 4-8 4-10v-3Z"
        fill="currentColor"
        opacity="0.18"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M24 36c4-2 8 2 12 0s8-2 12 0"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
  );
}

function SpinnerIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.25" />
      <path
        d="M21 12a9 9 0 0 1-9 9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TelegramIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M21.94 4.66a1.4 1.4 0 0 0-1.45-.2L3.1 11.24a1.08 1.08 0 0 0 .08 2l4.55 1.52 1.74 5.28a1.1 1.1 0 0 0 1.05.76 1.12 1.12 0 0 0 1-.63l1.68-3.47 3.93 2.9a1.14 1.14 0 0 0 1.78-.68l2.14-11.26ZM9.26 13.52 17.65 7.1l-6.73 5.86-.28 2.83-1.1-3.35 3.72-3.72Z" />
    </svg>
  );
}

function GooglePlayBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-3 rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 backdrop-blur-md ${className}`}
      aria-hidden
    >
      <GooglePlayIcon className="h-9 w-9 shrink-0" />
      <span className="flex flex-col leading-none">
        <span className="text-[10px] font-medium uppercase tracking-wide text-slate-300">
          Yuklab oling
        </span>
        <span className="mt-0.5 text-base font-semibold text-white">Google Play</span>
      </span>
    </span>
  );
}

function GooglePlayIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="#EA4335"
        d="M3 20.5V3.5C3 2.91 3.34 2.39 3.84 2.15L13.69 12 3.84 21.85C3.34 21.61 3 21.09 3 20.5Z"
      />
      <path
        fill="#FBBC04"
        d="M16.81 15.12 6.05 21.34 14.54 12.85 16.81 15.12Z"
      />
      <path
        fill="#4285F4"
        d="M20.16 10.81C20.5 11.08 20.75 11.5 20.75 12C20.75 12.5 20.53 12.9 20.18 13.18L17.89 14.5 15.39 12 17.89 9.5 20.16 10.81Z"
      />
      <path
        fill="#34A853"
        d="M6.05 2.66 16.81 8.88 14.54 11.15 6.05 2.66Z"
      />
    </svg>
  );
}

function AndroidIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M17.6 9.5 19 6.7a.5.5 0 0 0-.9-.4l-1.5 2.9a7.9 7.9 0 0 0-8.2 0L6.9 6.3a.5.5 0 1 0-.9.4l1.4 2.8A7.9 7.9 0 0 0 4 14.5v3.5h1.5v-2.8a6.4 6.4 0 0 1-.2 1.6H18.7a6.4 6.4 0 0 1-.2-1.6v2.8H20v-3.5a7.9 7.9 0 0 0-2.4-5ZM9 13.2a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm6 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
    </svg>
  );
}

function SmartphoneIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <rect
        x="7"
        y="2.5"
        width="10"
        height="19"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="18.5" r="0.8" fill="currentColor" />
      <path
        d="M10 5.5h4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default App;
