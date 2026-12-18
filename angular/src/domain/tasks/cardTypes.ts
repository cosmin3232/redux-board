export const cardTypes = ['bug', 'epic', 'story'] as const

export function isCardType(label: string): label is (typeof cardTypes)[number] {
  return cardTypes.some((type) => type === label)
}
