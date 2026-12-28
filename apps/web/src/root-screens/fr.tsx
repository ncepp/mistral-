import type { RootScreens, RootTexts } from "@/root-screens";

const texts: RootTexts = {
  lang: "fr",
  dir: "ltr",
  missingChunkTitle: "L’application a été mise à jour",
  missingChunk:
    "Cette page n’a pas pu charger, probablement après une mise à jour. Recharge pour obtenir la dernière version.",
  reload: "Recharger",
  errorTitle: "Une erreur est survenue",
  errorDescription:
    "Cette page a rencontré un problème inattendu. Réessaie ou reviens dans un instant.",
  retry: "Réessayer",
  errorDetails: "Détails",
  notFound: "Page introuvable",
  notFoundDescription: "Cette page n’existe pas.",
  home: "Retour à l’accueil",
  starterEyebrow: "Bien commencer",
  starterHint: () => <span>Ouvre le tableau de bord pour commencer.</span>,
};

const frenchRootScreens: RootScreens = {
  resolveLocale: () => "fr",
  texts: () => texts,
};

export default frenchRootScreens;
