import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'

export const native = Capacitor.isNativePlatform()

export async function clearNative() {
  if (!native) return
  const { notifications } = await LocalNotifications.getPending()
  if (notifications.length) await LocalNotifications.cancel({ notifications })
}

// Rolling schedule: the next 50 alerts, refreshed every time reminders load
export async function syncNative(reminders: { id: number; text: string; due: number; repeat: string }[]) {
  if (!native) return
  if ((await LocalNotifications.requestPermissions()).display !== 'granted') throw new Error('Allow notifications in Android settings.')
  const all = reminders.flatMap(r => {
    const days = r.repeat === 'daily' ? 1 : r.repeat === 'weekly' ? 7 : r.repeat.startsWith('every:') ? Number(r.repeat.slice(6)) : 0
    return Array.from({ length: days ? 10 : 1 }, (_, i) => {
      const at = new Date(r.due * 1000)
      at.setDate(at.getDate() + i * days)
      return { id: (r.id % 100000000) * 10 + i, title: 'LifePilot reminder', body: r.text, schedule: { at, allowWhileIdle: true } }
    })
  }).filter(n => n.schedule.at.getTime() > Date.now()).sort((a, b) => a.schedule.at.getTime() - b.schedule.at.getTime()).slice(0, 50)
  await clearNative()
  if (all.length) await LocalNotifications.schedule({ notifications: all })
}
