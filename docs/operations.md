# Mise en service et interventions

Les écrans suivent les modules 2 et 5 du document de définition du MVP. Ils réutilisent la navigation, les cartes KPI, les boutons, les champs, les badges, les exports et le tableau sémantique de l’application. Le panneau latéral partagé complète le composant Modal existant.

## Exécution locale

Utiliser Node.js 24 et npm, puis lancer depuis la racine du projet :

```powershell
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

- Mise en service : http://127.0.0.1:5173/mise-en-service
- Interventions : http://127.0.0.1:5173/interventions

Les deux entrées sont disponibles pour les quatre profils de démonstration. Le sélecteur de profil reste accessible depuis le compte dans la barre latérale.

## Parcours à essayer

1. Depuis un devis accepté, ouvrir « Créer le dossier ». Le devis de Martin Paluku est accepté dans les données initiales. Un devis ne peut avoir qu’un dossier de mise en service.
2. Cliquer sur une ligne pour ouvrir le dossier (`/mise-en-service?dossier=MES-…`). Les deux onglets présentent la vue d’ensemble et le devis d’origine. Choisir une date, un créneau et un installateur pour planifier.
3. Le module possède quatre statuts visibles : **À planifier**, **Planifiée**, **En retard**, **Terminée**. Le statut En retard est calculé, sans écriture dans le dossier, dès le lendemain de la date prévue selon le calendrier Africa/Kinshasa. Un rendez-vous du jour reste Planifiée. Le calcul est actualisé chaque minute et au retour dans la fenêtre, dans la liste et la fiche ; tableau de bord et rapports utilisent la même règle.
4. Le récapitulatif partagé présente le rendez-vous, la photo d’équipe fictive de l’installateur, le client et le site. En retard, un pictogramme d’horloge et une bordure ambre signalent le nombre de jours écoulés et proposent de replanifier ou de confirmer la réalisation. Chaque profil ayant accès à Mise en service peut marquer le dossier Terminée après confirmation explicite dans une fenêtre dédiée. Il n’y a plus d’étapes En cours, En attente, Installée ou Mise en service. La confirmation de fin rend le dossier non modifiable et ajoute l’installation au parc, sans fabriquer de mesures ni de position GPS.

   Les anciens dossiers Validée deviennent Terminée ; les autres anciens statuts intermédiaires deviennent Planifiée si une date et un installateur sont enregistrés, sinon À planifier. Les observations, contrôles, motifs d’attente, justificatifs, devis et historiques existants sont conservés. En retard reste dérivé de la date, jamais enregistré comme une transition manuelle. Une nouvelle planification exige une date du jour ou future et remet le dossier dans Planifiée.
5. Depuis une installation, ouvrir « Créer une intervention ». Choisir une alerte ou un signalement manuel. Une anomalie déjà suivie ouvre son ticket existant.
6. L’affectation proposée utilise la zone, la compétence, la disponibilité et une capacité maximale de quatre tickets actifs. À compatibilité égale, la charge la plus faible est prioritaire. Sans candidat, le ticket reste visible dans « À affecter ».
7. Documenter la cause confirmée et la solution avant de résoudre. Vérifier la résolution pour valider la clôture. Les tickets clôturés restent consultables en lecture seule.

Les détails d’intervention s’ouvrent dans une page dédiée (`/interventions?ticket=INT-…`) avec retour à la liste, en-tête et badges communs, grande zone principale et rail contextuel de 340 px. La vue d’ensemble regroupe l’anomalie, le diagnostic, l’affectation, la planification et les coordonnées GPS. Les onglets Compte rendu et Historique conservent les observations, cause, solution, justificatifs et traces du ticket. Le rail présente l’installation et le contact client, le responsable et le résumé enregistré. Les modifications restent en brouillon pendant le changement d’onglet ; la sauvegarde applique les mêmes contrôles de transition et de clôture qu’auparavant. Seule la création d’un ticket reste dans un panneau latéral.

La recherche, les onglets de statut, les filtres et la pagination agissent sur les dossiers affichés. Les exports utilisent les résultats filtrés. Les interventions acceptent des justificatifs en image ou PDF, trois fichiers de 512 Ko maximum par ticket.

## Périmètre de cette démonstration

Les dossiers et tickets sont enregistrés dans le stockage local de ce navigateur, avec leur historique et leurs justificatifs. Les données initiales sont identifiées comme données de démonstration. Les propositions de diagnostic sont des hypothèses de démonstration à confirmer ; aucun modèle IA ni matériel IoT n’est appelé.

La confirmation de fin d’un dossier alimente également un registre local du parc, sans remplacer les installations de démonstration existantes. La fiche du parc reprend la navigation commune (vue d’ensemble, intégrité du kit, localisation), une grande zone principale et un rail de résumé et d’actions. Chaque onglet indique qu’aucune donnée de monitoring n’a encore été reçue. Les relevés manuels ou simulés de mise en service restent dans le dossier d’origine ; ils ne sont pas présentés comme des transmissions de monitoring. Les liens directs vers les trois onglets gardent le même client et le même dossier.

Les détails de mise en service utilisent le même composant de disposition : contenu de l’onglet dans la zone principale, devis d’origine et commercial dans le rail de 340 px. Les onglets Documents et Historique, leurs panneaux et l’export détaillé du dossier ont été retirés de cette fiche. Les colonnes se superposent sur les petits écrans. Les dossiers antérieurs sont normalisés en conservant leurs contrôles et sans fabriquer de mesures.

La carte séparée « Coordonnées du client » est retirée de la vue d’ensemble après planification. Les formulaires d’adresse restent dans l’édition du rendez-vous. Le bouton « Contacter le client » amène au contact intégré quand le formulaire de planification est ouvert ; autrement il ouvre le panneau latéral partagé avec les liens WhatsApp, téléphone et e-mail. Le planificateur de relance reste disponible dans les détails de devis. Aucun message n’est envoyé automatiquement.

L’en-tête de mise en service ne duplique plus les actions Enregistrer, Planifier l’installation et Mettre en attente. La planification reste dans le formulaire ; la confirmation de fin est accessible uniquement dans le récapitulatif principal de la fiche, et la barre d’enregistrement apparaît en cas de modification. Le rail conserve le résumé du devis et le commercial, sans montant total ; le document complet reste dans Devis & système.

Avant la recommandation, les coordonnées du client demandent le nom, le prénom, un postnom facultatif, au moins un contact (téléphone ou e-mail), la commune et le quartier, puis le budget maximum mensuel facultatif. Le formulaire ne demande plus de point sur la carte et n’enregistre aucune coordonnée GPS par défaut. Le récapitulatif de recommandation reprend les contacts fournis, les noms et le budget mensuel. Les anciennes données avec une position explicite restent lisibles.

L’adresse du dossier comprend des champs séparés Commune (liste des 24 communes de Kinshasa), Quartier, Rue/Avenue et Numéro. Le champ pleine largeur « Adresse de référence / Repère » conserve l’ancien texte et reste indépendant. Les anciens dossiers reprennent uniquement leur commune connue ; aucun quartier, nom de rue ou numéro n’est déduit du texte libre. Modifier la commune met à jour la zone du dossier, sans changer le shop ni le devis accepté. Les quatre champs sont conservés à l’enregistrement et pendant les changements d’étape ; ils deviennent non modifiables après validation. La liste des communes provient du [Journal officiel du 24 juin 2023, annexe II, publié par la CENI](https://www.ceni.cd/sites/default/files/2023-10/J.O.%20n%C2%B0%20sp%C3%A9cial%20du%2024%20juin%202023_REPARTITION%20DES%20SIEGES.pdf).

La planification du passage utilise le calendrier partagé avec les détails de devis : sélection directe d’un jour, date choisie affichée en dessous, dates passées désactivées et navigation avec les flèches du clavier. Sur grand écran, le bloc calendrier occupe 40 % des colonnes et les coordonnées 60 % ; les blocs s’empilent sur les petits écrans. Le créneau est choisi parmi trois cartes radio visibles sous le calendrier (08:00–12:00, 12:00–16:00 ou 16:00–18:00), sans option « à convenir ». Le panneau adjacent présente d’abord une section Installateur avec avatar et affectation, puis Contact client avec les actions WhatsApp, appel ou e-mail, l’adresse modifiable puis la note facultative. L’avatar affiche une silhouette sans affectation et les initiales de l’installateur sélectionné en l’absence de photo. La note de planification reste distincte du compte rendu de pose. Une date passée, un installateur manquant ou un créneau non choisi bloque la planification ; modifier un passage déjà planifié conserve son étape.

La création d’une installation dans un backend de monitoring, la lecture QR et l’envoi de notifications externes nécessitent les futures intégrations serveur. Aucun SMS, e-mail ou message externe n’est envoyé par ces écrans. Le contrôle de rôle reste celui de la démonstration locale ; il devra aussi être imposé côté serveur.

## Vérification

```powershell
npm run quality
```

Cette commande lance le contrôle TypeScript, les tests des règles métier et le build de production. Les règles peuvent aussi être vérifiées seules avec `npm run test:operations`.

Les navigateurs conservent chacun leur progression locale. Un dossier ayant avancé dans Chrome ne revient pas automatiquement à « À planifier ». Pour essayer une nouvelle planification sans perdre le travail existant, créer un nouveau dossier depuis un devis accepté, sans date ni installateur.


La fiche ne présente plus le bandeau de métadonnées ni la frise d’étapes. Le statut reste dans le titre, les actions restent en tête de page et la confirmation finale est dans le contenu principal. Le rail affiche la référence, le client, le kit et, lorsque le devis est disponible, sa date, son montant, son paiement et son commercial. Les sources commerciales de démonstration sont complétées pour chaque dossier et identifiées comme telles.

Les résumés de devis et les commerciaux utilisent deux cartes séparées, partagées avec la fiche Devis via `QuoteContextCards`. Les cartes de contenu et de rail des fiches de mise en service et des installations validées réutilisent `DetailCard` (titre, séparateur, espacement et typographie communs). Le composant ne contient aucune règle métier.

L’onglet « Devis & système » présente maintenant le document commercial en lecture seule via le même composant `QuoteDetails` que la fiche Devis. Les formulaires GPS, box et compte rendu ont été retirés de cet onglet ; ils restent dans les étapes opérationnelles de la vue d’ensemble. Chaque dossier conserve un devis accepté complet avec ses six lignes de matériel et prestations. Les dossiers de démonstration ont chacun leur propre document lié au bon client, et les prix de démonstration sont cohérents avec le montant du devis.

La création est accessible uniquement depuis les actions d’un devis accepté. Le paramètre `devis` conserve cette référence, sans possibilité de choisir un autre devis ; le statut est revérifié à la création. Les liens vers des devis non acceptés sont refusés et un dossier existant est rouvert sans doublon. Le document accepté complet est copié dans le dossier et conservé durant les étapes. Les dossiers de démonstration antérieurs sont enrichis avec leurs propres documents commerciaux sans modifier leur avancement.

Le bouton « Marquer comme terminée » est disponible dans la fiche des dossiers Planifiée / En retard, sans action de fin dans le tableau. La case de confirmation reste décochée à chaque ouverture ; Annuler ne modifie pas le dossier. Une confirmation met à jour le statut, les compteurs et le parc et conserve l’auteur et la date dans l’historique.
