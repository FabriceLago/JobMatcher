# Product Requirements Document (PRD) — Job Matcher Suisse
**Système Expert de Matching d'Emploi à 100%, d'Apprentissage Continu et de Génération de Candidatures en Romandie**

---

## 1. Résumé Exécutif & Vision Produit

### 1.1. Énoncé de Vision
*Job Matcher Suisse* est la première plateforme SaaS d'ingénierie de carrière conçue exclusivement pour les cadres, spécialistes et demandeurs d'emploi en Suisse romande (avec un ancrage prioritaire sur le canton de Vaud et le bassin lémanique).

La plateforme élimine le bruit des agrégateurs généralistes en appliquant une règle de **matching strict à 100%**, un filtrage intransigeant excluant les intermédiaires (cabinets de recrutement), une conformité géographique stricte (rayon de 20-30 km autour de Lausanne), et un alignement réglementaire suisse (LACI, exigences ORP Vaud, nLPD).

### 1.2. Problématique Métier
* **Saturation des cabinets de placement** : Plus de 45% des offres publiées sur les portails traditionnels sont des mandats intermédiaires ou des annonces « fantômes » captant des profils sans poste réel.
* **Complexité des dossiers suisses** : Les employeurs directs exigent des dossiers en 3 volets (CV adapté, lettre de motivation personnalisée, email d'introduction soigné) et une posture salariale spécifique (« Option C : À discuter »).
* **Contraintes administratives de l'assurance-chômage (LACI / ORP)** : Les demandeurs d'emploi vaudois doivent justifier mensuellement de 8 à 12 recherches sérieuses d'emploi sous peine de jours de suspension d'indemnités.
* **Déficit d'entraînement aux entretiens helvétiques** : Les entretiens en Suisse romande privilégient la culture du consensus, la précision opérationnelle et la structure STAR.

---

## 2. Personas Cibles

| Persona | Profil type | Besoins critiques | Valeur apportée par Job Matcher |
| :--- | :--- | :--- | :--- |
| **Marc (Cadre en transition)** | Chef de projet IT Senior, 12 ans d'expérience, Lausanne | Filtrage 100% adéquation, dossiers ultra-qualitatifs, posture salariale suisse. | Gain de 15h/semaine, candidatures ciblées sans intermédiaires, dossiers 3 volets. |
| **Sarah (Bénéficiaire ORP)** | Spécialiste Marketing, 5 ans d'expérience, Morges | Preuves officielles conformes pour son conseiller ORP, cadence de postulation régulière. | Journal ORP LACI Vaud officiel certifié, export paysage A4 en 1 clic. |
| **Alexandre (Ingénieur EPFL)** | Développeur Cloud, jeune diplômé ou confirmé, Ecublens | Détection des postes dans les entreprises directes (EPFL, Logitech, Vaudoise). | Radar de scraping direct, analyseur d'écarts de compétences avec Option B. |

---

## 3. Architecture Technique & Sécurité

### 3.1. Pile Technologique
* **Frontend** : React 19, TypeScript 5.8, Tailwind CSS v4, Lucide Icons, jsPDF.
* **Build & Bundler** : Vite 8 avec moteur Rolldown haute performance.
* **Backend** : Node.js avec Express, architecture API REST proxy sécurisée.
* **Intelligence Artificielle** : Google Gemini 3.8 Flash multimodal (`@google/genai` SDK) pour le parsing de CV, l'analyse des offres, la génération de lettres et le coaching d'entretiens.
* **Base de Données & Auth** : Google Cloud Firestore multi-tenant avec isolation stricte des utilisateurs (`/users/{userId}`) et Firebase Authentication.
* **PWA & Offline** : Service Worker Workbox, Web App Manifest, fonctionnement Local-First avec circuit breaker de quota.
* **Paiements Suisses** : Passerelle Stripe PCI-DSS et QR-Facture Suisse conforme aux normes SIX Interbank Clearing.

### 3.2. Architecture de Données Multi-Tenant
```
/users/{userId}
  ├── profiles/main           (Profil Maître, CV extrait, compétences structurées)
  ├── jobs/{jobId}            (Pipeline des offres personnalisées & dossiers)
  ├── dailyReports/{reportId} (Synthèses matinales 8h00)
  ├── orpEntries/{entryId}    (Preuves officielles de recherches d'emploi ORP)
  └── invoices/{invoiceId}    (Factures & attestations fiscales déductibles)
```

---

## 4. Spécifications Fonctionnelles Détaillées

### 4.1. Module 1 : Profil Maître & Parsing CV Multimodal
* Téléversement de fichiers PDF ou Word (.docx).
* Extraction multimodale par IA Gemini : coordonnées suisses, titre de poste visé, années d'expérience, compétences clés (méthodologies, outils, management).
* Stockage permanent en Profil Maître réutilisable sans ré-encodage.

### 4.2. Module 2 : Moteur de Scoring & Filtrage Strict 100%
* **Règle de Territorialité Vaud** : Rayon de 20-30 km autour de Lausanne (Lausanne, Morges, Vevey, Montreux, Yverdon, Nyon).
* **Filtre Anti-Cabinet** : Détection et exclusion automatique des intermédiaires (Michael Page, Hays, Adecco, etc.) pour ne retenir que les employeurs directs.
* **Filtre Juridique** : Détection des exigences d'accès de sécurité suisse (nationalité helvétique exclusive, CSP secret 2).
* **Posture Salariale Suisse** : Recommandation systématique de la posture élégante « Option C : Salaire à discuter lors des entretiens ».

### 4.3. Module 3 : Système d'Arbitrage Option B & Apprentissage Continu
* Lorsque le matching est entre 85% et 99%, le système isole les compétences manquantes ou divergentes.
* L'utilisateur peut arbitrer : « Oui, je maîtrise », « Non », ou « Expérience partielle ».
* Dès validation, la compétence est intégrée à la mémoire permanente du Profil Maître et le score passe à 100%.

### 4.4. Module 4 : Générateur de Dossiers de Candidature 3 Volets
* **Volet 1 : CV Ciblé Suisse** (mise en avant des mots-clés exacts de l'offre).
* **Volet 2 : Lettre de Motivation Suisse** (style professionnel direct, 3 paragraphes : Vous, Moi, Nous).
* **Volet 3 : Email d'accompagnement RH** avec bouton direct `mailto:` pré-rempli.
* Export PDF haute fidélité aux normes typographiques suisses.

### 4.5. Module 5 : Radar d'Offres Directes en Romandie
* Détection automatique des opportunités publiées sur Jobup.ch, Indeed.ch, LinkedIn Jobs et portails carrières romands.
* Ingestion en un clic dans le pipeline avec dédoublonnage automatique par empreinte cryptographique.

### 4.6. Module 6 : Simulateur & Coach d'Entretiens d'Embauche Suisses
* Génération de 5 questions sur-mesure basées sur l'offre et l'entreprise ciblée.
* Questions orientées culture du consensus, prétentions salariales et discrétion professionnelle.
* Évaluation en direct de la réponse du candidat avec débriefing STAR et Fiche antisèche PDF téléchargeable.

### 4.7. Module 7 : Journal Officiel de Recherches d'Emploi ORP / LACI Vaud
* Registre exhaustif des démarches de recherche d'emploi conforme aux exigences de l'assurance-chômage vaudoise.
* Suivi des relances et des résultats.
* **Export PDF officiel au format A4 Paysage** certifié prêt à remettre au conseiller ORP + export tableur CSV.

### 4.8. Module 8 : Rapport Exécutif Quotidien à 8h00
* Rituel matinal synthétisant les priorités de la journée : dossiers prêts à l'envoi, arbitrages Option B en attente, relances à effectuer.

### 4.9. Module 9 : Tunnel de Vente & Monétisation en Francs Suisses (CHF)
* **Essai Gratuit 7 Jours** activé par défaut.
* **Abonnement Standard Lausanne** : CHF 39.- / mois (ou CHF 31.-/m en annuel).
* **Abonnement Pro Romandie Élite** : CHF 69.- / mois (ou CHF 55.-/m en annuel).
* **Calculateur de Rentabilité (ROI)** interactif avec projection de salaire et simulation de gain.
* **Moyens de paiement** : Carte bancaire / Twint et QR-Facture Suisse officielle (SIX Interbank).
* **Déductibilité Fiscale Vaud** : Quittance émise sous l'art. 33 LIFD et art. 37 LI-VD.

### 4.10. Module 10 : PRD Vidéo Interactif & Diaporama PowerPoint (.pptx)
* **Double mode d'affichage** : Lecteur vidéo synchronisé et Diaporama 16:9 haute fidélité aux couleurs suisses.
* **Synthèse vocale multimodale** : Narration vocale française via Web Speech API calée sur le minutage des chapitres.
* **Export Microsoft PowerPoint (.pptx)** natif généré via pptxgenjs avec diapositives titrées, métriques et notes de l'orateur.
* **Export Markdown (.md)** complet téléchargeable ou copiable en 1 clic.

### 4.11. Module 11 : Export Windows Coursera & Déploiement Local
* **Extraction automatisée** vers le dossier Windows : `C:\Users\fabri\Desktop\Coursera\SaaS_Coursea`.
* **Générateur d'archive ZIP** complète (code source, serveur Node/Express, configuration, assets).
* **Script PowerShell en 1 clic** (`Expand-Archive`) pour installation sans effort sur PC Windows.

### 4.12. Module 12 : Moteur d'Animations & Expérience Utilisateur Attractive
* **Micro-interactions soignées** : Cartes interactives, hover-lift, badges pulsants et transitions fluides.
* **Indicateurs visuels suisses** : Jauges de scoring 100%, alertes de délai de rétractation et détection des doublons.

---

## 5. Indicateurs de Performance (KPIs) & Métriques de Succès

| Métrique | Objectif Produit | Impact Candidat |
| :--- | :--- | :--- |
| **Taux de Conversion Entretien** | > 28% sur les dossiers envoyés | 3x supérieur à la moyenne du marché |
| **Temps moyen de postulation** | < 4 minutes par dossier complet | Réduction de 85% du temps administratif |
| **Conformité ORP / Zéro Sanction** | 100% de dossiers ORP validés | Zéro jour de pénalité de caisse chômage |
| **Conversion Tunnel de Vente** | > 14% de passage de l'essai au forfait Pro | Modèle économique pérenne en CHF |

---

## 6. Conformité Réglementaire & Sécurité
* **nLPD (Nouvelle loi fédérale suisse sur la protection des données)** : Données candidat isolées, pas de revente ni de partage avec des tiers.
* **TVA Suisse** : Mention obligatoire du numéro IDE / TVA (CHE-412.890.312 TVA) et taux légal de 8.1%.
* **Normes Bancaires SIX** : Génération de QR-Factures avec IBAN suisse et référence BVR valide.

---

## 7. Guide Pratique — Emplacement des Fichiers & Dossiers Générés

### Où trouver le fichier PowerPoint (`.pptx`) ?
1. **Dossier local de votre ordinateur** : Par défaut, votre navigateur enregistre le fichier dans votre dossier **`Téléchargements`** (ou `Downloads`) :
   * Chemin Windows standard : `C:\Users\fabri\Downloads\Job_Matcher_Suisse_PRD_Presentation.pptx`
2. **Dans votre navigateur web** : Cliquez sur l'icône de téléchargement en haut à droite (ou raccourci **`Ctrl + J`** sous Windows, **`Cmd + Shift + J`** sous Mac) puis cliquez sur « Afficher dans le dossier ».
3. **Ouverture du fichier** : Double-cliquez pour l'ouvrir directement dans **Microsoft PowerPoint**, ou importez-le dans **Google Slides**, **LibreOffice Impress** ou **Keynote**.

### Où trouver le dossier du projet Coursera ?
* **Chemin cible sur votre PC Windows** : `C:\Users\fabri\Desktop\Coursera\SaaS_Coursea`
* **Pour y installer le projet** : Cliquez sur le bouton rouge **« Export Windows Coursera »** dans la barre supérieure de l'application, téléchargez le ZIP puis collez la commande PowerShell fournie.
