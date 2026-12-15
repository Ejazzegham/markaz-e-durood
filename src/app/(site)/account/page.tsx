import { redirect } from 'next/navigation'

// /account used to be a static placeholder with hard-coded zeros. The real
// member area is the profile page (it sends signed-out visitors to login).
export default function AccountPage() {
  redirect('/account/profile')
}
