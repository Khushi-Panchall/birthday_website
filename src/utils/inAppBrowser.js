/** Detect social / in-app WebViews where YouTube embeds are often restricted. */
export function getInAppBrowserLabel() {
  if (typeof navigator === 'undefined') return null
  const ua = navigator.userAgent || ''

  if (/Instagram/i.test(ua)) return 'instagram'
  if (/FBAN|FBAV|FB_IAB|Facebook/i.test(ua)) return 'facebook'
  if (/WhatsApp/i.test(ua)) return 'whatsapp'
  if (/Snapchat/i.test(ua)) return 'snapchat'
  if (/Telegram/i.test(ua)) return 'telegram'
  if (/Twitter|X-Twitter|TwitterAndroid/i.test(ua)) return 'twitter'
  if (/Line\//i.test(ua)) return 'line'
  if (/TikTok/i.test(ua)) return 'tiktok'

  const android = /Android/i.test(ua)
  const ios = /iPhone|iPad|iPod/i.test(ua)
  const webView =
    /; wv\)|\bwv\b|WebView/i.test(ua) ||
    (android && !/Chrome\/[\d.]+ Mobile Safari/i.test(ua))
  if (webView && !/Chrome\/[\d.]+ Mobile/i.test(ua)) return 'webview'

  if (ios && !/Safari|CriOS|FxiOS|EdgiOS/i.test(ua) && /AppleWebKit/i.test(ua)) {
    return 'ios-in-app'
  }

  return null
}

export function isInAppBrowser() {
  return getInAppBrowserLabel() !== null
}

/** Instagram/Facebook often block youtube.com/iframe_api — use embed postMessage instead. */
export function prefersPostMessageYouTubeEmbed() {
  const label = getInAppBrowserLabel()
  return label === 'instagram' || label === 'facebook' || label === 'snapchat'
}

export function isInstagramInApp() {
  return getInAppBrowserLabel() === 'instagram'
}

export function isAndroidInstagramInApp() {
  if (typeof navigator === 'undefined') return false
  return /Android/i.test(navigator.userAgent) && getInAppBrowserLabel() === 'instagram'
}

export function inAppBrowserDisplayName(label) {
  const map = {
    instagram: 'Instagram',
    facebook: 'Facebook',
    whatsapp: 'WhatsApp',
    snapchat: 'Snapchat',
    telegram: 'Telegram',
    twitter: 'X',
    line: 'Line',
    tiktok: 'TikTok',
    webview: 'this app',
    'ios-in-app': 'this app',
  }
  return map[label] || 'this app'
}