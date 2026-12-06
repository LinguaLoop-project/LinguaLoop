/** Điểm vào công khai của feature thống kê: chỉ những gì feature khác được dùng. Các trang (kể cả trang thống kê của quản trị viên) được tải lười qua routes. */
export { useStreak } from "./hooks";
export type { Streak, StreakRecovery } from "./types";
export { default as StatsDashboard } from "./components/StatsDashboard";
export { default as StreakRecoveryCard } from "./components/StreakRecoveryCard";
