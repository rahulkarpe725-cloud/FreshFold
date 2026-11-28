

export function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export function avatarTone(name: string) {
  const tones = ['plum', 'mint', 'peach', 'blue', 'gold', 'rose']
  const value = name.split('').reduce((sum, character) => sum + character.charCodeAt(0), 0)
  return tones[value % tones.length]
}
