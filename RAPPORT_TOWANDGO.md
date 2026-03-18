# TOW&GO — Rapport Produit Complet
> Marketplace de dépannage routier nouvelle génération · Mars 2026

---

## 1. Vision & Positionnement

TOW&GO est une marketplace **mobile-first** de dépannage routier qui connecte en temps réel les automobilistes en panne avec les prestataires de dépannage professionnels les plus proches. Le modèle économique est inspiré d'Uber : dispatch automatique, tarification transparente, notation bidirectionnelle, et rémunération immédiate.

**Différenciateur clé** : là où des acteurs comme Carglass ou AXA Assistance s'appuient sur des centres d'appel (délais, frictions), TOW&GO est 100 % digital, instantané, et laisse la main aux professionnels indépendants.

---

## 2. Architecture Technique Actuelle

| Couche | Technologie |
|---|---|
| Application mobile | Expo React Native (iOS + Android + Web) |
| Backend API | Express.js + TypeScript |
| Base de données | PostgreSQL + Drizzle ORM |
| Temps réel | WebSocket (dispatch instantané) |
| Authentification | JWT (userId, role, sub) |
| Monorepo | pnpm workspaces |

---

## 3. Fonctionnalités Implémentées

### 3.1 Côté Client (Automobiliste)

#### Authentification & Profil
- Inscription / Connexion avec sélecteur de rôle (client / prestataire)
- Changement de langue FR/EN en temps réel (header)
- Interface bilingue complète

#### Demande d'assistance (4 étapes)
1. **Type de panne** — Sélection parmi : Panne sèche, Crevaison, Batterie, Accident, Clés enfermées, Surchauffe, Autre
2. **Localisation** — Saisie d'adresse ou géolocalisation GPS automatique
3. **Véhicule** — Sélection d'un véhicule enregistré ou saisie manuelle (marque, modèle, plaque)
4. **Confirmation & Suivi** — Envoi de la demande, suivi en temps réel du prestataire

#### Gestion des véhicules
- Carnet de véhicules enregistrés (marque, modèle, plaque, couleur, année)
- Sélection rapide lors d'une demande

#### Suivi de mission
- État en temps réel : Offres ouvertes → Accepté → En route → Sur site → Terminé
- Minuterie de mission avec chronomètre
- Historique des missions avec statuts et détails

#### Contacts d'urgence
- Ajout de proches à prévenir automatiquement
- Partage de position en cas d'incident

#### Système de litige
- Signalement de problèmes : qualité, tarif, dommage, non-présentation
- Description libre + suivi par l'équipe

#### Tarification transparente
- Formule serveur imposée : `Prix TTC = (prix HT prestataire × 1,3) × 1,2`
- Aucune surprise : le client voit le prix avant de confirmer

---

### 3.2 Côté Prestataire (Entreprise de dépannage)

#### Tableau de bord
- Vue synthétique : missions actives, revenus, alertes
- Toggle en ligne / hors ligne
- Accès rapide aux nouvelles demandes

#### Gestion de la flotte (nouveau)
- Création et gestion de chaque dépanneuse avec :
  - **Identification** : nom, type (plateau léger/lourd, grue, plateau+grue, benne, camion atelier), marque, modèle, immatriculation, année, couleur
  - **Dimensions** : tonnage max, poids max remorqué, longueur/largeur max véhicule, dimensions du plateau
  - **Équipements** : treuil (winch), 4x4/tout-terrain, bas-chargeur
- **Toggle mode patrouille** par véhicule : indique si la dépanneuse est en circulation
- Localisation GPS de chaque véhicule en temps réel

#### Gestion des chauffeurs (nouveau)
- Création de comptes chauffeurs avec email + mot de passe (bcrypt)
- Rôle dédié `driver` dans le système
- Assignation d'un chauffeur à une dépanneuse spécifique
- Saisie du numéro et de la date d'expiration du permis de conduire
- Indicateur de statut : En service / Hors service
- Le chauffeur se connecte avec son propre compte pour recevoir des missions

#### Documents légaux (nouveau)
- Dépôt des 3 documents **obligatoires** :
  - K-bis / Extrait d'immatriculation (< 3 mois)
  - Attestation d'assurance responsabilité civile professionnelle
  - Carte professionnelle de dépanneur (délivrée par la préfecture)
- Documents **optionnels** : permis C/CE, carte grise dépanneuse, agrément préfectoral
- Barre de progression du dossier (0/3 validés)
- Statuts : En attente · Validé · Refusé (avec motif)
- Flag `documentsComplete` auto-mis à jour côté admin

