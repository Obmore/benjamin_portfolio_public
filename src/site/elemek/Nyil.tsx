/** The arrows of the link pills, drawn (the page font has no arrow glyphs): "→" for a page of this site, "↗" for another site. Decorative: the link's words say where it goes. */
export function Nyil({ kulso }: { kulso: boolean }) {
  return (
    <svg className="mb-nyil" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d={kulso ? 'M4 12L12 4M5.5 4H12V10.5' : 'M2.5 8H13M9 4L13 8L9 12'} />
    </svg>
  )
}
