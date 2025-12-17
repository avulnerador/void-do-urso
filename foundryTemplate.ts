export const FOUNDRY_ACTOR_TEMPLATE = {
  name: "New Monster",
  type: "adversary",
  img: "icons/svg/mystery-man.svg",
  system: {
    type: "standard",
    difficulty: 12,
    damageThresholds: {
      major: 0,
      severe: 0
    },
    resources: {
      hitPoints: {
        value: 0,
        max: 1,
        isReversed: true
      },
      stress: {
        value: 0,
        max: 1,
        isReversed: true
      }
    },
    resistance: {
      physical: { resistance: false, immunity: false, reduction: 0 },
      magical: { resistance: false, immunity: false, reduction: 0 }
    },
    notes: "", 
    biography: {
        value: "",
        public: ""
    },
    experiences: {},
    attack: {
      name: "Attack",
      range: "melee",
      type: "attack", 
      roll: {
        bonus: 0,
        type: "attack",
        diceRolling: {
            dice: "d20",
            multiplier: "flat",
            flatMultiplier: 1,
            compare: null,
            treshold: null
        }
      },
      damage: {
        parts: [] 
        // Example structure for parts will be: 
        // { value: { multiplier: "flat", flatMultiplier: 1, dice: "d6", bonus: 0, custom: {...} }, type: ["physical"] }
      }
    }
  },
  items: [],
  effects: [],
  flags: {
    exportSource: {
      world: "daggerheart-generator",
      system: "daggerheart",
      coreVersion: "11.315",
      systemVersion: "1.3.2"
    }
  },
  prototypeToken: {
    name: "New Monster",
    displayName: 0,
    actorLink: false,
    texture: {
      src: "icons/svg/mystery-man.svg"
    },
    bar1: { attribute: "resources.hitPoints" },
    bar2: { attribute: "resources.stress" }
  },
  _stats: {
    systemId: "daggerheart",
    systemVersion: "1.3.2",
    coreVersion: "11.315"
  }
};