#### Revenus & Facturation
- Historique des missions facturées
- Revenus par période
- Commission TOW&GO visible

#### Mode patrouille + géofence (nouveau)
- Chaque véhicule en patrouille est géolocalisé
- `alertRadius` configurable par prestataire (rayon de la zone de géofence, en km)
- Toutes les dépanneuses en patrouille dans la zone reçoivent la notification d'une nouvelle demande

#### Rapport de mission
- Photos (jusqu'à 6)
- Description des travaux
- Coût main d'œuvre + pièces
- Signature électronique client
- Génération automatique

---

### 3.3 Système de Dispatch (moteur central)

- **Dispatch automatique** : à chaque nouvelle demande, le moteur calcule les prestataires disponibles triés par distance
- **Double notification simultanée** :
  1. L'admin de l'entreprise prestataire
  2. **Tous les chauffeurs en service** dont la dépanneuse est dans le rayon `alertRadius` du prestataire
- **Premier arrivé, premier servi** : la première acceptation (admin OU chauffeur) remporte la mission, tous les autres sont annulés
- Notifications WebSocket en temps réel
- Cache de localisation par prestataire et par dépanneuse

---

### 3.4 Côté Admin (Backoffice)

- Validation / refus des documents légaux avec motif
- Supervision des missions en cours
- Gestion des litiges
- Flag `documentsComplete` pour activer/désactiver les prestataires

---

## 4. Ce Qu'il Faut Ajouter Pour Être Niveau Uber — Et Meilleur

### 4.1 Expérience Client — Priorité Absolue

#### Suivi live sur carte (Type Uber Eats)
La fonctionnalité la plus attendue. Le client voit la dépanneuse se déplacer sur une carte en temps réel, avec estimation du temps d'arrivée (ETA) mis à jour toutes les 30 secondes. Nécessite Google Maps SDK + streaming WebSocket de position GPS chauffeur.

#### Devis instantané avant confirmation
Avant même d'envoyer la demande, afficher une fourchette de prix estimée selon le type de panne, la distance, et l'heure (majoration nuit/weekend). Le client accepte ou refuse. Zéro surprise.

#### Chat in-app client ↔ chauffeur
Messagerie intégrée directement dans la mission active. Évite les échanges de numéros de téléphone, garde une trace écrite, et permet l'envoi de photos (ex : montrer la panne avant l'arrivée).

#### Appel masqué intégré
Appel téléphonique via l'app avec numéros anonymisés des deux côtés (comme Uber). Protège la vie privée client ET chauffeur.

#### Notation bidirectionnelle
Après chaque mission : le client note le chauffeur (1 à 5 étoiles + commentaire), le chauffeur note le client. Les prestataires sous 3,8 étoiles sont automatiquement suspendus.

#### "Arrive dans X minutes" — Notif push
Notification push quand la dépanneuse est à moins de 5 minutes. Notification à l'arrivée sur site.

#### Programme fidélité client
Points accumulés à chaque mission. Paliers : Bronze / Argent / Or / Platine. Avantages : priorité de dispatch, remises, assistance prioritaire 24h.

#### SOS — bouton d'urgence unique
Un seul bouton rouge sur l'écran d'accueil. Géolocalisation automatique + envoi immédiat + appel des contacts d'urgence enregistrés. Zéro friction pour les situations critiques.

---

### 4.2 Expérience Prestataire — Rétention & Performance

#### Navigation GPS intégrée
Le chauffeur ouvre la mission, tape "Naviguer", et Google Maps / Waze s'ouvre avec l'adresse pré-remplie. Un bouton "Je suis arrivé" change le statut automatiquement.

#### Earnings dashboard avancé
Graphiques hebdomadaires / mensuels. Comparaison avec la semaine précédente. Objectif journalier personnalisable. Projection de revenus du mois.

#### Planning de disponibilité
Le prestataire définit ses heures d'ouverture habituelles (lundi 7h-20h, etc.). Il peut bloquer des jours de congé. Le dispatch respecte ces créneaux. Plus besoin de basculer manuellement en ligne/hors ligne.

#### Acceptation / refus avec motif
Le chauffeur peut refuser une mission avec un motif (trop loin, véhicule non compatible, etc.). Cela améliore les données pour le dispatch et protège la note du chauffeur.

#### File de missions (queue)
En cas de forte demande, le prestataire peut avoir une mission en cours ET une mission en attente dans sa file. Il la prend à la fin de la première.

