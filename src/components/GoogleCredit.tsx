/** Google's required attribution. Its font, size and wording are set by Google's policy. */
export function GoogleCredit({ sample }: { sample: boolean }) {
  if (sample) return null
  return (
    <p className="mt-4 text-[14px] font-normal whitespace-nowrap" style={{ fontFamily: 'Roboto, Arial, sans-serif' }} translate="no">
      Google Maps
    </p>
  )
}
