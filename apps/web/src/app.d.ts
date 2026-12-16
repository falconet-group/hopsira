declare global {
  namespace App {}
  interface ImportMetaEnv {
    readonly PUBLIC_WHATSAPP_NUMBER?: string;
    readonly PUBLIC_SITE_ORIGIN?: string;
    readonly PUBLIC_INSTAGRAM_URL?: string;
  }
}
export {};
