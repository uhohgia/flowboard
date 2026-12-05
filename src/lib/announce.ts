// A single live region that exists from the start. Screen readers often miss regions that are
// added to the page together with their message.
const region = document.createElement('div')
region.className = 'visually-hidden'
region.setAttribute('role', 'status')
region.setAttribute('data-announcer', '')
document.body.append(region)

let pending: ReturnType<typeof setTimeout> | undefined

/** Have screen readers read a message. A newer message replaces one that hasn't been sent yet. */
export function announce(message: string): void {
  clearTimeout(pending)
  region.textContent = '' // so repeating the same message is announced again
  pending = setTimeout(() => {
    region.textContent = message
  }, 100)
}
