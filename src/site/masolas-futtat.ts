// The copy button beside the mail address (Reszek.tsx, `CimMasolas`): a request button only opens a mail program, and a visitor who writes mail in the browser may have none set up. Loaded by
// each part page's entry as a standalone module (`?worker&url`, like the analytics): no shared chunk, no new head tag. Every word is read from the button's own markup, so the script has no language.

/** How long the button says that the address is copied (or the line under it that it is not). */
const VALASZ_MS = 4000

function kijelol(cim: Element): void {
  const tartomany = document.createRange()
  tartomany.selectNodeContents(cim)
  const kijeloles = getSelection()
  kijeloles?.removeAllRanges()
  kijeloles?.addRange(tartomany)
}

for (const gomb of document.querySelectorAll<HTMLButtonElement>('button[data-masolas]')) {
  const felirat = gomb.textContent
  const allapot = gomb.nextElementSibling as HTMLElement
  let idozito = 0
  const valasz = (sikerult: boolean) => {
    clearTimeout(idozito)
    gomb.textContent = sikerult ? gomb.dataset.kesz! : felirat
    // read out on success (the button shows it), shown on a failure
    allapot.textContent = (sikerult ? gomb.dataset.kesz : gomb.dataset.hiba)!
    allapot.toggleAttribute('data-latszik', !sikerult)
    idozito = window.setTimeout(() => {
      gomb.textContent = felirat
      allapot.textContent = ''
      allapot.removeAttribute('data-latszik')
    }, sikerult ? VALASZ_MS : 2 * VALASZ_MS)
  }
  gomb.addEventListener('click', () => {
    // no clipboard on an insecure address or in an old browser (`navigator.clipboard` is missing: the call throws), or the browser refuses it: the address is selected, and the visitor copies it by hand
    void (async () => navigator.clipboard.writeText(gomb.dataset.masolas!))().then(
      () => valasz(true),
      () => {
        const cim = gomb.parentElement?.querySelector('[data-masolando]')
        if (cim) kijelol(cim)
        valasz(false)
      },
    )
  })
}
