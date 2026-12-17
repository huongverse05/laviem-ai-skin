export type { BoundingBox, Point2D } from "./geometry";
export { boundingBox, fromFaceRelative, pointInPolygon, toFaceRelative } from "./geometry";
export type { Landmark, Zone } from "./zones";
export { assignSpotToZone, zonePolygon, ZONE_INDICES, ZONES } from "./zones";
export type { Rgb, ZoneReading } from "./redness";
export { computeZoneReading } from "./redness";
export { isDuplicateRoutineLabel, routineCompletionPercent } from "./routine";
export type { FaceCapture, SkinPixels, ZoneReadings } from "./capture";
export { ANALYSIS_MAX_SIDE, partitionSkinPixels, readZones } from "./capture";
export type { CaptureIssue, Framing } from "./capture-quality";
export { captureIssues, faceFraming, meanLuma, QUALITY, sharpness } from "./capture-quality";
export type { DayPoint, TrendDirection } from "./trend";
export { dailySeries, localDay, rednessShare, trendDirection, windowDays } from "./trend";
export { comparisonPair, latestPhotoOfDay, photoDays } from "./compare";
export { streak } from "./streak";
export type { ReminderTime } from "./reminder";
export { nextReminderTriggers } from "./reminder";
export { groupByMonth, reddestReading } from "./history";
export type { FeedbackKind } from "./feedback";
export { FEEDBACK_KINDS, FEEDBACK_MESSAGE_MAX, feedbackMessageError } from "./feedback";
export type { HistoryFilter } from "./notes";
export { filterHistory, historyTags, NOTE_MAX, noteError, TAG_MAX, tagError } from "./notes";
export type { DemoData, DemoPersona } from "./demo";
export { DEMO_PERSONA, generateDemo } from "./demo";
export type { ExportPhotoMeta, ExportReading, ExportRoutine, ExportSpot } from "./export";
export {
  escapeCsv,
  estimateExportSizeBytes,
  exportNotesAndTagsCsv,
  exportRoutineCsv,
  exportSpotsCsv,
  exportZoneReadingsCsv,
  formatCsv,
} from "./export";
export type { Product, SkinConditionClass, ZoneTelemetry } from "./products";
export {
  classifyZoneCondition,
  explainProductRecommendation,
  getProductById,
  getProducts,
  PRODUCTS,
  recommendProductsForZone,
} from "./products";
export type {
  DateRangePreset,
  Order,
  OrderStatus,
  OrderTrackingEvent,
  PaymentMethod,
  ProductInput,
  SellerRegistrationInput,
  Shop,
  ShopListing,
  ShopProfileUpdateInput,
  ShopStatus,
  WithdrawalRequest,
} from "./marketplace";
export {
  calculateOrderFinancials,
  filterOrdersByDateRange,
  formatVnd,
  generateTrackingTimeline,
  generateVietQrPayload,
  INITIAL_LISTINGS,
  INITIAL_SHOPS,
  ORDER_STATUSES,
  validateOrderStatusTransition,
  validateProductInput,
  validateSellerRegistration,
  validateShopProfileUpdate,
} from "./marketplace";



export type { ProductShape } from "./artwork";
export { initialsOf, ownImageUrl, productShape, tintIndex, vietQrPayload } from "./artwork";
export type {
  RoutineCandidateProduct,
  RoutineConflictWarning,
  RoutineStepCategory,
  UsageSlot,
} from "./routine-builder";
export {
  detectActiveConflicts,
  extractProductActives,
  inferRoutineStepCategory,
  inferUsageSlot,
  ROUTINE_STEP_LABELS,
} from "./routine-builder";
export type {
  ApprovalValidationResult,
  DoctorApprovalInput,
  ProductApprovalStatus,
  ShopApprovalInput,
  ShopApprovalStatus,
  ShopUserSession,
} from "./approval";
export {
  canShopPostProduct,
  canShopSignIn,
  filterProductsByShop,
  getProductApprovalBadge,
  isProductVisibleToBuyer,
  matchesShop,
  sanitizeDoctorApprovalInput,
  sanitizeShopApprovalInput,
  validateDoctorApprovalInput,
  validateShopApprovalInput,
} from "./approval";
export type {
  Clinic,
  ClinicalAiAdviceContract,
  DermatologySpecialtyId,
  IdentityVerification,
  PublicSpecialistProfile,
  Region,
  SpecialistDirectoryQuery,
} from "./clinics";
export {
  DEFAULT_SEED_CLINICS,
  DERMATOLOGY_SPECIALTIES,
  filterPublicSpecialists,
  maskCccd,
  sanitizeIdentityVerification,
} from "./clinics";
export type { ParseCccdQrResult, ParsedCccdQr } from "./cccd-qr";
export { maskCccdNumber, parseCccdQrPayload, toPublicIdentityVerification } from "./cccd-qr";
