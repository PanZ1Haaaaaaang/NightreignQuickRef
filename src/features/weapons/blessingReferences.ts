export const blessingReferences = __BLESSING_REFERENCES__;

export const blessingOf = (weapon: string | number) =>
  blessingReferences.find((entry) => entry.weaponId === weapon || entry.weapon === weapon);
