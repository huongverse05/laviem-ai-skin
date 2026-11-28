"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShoppingBag,
  Search,
  Filter,
  ShieldCheck,
  Truck,
  ArrowLeft,
  ArrowRight,
  X,
  Package,
  Sparkles,
  Tag,
  Eye,
  Store,
  BadgeCheck,
  Sun,
  Moon,
  Droplets,
  Leaf,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import { LogoMark } from "@/components/site-header";
import { INITIAL_SHOPEE_PRODUCTS, type ShopeeProduct } from "@/app/shop/page";
import { SafeProductImage } from "@/components/safe-product-image";
import {
  detectActiveConflicts,
  extractProductActives,
  inferRoutineStepCategory,
  inferUsageSlot,
  getRoutineStepLabel,
} from "@/lib/routine-builder";

function renderSkinTypeIcon(id: string) {
  switch (id) {
    case "oily_acne":
      return <Leaf className="size-3.5" strokeWidth={1.6} />;
    case "sensitive":
      return <Droplets className="size-3.5" strokeWidth={1.6} />;
    case "dry":
      return <Sun className="size-3.5" strokeWidth={1.6} />;
    case "recovery":
      return <ShieldCheck className="size-3.5" strokeWidth={1.6} />;
    default:
      return <Sparkles className="size-3.5" strokeWidth={1.6} />;
  }
}

// Một sản phẩm gian hàng đối tác đã được duyệt, như GET /api/admin/products trả về.
interface MarketplaceApiProduct {
  id: string;
  name: string;
  shopName: string;
  brand?: string;
  category?: string;
  price: number;
  stock?: number;
  sku?: string;
  status: string;
  coverImage?: string;
  images?: unknown;
  description?: string;
  origin?: string;
}

// Chỉ dùng những gì gian hàng đã khai; không bịa giá gốc, giảm giá hay lượt bán.
function toStorefrontProduct(ap: MarketplaceApiProduct): ShopeeProduct {
  const images = Array.isArray(ap.images)
    ? ap.images.filter((img): img is string => typeof img === "string" && img.trim().length > 0)
    : [];
  const cover = (typeof ap.coverImage === "string" && ap.coverImage.trim()) || images[0] || "";
  const sku = ap.sku || `SKU-${ap.id}`;
  return {
    id: ap.id,
    shopName: ap.shopName,
    sku,
    name: ap.name,
    category: ap.category || "Dược mỹ phẩm",
    brand: ap.brand || ap.shopName,
    origin: ap.origin || "Chưa cập nhật",
    isMall: true,
    isPreferredPlus: false,
    images: images.length > 0 ? images : cover ? [cover] : [],
    coverImage: cover,
    priceVnd: ap.price,
    originalPriceVnd: ap.price,
    discountPercent: 0,
    stock: ap.stock ?? 0,
    soldCount: 0,
    rating: 0,
    reviewCount: 0,
    shippingInfo: { freeShipExtra: false, shippingFrom: "Theo gian hàng", estimatedDelivery: "Theo gian hàng", shippingFeeVnd: 0 },
    variants: [
      { id: `var_${ap.id}`, name: "Dung tích tiêu chuẩn", priceVnd: ap.price, originalPriceVnd: ap.price, stock: ap.stock ?? 0, sku },
    ],
    vouchers: [],
    specifications: {
      skinType: "Chưa cập nhật",
      volume: "Chưa cập nhật",
      expiryMonths: 0,
      actives: "Chưa cập nhật",
      healthMinistryLicense: "Chưa cập nhật",
      packagingWeightGram: 0,
    },
    description: ap.description || "",
    howToUse: "",
    status: "active",
    createdAt: "",
  };
}

function UserProductsMarketplaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryProductId = searchParams.get("productId");
  const locale = useLocale();
  const t = useTranslations("Products");
  const isEn = locale === "en";

  const allBrandsLabel = isEn ? "All" : "Tất cả";

  const formatPrice = (amount: number) => {
    if (isEn) {
      return `₫${amount.toLocaleString("en-US")}`;
    }
    return `${amount.toLocaleString("vi-VN")} ₫`;
  };

  const SKIN_TYPES = useMemo(
    () => [
      { id: "all", label: t("allSkinTypes") },
      { id: "oily_acne", label: t("oilyAcne") },
      { id: "sensitive", label: t("sensitive") },
      { id: "dry", label: t("dry") },
      { id: "recovery", label: t("recovery") },
    ],
    [t],
  );

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBrand, setSelectedBrand] = useState(allBrandsLabel);
  const [selectedSkinType, setSelectedSkinType] = useState("all");
  const [sortBy, setSortBy] = useState<"default" | "price-asc" | "price-desc">("default");

  const [marketplaceProducts, setMarketplaceProducts] = useState<ShopeeProduct[]>([]);
  const [routineIds, setRoutineIds] = useState<string[]>([]);
  const [isRoutineOpen, setIsRoutineOpen] = useState(false);
  const [isSavingRoutine, setIsSavingRoutine] = useState(false);
  const [routineSaveStatus, setRoutineSaveStatus] = useState<"idle" | "saved" | "need-auth">("idle");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/products", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { ok?: boolean; products?: MarketplaceApiProduct[] }) => {
        if (cancelled || !data?.ok || !Array.isArray(data.products)) return;
        const seedIds = new Set(INITIAL_SHOPEE_PRODUCTS.map((p) => p.id));
        setMarketplaceProducts(
          data.products
            .filter((ap) => ap.status === "approved" && !seedIds.has(ap.id))
            .map(toStorefrontProduct),
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/routine", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; userId?: string; protocolProductIds?: string[] } | null) => {
        if (cancelled || !data?.ok || !data.userId || data.userId === "demo") return;
        if (Array.isArray(data.protocolProductIds) && data.protocolProductIds.length > 0) {
          setRoutineIds((prev) => (prev.length > 0 ? prev : data.protocolProductIds!));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const productsList = useMemo(
    () => [
      ...marketplaceProducts,
      ...INITIAL_SHOPEE_PRODUCTS.filter((p) => p.status === "approved" || p.status === "active"),
    ],
    [marketplaceProducts],
  );

  const brands = useMemo(
    () => [allBrandsLabel, ...Array.from(new Set(productsList.map((p) => p.brand)))],
    [productsList, allBrandsLabel],
  );

  const [selectedProduct, setSelectedProduct] = useState<ShopeeProduct | null>(() => {
    if (queryProductId) {
      return productsList.find((p) => p.id === queryProductId) || null;
    }
    return null;
  });

  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (queryProductId) {
      const found = productsList.find((p) => p.id === queryProductId);
      if (found) {
        setSelectedProduct(found);
        setSelectedVariantIndex(0);
        setActiveImageIndex(0);
        setQuantity(1);
      }
    }
  }, [queryProductId, productsList]);

  const filteredProducts = useMemo(() => {
    return productsList
      .filter((p) => {
        const matchSearch =
          !searchTerm.trim() ||
          p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (p.specifications?.actives ?? "").toLowerCase().includes(searchTerm.toLowerCase());

        const matchBrand = selectedBrand === allBrandsLabel || p.brand === selectedBrand;

        const matchSkin =
          selectedSkinType === "all" ||
          (selectedSkinType === "oily_acne" && (p.name.toLowerCase().includes("mụn") || p.name.toLowerCase().includes("effaclar") || p.name.toLowerCase().includes("bha"))) ||
          (selectedSkinType === "sensitive" && (p.name.toLowerCase().includes("nhạy cảm") || p.name.toLowerCase().includes("bioderma") || p.name.toLowerCase().includes("dịu nhẹ"))) ||
          (selectedSkinType === "dry" && (p.name.toLowerCase().includes("ẩm") || p.name.toLowerCase().includes("khô") || p.name.toLowerCase().includes("cerave"))) ||
          (selectedSkinType === "recovery" && (p.name.toLowerCase().includes("phục hồi") || p.name.toLowerCase().includes("b5") || p.name.toLowerCase().includes("hyalu")));

        return matchSearch && matchBrand && matchSkin;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.priceVnd - b.priceVnd;
        if (sortBy === "price-desc") return b.priceVnd - a.priceVnd;
        return 0;
      });
  }, [productsList, searchTerm, selectedBrand, selectedSkinType, sortBy, allBrandsLabel]);

  const handleOpenDetail = (product: ShopeeProduct) => {
    setSelectedProduct(product);
    setSelectedVariantIndex(0);
    setActiveImageIndex(0);
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToList = () => {
    setSelectedProduct(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBuyNow = (productId: string, variantIdx: number, qty: number) => {
    toast.success(isEn ? "Redirecting to checkout..." : "Đang chuyển sang trang Thanh toán của Khách hàng...");
    router.push(`/shop/checkout?productId=${encodeURIComponent(productId)}&variant=${variantIdx}&quantity=${qty}`);
  };

  const routineProducts = useMemo(
    () => routineIds.map((id) => productsList.find((p) => p.id === id)).filter((p): p is ShopeeProduct => Boolean(p)),
    [routineIds, productsList],
  );

  const routineConflicts = useMemo(() => detectActiveConflicts(routineProducts, locale), [routineProducts, locale]);

  const toggleRoutineProduct = (prod: ShopeeProduct) => {
    setRoutineSaveStatus("idle");
    setRoutineIds((prev) => {
      if (prev.includes(prod.id)) {
        toast.info(isEn ? `Removed "${prod.name}" from routine.` : `Đã gỡ "${prod.name}" khỏi Routine thử nghiệm.`);
        return prev.filter((id) => id !== prod.id);
      }
      toast.success(isEn ? `Added "${prod.name}" to routine.` : `Đã thêm "${prod.name}" vào Routine thử nghiệm.`);
      setIsRoutineOpen(true);
      return [...prev, prod.id];
    });
  };

  const handleSaveRoutineToAccount = async () => {
    if (isSavingRoutine) return;
    setIsSavingRoutine(true);
    try {
      const payloadProducts = routineProducts.map((p, idx) => {
        const slot = inferUsageSlot(p);
        const activesList = extractProductActives(p.specifications?.actives, p.name);
        return {
          id: p.id,
          name: p.name,
          brand: p.brand,
          category: p.category,
          imageUrl: p.coverImage || p.images?.[0] || "",
          activeIngredients: activesList.length > 0 ? activesList.join(", ") : p.specifications?.actives || p.category,
          stepTime: slot === "AM" ? "morning" : slot === "PM" ? "evening" : "both",
          stepNumber: idx + 1,
          dosage: p.specifications?.volume || "1 lượng vừa đủ",
          usageGuide: p.howToUse || (isEn ? "Follow order: Cleanser → Treatment → Moisturizer → Sunscreen." : "Sử dụng theo thứ tự Làm sạch → Đặc trị → Dưỡng ẩm → Chống nắng."),
        };
      });

      const res = await fetch("/api/routine", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routineTitle: isEn ? "Personalized Clinical Routine" : "Routine Dưỡng Da Cá Nhân",
          products: payloadProducts,
        }),
      });

      if (res.status === 401) {
        setRoutineSaveStatus("need-auth");
        toast.error(isEn ? "Please sign in to save your routine." : "Vui lòng đăng nhập để lưu Routine vào tài khoản của bạn.");
        return;
      }

      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null;
      if (!res.ok || !json?.ok) {
        toast.error(json?.error || (isEn ? "Could not save routine, please try again." : "Không lưu được Routine, vui lòng thử lại."));
        return;
      }

      setRoutineSaveStatus("saved");
      toast.success(json.message || (isEn ? "Routine saved successfully!" : "Đã lưu Routine vào tài khoản thành công!"));
    } catch {
      toast.error(isEn ? "Connection error while saving routine." : "Lỗi kết nối khi lưu Routine.");
    } finally {
      setIsSavingRoutine(false);
    }
  };

  const handleBuyRoutineBundle = () => {
    if (routineProducts.length === 0) return;
    const ids = routineProducts.map((p) => p.id).join(",");
    toast.success(isEn ? "Redirecting bundle to checkout..." : "Đang chuyển bộ sản phẩm Routine sang trang thanh toán...");
    router.push(`/shop/checkout?productIds=${encodeURIComponent(ids)}`);
  };

  const currentVariant = selectedProduct
    ? selectedProduct.variants?.[selectedVariantIndex] || {
        name: isEn ? "Standard volume" : "Tuýp tiêu chuẩn",
        priceVnd: selectedProduct.priceVnd,
        originalPriceVnd: selectedProduct.originalPriceVnd,
        stock: selectedProduct.stock,
      }
    : null;

  return (
    <div className="relative flex flex-1 flex-col motion-safe:animate-in fade-in">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[240px] bg-night md:h-[300px]" />

      {/* 2. ĐIỀU KIỆN HIỂN THỊ: NẾU BẤM VÀO "CHI TIẾT" MỚI HIỆN TRANG CHI TIẾT SẢN PHẨM */}
      {selectedProduct && currentVariant ? (
        <main className="relative mx-auto w-full max-w-[1280px] px-[18px] pt-12 pb-24 md:px-16 md:pt-16 md:pb-14 space-y-6">
          {/* Nút quay lại danh sách sản phẩm & Breadcrumb */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBackToList}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-[13px] font-medium text-foreground hover:border-foreground/40 transition cursor-pointer"
            >
              <ArrowLeft className="size-4" strokeWidth={1.5} />
              <span>{isEn ? "Back to Shop" : "Quay lại Mua hàng"}</span>
            </button>

            <div className="text-[12.5px] text-muted-foreground truncate max-w-xl">
              <span>{selectedProduct.category}</span> {"/"} <span className="text-foreground">{selectedProduct.brand}</span>
            </div>
          </div>

          {/* KHỐI CHI TIẾT SẢN PHẨM CHÍNH */}
          <div className="rounded-card border border-border bg-card p-5 sm:p-7 lg:p-9 space-y-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
              {/* CỘT TRÁI: GALLERY ẢNH SẢN PHẨM (5 CỘT) */}
              <div className="space-y-4 lg:col-span-5">
                {/* Ảnh bìa chính lớn */}
                <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-surface-2">
                  <SafeProductImage
                    src={selectedProduct.images?.[activeImageIndex] || selectedProduct.coverImage}
                    alt={selectedProduct.name}
                    brand={selectedProduct.brand}
                    category={selectedProduct.category}
                    seed={selectedProduct.id}
                    className="absolute inset-0 size-full object-cover"
                  />
                  {/* Badge Y khoa tinh tế */}
                  <div className="absolute top-3 left-3 rounded-md bg-background/80 backdrop-blur-md border border-border px-2.5 py-1 text-[11px] font-medium text-foreground flex items-center gap-1.5">
                    <BadgeCheck className="size-3.5 text-success" strokeWidth={1.5} />
                    <span>{t("officialBadge")}</span>
                  </div>
                  {/* Tag giảm giá */}
                  {selectedProduct.discountPercent > 0 && (
                    <span className="absolute top-3 right-3 rounded-md bg-background/80 backdrop-blur-md border border-border px-2.5 py-1 text-[11px] font-medium text-foreground">
                      -{selectedProduct.discountPercent}%
                    </span>
                  )}
                </div>

                {/* Hàng ảnh thu nhỏ (Thumbnails) */}
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {(selectedProduct.images && selectedProduct.images.length > 0
                    ? selectedProduct.images
                    : [selectedProduct.coverImage]
                  )
                    .filter((imgUrl): imgUrl is string => Boolean(imgUrl))
                    .map((imgUrl, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveImageIndex(i)}
                      className={`relative size-16 rounded-lg overflow-hidden border transition cursor-pointer shrink-0 ${
                        activeImageIndex === i
                          ? "border-foreground ring-1 ring-foreground/30"
                          : "border-border opacity-70 hover:opacity-100"
                      }`}
                    >
                      <SafeProductImage
                        src={imgUrl}
                        alt={`Photo angle ${i + 1}`}
                        name={selectedProduct.name}
                        brand={selectedProduct.brand}
                        seed={`${selectedProduct.id}-${i}`}
                        className="absolute inset-0 size-full object-cover"
                      />
                    </button>
                  ))}
                </div>

                {/* Khối Đảm Bảo Chính Hãng */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-2/50 p-3 text-[12.5px] text-muted-foreground">
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    <ShieldCheck className="size-4 text-success" strokeWidth={1.5} />
                    <span>{isEn ? "Authentic Guarantee" : "Đảm Bảo Chính Hãng"}</span>
                  </span>
                  <span>{isEn ? "3-Day Free Return" : "3 Ngày Đổi Trả"}</span>
                </div>
              </div>

              {/* CỘT PHẢI: THÔNG TIN SẢN PHẨM & NÚT MUA NGAY (7 CỘT) */}
              <div className="space-y-5 lg:col-span-7 flex flex-col justify-between">
                <div className="space-y-4">
                  {/* Badges: Thương hiệu + Gian hàng + SKU */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-border bg-surface-2 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-foreground">
                      {selectedProduct.brand} {isEn ? "Official" : "Chính Hãng"}
                    </span>
                    <span className="rounded bg-muted/30 border border-border px-2 py-0.5 text-xs font-semibold text-foreground flex items-center gap-1">
                      <Store className="size-3 text-emerald-700 dark:text-emerald-400" />
                      <span>{isEn ? "Store" : "Gian hàng"}: {selectedProduct.shopName || selectedProduct.brand}</span>
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      SKU: {selectedProduct.sku}
                    </span>
                  </div>

                  {/* Tên sản phẩm */}
                  <h1 className="text-xl sm:text-2xl font-bold leading-snug text-foreground">
                    {selectedProduct.name}
                  </h1>

                  {/* KHỐI GIÁ */}
                  <div className="space-y-1.5 rounded-2xl border border-border bg-muted/30 p-4 sm:p-5">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      <Sparkles className="size-3.5 text-amber-600" />
                      <span>{isEn ? "PROMOTIONAL PRICE" : "GIÁ KHUYẾN MÃI MALL"}</span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span className="text-2xl sm:text-3xl font-black text-foreground">
                        {formatPrice(currentVariant.priceVnd)}
                      </span>
                      {(currentVariant.originalPriceVnd ?? 0) > currentVariant.priceVnd && (
                        <span className="text-sm text-muted-foreground line-through">
                          {formatPrice(currentVariant.originalPriceVnd ?? 0)}
                        </span>
                      )}
                      {selectedProduct.discountPercent > 0 && (
                        <span className="rounded bg-foreground px-2 py-0.5 text-xs font-bold text-background shadow-xs">
                          -{selectedProduct.discountPercent}%
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Mã Giảm Giá Của Shop */}
                  {selectedProduct.vouchers && selectedProduct.vouchers.length > 0 && (
                    <div className="space-y-1.5 pt-0.5">
                      <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        {isEn ? "SHOP VOUCHERS:" : "MÃ GIẢM GIÁ CỦA SHOP:"}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {selectedProduct.vouchers.map((vc) => (
                          <div
                            key={vc.id}
                            className="flex items-center gap-1 rounded-lg border border-dashed border-border bg-muted/30 px-2.5 py-1.5 text-xs font-medium text-foreground"
                          >
                            <Tag className="size-3 text-orange-600" />
                            <span>{vc.discountLabel}</span>
                            <span className="text-[10px] font-normal text-muted-foreground">({vc.minSpendLabel})</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Vận chuyển */}
                  <div className="space-y-1.5 rounded-xl border border-border/80 bg-muted/30 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
                      <Truck className="size-4" />
                      <span>{isEn ? "Shipping" : "Vận Chuyển"}</span>
                    </div>
                    <div className="space-y-0.5 pl-5 text-xs text-muted-foreground">
                      <div>
                        {isEn ? "Ships from" : "Gửi hàng từ"}: <strong className="text-foreground">{selectedProduct.shippingInfo.shippingFrom}</strong>
                      </div>
                      <div>
                        {isEn ? "Estimated delivery" : "Dự kiến nhận hàng"}: <strong className="text-foreground">{selectedProduct.shippingInfo.estimatedDelivery}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Phân loại hàng / Dung tích (Variants) */}
                  <div className="space-y-2">
                    <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {isEn ? "OPTIONS / VARIANTS:" : "PHÂN LOẠI HÀNG:"}
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {(selectedProduct.variants && selectedProduct.variants.length > 0
                        ? selectedProduct.variants
                        : [{ id: "def", name: isEn ? "Standard 40ml" : "Tuýp 40ml", priceVnd: selectedProduct.priceVnd }]
                      ).map((v, idx) => (
                        <button
                          key={v.id || idx}
                          type="button"
                          onClick={() => setSelectedVariantIndex(idx)}
                          className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                            selectedVariantIndex === idx
                              ? "border-primary bg-primary/10 text-foreground ring-2 ring-primary/20 shadow-xs"
                              : "border-border bg-card text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                          }`}
                        >
                          <span>{v.name}</span>
                          <span className="block text-[11px] font-medium opacity-80">{formatPrice(v.priceVnd)}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Số lượng */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {isEn ? "QUANTITY:" : "SỐ LƯỢNG:"}
                    </span>
                    <div className="flex items-center rounded-xl border border-border bg-muted/30">
                      <button
                        type="button"
                        aria-label={isEn ? "Decrease quantity" : "Giảm số lượng"}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="px-3 py-2 text-sm font-bold text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-3 py-1 text-sm font-bold text-foreground tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={isEn ? "Increase quantity" : "Tăng số lượng"}
                        onClick={() => setQuantity((q) => q + 1)}
                        className="px-3 py-2 text-sm font-bold text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {isEn ? `Only ${currentVariant.stock} left in stock` : `Còn ${currentVariant.stock} sản phẩm trong kho`}
                    </span>
                  </div>
                </div>

                {/* NÚT MUA NGAY & THÊM VÀO ROUTINE */}
                <div className="pt-4 border-t border-border/60 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleBuyNow(selectedProduct.id, selectedVariantIndex, quantity)}
                    className="flex-1 sm:flex-initial sm:min-w-[280px] h-12 rounded-xl bg-foreground hover:bg-emerald-700 text-background hover:text-white text-sm font-bold shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                    title={isEn ? "Proceed directly to customer checkout" : "Chuyển trực tiếp sang trang thanh toán của Khách hàng"}
                  >
                    <ShoppingBag className="size-4.5" />
                    <span>{t("buyNow")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleRoutineProduct(selectedProduct)}
                    className="h-12 px-5 rounded-xl border border-border bg-card hover:border-emerald-600 hover:text-emerald-700 dark:text-emerald-400 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="size-4" />
                    <span>{routineIds.includes(selectedProduct.id) ? t("inRoutine") : t("addToRoutine")}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* BẢNG CHI TIẾT THÔNG SỐ SẢN PHẨM */}
            <div className="space-y-4 border-t border-border/70 pt-6">
              <h3 className="text-base font-bold text-foreground">
                {isEn ? "Product Technical Specifications" : "Chi Tiết Thông Số Kỹ Thuật Sản Phẩm"}
              </h3>

              <div className="divide-y divide-border/60 rounded-xl border border-border bg-muted/30 p-4 text-xs">
                <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2 py-2 sm:grid-cols-3">
                  <span className="text-muted-foreground">{isEn ? "Category" : "Danh Mục"}</span>
                  <span className="text-foreground font-medium sm:col-span-2">{selectedProduct.category}</span>
                </div>
                <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2 py-2 sm:grid-cols-3">
                  <span className="text-muted-foreground">{isEn ? "Brand" : "Thương Hiệu"}</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 sm:col-span-2">{selectedProduct.brand} (Mall)</span>
                </div>
                <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2 py-2 sm:grid-cols-3">
                  <span className="text-muted-foreground">{isEn ? "Origin" : "Xuất Xứ"}</span>
                  <span className="text-foreground font-medium sm:col-span-2">{selectedProduct.origin}</span>
                </div>
                <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2 py-2 sm:grid-cols-3">
                  <span className="text-muted-foreground">{isEn ? "Suitable Skin Types" : "Loại Da Phù Hợp"}</span>
                  <span className="text-foreground font-medium sm:col-span-2">{selectedProduct.specifications.skinType}</span>
                </div>
                <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2 py-2 sm:grid-cols-3">
                  <span className="text-muted-foreground">{isEn ? "Active Ingredients" : "Thành Phần Hoạt Chất"}</span>
                  <div className="sm:col-span-2 space-y-1.5">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 block">{selectedProduct.specifications.actives}</span>
                    {extractProductActives(selectedProduct.specifications.actives, selectedProduct.name).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {extractProductActives(selectedProduct.specifications.actives, selectedProduct.name).map((active) => (
                          <span
                            key={active}
                            className="inline-flex items-center rounded-md border border-emerald-600/25 bg-emerald-700/8 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400"
                          >
                            {active}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2 py-2 sm:grid-cols-3">
                  <span className="text-muted-foreground">{isEn ? "Volume / Weight" : "Dung Tích / Khối Lượng"}</span>
                  <span className="text-foreground font-medium sm:col-span-2">{selectedProduct.specifications.volume}</span>
                </div>
                <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2 py-2 sm:grid-cols-3">
                  <span className="text-muted-foreground">{isEn ? "Expiry Period" : "Hạn Sử Dụng"}</span>
                  <span className="text-foreground font-medium sm:col-span-2">
                    {isEn ? `${selectedProduct.specifications.expiryMonths} months from MFG` : `${selectedProduct.specifications.expiryMonths} tháng kể từ NSX`}
                  </span>
                </div>
                <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2 py-2 sm:grid-cols-3">
                  <span className="text-muted-foreground">{isEn ? "Ministry License No." : "Số Công Bố (Bộ Y Tế)"}</span>
                  <span className="font-mono font-bold text-foreground sm:col-span-2">{selectedProduct.specifications.healthMinistryLicense}</span>
                </div>
                <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2 py-2 sm:grid-cols-3">
                  <span className="text-muted-foreground">{isEn ? "Ships From" : "Gửi Hàng Từ"}</span>
                  <span className="text-foreground font-medium sm:col-span-2">{selectedProduct.shippingInfo.shippingFrom}</span>
                </div>
              </div>

              {/* Khối Mô Tả Sản Phẩm Chi Tiết */}
              <div className="space-y-2 pt-2">
                <h4 className="text-sm font-bold text-foreground">
                  {isEn ? "Detailed Product Description" : "Mô Tả Sản Phẩm Chi Tiết"}
                </h4>
                <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground">
                  <p>{selectedProduct.description}</p>
                  <div>
                    <strong className="mb-0.5 block text-foreground">{isEn ? "How to Use:" : "Hướng Dẫn Sử Dụng:"}</strong>
                    <p>{selectedProduct.howToUse}</p>
                  </div>
                  <div className="rounded-lg border border-emerald-600/20 bg-emerald-700/5 p-2.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    {isEn ? "✓ 100% genuine guaranteed with official certification & VAT invoice." : "✓ Cam kết 100% hàng chính hãng, tem phụ tiếng Việt và hóa đơn VAT."}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      ) : (
        /* 3. MÀN HÌNH CHÍNH SHOP — ĐỒNG BỘ HOÀN TOÀN PHONG CÁCH C3 NIGHT PHOTO */
        <main className="relative mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-[18px] pt-16 pb-24 md:gap-8 md:px-16 md:pb-14">
          {/* Header chuẩn LAVIEM (cùng tỷ lệ & font-display như Today, Trends, Settings) */}
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="space-y-2">
              <h1 className="px-1 font-display text-[44px] leading-[1.1] font-light text-foreground md:px-0 md:text-[54px] md:leading-[60px]">
                {isEn ? "Shop" : "Mua hàng"}
              </h1>
              <p className="px-1 text-[14.5px] font-light leading-relaxed text-muted-foreground max-w-xl md:px-0">
                {isEn
                  ? "Clinical dermocosmetics curated for your skin diary, with transparent actives and routine compatibility checks."
                  : "Dược mỹ phẩm chính hãng đồng bộ với nhật ký da, minh bạch hoạt chất và kiểm tra tương thích routine."}
              </p>
            </div>

            {/* Tìm kiếm + Nút Routine Builder tinh giản */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" strokeWidth={1.5} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  className="h-11 w-full rounded-lg border border-border bg-card/85 pl-10 pr-8 text-[13.5px] text-foreground placeholder:text-muted-foreground backdrop-blur-xs focus:border-foreground/40 focus:outline-none transition"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsRoutineOpen((v) => !v)}
                className={`flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg border px-4 text-[13px] font-medium transition cursor-pointer ${
                  isRoutineOpen || routineProducts.length > 0
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:border-foreground/40"
                }`}
                title={isEn ? "Verify active compatibility and organize routine" : "Kiểm tra xung đột hoạt chất và sắp xếp Routine Sáng / Tối"}
              >
                <Layers className="size-4" strokeWidth={1.5} />
                <span>{t("routineBuilder")}</span>
                <span className="tabular-nums rounded-full bg-foreground/10 px-1.5 py-0.5 text-[11px]">
                  {routineProducts.length}
                </span>
              </button>
            </div>
          </div>

          {/* Bộ lọc tối giản (Thương hiệu, Nhu cầu da & Sắp xếp) */}
          <section className="space-y-3 border-y border-border/80 py-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground shrink-0 mr-1">
                {t("brandLabel")}
              </span>
              {brands.map((brand) => (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setSelectedBrand(brand)}
                  className={`min-h-9 rounded-lg px-3.5 py-1.5 text-[13px] transition shrink-0 cursor-pointer ${
                    selectedBrand === brand
                      ? "bg-primary font-medium text-primary-foreground"
                      : "border border-border bg-card text-muted-foreground hover:text-foreground hover:border-foreground/30"
                  }`}
                >
                  {brand}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground shrink-0 mr-1">
                  {isEn ? "Skin" : "Loại da"}
                </span>
                {SKIN_TYPES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedSkinType(st.id)}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] transition shrink-0 cursor-pointer ${
                      selectedSkinType === st.id
                        ? "bg-foreground/12 font-medium text-foreground border border-foreground/25"
                        : "border border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {renderSkinTypeIcon(st.id)}
                    <span>{st.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 text-[12.5px]">
                <span className="text-muted-foreground">{isEn ? "Sort:" : "Sắp xếp:"}</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="h-9 rounded-lg border border-border bg-card px-3 text-[13px] text-foreground focus:outline-none focus:border-foreground/40 cursor-pointer"
                >
                  <option value="default">{isEn ? "Default" : "Mặc định"}</option>
                  <option value="price-asc">{isEn ? "Price: Low to High" : "Giá: Thấp đến Cao"}</option>
                  <option value="price-desc">{isEn ? "Price: High to Low" : "Giá: Cao đến Thấp"}</option>
                </select>
              </div>
            </div>
          </section>

          {/* DANH SÁCH CÁC SẢN PHẨM */}
          <div className="space-y-6">
            {/* BẢNG XẾP ROUTINE & KIỂM TRA XUNG ĐỘT HOẠT CHẤT */}
            {isRoutineOpen && (
              <section
                aria-label={t("routineTitle")}
                className="rounded-card border border-border bg-card p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                  <div>
                    <h3 className="font-display text-[22px] font-normal text-foreground flex items-center gap-2">
                      <Layers className="size-4 text-muted-foreground" strokeWidth={1.5} />
                      {t("routineTitle")}
                    </h3>
                    <p className="text-[13px] font-light text-muted-foreground">
                      {t("routineSubtitle")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {routineProducts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setRoutineIds([])}
                        className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {isEn ? "Reset routine" : "Làm mới"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsRoutineOpen(false)}
                      aria-label={isEn ? "Close routine builder" : "Đóng bảng xây dựng routine"}
                      className="rounded-lg border border-border p-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                </div>

                {routineProducts.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-surface-2/40 p-6 text-center text-[13px] text-muted-foreground">
                    {isEn
                      ? "No products added to routine yet. Click \"+ Routine\" on any product card below to add."
                      : "Chưa có sản phẩm nào trong Routine thử nghiệm. Nhấn “+ Routine” trên bất kỳ thẻ sản phẩm nào bên dưới để thêm."}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {routineConflicts.length > 0 ? (
                      <div className="space-y-2">
                        {routineConflicts.map((warn) => (
                          <div
                            key={warn.id}
                            className={`rounded-xl border p-3.5 text-[13px] flex items-start gap-2.5 ${
                              warn.severity === "caution"
                                ? "border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-200"
                                : "border-border bg-surface-2/50 text-foreground"
                            }`}
                          >
                            <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                            <div className="space-y-0.5">
                              <div className="font-medium">{warn.title}</div>
                              <div className="text-muted-foreground leading-relaxed">{warn.advice}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-border bg-surface-2/50 p-3 text-[13px] text-success flex items-center gap-2 font-medium">
                        <CheckCircle2 className="size-4 shrink-0" strokeWidth={1.5} />
                        <span>{t("noConflictTitle")}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {routineProducts.map((rp) => {
                        const slot = inferUsageSlot(rp);
                        const stepCat = inferRoutineStepCategory(rp);
                        return (
                          <div
                            key={rp.id}
                            className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-2/40 p-3 text-[12.5px]"
                          >
                            <SafeProductImage
                              src={rp.coverImage || rp.images?.[0]}
                              alt={rp.name}
                              brand={rp.brand}
                              category={rp.category}
                              seed={rp.id}
                              className="size-12 rounded-lg object-cover border border-border shrink-0"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-[0.08em]">
                                  {getRoutineStepLabel(stepCat, locale)}
                                </span>
                                <span className="rounded bg-card px-1.5 py-0.5 text-[11px] border border-border text-foreground">
                                  {slot}
                                </span>
                              </div>
                              <p className="font-medium text-foreground line-clamp-2 leading-snug">{rp.name}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleRoutineProduct(rp)}
                              aria-label={`Remove ${rp.name} from routine`}
                              className="text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                            >
                              <X className="size-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border pt-3.5">
                      <div className="text-[13px] text-muted-foreground">
                        {routineSaveStatus === "saved" ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-success">
                            <CheckCircle2 className="size-4" />
                            <span>{isEn ? "Synchronized to your account!" : "Đã đồng bộ lên tài khoản!"}</span>
                            <Link href="/app/routine" className="underline underline-offset-4 hover:text-foreground ml-1">
                              {isEn ? "Open Daily Routine →" : "Mở Routine hàng ngày →"}
                            </Link>
                          </span>
                        ) : routineSaveStatus === "need-auth" ? (
                          <span className="text-foreground">
                            {isEn ? "You are not signed in. " : "Bạn chưa đăng nhập. "}
                            <Link href="/" className="font-medium underline underline-offset-4">
                              {isEn ? "Sign in with Google on Home" : "Đăng nhập Google ở Trang chủ"}
                            </Link>{" "}
                            {isEn ? "to persist routine." : "để lưu vào tài khoản."}
                          </span>
                        ) : (
                          <span>
                            {isEn ? "Save this routine into your account or order the complete bundle." : "Lưu chu trình này vào tài khoản hoặc đặt mua trọn bộ."}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleSaveRoutineToAccount}
                          disabled={isSavingRoutine}
                          className="h-10 rounded-lg border border-border bg-card px-4 text-[13px] font-medium text-foreground hover:border-foreground/40 disabled:opacity-60 transition cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="size-4" strokeWidth={1.5} />
                          <span>{isSavingRoutine ? (isEn ? "Saving..." : "Đang lưu...") : (isEn ? "Save to My Routine" : "Lưu vào Routine")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleBuyRoutineBundle}
                          className="h-10 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:opacity-90 transition cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <ShoppingBag className="size-4" strokeWidth={1.5} />
                          <span>{isEn ? `Order bundle (${routineProducts.length})` : `Đặt cả bộ (${routineProducts.length})`}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            )}

            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                {filteredProducts.length} {isEn ? "products" : "sản phẩm"}
              </span>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="rounded-card border border-dashed border-border bg-card p-12 text-center space-y-3">
                <Package className="mx-auto size-10 text-muted-foreground" strokeWidth={1.5} />
                <p className="text-[15px] font-medium text-foreground">{t("noProductsFound")}</p>
                <p className="text-[13px] font-light text-muted-foreground">
                  {isEn ? "Try clearing search keywords or selecting another brand." : "Vui lòng thử xóa từ khóa tìm kiếm hoặc chọn thương hiệu khác."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedBrand(allBrandsLabel);
                    setSelectedSkinType("all");
                  }}
                  className="mt-2 h-10 px-5 rounded-lg bg-primary text-primary-foreground text-[13px] font-medium hover:opacity-90 transition cursor-pointer"
                >
                  {t("resetFilter")}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredProducts.map((prod) => {
                  const defaultVariant = prod.variants?.[0] || { name: isEn ? "Standard" : "Mặc định", priceVnd: prod.priceVnd };
                  const actives = extractProductActives(prod.specifications?.actives, prod.name).slice(0, 2);
                  const slot = inferUsageSlot(prod);
                  const stepLabel = getRoutineStepLabel(inferRoutineStepCategory(prod), locale);
                  const inRoutine = routineIds.includes(prod.id);

                  return (
                    <article
                      key={prod.id}
                      className="group flex flex-col rounded-card border border-border bg-card p-4 transition hover:border-foreground/25"
                    >
                      {/* Ảnh sản phẩm tối giản */}
                      <div
                        onClick={() => handleOpenDetail(prod)}
                        className="relative aspect-square w-full overflow-hidden rounded-xl bg-surface-2 cursor-pointer mb-4 border border-border/60"
                      >
                        <SafeProductImage
                          src={prod.coverImage || prod.images?.[0]}
                          alt={prod.name}
                          brand={prod.brand}
                          category={prod.category}
                          seed={prod.id}
                          className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        />
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-border/80 bg-background/80 backdrop-blur-md px-2 py-0.5 text-[11px] font-medium text-foreground">
                          {slot === "AM" ? (
                            <Sun className="size-3" strokeWidth={1.5} />
                          ) : slot === "PM" ? (
                            <Moon className="size-3" strokeWidth={1.5} />
                          ) : (
                            <span>AM / PM</span>
                          )}
                          {slot !== "AM/PM" && <span>{slot}</span>}
                        </span>
                      </div>

                      {/* Thông tin sản phẩm */}
                      <div className="flex-1 flex flex-col">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground truncate">
                            {prod.brand}
                          </span>
                          <span className="text-[11px] text-muted-foreground shrink-0">
                            {stepLabel}
                          </span>
                        </div>

                        <h3
                          onClick={() => handleOpenDetail(prod)}
                          className="text-[15px] font-normal text-foreground line-clamp-2 leading-snug cursor-pointer group-hover:opacity-80 transition mb-2.5 min-h-[42px]"
                          title={prod.name}
                        >
                          {prod.name}
                        </h3>

                        {/* Active-Ingredient Pills tinh tế */}
                        {actives.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mb-3">
                            {actives.map((act) => (
                              <span
                                key={act}
                                className="rounded-md border border-border bg-surface-2/60 px-2 py-0.5 text-[11px] text-muted-foreground truncate max-w-full"
                              >
                                {act}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Giá tiền + Nút thêm vào Routine */}
                        <div className="mt-auto pt-3 border-t border-border/60 space-y-1.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-2 min-w-0">
                              <span className="font-display text-[22px] font-normal text-foreground tabular-nums leading-none">
                                {formatPrice(prod.priceVnd)}
                              </span>
                              {prod.originalPriceVnd > prod.priceVnd && (
                                <span className="text-[12px] text-muted-foreground line-through tabular-nums truncate">
                                  {formatPrice(prod.originalPriceVnd)}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleRoutineProduct(prod)}
                              aria-label={inRoutine ? `Remove ${prod.name} from routine` : `Add ${prod.name} to routine`}
                              className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition cursor-pointer inline-flex items-center gap-1 ${
                                inRoutine
                                  ? "bg-primary text-primary-foreground"
                                  : "border border-border bg-transparent text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                              }`}
                            >
                              {inRoutine ? <CheckCircle2 className="size-3" strokeWidth={1.5} /> : <Plus className="size-3" strokeWidth={1.5} />}
                              <span>Routine</span>
                            </button>
                          </div>

                          <span className="text-[12px] font-light text-muted-foreground block truncate">
                            {defaultVariant.name}
                          </span>
                        </div>

                        {/* 2 NÚT BẤM CHUẨN C3: Outlined Secondary + Filled Accent */}
                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(prod)}
                            className="flex items-center justify-center gap-1.5 h-10 rounded-lg border border-border bg-transparent text-[13px] font-medium text-foreground hover:border-foreground/40 transition cursor-pointer"
                          >
                            <span>{t("quickView")}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleBuyNow(prod.id, 0, 1)}
                            className="flex items-center justify-center gap-1.5 h-10 rounded-lg bg-primary text-[13px] font-medium text-primary-foreground hover:opacity-90 transition cursor-pointer active:scale-[0.98]"
                          >
                            <span>{t("buyNow")}</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      )}
    </div>
  );
}

export default function UserProductsMarketplacePage() {
  const locale = useLocale();
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background p-8 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center">
          {locale === "en" ? "Loading Products..." : "Đang tải Sản Phẩm..."}
        </div>
      }
    >
      <UserProductsMarketplaceContent />
    </Suspense>
  );
}
