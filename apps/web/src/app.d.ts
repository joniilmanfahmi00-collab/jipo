declare global {
  namespace App {
    interface Locals {
      user: import('@jipo/contracts').AuthUser | null;
      token: string | null;
    }
    interface Platform {
      env?: {
        /** Service binding ke Worker API (adapter-cloudflare). */
        API?: {
          fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
        };
      };
    }
    // interface Error {}
    // interface PageData {}
  }
}

export {};
