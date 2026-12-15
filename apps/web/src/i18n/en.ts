import type { Messages } from './fr'

export const en: Messages = {
  common: { save: 'Save', cancel: 'Cancel', close: 'Close', delete: 'Delete', retry: 'Try again', loading: 'Loading…' },
  nav: { library: 'Library', data: 'Data', account: 'Account', myAccount: 'My account', logout: 'Log out' },
  errors: {
    network: 'The server is not responding',
    unknown: 'Something went wrong',
    internal: 'An internal error occurred',
    invalidInput: 'Invalid data',
    cvNotFound: 'This CV cannot be found',
    revisionNotFound: 'This revision cannot be found',
    passwordTooShort: 'The password must be at least 5 characters long',
    titleRequired: 'The title is required',
    offerTextRequired: 'The job offer text is required',
    invalidCvDocument: 'The CV document is invalid',
    sessionRequired: 'Please log in again',
    invalidAgentToken: 'The agent token is invalid or revoked',
    agentTokenRequired: 'An agent token is required',
    staleRevision: 'Another session saved a newer revision.',
    invalidResetLink: 'This link is no longer valid. Ask for a new one.',
    wrongCurrentPassword: 'The current password is incorrect',
    invalidAgentClient: 'The agent client is invalid',
    wrongCredentials: 'Wrong email or password',
    accessNotFound: 'This access cannot be found',
    baseCvHasVariants: 'The base CV is the starting point of your variants. Delete the variants first.',
    emailTaken: 'This email address is already in use'
  },
  author: { me: 'Alexandre' }
}
