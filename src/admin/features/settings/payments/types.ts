import type { UserRef } from '@/admin/types/api'

/** 'cashfree' is the gateway in use; 'razorpay' is kept working for later. */
export type PaymentProvider = 'cashfree' | 'razorpay'
/** A gateway, for "Test connection". */
export type GatewayProvider = PaymentProvider
export type GatewayMode = 'test' | 'live'
export type RazorpayMode = GatewayMode
export type CashfreeEnvironment = 'sandbox' | 'production'

export interface LastCheck {
  at: string
  ok: boolean
  message: string
}

/** Admin → Settings → Payments (bob-admin GET /settings/payments). Secret values are never sent. */
export interface PaymentSettings {
  provider: PaymentProvider
  /** false when the server has no SETTINGS_ENCRYPTION_KEY: secrets cannot be saved */
  canStoreSecrets: boolean
  cashfree: {
    environment: CashfreeEnvironment
    appId: string
    /** 'live' for production */
    mode: GatewayMode | null
    secretKeySet: boolean
    /** e.g. "••••ab12" */
    secretKeyHint: string
    /** App ID and Secret Key are both saved */
    ready: boolean
    webhookUrl: string
    /** where Cashfree sends customers back (redirect payments) */
    returnUrl: string
    lastCheck: LastCheck | null
  }
  razorpay: {
    keyId: string
    mode: RazorpayMode | null
    keySecretSet: boolean
    /** e.g. "••••ab12" */
    keySecretHint: string
    webhookSecretSet: boolean
    webhookSecretHint: string
    /** key id and key secret are both saved */
    ready: boolean
    webhookUrl: string
    lastCheck: LastCheck | null
  }
  updatedBy: UserRef | null
  updatedAt: string | null
}

/** A secret: a string sets it, null removes it, leaving it out keeps the saved one. */
export interface PaymentSettingsPatch {
  provider?: PaymentProvider
  cashfree?: {
    environment?: CashfreeEnvironment
    appId?: string
    secretKey?: string | null
  }
  razorpay?: {
    keyId?: string
    keySecret?: string | null
    webhookSecret?: string | null
  }
}

export interface ConnectionCheck {
  ok: boolean
  message: string
  mode: GatewayMode
  checkedAt: string
}
