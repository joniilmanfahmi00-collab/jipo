import type { AuthUser } from '@jipo/contracts';

declare global {
  namespace App {
    interface Locals {
      user: AuthUser | null;
      token: string | null;
    }
    // interface Error {}
    // interface PageData {}
    // interface Platform {}
  }
}

export {};
