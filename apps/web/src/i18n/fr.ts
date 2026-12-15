export const fr = {
  common: {
    save: 'Enregistrer',
    cancel: 'Annuler',
    close: 'Fermer',
    delete: 'Supprimer',
    retry: 'Réessayer',
    loading: 'Chargement…'
  },
  nav: {
    library: 'Bibliothèque',
    data: 'Data',
    account: 'Compte',
    myAccount: 'Mon compte',
    logout: 'Se déconnecter'
  },
  errors: {
    network: 'Le serveur ne répond pas',
    unknown: 'Une erreur est survenue',
    internal: 'Une erreur interne est survenue',
    invalidInput: 'Données invalides',
    cvNotFound: 'Ce CV est introuvable',
    revisionNotFound: 'Cette révision est introuvable',
    passwordTooShort: 'Le mot de passe doit contenir au moins 5 caractères',
    titleRequired: 'Le titre est obligatoire',
    offerTextRequired: "Le texte de l'offre est obligatoire",
    invalidCvDocument: 'Le document du CV est invalide',
    sessionRequired: 'Une session valide est requise',
    invalidAgentToken: 'Le jeton agent est invalide ou révoqué',
    agentTokenRequired: 'Un jeton agent est requis',
    staleRevision: 'Une autre session a enregistré une révision plus récente.',
    invalidResetLink: "Ce lien n'est plus valable. Demande un nouveau lien.",
    wrongCurrentPassword: 'Le mot de passe actuel est incorrect',
    invalidAgentClient: 'Le client agent est invalide',
    wrongCredentials: 'E-mail ou mot de passe incorrect',
    accessNotFound: 'Cet accès est introuvable',
    baseCvHasVariants: "Le CV de base sert de point de départ à tes variantes. Supprime d'abord les variantes.",
    emailTaken: 'Cette adresse e-mail est déjà utilisée'
  },
  author: {
    me: 'Alexandre'
  }
}

export type Messages = import('./translate').Widen<typeof fr>
