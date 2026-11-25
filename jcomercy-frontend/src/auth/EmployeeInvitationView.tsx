import type { EmployeeInvitationPreview } from '../api/types'
import type { AccountSession } from './session'

export interface EmployeeInvitationViewProps {
  code: string
  loadInvitation: (code: string) => Promise<EmployeeInvitationPreview>
  acceptInvitation: (code: string, password?: string, accountToken?: string) => Promise<void>
  signIn: (credentials: { email: string; password: string }) => Promise<AccountSession>
  onAccepted: (session: AccountSession) => void
}

export function EmployeeInvitationView(_props: EmployeeInvitationViewProps) {
  return null
}
