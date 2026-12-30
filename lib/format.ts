import { formatRupiah } from "./money";
import { formatDate, formatDateTime, formatLongDate, formatMonth, formatTime, jakartaDate, jakartaMonthRange, shipByLabel, addDays } from "./dates";

export { formatRupiah, formatDate, formatDateTime, formatLongDate, formatMonth, formatTime, jakartaDate, jakartaMonthRange, shipByLabel, addDays };

export function jackartaNowLabel(): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date())
    .replace(":", ".");
}
