import { routeNames } from "@/routeNames";

/** The register page's absolute URL, for sharing and QR codes. Browser
 *  only, as it reads `window.location`. */
export function registerUrl() {
  return `${window.location.origin}${routeNames.register}`;
}