#### Inspection véhicule gamifiée
Avant chaque mission, le chauffeur fait le tour du véhicule client et prend 4 photos (avant, arrière, gauche, droite). Stockées dans la mission. Évite les litiges dommages.

---

### 4.3 Dispatch Engine — Niveau Supérieur

#### IA de matching avancé
Au-delà de la distance, le moteur considère :
- **Compatibilité véhicule** : tonnage, type (bas-chargeur requis pour Tesla, grue pour véhicule accidenté)
- **Historique chauffeur** sur ce type de panne
- **Taux d'acceptation** du prestataire (pénalité si trop de refus)
- **Météo** : favoriser les 4x4 en conditions difficiles
- **Heure** : missions de nuit envoyées uniquement aux prestataires ayant activé la garde de nuit

#### Prix dynamique (Surge pricing)
Comme Uber, les tarifs augmentent automatiquement en cas de forte demande (ex : après une tempête, un accident sur l'autoroute). Le client est informé et confirme. Les prestataires sont incités à se connecter.

#### Dispatch multi-zones
Un grand groupe de dépannage peut définir plusieurs zones géographiques avec des prestataires différents. Le dispatch route automatiquement vers la bonne zone.

#### Garantie de réponse 5 minutes
Si aucun prestataire n'accepte dans les 5 minutes, le système élargit automatiquement le rayon de recherche. Si toujours rien à 10 minutes : le client est notifié et une offre prioritaire est envoyée à tous les prestataires actifs.

---

### 4.4 Paiement — Monétisation & Confiance

#### Paiement in-app (Stripe)
Carte bancaire enregistrée dans l'app. Le client paie à la fin de la mission en un tap. Le prestataire est virementé automatiquement (J+1 ou J+7). Commission TOW&GO prélevée à la source.

#### Pré-autorisation bancaire
À l'acceptation de la mission, on pré-autorise le montant estimé sur la carte. Évite les impayés et rassure les prestataires.

#### Portefeuille TOW&GO
Solde rechargeable avec avantages (pas de commission sur les missions payées via wallet). Fidélise les clients réguliers.

#### Facturation automatique
Facture PDF générée automatiquement après chaque mission. Envoyée par email au client et au prestataire. Mention légale TVA, SIRET, etc.

#### Assurance mission intégrée
Partenariat avec un assureur : chaque mission est automatiquement couverte pour les dommages liés au dépannage (responsabilité civile, dommages au véhicule remorqué). Le client est couvert, le prestataire est protégé.

---

### 4.5 Sécurité & Conformité (ce qui manque souvent aux concurrents)

#### Vérification d'identité prestataire (KYC)
Via un partenaire comme Onfido ou Stripe Identity : photo du dirigeant + pièce d'identité + selfie. Automatisé, résultat en < 2 minutes. Obligatoire avant la première mission.

#### Vérification du casier judiciaire
Pour les prestataires intervenant seuls chez des particuliers, possibilité d'exiger un extrait de casier judiciaire B3.

#### Tracking de conformité des véhicules
Alertes automatiques quand un contrôle technique ou une visite périodique d'un véhicule de la flotte expire. Le véhicule est automatiquement désactivé côté dispatch.

#### Expiration de l'assurance
Alerte 30 jours avant l'expiration de l'attestation d'assurance professionnelle. Suspension automatique si non renouvelée.

---

### 4.6 B2B & Partenariats — Le Vrai Levier de Croissance

#### API Flottes entreprises
Les assurances, loueurs de voitures (Europcar, Hertz), sociétés de transport, et gestionnaires de flottes ont des véhicules en panne chaque jour. TOW&GO leur propose une API blanche pour intégrer le dispatch directement dans leurs outils internes. Prix négocié en volume, SLA garanti.

#### Widget assureur
Les assurances auto (AXA, Macif, etc.) peuvent intégrer TOW&GO dans leur app d'assistance : en cas de panne, le client clique, et la demande est envoyée dans le réseau TOW&GO. L'assurance paye directement via l'API.

#### Partenariat autoroutes (ASF, APRR, Sanef)
Les sociétés autoroutières ont l'obligation légale d'assurer le dépannage. TOW&GO peut devenir leur réseau agréé et gérer le dispatch sur leurs zones de couverture.

#### Forfaits prestataires Premium
- **Starter** : Gratuit, commission 20%
- **Pro** : 49 €/mois, commission 15%, badge vérifié, mise en avant dans le dispatch
- **Enterprise** : Tarif négocié, commission 10%, SLA 5 min garanti, tableau de bord multi-sites

---

### 4.7 Data & Intelligence

#### Tableau de bord analytique admin
Carte de chaleur des zones à forte demande. Créneaux horaires les plus actifs. Pannes les plus fréquentes par région et saison. Permet aux prestataires de mieux positionner leur flotte.

#### Prédiction de demande
IA entraînée sur les historiques : avant un pont, une tempête, ou un grand départ en vacances, le système anticipe les zones sous tension et alerte les prestataires pour qu'ils se positionnent.

#### Rapport mensuel automatique prestataire
Email automatique chaque 1er du mois : résumé des missions, revenus, note moyenne, comparaison avec le mois précédent, classement dans la zone.

---

### 4.8 Fonctionnalités Différenciantes — Ce Qu'Uber n'a Pas

#### Mode "Ma mécanique" (valeur ajoutée unique)
Après la mission, le rapport du chauffeur est partagé avec le client. Le client peut le transmettre à son garagiste. Historique de toutes les interventions sur le véhicule. Fiche véhicule complète (comme un carnet d'entretien numérique).

#### TOW&GO Business — Gestion multi-sites
Un groupe de dépannage avec 10 dépôts dans toute la France gère tout depuis une interface unique : flotte, chauffeurs, missions, revenus par site, performances. Impossible aujourd'hui avec les outils existants.

#### Système de garde / astreinte planifié
Le prestataire définit un calendrier de garde : qui est d'astreinte quelle nuit, quel weekend. Le dispatch envoie les notifications directement au chauffeur d'astreinte sans intervention de l'admin.

#### Marketplace de pièces détachées
Après une panne, si la voiture ne peut pas être réparée sur place, le chauffeur commande les pièces directement depuis l'app. Intégration avec des grossistes pièces (LKQ, AD, Eurorepar). Livraison possible sur site.

#### Communauté prestataires
Forum privé entre prestataires : partage d'astuces, signalement de zones dangereuses, achat/vente de matériel entre professionnels.

---

## 5. Roadmap Suggérée

| Priorité | Fonctionnalité | Impact | Effort |
|---|---|---|---|
| 🔴 P0 | Suivi live chauffeur sur carte | Très élevé | Moyen |
| 🔴 P0 | Paiement in-app Stripe | Très élevé | Moyen |
| 🔴 P0 | Notifs push (ETA, arrivée) | Élevé | Faible |
| 🟠 P1 | Chat in-app mission | Élevé | Moyen |
| 🟠 P1 | Notation bidirectionnelle | Élevé | Faible |
| 🟠 P1 | KYC prestataire automatisé | Élevé | Moyen |
| 🟡 P2 | Prix dynamique (surge) | Élevé | Élevé |
| 🟡 P2 | Partenariat assureurs (API) | Très élevé | Élevé |
| 🟡 P2 | Navigation GPS intégrée | Moyen | Faible |
| 🟢 P3 | IA de matching véhicule | Élevé | Élevé |
| 🟢 P3 | Marketplace pièces | Moyen | Très élevé |
| 🟢 P3 | Mode garde planifié | Moyen | Moyen |

---

## 6. Modèle Économique

| Source | Détail |
|---|---|
| **Commission par mission** | 20% sur chaque mission (déjà implémenté dans la formule) |
| **Abonnements prestataires** | Pro 49€/mois, Enterprise sur devis |
| **API B2B** | Licence mensuelle par partenaire (assurances, flottes) |
| **Surge pricing** | Majoration variable en cas de forte demande |
| **Assurance mission** | Marge sur la prime d'assurance intégrée |

---

## 7. Avantage Concurrentiel vs Uber / Concurrents

| Critère | Uber (si existant) | Dépanneurs classiques | **TOW&GO** |
|---|---|---|---|
| Dispatch automatique | ✅ | ❌ Centre d'appel | ✅ |
| Suivi temps réel | ✅ | ❌ | ✅ (en cours) |
| Gestion flotte multi-véhicules | ❌ | ❌ | ✅ |
| Comptes chauffeurs individuels | ✅ | ❌ | ✅ |
| Mode patrouille + géofence | ❌ | ❌ | ✅ |
| Documents légaux intégrés | ❌ | ❌ | ✅ |
| Double dispatch admin + chauffeur | ❌ | ❌ | ✅ |
| Tarification transparente côté client | ✅ | ❌ | ✅ |
| B2B API assureurs | ❌ | Partiel | Roadmap P1 |
| Bilingue FR/EN | ❌ | ❌ | ✅ |

---

*TOW&GO — En panne ? On arrive.* 🚛🔶
