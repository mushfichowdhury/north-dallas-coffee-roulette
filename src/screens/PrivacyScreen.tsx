import { openedHere } from '../app/useBackButton'
import { Heading } from '../components/Heading'

const link = 'font-bold underline decoration-2 underline-offset-4'

export function PrivacyScreen() {
  return (
    <main className="mx-auto w-full max-w-2xl grow px-5 pt-6 pb-12">
      <a
        href="#" className="text-button -ml-3 inline-flex items-center"
        onClick={(e) => {
          if (!openedHere()) return
          e.preventDefault()
          history.back()
        }}
      >Back to coffee</a>
      <Heading className="mt-4 text-[clamp(3.25rem,15vw,5.5rem)]">Privacy and terms</Heading>
      <div className="mt-6 space-y-4 text-lg">
        <p>This is a small site for friends. It has no accounts, ads or tracking.</p>
        <p>One cookie remembers that you entered the passcode. It lasts 30 days.</p>
        <p>
          If you choose Near me, your location is sent to our server and to Google to search around you. We don't save
          it. Distances are worked out on your device.
        </p>
        <p>
          Shop details come from Google Maps. By using this site you agree to the{' '}
          <a className={link} href="https://maps.google.com/help/terms_maps/">Google Maps additional terms</a>, and{' '}
          <a className={link} href="https://policies.google.com/privacy">Google's privacy policy</a> applies.
        </p>
        <p>Details can be out of date. Check with the shop before a long drive.</p>
      </div>
    </main>
  )
}
