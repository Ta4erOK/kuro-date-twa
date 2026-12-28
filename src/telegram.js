// Интеграция с Telegram Mini App (window.Telegram.WebApp)
const src = window.Telegram?.WebApp

export const tg = src || null
export const inTelegram = !!src && !!src.initData

// Вызывается один раз при старте приложения
export function initTelegram() {
  if (!src) return
  src.ready()
  src.expand()
  try {
    src.setHeaderColor('#0b0d13')
    src.setBackgroundColor('#0b0d13')
  } catch {}
  try {
    if (src.isVersionAtLeast?.('7.7')) src.disableVerticalSwipes()
  } catch {}
  try {
    src.enableClosingConfirmation()
  } catch {}
}

// Имя пользователя из Telegram (для приветствия)
export function telegramName() {
  const u = src?.initDataUnsafe?.user
  return u?.first_name || u?.username || ''
}

// Тактильная отдача: light / medium / heavy / success / error
export function haptic(type = 'light') {
  try {
    if (!src?.HapticFeedback) return
    if (type === 'success' || type === 'error' || type === 'warning') {
      src.HapticFeedback.notificationOccurred(type)
    } else {
      src.HapticFeedback.impactOccurred(type)
    }
  } catch {}
}

// Кнопка «Назад» в шапке Telegram (показывается, когда мы не на главном табе)
export function setBackButton(visible, onClick) {
  const bb = src?.BackButton
  if (!bb) return
  bb.offClick(setBackButton._handler)
  if (visible) {
    setBackButton._handler = onClick
    bb.onClick(onClick)
    bb.show()
  } else {
    bb.hide()
  }
}

// Поделиться идеей через Telegram-чаты/чаты друзей
export function shareDate(date) {
  if (!src || !src.initData) return false
  const text = `🎲 KURO DATE: «${date.title}»\n${date.desc}${date.place ? '\n📍 ' + date.place : ''}`
  const url = `https://t.me/share/url?url=${encodeURIComponent('https://t.me/date_kuro_bot')}&text=${encodeURIComponent(text)}`
  src.openTelegramLink(url)
  return true
}
