/// <reference types="vite/client" />
declare const __APP_VERSION__: string;
declare const __APP_BUILD__: string;
declare const __OWNER_BUILD__: boolean;
declare const __REPO_URL__: string;
declare const __APP_DATE__: string;
interface Window {
  // Set once the app is on screen; boot.js stays quiet after that.
  sqStarted?: boolean;
}
