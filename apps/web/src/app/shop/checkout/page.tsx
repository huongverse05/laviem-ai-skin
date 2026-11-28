"use client";

import { Suspense, useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Store,
  ShoppingBag,
  Truck,
  MapPin,
  Tag,
  CreditCard,
  QrCode,
  Wallet,
  Coins,
  CheckCircle2,
  ShieldCheck,
  ChevronRight,
  ArrowLeft,
  BadgeCheck,
  Sparkles,
  HelpCircle,
  Clock,
  X,
  Plus,
  Package,
  Smartphone,
  ExternalLink,
  Zap,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { SafeProductImage } from "@/components/safe-product-image";
import { LogoMark } from "@/components/site-header";
import { INITIAL_SHOPEE_PRODUCTS, ShopeeProduct } from "@/app/shop/page";
import { useLocale } from "next-intl";
import { LocaleSwitch } from "@/components/locale-switch";

// ============================================================================
// 1. CẤU HÌNH SHOP & MÃ QR MOMO CỐ ĐỊNH CHO TỪNG GIAN HÀNG ("MỖI SHOP 1 MÃ CỐ ĐỊNH")
// ============================================================================
export interface ShopMoMoProfile {
  shopId: string;
  shopName: string;
  brand: string;
  momoReceiver: string;
  momoPhone: string;
  momoCode: string;
  badge: string;
  address: string;
}

export const SHOP_MOMO_PROFILES: Record<string, ShopMoMoProfile> = {
  "La Roche-Posay": {
    shopId: "shop_lrp",
    shopName: "La Roche-Posay Flagship Store",
    brand: "La Roche-Posay",
    momoReceiver: "L'OREAL VIETNAM - LA ROCHE-POSAY",
    momoPhone: "0901 234 567",
    momoCode: "DEMO-LRP",
    badge: "LAVIEM Mall chính hãng",
    address: "Tòa nhà L'Oreal, Quận 1, TP. Hồ Chí Minh",
  },
  "CeraVe": {
    shopId: "shop_cerave",
    shopName: "CeraVe Vietnam Official Store",
    brand: "CeraVe",
    momoReceiver: "CERAVE OFFICIAL STORE VN",
    momoPhone: "0902 345 678",
    momoCode: "DEMO-CERAVE",
    badge: "LAVIEM Mall chính hãng",
    address: "Tòa nhà CentrePoint, Quận Phú Nhuận, TP. HCM",
  },
  "Paula's Choice": {
    shopId: "shop_paula",
    shopName: "Paula's Choice Skincare Vietnam",
    brand: "Paula's Choice",
    momoReceiver: "PAULA CHOICE VN CO., LTD",
    momoPhone: "0903 456 789",
    momoCode: "DEMO-PAULA",
    badge: "LAVIEM Mall chính hãng",
    address: "Phường Thảo Điền, TP. Thủ Đức, TP. HCM",
  },
  "Skin1004": {
    shopId: "shop_skin1004",
    shopName: "Skin1004 Official Vietnam",
    brand: "Skin1004",
    momoReceiver: "SKIN1004 VIETNAM STORE",
    momoPhone: "0905 678 901",
    momoCode: "DEMO-SKIN1004",
    badge: "LAVIEM Mall chính hãng",
    address: "Phường 2, Quận Tân Bình, TP. HCM",
  },
  "The Ordinary": {
    shopId: "shop_to",
    shopName: "The Ordinary Authentic Mall",
    brand: "The Ordinary",
    momoReceiver: "DECIEM BEAUTY VIETNAM",
    momoPhone: "0906 789 012",
    momoCode: "DEMO-TO",
    badge: "LAVIEM Mall chính hãng",
    address: "Tòa nhà Bitexco, Quận 1, TP. HCM",
  },
  "Anua": {
    shopId: "shop_anua",
    shopName: "Anua Skincare Official Store",
    brand: "Anua",
    momoReceiver: "ANUA KOREA & VIETNAM",
    momoPhone: "0907 890 123",
    momoCode: "DEMO-ANUA",
    badge: "LAVIEM Mall chính hãng",
    address: "Quận Hoàn Kiếm, Hà Nội",
  },
  "Dear Klairs": {
    shopId: "shop_klairs",
    shopName: "Klairs Official Vietnam Store",
    brand: "Dear Klairs",
    momoReceiver: "KLAIRS OFFICIAL VIETNAM",
    momoPhone: "0908 901 234",
    momoCode: "DEMO-KLAIRS",
    badge: "LAVIEM Mall chính hãng",
    address: "Phường Đa Kao, Quận 1, TP. HCM",
  },
  "COSRX": {
    shopId: "shop_cosrx",
    shopName: "COSRX Official Flagship Store",
    brand: "COSRX",
    momoReceiver: "COSRX VIETNAM STORE",
    momoPhone: "0909 012 345",
    momoCode: "DEMO-COSRX",
    badge: "LAVIEM Mall chính hãng",
    address: "Quận Cầu Giấy, Hà Nội",
  },
  default: {
    shopId: "shop_skinsense",
    shopName: "LAVIEM Official Medical Mall",
    brand: "LAVIEM",
    momoReceiver: "LAVIEM CLINIC & PHARMACY",
    momoPhone: "0901 888 999",
    momoCode: "DEMO-LAVIEM",
    badge: "LAVIEM Mall chính hãng",
    address: "Tòa nhà Landmark 72, Nam Từ Liêm, Hà Nội",
  },
};

/** "16 Tháng 11 - 18 Tháng 11": today to two days out (this used to be a fixed date in the copy). */
// Vietnam time on purpose: the server renders in UTC, so getDate() there and in the browser gave
// different days for 7 hours each night (React hydration error #418).
function deliveryWindowLabel(now: Date): string {
  const label = (d: Date) => {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Ho_Chi_Minh", day: "numeric", month: "numeric" }).formatToParts(d);
    const get = (type: string) => parts.find((p) => p.type === type)?.value;
    return `${get("day")} Tháng ${get("month")}`;
  };
  return `${label(now)} - ${label(new Date(now.getTime() + 2 * 86_400_000))}`;
}

interface CheckoutItem {
  id: string;
  productId: string;
  name: string;
  brand: string;
  variant: string;
  volume: string;
  image: string;
  priceVnd: number;
  originalPriceVnd: number;
  quantity: number;
  selected: boolean;
  /** The selling shop, for products partner shops listed (they are not in the built-in catalog). */
  shopName?: string;
}

interface MarketplaceProduct {
  id: string;
  name: string;
  shopName: string;
  brand?: string;
  price: number;
  status: string;
  coverImage?: string;
}

function formatMoney(amount: number) {
  return new Intl.NumberFormat("vi-VN").format(amount) + "\u00A0₫";
}

// ============================================================================
// 2. CHECKOUT INNER COMPONENT (WRAPPED IN SUSPENSE FOR NEXT.JS)
// ============================================================================
function CheckoutInner() {
  const locale = useLocale();
  const isEn = locale === "en";
  const searchParams = useSearchParams();

  const productIdParam = searchParams.get("productId");
  const productIdsParam = searchParams.get("productIds");
  const variantParam = parseInt(searchParams.get("variant") || "0", 10);
  const qtyParam = Math.max(1, parseInt(searchParams.get("quantity") || searchParams.get("qty") || "1", 10));
  const modeParam = searchParams.get("mode");

  // Khởi tạo sản phẩm thanh toán: Ưu tiên đúng 1 sản phẩm được bấm "Mua Ngay" hoặc nhiều sản phẩm trong Routine (`productIds`)
  const [items, setItems] = useState<CheckoutItem[]>(() => {
    if (productIdsParam && !productIdParam) {
      const ids = productIdsParam.split(",").map((s) => s.trim()).filter(Boolean);
      const matched = ids
        .map((id) => INITIAL_SHOPEE_PRODUCTS.find((p) => p.id === id))
        .filter((p): p is ShopeeProduct => Boolean(p));
      if (matched.length > 0 && matched.length === ids.length) {
        return matched.map((p) => ({
          id: `item_${p.id}`,
          productId: p.id,
          name: p.name,
          brand: p.brand,
          variant: p.variants[0]?.name || `Dung tích ${p.specifications.volume}`,
          volume: p.specifications.volume,
          image: p.coverImage,
          priceVnd: p.priceVnd,
          originalPriceVnd: p.originalPriceVnd,
          quantity: 1,
          selected: true,
        }));
      }
      if (ids.length > 0) return [];
    }

    if (productIdParam) {
      const found = INITIAL_SHOPEE_PRODUCTS.find((p) => p.id === productIdParam);
      if (found) {
        const chosenVariant = found.variants[variantParam] || found.variants[0];
        return [
          {
            id: `item_${found.id}`,
            productId: found.id,
            name: found.name,
            brand: found.brand,
            variant: chosenVariant ? chosenVariant.name : `Dung tích ${found.specifications.volume}`,
            volume: found.specifications.volume,
            image: found.coverImage,
            priceVnd: chosenVariant ? chosenVariant.priceVnd : found.priceVnd,
            originalPriceVnd: chosenVariant ? chosenVariant.originalPriceVnd : found.originalPriceVnd,
            quantity: qtyParam,
            selected: true,
          },
        ];
      }
    }

    // A product a partner shop listed is resolved from the marketplace below. It used to fall
    // through to the default product, so "Mua Ngay" on an approved shop product bought another one.
    if (productIdParam) return [];

    if (modeParam === "routine") {
      const routineProds = INITIAL_SHOPEE_PRODUCTS.slice(0, 4);
      return routineProds.map((p) => ({
        id: `item_${p.id}`,
        productId: p.id,
        name: p.name,
        brand: p.brand,
        variant: p.variants[0]?.name || `Dung tích ${p.specifications.volume}`,
        volume: p.specifications.volume,
        image: p.coverImage,
        priceVnd: p.priceVnd,
        originalPriceVnd: p.originalPriceVnd,
        quantity: 1,
        selected: true,
      }));
    }

    const defaultProd = INITIAL_SHOPEE_PRODUCTS[0];
    return [
      {
        id: `item_${defaultProd.id}`,
        productId: defaultProd.id,
        name: defaultProd.name,
        brand: defaultProd.brand,
        variant: defaultProd.variants[0]?.name || `Dung tích ${defaultProd.specifications.volume}`,
        volume: defaultProd.specifications.volume,
        image: defaultProd.coverImage,
        priceVnd: defaultProd.priceVnd,
        originalPriceVnd: defaultProd.originalPriceVnd,
        quantity: 1,
        selected: true,
      },
    ];
  });

  // Tự động cập nhật sản phẩm khi query param thay đổi (VD: bấm "Mua Ngay" sản phẩm khác trên shop)
  useEffect(() => {
    if (productIdParam) {
      const found = INITIAL_SHOPEE_PRODUCTS.find((p) => p.id === productIdParam);
      if (found) {
        const chosenVariant = found.variants[variantParam] || found.variants[0];
        setItems([
          {
            id: `item_${found.id}`,
            productId: found.id,
            name: found.name,
            brand: found.brand,
            variant: chosenVariant ? chosenVariant.name : `Dung tích ${found.specifications.volume}`,
            volume: found.specifications.volume,
            image: found.coverImage,
            priceVnd: chosenVariant ? chosenVariant.priceVnd : found.priceVnd,
            originalPriceVnd: chosenVariant ? chosenVariant.originalPriceVnd : found.originalPriceVnd,
            quantity: qtyParam,
            selected: true,
          },
        ]);
        return;
      }
      // Only approved products come back for a buyer (GET /api/admin/products), so a pending,
      // rejected or hidden product cannot be bought through a saved link either.
      let cancelled = false;
      fetch("/api/admin/products", { cache: "no-store" })
        .then((res) => res.json())
        .then((data: { ok?: boolean; products?: MarketplaceProduct[] }) => {
          if (cancelled) return;
          const product = data.products?.find((p) => p.id === productIdParam && p.status === "approved");
          if (!data.ok) {
            setItems([]);
            toast.error("Không tải được sản phẩm, vui lòng thử lại.");
            return;
          }
          if (!product) {
            // Nothing else may stay in the cart in its place.
            setItems([]);
            toast.error("Sản phẩm này không còn được bán trên sàn.");
            return;
          }
          setItems([
            {
              id: `item_${product.id}`,
              productId: product.id,
              name: product.name,
              brand: product.brand || product.shopName,
              variant: "Dung tích tiêu chuẩn",
              volume: "",
              image: product.coverImage || "",
              priceVnd: product.price,
              originalPriceVnd: product.price,
              quantity: qtyParam,
              selected: true,
              shopName: product.shopName,
            },
          ]);
        })
        .catch(() => {
          if (!cancelled) toast.error("Không tải được sản phẩm, vui lòng thử lại.");
        });
      return () => {
        cancelled = true;
      };
    }

    if (productIdsParam) {
      const ids = productIdsParam.split(",").map((s) => s.trim()).filter(Boolean);
      const seedMatches = ids
        .map((id) => INITIAL_SHOPEE_PRODUCTS.find((p) => p.id === id))
        .filter((p): p is ShopeeProduct => Boolean(p));

      if (seedMatches.length === ids.length && seedMatches.length > 0) {
        return;
      }

      let cancelled = false;
      fetch("/api/admin/products", { cache: "no-store" })
        .then((res) => res.json())
        .then((data: { ok?: boolean; products?: MarketplaceProduct[] }) => {
          if (cancelled || !data?.ok || !Array.isArray(data.products)) return;
          const resolved: CheckoutItem[] = [];
          for (const id of ids) {
            const seed = INITIAL_SHOPEE_PRODUCTS.find((p) => p.id === id);
            if (seed) {
              resolved.push({
                id: `item_${seed.id}`,
                productId: seed.id,
                name: seed.name,
                brand: seed.brand,
                variant: seed.variants[0]?.name || `Dung tích ${seed.specifications.volume}`,
                volume: seed.specifications.volume,
                image: seed.coverImage,
                priceVnd: seed.priceVnd,
                originalPriceVnd: seed.originalPriceVnd,
                quantity: 1,
                selected: true,
              });
              continue;
            }
            const approvedProd = data.products.find((p) => p.id === id && p.status === "approved");
            if (approvedProd) {
              resolved.push({
                id: `item_${approvedProd.id}`,
                productId: approvedProd.id,
                name: approvedProd.name,
                brand: approvedProd.brand || approvedProd.shopName,
                variant: "Dung tích tiêu chuẩn",
                volume: "",
                image: approvedProd.coverImage || "",
                priceVnd: approvedProd.price,
                originalPriceVnd: approvedProd.price,
                quantity: 1,
                selected: true,
                shopName: approvedProd.shopName,
              });
            }
          }
          if (resolved.length > 0) {
            setItems(resolved);
          }
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }
  }, [productIdParam, productIdsParam, variantParam, qtyParam]);

  // Thông tin địa chỉ giao hàng
  // Prefilled from the signed-in buyer's own profile. It used to be one fixed person's name, phone
  // and home address for every buyer, so orders went out under someone else's identity.
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then(async (me: { authenticated?: boolean }) => {
        if (!me?.authenticated) return;
        const res = await fetch("/api/profile?role=customer", { cache: "no-store" });
        const data = (await res.json()) as {
          ok?: boolean;
          user?: { fullName?: string; phone?: string; customer?: { address?: string } };
        };
        if (cancelled || !data?.ok || !data.user) return;
        const u = data.user;
        setRecipientName((prev) => prev || u.fullName || "");
        setRecipientPhone((prev) => prev || u.phone || "");
        setRecipientAddress((prev) => prev || u.customer?.address || "");
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const [deliveryWindow] = useState(() => deliveryWindowLabel(new Date()));

  // Lời nhắn cho shop
  const [sellerNote, setSellerNote] = useState("Gói hàng kỹ kèm túi chống sốc giúp mình nha shop.");

  // PHƯƠNG THỨC THANH TOÁN (Mặc định là MoMo theo chỉ đạo của Hà)
  const [paymentMethod, setPaymentMethod] = useState<"momo" | "cod" | "vietqr" | "card">("momo");

  // Vouchers & Xu Shopee
  const [useShopVoucher, setUseShopVoucher] = useState(true);
  const [useCoins, setUseCoins] = useState(false);
  const coinDiscountVnd = 20000;
  const shopVoucherDiscountVnd = 50000;
  const shippingFeeVnd = 40000;
  const shippingDiscountVnd = 40000; // Miễn phí ship

  // Mã đơn hàng được sinh ra khi thanh toán (Khởi tạo sẵn để mã QR luôn luôn có mã chuẩn xác, không bao giờ rỗng)
  // Generated in the browser only: a random value in the initial state differs between the
  // server render and hydration. Every submit makes its own fresh code anyway.
  const [orderCode, setOrderCode] = useState("");
  useEffect(() => {
    setOrderCode((code) => code || `SS-${Math.floor(100000 + Math.random() * 900000)}`);
  }, []);
  const [modalOpenedAt, setModalOpenedAt] = useState<number>(0);

  // ==========================================================================
  // STATE CHO POPUP MÃ QR MOMO ("SAU QUÉT TỰ TẮT")
  // ==========================================================================
  const [isMomoModalOpen, setIsMomoModalOpen] = useState(false);
  const [momoScanningState, setMomoScanningState] = useState<"waiting" | "success">("waiting");
  const [momoCountdown, setMomoCountdown] = useState(300); // 5 phút

  // Modal đơn hàng thành công sau khi popup MoMo tự tắt
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

  // Helper tính toán các sản phẩm được chọn
  const selectedItems = useMemo(() => items.filter((i) => i.selected), [items]);

  // Xác định Shop và Mã MoMo cố định tương ứng với sản phẩm đang thanh toán
  const activeShop = useMemo(() => {
    const primaryBrand = selectedItems[0]?.brand;
    if (primaryBrand && SHOP_MOMO_PROFILES[primaryBrand]) {
      return SHOP_MOMO_PROFILES[primaryBrand];
    }
    return SHOP_MOMO_PROFILES.default;
  }, [selectedItems]);

  const rawTotal = selectedItems.reduce((acc, item) => acc + item.priceVnd * item.quantity, 0);
  const voucherDiscount = useShopVoucher && rawTotal >= 300000 ? shopVoucherDiscountVnd : 0;
  const coinsDeduction = useCoins ? Math.min(rawTotal, coinDiscountVnd) : 0;
  const finalTotal = Math.max(0, rawTotal + (shippingFeeVnd - shippingDiscountVnd) - voucherDiscount - coinsDeduction);

  // ==========================================================================
  // XÁC ĐỊNH ĐƯỜNG LINK QUÉT THANH TOÁN CHO ĐIỆN THOẠI (CÙNG MẠNG WI-FI HOẶC TEST)
  // ==========================================================================
  const [hostIp, setHostIp] = useState("192.168.1.3");
  const [port, setPort] = useState("3000");

  // On a deployment the phone opens this same origin. It used to be http://<host>:<port || 3000>,
  // which on https://…vercel.app became http://…vercel.app:3000 — a QR no phone could open.
  // Only a local dev server (localhost) needs the LAN address guess.
  const [deployedOrigin, setDeployedOrigin] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setPort(window.location.port || "3000");
      if (window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
        setHostIp(window.location.hostname);
        setDeployedOrigin(window.location.origin);
      }
    }
  }, []);

  const payDemoPath = useMemo(() => {
    if (!orderCode) return "";
    return `/pay-demo?orderCode=${encodeURIComponent(orderCode)}&amount=${finalTotal}&shop=${encodeURIComponent(activeShop.shopName)}`;
  }, [orderCode, finalTotal, activeShop.shopName]);

  const mobilePayUrl = useMemo(() => {
    if (!payDemoPath) return "";
    return `${deployedOrigin || `http://${hostIp}:${port}`}${payDemoPath}`;
  }, [deployedOrigin, hostIp, port, payDemoPath]);

  // Tạo mã QR bằng thư viện qrcode nội bộ, đảm bảo 100% offline, sắc nét, không bị trễ hay lỗi mạng ngoài
  const [qrBase64, setQrBase64] = useState<string>("");
  const [qrFailed, setQrFailed] = useState(false);

  useEffect(() => {
    // A new order must never show the previous order's QR while its own is drawn.
    setQrBase64("");
    setQrFailed(false);
    if (!mobilePayUrl) return;
    import("qrcode")
      .then((QRCode) => {
        QRCode.toDataURL(mobilePayUrl, {
          errorCorrectionLevel: "H",
          margin: 1,
          width: 280,
          color: {
            dark: "#191B19",
            light: "#FFFFFF",
          },
        })
          .then(setQrBase64)
          .catch(() => setQrFailed(true));
      })
      .catch(() => setQrFailed(true));
  }, [mobilePayUrl]);

  // Quantity helpers
  function updateQuantity(id: string, delta: number) {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CheckoutItem[],
    );
  }

  // Switch product helper (cho phép đổi nhanh sang món khác)
  function handleSelectAnotherProduct(prodId: string) {
    const p = INITIAL_SHOPEE_PRODUCTS.find((item) => item.id === prodId);
    if (!p) return;

    setItems([
      {
        id: `item_${p.id}`,
        productId: p.id,
        name: p.name,
        brand: p.brand,
        variant: p.variants[0]?.name || `Dung tích ${p.specifications.volume}`,
        volume: p.specifications.volume,
        image: p.coverImage,
        priceVnd: p.priceVnd,
        originalPriceVnd: p.originalPriceVnd,
        quantity: 1,
        selected: true,
      },
    ]);
    toast.info(`Đã chọn sản phẩm của Shop: ${p.brand}`);
  }

  // ==========================================================================
  // XỬ LÝ ĐẶT HÀNG / GỌI BACKEND TẠO ĐƠN HÀNG MỚI (STATUS: PENDING)
  // ==========================================================================
  async function handlePlaceOrder() {
    if (selectedItems.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 sản phẩm để thanh toán!");
      return;
    }

    if (!recipientName.trim() || !recipientPhone.trim() || !recipientAddress.trim()) {
      toast.error("Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ nhận hàng.");
      setIsAddressModalOpen(true);
      return;
    }

    // A fresh code per order: reusing the previous one would collide with the order just placed.
    const activeOrderCode = `SS-${Math.floor(100000 + Math.random() * 900000)}`;
    setOrderCode(activeOrderCode);
    const nowTimestamp = Date.now();
    setModalOpenedAt(nowTimestamp);

    // Lưu đơn hàng vào backend API /api/orders (Trạng thái pending). The QR or the success screen
    // only opens once the order is saved: it used to open even when saving failed (signed out,
    // network), so the buyer "paid" for an order that did not exist.
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderCode: activeOrderCode,
          customerName: recipientName,
          customerPhone: recipientPhone,
          shippingAddress: recipientAddress,
          totalAmount: finalTotal,
          paymentMethod,
          // A partner shop's product is billed to that shop, so the order reaches its Seller Center.
          shopName: selectedItems[0]?.shopName || activeShop.shopName,
          brand: selectedItems[0]?.shopName ? selectedItems[0].brand : activeShop.brand,
          items: selectedItems.map((i) => ({
            id: i.id,
            name: i.name,
            price: i.priceVnd,
            quantity: i.quantity,
            variant: i.variant,
          })),
        }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(
          res.status === 401
            ? "Vui lòng đăng nhập để đặt hàng."
            : json?.error || "Không thể tạo đơn hàng, vui lòng thử lại.",
        );
        return;
      }
    } catch {
      toast.error("Lỗi kết nối khi tạo đơn hàng, vui lòng thử lại.");
      return;
    }

    if (paymentMethod === "momo" || paymentMethod === "vietqr") {
      // Bật Popup hiển thị Mã QR MoMo cố định của shop
      setMomoScanningState("waiting");
      setMomoCountdown(300);
      setIsMomoModalOpen(true);
      toast.info(`Đang mở mã QR thanh toán mô phỏng của shop ${activeShop.shopName}...`);
    } else {
      // Với COD hoặc Thẻ: Thành công ngay lập tức
      setIsSuccessModalOpen(true);
      toast.success("Đặt hàng thành công! Đơn hàng đang được chuẩn bị.");
    }
  }

  // ==========================================================================
  // REAL BACKEND POLLING: Kiểm tra trạng thái thanh toán từ điện thoại
  // Khi điện thoại bấm "Xác nhận thanh toán" -> Backend đổi trạng thái đơn hàng ->
  // Màn hình máy tính nhận được tín hiệu -> TỰ ĐỘNG TẮT POPUP MÃ QR!
  // ==========================================================================
  useEffect(() => {
    if (!isMomoModalOpen || !orderCode) return;

    let hasHandledSuccess = false;

    // 1. Đếm ngược thời gian hết hạn mã (1s/lần)
    const countdownInterval = setInterval(() => {
      setMomoCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    // 2. Polling Backend: Hỏi /api/orders/[id]/status mỗi 1.0 giây (Kèm since để chống lệch mã)
    const pollingInterval = setInterval(async () => {
      if (hasHandledSuccess) return;
      try {
        const sinceParam = modalOpenedAt > 0 ? modalOpenedAt : Date.now() - 30000;
        const res = await fetch(
          `/api/orders/${encodeURIComponent(orderCode)}/status?t=${Date.now()}&since=${sinceParam}`,
          {
            cache: "no-store",
            headers: {
              "Cache-Control": "no-cache, no-store, must-revalidate",
              Pragma: "no-cache",
            },
          },
        );

        let data: { ok?: boolean; paid?: boolean } | null = null;
        if (res.ok) {
          data = await res.json();
        } else {
          // Fallback tới endpoint phụ /api/orders/status
          const fbRes = await fetch(
            `/api/orders/status?code=${encodeURIComponent(orderCode)}&t=${Date.now()}&since=${sinceParam}`,
          );
          if (fbRes.ok) {
            data = await fbRes.json();
          }
        }

        if (data && data.ok && data.paid) {
          hasHandledSuccess = true;
          clearInterval(pollingInterval);
          setMomoScanningState("success");
          toast.success("Điện thoại đã xác nhận thanh toán mô phỏng.");

          // "SAU QUÉT TỰ TẮT": Đợi 1.2 giây để thấy thông báo thành công rồi tự động đóng popup!
          setTimeout(() => {
            setIsMomoModalOpen(false);
            setIsSuccessModalOpen(true);
          }, 1200);
        }
      } catch {
        // Bỏ qua lỗi kết nối polling nếu mạng chập chờn
      }
    }, 1000);

    return () => {
      clearInterval(countdownInterval);
      clearInterval(pollingInterval);
    };
  }, [isMomoModalOpen, orderCode, modalOpenedAt]);


  // Format đếm ngược mm:ss
  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      {/* Header - LAVIEM Mall Checkout Style */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/products" className="flex items-center gap-2.5 group">
              <LogoMark className="size-8 transition group-hover:scale-105" />
              <div className="flex flex-col">
                <span className="font-serif text-lg font-bold tracking-tight text-foreground leading-tight">
                  LAVIEM <span className="text-emerald-600 dark:text-emerald-400 font-sans text-xs font-bold tracking-wider">MALL</span>
                </span>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {isEn ? "Secure Order Checkout" : "Thanh Toán Đơn Hàng An Toàn"}
                </span>
              </div>
            </Link>

            <span className="h-5 w-px bg-border hidden sm:inline-block" />

            <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <span className="rounded-full bg-emerald-500/10 px-3 py-1">
                {isEn ? "Official Clinical Skincare Checkout" : "Thanh Toán Mô Phỏng & Dược Mỹ Phẩm Chính Hãng"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/products"
              className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
            >
              <ArrowLeft className="size-3.5" />
              <span>{isEn ? "Back to Store" : "Quay lại Mua Sắm"}</span>
            </Link>
            <LocaleSwitch />
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 space-y-5">
        {/* KHỐI 1: ĐỊA CHỈ NHẬN HÀNG */}
        <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs">
          {/* Sọc phong thư */}
          <div className="h-1.5 w-full bg-[repeating-linear-gradient(45deg,#E11D48,#E11D48_24px,#fff_24px,#fff_32px,#2563EB_32px,#2563EB_56px,#fff_56px,#fff_64px)]" />

          <div className="p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-sm uppercase tracking-wider">
                <MapPin className="size-4.5" />
                <span>{isEn ? "Delivery Address" : "Địa Chỉ Nhận Hàng"}</span>
              </div>

              <button
                type="button"
                onClick={() => setIsAddressModalOpen(true)}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline transition cursor-pointer"
              >
                {isEn ? "Change" : "Thay đổi"}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs">
              <div className="font-bold text-foreground">
                {recipientName || (isEn ? "No recipient name set" : "Chưa có người nhận")}{" "}
                {recipientPhone && <span className="font-mono font-medium text-muted-foreground">({recipientPhone})</span>}
              </div>
              <div className="text-muted-foreground flex-1 line-clamp-2">
                {recipientAddress || (isEn ? "No delivery address. Click 'Change' to enter." : "Chưa có địa chỉ, bấm “Thay đổi” để nhập.")}
              </div>
              <span className="self-start sm:self-auto rounded-md border border-emerald-600/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                {isEn ? "Default" : "Mặc định"}
              </span>
            </div>
          </div>
        </div>

        {/* KHỐI 2: DANH SÁCH SẢN PHẨM THANH TOÁN (THEO TỪNG GIAN HÀNG) */}
        <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs">
          {/* Header Shop LAVIEM Mall & Mã Cố Định */}
          <div className="border-b border-border bg-muted/40 px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="rounded-md bg-emerald-600 dark:bg-emerald-500 px-2.5 py-0.5 text-[11px] font-bold text-white tracking-wide">
                LAVIEM Mall
              </span>
              <Store className="size-4 text-muted-foreground" />
              <span className="font-serif font-bold text-sm text-foreground">
                {activeShop.shopName}
              </span>
              <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="size-3 text-emerald-600" />
                <span>100% Chính Hãng</span>
              </span>
            </div>

            {/* Thông tin mã MoMo cố định của shop */}
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-lg bg-card border border-border px-2.5 py-1 text-[11px] font-bold text-foreground flex items-center gap-1.5">
                <Smartphone className="size-3.5" />
                <span>Mã thanh toán demo: <strong className="font-mono text-emerald-600 dark:text-emerald-400">{activeShop.momoCode}</strong></span>
              </span>
            </div>
          </div>

          {/* Ô chọn đổi nhanh sản phẩm khác nếu muốn */}
          <div className="bg-amber-500/10 border-b border-amber-500/20 px-5 py-2.5 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-amber-900 dark:text-amber-200 font-medium">
              <Sparkles className="size-4 text-amber-600 shrink-0" />
              <span>Đang thanh toán cho gian hàng <strong>{activeShop.brand}</strong>. Muốn đổi món khác?</span>
            </div>
            <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
              <label htmlFor="prodSelect" className="shrink-0 text-amber-800 dark:text-amber-300 font-semibold text-[11px]">Đổi sản phẩm:</label>
              <select
                id="prodSelect"
                value={selectedItems[0]?.productId || ""}
                onChange={(e) => handleSelectAnotherProduct(e.target.value)}
                className="min-h-9 min-w-0 flex-1 truncate rounded-lg border border-border bg-card px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium cursor-pointer sm:max-w-xs"
              >
                {INITIAL_SHOPEE_PRODUCTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.brand}] - {p.name.slice(0, 45)}... ({formatMoney(p.priceVnd)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bảng sản phẩm */}
          <div className="divide-y divide-border/60">
            {items.map((item) => (
              <div key={item.id} className="p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 flex-1">
                  <input
                    type="checkbox"
                    checked={item.selected}
                    onChange={(e) => {
                      setItems((prev) =>
                        prev.map((i) => (i.id === item.id ? { ...i, selected: e.target.checked } : i)),
                      );
                    }}
                    className="size-4 rounded border-border text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />

                  <SafeProductImage
                    src={item.image}
                    alt={item.name}
                    brand={item.brand}
                    seed={item.productId}
                    className="size-20 rounded-2xl border border-border object-cover shrink-0"
                  />

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                        {item.brand}
                      </span>
                      <span className="text-[11px] font-mono text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded border border-border">
                        {item.volume}
                      </span>
                    </div>

                    <h4 className="text-xs sm:text-sm font-semibold text-foreground line-clamp-2 leading-snug">
                      {item.name}
                    </h4>

                    <div className="text-[11px] text-muted-foreground">
                      Phân loại: <span className="font-medium text-foreground">{item.variant}</span>
                    </div>
                  </div>
                </div>

                {/* Cột giá & số lượng */}
                <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-0 border-border/40">
                  <div className="text-right">
                    <div className="font-serif font-bold text-sm text-emerald-600 dark:text-emerald-400">
                      {formatMoney(item.priceVnd)}
                    </div>
                    {item.originalPriceVnd > item.priceVnd && (
                      <div className="text-[11px] text-muted-foreground line-through">
                        {formatMoney(item.originalPriceVnd)}
                      </div>
                    )}
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center rounded-xl border border-border bg-muted/40 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, -1)}
                      className="size-7 flex items-center justify-center text-muted-foreground hover:bg-card hover:text-foreground transition cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-8 text-center text-xs font-bold text-foreground">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, 1)}
                      className="size-7 flex items-center justify-center text-muted-foreground hover:bg-card hover:text-foreground transition cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <div className="min-w-[100px] text-right font-serif font-bold text-sm text-foreground">
                    {formatMoney(item.priceVnd * item.quantity)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Lời nhắn cho shop */}
          <div className="border-t border-border bg-muted/20 px-5 py-3 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <span>Lời nhắn cho shop:</span>
              <input
                type="text"
                value={sellerNote}
                onChange={(e) => setSellerNote(e.target.value)}
                placeholder="Lưu ý cho Người bán..."
                className="flex-1 sm:w-80 rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="flex items-center gap-2 text-muted-foreground text-[11px]">
              <Truck className="size-4 text-emerald-600 dark:text-emerald-400" />
              <span>Được đồng kiểm khi nhận hàng</span>
            </div>
          </div>
        </div>

        {/* KHỐI 3: PHƯƠNG THỨC VẬN CHUYỂN (FREESHIP XTRA) */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm text-foreground">
              <Truck className="size-4.5 text-emerald-600 dark:text-emerald-400" />
              <span>Phương Thức Vận Chuyển</span>
            </div>
            <span className="rounded-md bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
              Miễn phí ship
            </span>
          </div>

          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-xs text-foreground">
                <span>Giao nhanh (tiết kiệm)</span>
                <span className="rounded bg-emerald-600 px-1.5 py-0.2 text-[9px] font-bold text-white uppercase">
                  Miễn phí
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Nhận hàng vào <strong>{deliveryWindow}</strong> (Giao hỏa tốc dược mỹ phẩm đóng gói cẩn thận)
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs text-muted-foreground line-through mr-2">{formatMoney(shippingFeeVnd)}</span>
              <span className="font-serif font-bold text-sm text-emerald-600 dark:text-emerald-400">0&nbsp;₫</span>
            </div>
          </div>
        </div>

        {/* KHỐI 4: VOUCHER GIẢM GIÁ & XU SHOPEE */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm text-foreground">
              <Tag className="size-4.5 text-emerald-600 dark:text-emerald-400" />
              <span>Voucher của shop</span>
            </div>

            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Tiết kiệm đến 90.000&nbsp;₫
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Voucher Shop */}
            <div
              onClick={() => setUseShopVoucher(!useShopVoucher)}
              className={`rounded-2xl border p-3.5 flex items-center justify-between transition cursor-pointer ${
                useShopVoucher
                  ? "border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                  : "border-border bg-muted/40 opacity-80 hover:opacity-100"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                  %
                </div>
                <div>
                  <div className="font-bold text-foreground">Voucher Shop Giảm 50.000₫</div>
                  <div className="text-[11px] text-muted-foreground">Áp dụng cho đơn từ 300k</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={useShopVoucher}
                onChange={() => {}}
                className="size-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            </div>

            {/* Dùng Xu */}
            <div
              onClick={() => setUseCoins(!useCoins)}
              className={`rounded-2xl border p-3.5 flex items-center justify-between transition cursor-pointer ${
                useCoins
                  ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/30"
                  : "border-border bg-muted/40 opacity-80 hover:opacity-100"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold text-xs">
                  <Coins className="size-4" />
                </div>
                <div>
                  <div className="font-bold text-foreground">Dùng 20.000 điểm thưởng</div>
                  <div className="text-[11px] text-muted-foreground">Giảm trực tiếp 20.000₫</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={useCoins}
                onChange={() => {}}
                className="size-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* KHỐI 5: PHƯƠNG THỨC THANH TOÁN (ƯU TIÊN QUÉT MÃ MOMO CỐ ĐỊNH CỦA SHOP) */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-sm text-foreground">
              <Wallet className="size-4.5 text-foreground" />
              <span>Phương Thức Thanh Toán</span>
            </div>

            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-0.5 flex items-center gap-1">
              <Zap className="size-3" />
              <span>Thanh toán mô phỏng (demo) - tự tắt sau khi quét</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* 1. VÍ MOMO (MÃ QR SHOP CỐ ĐỊNH) - THEO YÊU CẦU CỦA HÀ */}
            <button
              type="button"
              onClick={() => setPaymentMethod("momo")}
              className={`rounded-2xl border p-3.5 text-left transition cursor-pointer flex flex-col justify-between space-y-2 relative overflow-hidden ${
                paymentMethod === "momo"
                  ? "border-emerald-600 dark:border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/25"
                  : "border-border bg-muted/40 hover:bg-card"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  <Smartphone className="size-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Thanh toán mô phỏng (demo)</span>
                </span>
                <span className={`size-4 rounded-full border flex items-center justify-center ${
                  paymentMethod === "momo" ? "border-emerald-600 bg-emerald-600" : "border-border"
                }`}>
                  {paymentMethod === "momo" && <span className="size-1.5 rounded-full bg-white" />}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Hiện mã QR mô phỏng của shop (không trừ tiền thật), quét xong tự tắt và tạo đơn hàng.
              </p>
              <div className="flex items-center gap-1 text-[10px] font-bold text-foreground pt-1">
                <span className="rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5">Khuyên dùng</span>
                <span className="font-mono">{activeShop.momoCode}</span>
              </div>
            </button>

            {/* 2. Thanh toán COD */}
            <button
              type="button"
              onClick={() => setPaymentMethod("cod")}
              className={`rounded-2xl border p-3.5 text-left transition cursor-pointer flex flex-col justify-between space-y-2 ${
                paymentMethod === "cod"
                  ? "border-emerald-600 dark:border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/25"
                  : "border-border bg-muted/40 hover:bg-card"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground">Thanh Toán Khi Nhận Hàng</span>
                <span className={`size-4 rounded-full border flex items-center justify-center ${
                  paymentMethod === "cod" ? "border-emerald-600 bg-emerald-600" : "border-border"
                }`}>
                  {paymentMethod === "cod" && <span className="size-1.5 rounded-full bg-white" />}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">Thanh toán tiền mặt cho shipper (COD) khi nhận bưu phẩm.</p>
            </button>

            {/* 3. VietQR Ngân Hàng */}
            <button
              type="button"
              onClick={() => setPaymentMethod("vietqr")}
              className={`rounded-2xl border p-3.5 text-left transition cursor-pointer flex flex-col justify-between space-y-2 ${
                paymentMethod === "vietqr"
                  ? "border-blue-600 bg-blue-500/10 ring-2 ring-blue-500/25"
                  : "border-border bg-muted/40 hover:bg-card"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground flex items-center gap-1">
                  <QrCode className="size-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Quét Mã VietQR</span>
                </span>
                <span className={`size-4 rounded-full border flex items-center justify-center ${
                  paymentMethod === "vietqr" ? "border-blue-600 bg-blue-600" : "border-border"
                }`}>
                  {paymentMethod === "vietqr" && <span className="size-1.5 rounded-full bg-white" />}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">Chuyển khoản 24/7 qua mã VietQR liên ngân hàng.</p>
            </button>

            {/* 4. Thẻ Quốc Tế Visa / Mastercard */}
            <button
              type="button"
              onClick={() => setPaymentMethod("card")}
              className={`rounded-2xl border p-3.5 text-left transition cursor-pointer flex flex-col justify-between space-y-2 ${
                paymentMethod === "card"
                  ? "border-purple-600 bg-purple-500/10 ring-2 ring-purple-500/25"
                  : "border-border bg-muted/40 hover:bg-card"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground">Thẻ Visa / Master</span>
                <span className={`size-4 rounded-full border flex items-center justify-center ${
                  paymentMethod === "card" ? "border-purple-600 bg-purple-600" : "border-border"
                }`}>
                  {paymentMethod === "card" && <span className="size-1.5 rounded-full bg-white" />}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">Hỗ trợ thẻ tín dụng và ghi nợ quốc tế mọi ngân hàng.</p>
            </button>
          </div>

          {/* Banner hướng dẫn thanh toán MoMo cố định theo lời Hà */}
          {paymentMethod === "momo" && (
            <div className="rounded-2xl border border-border bg-muted/30 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-2xl bg-foreground text-background flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                  <QrCode className="size-5" aria-hidden />
                </div>
                <div>
                  <h5 className="font-bold text-foreground flex items-center gap-1.5">
                    <span>Mã QR thanh toán mô phỏng - {activeShop.shopName}</span>
                  </h5>
                  <p className="text-[11px] text-muted-foreground">
                    Số tài khoản: <strong className="text-foreground">{activeShop.momoPhone}</strong> ({activeShop.momoReceiver}) • Mã nhận diện: <strong className="text-foreground">{activeShop.momoCode}</strong>
                  </p>
                </div>
              </div>

              <div className="text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-1 font-medium">
                ⚡ Khi bấm &quot;Thanh Toán&quot;, quét bằng điện thoại và bấm xác nhận để màn hình tự động tắt mã.
              </div>
            </div>
          )}
        </div>

        {/* KHỐI 6: TỔNG KẾT CHI PHÍ & NÚT ĐẶT HÀNG / THANH TOÁN MOMO */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row justify-end items-end gap-2 text-xs">
            <div className="w-full sm:w-96 space-y-2">
              <div className="flex justify-between text-muted-foreground">
                <span>Tổng tiền hàng ({selectedItems.length} sản phẩm):</span>
                <span className="font-medium text-foreground">{formatMoney(rawTotal)}</span>
              </div>

              <div className="flex justify-between text-muted-foreground">
                <span>Phí vận chuyển:</span>
                <span>{formatMoney(shippingFeeVnd)}</span>
              </div>

              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Giảm giá phí vận chuyển (Freeship):</span>
                <span>-{formatMoney(shippingDiscountVnd)}</span>
              </div>

              {useShopVoucher && voucherDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Voucher giảm giá của Shop:</span>
                  <span>-{formatMoney(shopVoucherDiscountVnd)}</span>
                </div>
              )}

              {useCoins && (
                <div className="flex justify-between text-amber-700 dark:text-amber-400">
                  <span>Dùng điểm thưởng:</span>
                  <span>-{formatMoney(coinsDeduction)}</span>
                </div>
              )}

              <div className="pt-2 border-t border-border flex justify-between items-baseline">
                <span className="text-sm font-bold text-foreground">Tổng thanh toán:</span>
                <span className="text-2xl sm:text-3xl font-bold font-serif text-emerald-600 dark:text-emerald-400">
                  {formatMoney(finalTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Nút Đặt Hàng To Bản */}
          <div className="pt-2 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-muted-foreground hidden sm:block">
              Phương thức: <strong>{
                paymentMethod === "momo" ? `Thanh toán mô phỏng (QR shop ${activeShop.brand})` :
                paymentMethod === "cod" ? "Thanh toán khi nhận hàng (COD)" :
                paymentMethod === "vietqr" ? "Quét mã VietQR" : "Thẻ Visa / Master"
              }</strong>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              className={`w-full sm:w-auto h-12 px-10 flex items-center justify-center gap-2 rounded-2xl text-sm font-bold text-white shadow-md active:scale-[0.98] transition cursor-pointer ${
                paymentMethod === "momo"
                  ? "bg-foreground text-background hover:bg-foreground/90 shadow-stone-900/20"
                  : "bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
              }`}
            >
              {paymentMethod === "momo" ? (
                <>
                  <Smartphone className="size-5" />
                  <span>Thanh toán mô phỏng ({formatMoney(finalTotal)})</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="size-5" />
                  <span>Đặt Hàng ({formatMoney(finalTotal)})</span>
                </>
              )}
            </button>
          </div>
        </div>
      </main>

      {/* ==================================================================== */}
      {/* MODAL MÃ QR MOMO ("QUÉT ĐIỆN THOẠI THẬT, BACKEND XÁC NHẬN TỰ TẮT") */}
      {/* ==================================================================== */}
      {isMomoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card text-foreground overflow-hidden shadow-2xl space-y-0 text-center">
            {/* Header MoMo chuẩn nhận diện thương hiệu */}
            <div className="bg-muted/80 border-b border-border p-5 text-foreground flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-left">
                <div className="size-9 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold text-base shadow-sm">
                  <QrCode className="size-5" aria-hidden />
                </div>
                <div>
                  <h4 className="font-bold text-sm tracking-wide leading-tight">Quét mã QR thanh toán (demo)</h4>
                  <p className="text-[11px] text-muted-foreground">Quét Camera Điện Thoại • {activeShop.shopName}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMomoModalOpen(false)}
                className="size-8 rounded-full bg-muted hover:bg-muted/80 text-foreground flex items-center justify-center transition cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Nội dung Popup QR */}
            <div className="p-6 space-y-3.5">
              {/* Thẻ thông tin Shop & Số tiền */}
              <div className="rounded-2xl bg-muted/40 border border-border p-3.5 text-xs text-left space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Gian hàng nhận tiền:</span>
                  <span className="font-bold text-foreground">{activeShop.shopName}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Người nhận (demo):</span>
                  <span className="font-semibold text-foreground">{activeShop.momoReceiver}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Số điện thoại (demo):</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{activeShop.momoPhone}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Mã đơn hàng:</span>
                  <span className="font-mono font-bold text-foreground">{orderCode}</span>
                </div>
                <div className="pt-1 border-t border-border flex justify-between items-center text-sm">
                  <span className="font-bold text-foreground">Số tiền cần thanh toán:</span>
                  <span className="font-serif font-bold text-lg text-emerald-600 dark:text-emerald-400">
                    {formatMoney(finalTotal)}
                  </span>
                </div>
              </div>

              {/* Khung hiển thị Mã QR MoMo + Tia Laser quét */}
              <div className="relative mx-auto w-64 h-64 rounded-3xl border-2 border-border bg-white p-3 shadow-inner flex flex-col items-center justify-center overflow-hidden">
                {/* Tia Laser Quét Động */}
                {momoScanningState === "waiting" && (
                  <div className="absolute inset-x-3 h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent shadow-[0_0_12px_#10B981] animate-bounce pointer-events-none z-10 opacity-80" />
                )}

                {/* Mã QR dẫn trực tiếp tới trang xác nhận điện thoại pay-demo (Base64 nội bộ cực nét, quét nhạy 100%) */}
                {qrBase64 ? (
                  // Drawn in the browser by the qrcode package: no QR image service is called.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qrBase64} alt="Mã QR thanh toán mô phỏng" className="w-full h-full object-contain rounded-xl select-none" />
                ) : qrFailed ? (
                  <div role="alert" className="flex flex-col items-center gap-2 px-3 text-center text-xs text-destructive">
                    <span>Không tạo được mã QR. Mở liên kết bên dưới trên điện thoại hoặc tải lại trang.</span>
                  </div>
                ) : (
                  <div role="status" className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="size-6 animate-spin text-emerald-600" aria-hidden />
                    <span>Đang tạo mã QR…</span>
                  </div>
                )}

                {/* Lớp phủ thông báo khi quét xong ("SAU QUÉT TỰ TẮT") */}
                {momoScanningState === "success" && (
                  <div className="absolute inset-0 bg-background/95 backdrop-blur-xs flex flex-col items-center justify-center p-4 animate-in zoom-in-95 duration-200 z-20">
                    <div className="size-16 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-2 animate-bounce">
                      <CheckCircle2 className="size-10" />
                    </div>
                    <h5 className="font-bold text-sm text-emerald-700 dark:text-emerald-400">Đã Nhận Thanh Toán!</h5>
                    <p className="text-[11px] text-muted-foreground mt-1">Cửa sổ sẽ tự đóng trong giây lát...</p>
                  </div>
                )}
              </div>

              {/* Nút bấm test mở nhanh trang điện thoại trên tab mới (không cần điện thoại vẫn test được) */}
              <div className="rounded-2xl bg-muted/40 border border-border p-2.5 flex items-center justify-between gap-2 text-left">
                <div className="text-[11px] text-foreground font-medium leading-tight">
                  <span className="font-bold">📱 Test trực tiếp:</span> Dùng camera điện thoại quét QR hoặc:
                </div>
                <button
                  type="button"
                  onClick={() => window.open(payDemoPath, "_blank")}
                  className="rounded-xl bg-foreground hover:bg-foreground/90 active:scale-95 text-background text-[11px] font-bold px-3 py-1.5 transition shrink-0 flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <ExternalLink className="size-3" />
                  <span>Mở Tab Điện Thoại</span>
                </button>
              </div>

              {/* Trạng thái quét & Thời gian đếm ngược */}
              <div className="space-y-1">
                {momoScanningState === "waiting" ? (
                  <div className="flex items-center justify-center gap-2 text-xs font-semibold text-foreground">
                    <span className="size-2 rounded-full bg-emerald-500 animate-ping" />
                    <span>Đang chờ điện thoại quét mã & bấm xác nhận...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-4" />
                    <span>Backend xác nhận thành công! Đang chuyển hướng...</span>
                  </div>
                )}

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                  <Clock className="size-3.5" />
                  <span>Mã có hiệu lực trong: <strong className="font-mono text-foreground">{formatCountdown(momoCountdown)}</strong></span>
                </div>
              </div>

              {/* Nút đóng / đổi phương thức */}
              <div className="pt-2 border-t border-border flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => setIsMomoModalOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted transition cursor-pointer"
                >
                  Đóng / Đổi phương thức khác
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: ĐẶT HÀNG / THANH TOÁN THÀNH CÔNG */}
      {/* ==================================================================== */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-6 text-center text-foreground">
            <div className="size-16 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="size-10" />
            </div>

            <div className="space-y-1">
              <span className="rounded-md bg-emerald-600 text-white px-2.5 py-0.5 text-xs font-bold">
                LAVIEM Mall chính hãng
              </span>
              <h3 className="font-serif text-2xl font-bold text-foreground mt-2">
                Đặt Hàng Thành Công!
              </h3>
              <p className="text-xs text-muted-foreground">
                Cảm ơn bạn đã tin dùng sản phẩm chăm sóc da chính hãng từ gian hàng <strong>{activeShop.shopName}</strong>.
              </p>
            </div>

            <div className="rounded-2xl bg-card border border-border p-4 text-xs space-y-2 text-left">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{isEn ? "Order code:" : "Mã vận đơn:"}</span>
                <strong className="font-mono text-emerald-700 dark:text-emerald-400 text-sm">{orderCode}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{isEn ? "Total payment:" : "Tổng thanh toán:"}</span>
                <strong className="font-bold text-foreground">{formatMoney(finalTotal)}</strong>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">{isEn ? "Payment method:" : "Hình thức thanh toán:"}</span>
                <span className="font-semibold text-foreground">
                  {paymentMethod === "momo" ? (
                    <span className="font-bold">{isEn ? "Demo Payment (QR scanned)" : "Thanh toán mô phỏng (đã quét mã QR của shop)"}</span>
                  ) : paymentMethod === "cod" ? (
                    isEn ? "Cash on Delivery (COD)" : "Thanh toán khi nhận hàng (COD)"
                  ) : (
                    isEn ? "Bank Transfer (VietQR)" : "Chuyển khoản VietQR"
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{isEn ? "Shipping provider:" : "Đơn vị vận chuyển:"}</span>
                <span className="text-foreground">{isEn ? "Express Delivery (Free shipping)" : "Giao nhanh (miễn phí vận chuyển)"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{isEn ? "Estimated delivery:" : "Dự kiến nhận hàng:"}</span>
                <span className="font-medium text-emerald-700 dark:text-emerald-400">{deliveryWindow}</span>
              </div>
              <div className="pt-2 border-t border-border flex justify-between">
                <span className="text-muted-foreground">{isEn ? "Delivery address:" : "Địa chỉ giao:"}</span>
                <span className="text-foreground text-right max-w-[240px] truncate">{recipientAddress}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/products"
                className="flex-1 rounded-2xl bg-foreground py-3 text-xs font-bold text-background shadow-xs hover:bg-emerald-700 hover:text-white text-center flex items-center justify-center gap-1.5 transition"
              >
                <span>{isEn ? "Continue Shopping" : "Tiếp Tục Mua Sắm"}</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SỬA ĐỊA CHỈ NHẬN HÀNG */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h4 className="font-bold text-sm text-foreground">{isEn ? "Update Delivery Address" : "Cập Nhật Địa Chỉ Nhận Hàng"}</h4>
              <button
                type="button"
                onClick={() => setIsAddressModalOpen(false)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-foreground font-semibold mb-1">{isEn ? "Recipient Full Name" : "Họ và tên người nhận"}</label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-foreground font-semibold mb-1">{isEn ? "Phone Number" : "Số điện thoại"}</label>
                <input
                  type="text"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-foreground font-semibold mb-1">{isEn ? "Detailed Delivery Address" : "Địa chỉ giao hàng chi tiết"}</label>
                <textarea
                  rows={2}
                  value={recipientAddress}
                  onChange={(e) => setRecipientAddress(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setIsAddressModalOpen(false)}
                className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {isEn ? "Cancel" : "Hủy"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAddressModalOpen(false);
                  toast.success(isEn ? "Delivery address updated!" : "Đã cập nhật địa chỉ giao hàng!");
                }}
                className="rounded-xl bg-foreground px-5 py-2 text-xs font-bold text-background hover:bg-emerald-700 hover:text-white shadow-xs cursor-pointer transition"
              >
                {isEn ? "Save Address" : "Lưu Địa Chỉ"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Default export wrapped in Suspense for Next.js App Router
export default function ShopCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm flex items-center gap-3">
            <span className="size-5 rounded-full border-2 border-emerald-600 border-t-transparent animate-spin" />
            <span className="text-sm font-semibold text-foreground">Đang tải trang thanh toán...</span>
          </div>
        </div>
      }
    >
      <CheckoutInner />
    </Suspense>
  );
}
