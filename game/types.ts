/**
 * Types du domaine. Aucun import React ici : le moteur doit rester utilisable
 * en dehors du navigateur (tests, futur serveur, IA...).
 */

/* ------------------------------------------------------------------ */
/* Dés                                                                 */
/* ------------------------------------------------------------------ */

export type DiceFace = 'SWORD' | 'SHIELD' | 'FLAME' | 'FOCUS' | 'SKULL' | 'LOCK';

/**
 * `available` : dans le pool du tour.
 * `consumed`  : engagé dans un combo ou payé comme coût — revient au lancer suivant.
 * `reserved`  : mis de côté, conserve sa face, ni relancé ni résolu ce tour.
 * L'état `locked` du cahier des règles est dérivé de la face 🔒 (voir `isLocked`)
 * pour qu'il ne puisse jamais se désynchroniser du dé.
 */
export type DieStatus = 'available' | 'consumed' | 'reserved';

export interface Die {
  id: string;
  face: DiceFace;
  status: DieStatus;
  /** Coché par le joueur pendant la phase de relance. */
  markedForReroll: boolean;
  /** Incrémenté à chaque changement de face — sert de clé d'animation à l'UI. */
  rollNonce: number;
  /**
   * 💀 exilé par le Nécromancien : occupe une place de réserve jusqu'à la fin
   * de la partie et inflige 1 PV par tour à son porteur. Ne peut pas en sortir.
   */
  exiled?: boolean;
}

/* ------------------------------------------------------------------ */
/* Classes                                                             */
/* ------------------------------------------------------------------ */

export type ClassId =
  | 'BERSERKER'
  | 'GUARDIAN'
  | 'PYROMANCER'
  | 'ARCANIST'
  | 'NECROMANCER'
  | 'THIEF';

/**
 * Tout ce qui différencie une classe d'une autre. Ajouter une classe =
 * ajouter un profil ici, aucun `if (classId === ...)` ailleurs dans le code.
 */
export interface CharacterClass {
  id: ClassId;
  name: string;
  /** Nom de fichier des visuels : public/portraits/<slug>.png */
  slug: string;
  emoji: string;
  affinity: DiceFace;
  tagline: string;
  /** Lignes de règles affichées dans l'UI (aide-mémoire joueur). */
  rules: string[];
  /** Dégâts par ⚔️ utilisé. */
  swordDamage: number;
  /** Défense par 🛡️ utilisé. */
  shieldValue: number;
  /** true = les 🔥 forment une attaque autonome (paliers). false = simple bonus sur une attaque avec ⚔️. */
  fireSolo: boolean;
  /**
   * Ce que permet un ✨.
   * `selfReroll` : le dé ✨ se relance lui-même, gratuitement, sans être consommé.
   * `shift` : à la place, il est consommé pour décaler un autre dé (Arcaniste).
   */
  focusMode: 'selfReroll' | 'shift';
  /** Immunisé aux 💀 restants en fin de tour. */
  immuneToSkull: boolean;
  /** Peut transformer un dé adverse en 💀. */
  canCurse: boolean;
  /** Peut échanger des dés avec l'adversaire via 🔒. */
  canSwap: boolean;
}

/* ------------------------------------------------------------------ */
/* Joueurs                                                             */
/* ------------------------------------------------------------------ */

export type PlayerId = 'P1' | 'P2';

export interface Player {
  id: PlayerId;
  name: string;
  classId: ClassId;
  hp: number;
  dice: Die[];
  /** Dégâts accumulés ce tour, appliqués à la résolution. */
  pendingDamage: number;
  /** Défense accumulée ce tour, remise à zéro à la résolution. */
  defense: number;
  /** Relances partielles gratuites restantes ce tour. */
  rerollsLeft: number;
  /** Actions validées ce tour, dans l'ordre. */
  committed: CommittedAction[];
  /** Combos préparés ce tour ; leurs effets s'appliquent à la résolution. */
  combos: PreparedCombo[];
}

/* ------------------------------------------------------------------ */
/* Combos                                                              */
/* ------------------------------------------------------------------ */

export type ComboId =
  | 'RESTORE'
  | 'RIPOSTE'
  | 'PRECISE_STRIKE'
  | 'EMBER_WALL'
  | 'CURSED_ARMOR'
  | 'BLOOD_SACRIFICE'
  | 'FATE_CORRUPTION'
  | 'TRANSMUTATION'
  | 'CURSED_FLAME';

/** Définition d'un combo. Toutes les valeurs sont dans game/combos.ts. */
export interface ComboDef {
  id: ComboId;
  name: string;
  /** Paire de faces, dans n'importe quel ordre. */
  faces: [DiceFace, DiceFace];
  detail: string;
  attack: number;
  defense: number;
  /** PV rendus, plafonnés au maximum. */
  heal: number;
  /** PV perdus par le lanceur, en dégât direct. */
  selfDirect: number;
  /** Dégâts directs infligés à l'adversaire. */
  enemyDirect: number;
  /** Défense retirée à l'adversaire pour cette résolution. */
  enemyDefenseDown: number;
  /** Dégâts rendus si le lanceur subit une attaque normale. */
  riposte: number;
  /** Dégâts infligés si l'adversaire attaque. */
  burn: number;
  /** Cible à désigner ; l'effet est exécuté immédiatement, pas à la résolution. */
  target: 'none' | 'ownDie' | 'enemyDie';
}

/** Combo préparé pendant le tour : les deux dés sont consommés. */
export interface PreparedCombo {
  id: number;
  comboId: ComboId;
  name: string;
  detail: string;
  faces: [DiceFace, DiceFace];
  diceIds: string[];
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

export type ActionId =
  | 'ATTACK'
  | 'GUARD'
  | 'ILLUSION'
  | 'NECRO_EXILE'
  | 'LOCK_PICK'
  | 'COMBO';

/** De quoi l'action a besoin en plus des dés déjà sélectionnés. */
export type TargetScope = 'none' | 'ownDie' | 'enemyDie';

/**
 * Une action *proposée* pour la sélection courante. C'est un objet inerte :
 * l'UI l'affiche, le moteur l'exécute. Recalculé à chaque changement de sélection.
 */
export interface ActionOffer {
  id: ActionId;
  /** Renseigné quand `id === 'COMBO'`. */
  comboId?: ComboId;
  /** Nom affiché, ex. « Boule de feu ». */
  label: string;
  /** Effet résumé, ex. « 5 dégâts ». */
  detail: string;
  damage: number;
  defense: number;
  targetScope: TargetScope;
  /** true = demande aussi une direction (Arcaniste). */
  needsFace: boolean;
  /** Dés du joueur engagés par cette action. */
  diceIds: string[];
}

/** Ciblage en cours : l'action est choisie, on attend le clic sur un dé. */
export interface PendingAction {
  actionId: ActionId;
  comboId?: ComboId;
  label: string;
  targetScope: TargetScope;
  needsFace: boolean;
  /** Dé cible déjà choisi (on attend alors la direction). */
  targetDieId: string | null;
  diceIds: string[];
  damage: number;
  defense: number;
}

/** L'Arcaniste choisit la face vers laquelle transformer son ✨. */
export type ShiftTarget = DiceFace;

/**
 * Action déjà validée pendant le tour, affichée dans le panneau « Vos actions ».
 * Les attaques et gardes sont annulables (elles ne font que consommer des dés) ;
 * les manipulations de dés ne le sont pas, elles ont modifié le hasard.
 */
export interface CommittedAction {
  id: number;
  actionId: ActionId;
  label: string;
  detail: string;
  damage: number;
  defense: number;
  /** Faces engagées, pour l'affichage dans la liste. */
  faces: DiceFace[];
  diceIds: string[];
  cancellable: boolean;
}

/* ------------------------------------------------------------------ */
/* Effets & journal                                                    */
/* ------------------------------------------------------------------ */

export type Effect =
  | { type: 'DAMAGE_QUEUED'; player: PlayerId; amount: number }
  | { type: 'DEFENSE_GAINED'; player: PlayerId; amount: number }
  | {
      type: 'DIE_CHANGED';
      player: PlayerId;
      dieId: string;
      from: DiceFace;
      to: DiceFace;
      cause: 'REROLL' | 'SHIFT' | 'CURSE' | 'SWAP';
    }
  | { type: 'DIE_CONSUMED'; player: PlayerId; dieId: string }
  | { type: 'HP_LOST'; player: PlayerId; amount: number; reason: 'ATTACK' | 'SKULL' };

export type LogTone = 'system' | 'damage' | 'defense' | 'magic' | 'neutral';

export interface LogEntry {
  id: number;
  round: number;
  player: PlayerId | null;
  text: string;
  tone: LogTone;
}

/* ------------------------------------------------------------------ */
/* État de jeu                                                         */
/* ------------------------------------------------------------------ */

export type Phase =
  /** Choix des classes. */
  | 'SETUP'
  /** En attente du lancer commun. */
  | 'ROLL'
  /** Relance gratuite, joueur qui ouvre la manche puis adversaire. */
  | 'REROLL'
  /** Utilisation des dés + capacités, joueur qui ouvre la manche puis adversaire. */
  | 'ACTION'
  /** Écran de résolution simultanée. */
  | 'RESOLUTION'
  | 'GAME_OVER';

export interface TurnState {
  round: number;
  phase: Phase;
  activePlayer: PlayerId;
  /** Dés du joueur actif sélectionnés pour composer une action. */
  selectedDiceIds: string[];
  /** Dés déposés dans la zone Combo par glisser-déposer. */
  comboDiceIds: string[];
  pendingAction: PendingAction | null;
  /** Relance jouée : on laisse voir les dés avant de passer la main. */
  rerollAnimating: boolean;
}

export interface PlayerResolution {
  /** Dégâts offensifs annoncés par ce joueur. */
  damageDealt: number;
  defense: number;
  /** Part des dégâts adverses absorbée par la défense. */
  blocked: number;
  /** Dégâts adverses passés au travers. */
  damageThrough: number;
  /** 💀 restés inutilisés. */
  skulls: number;
  /** PV perdus à cause des 💀 restants — ignore la défense. */
  skullDamage: number;
  /** PV perdus à cause des 💀 exilés dans sa réserve. */
  exileDamage: number;
  /** Dégâts directs reçus de l'adversaire (Flamme maudite, riposte, brûlure). */
  directTaken: number;
  /** PV payés par ses propres combos. */
  selfCost: number;
  /** PV rendus par ses soins, après plafonnement. */
  healed: number;
  /** Défense retirée par l'adversaire (Frappe précise). */
  defenseLost: number;
  /** Total subi = damageThrough + skullDamage. */
  damageTaken: number;
  hpBefore: number;
  /** PV après les dégâts offensifs, avant les 💀. */
  hpAfterOffense: number;
  hpAfter: number;
}

export interface ResolutionSummary {
  round: number;
  P1: PlayerResolution;
  P2: PlayerResolution;
}

/** PRNG sérialisable : rejouer la même seed rejoue exactement la même partie. */
export interface RngState {
  seed: number;
}

export interface GameState {
  players: Record<PlayerId, Player>;
  turn: TurnState;
  log: LogEntry[];
  nextLogId: number;
  nextActionId: number;
  rng: RngState;
  lastResolution: ResolutionSummary | null;
  winner: PlayerId | 'DRAW' | null;
}

/* ------------------------------------------------------------------ */
/* Commandes                                                           */
/* ------------------------------------------------------------------ */

export type Command =
  | { type: 'START_GAME'; p1Class: ClassId; p2Class: ClassId; seed: number }
  | { type: 'ROLL_ROUND' }
  | { type: 'TOGGLE_REROLL_MARK'; dieId: string }
  | { type: 'APPLY_REROLL' }
  | { type: 'END_REROLL' }
  | { type: 'CONFIRM_REROLL' }
  /** Expiration vérifiée d'une phase chronométrée : elle est automatiquement validée. */
  | { type: 'TIMEOUT_PHASE'; round: number; phase: 'ROLL' | 'REROLL' | 'ACTION'; playerId: PlayerId }
  | { type: 'TOGGLE_SELECT'; dieId: string }
  /** Ajoute un dé dans la zone Combo par glisser-déposer. */
  | { type: 'ADD_TO_COMBO'; dieId: string }
  | { type: 'FREE_REROLL'; dieId: string }
  /** ✨ de l'Arcaniste : ouvre directement le choix de face. */
  | { type: 'BEGIN_ILLUSION'; dieId: string }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'BEGIN_ACTION'; actionId: ActionId }
  | { type: 'CANCEL_ACTION' }
  | { type: 'PICK_TARGET'; dieId: string }
  /** Crochetage direct : un 🔒 du Voleur est déposé sur un dé adverse. */
  | { type: 'LOCK_PICK_DROP'; dieId: string; targetDieId: string }
  /** Exil direct : un 💀 du Nécromancien est déposé dans la réserve adverse. */
  | { type: 'NECRO_EXILE_DROP'; dieId: string }
  | { type: 'PICK_FACE'; face: ShiftTarget }
  | { type: 'CANCEL_COMMITTED'; committedId: number }
  | { type: 'RESERVE_DIE'; dieId: string }
  | { type: 'UNRESERVE_DIE'; dieId: string }
  | { type: 'CANCEL_COMBO'; comboId: number }
  | { type: 'END_TURN' }
  | { type: 'NEXT_ROUND' }
  | { type: 'RESTART' };
