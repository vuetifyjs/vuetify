// what is left of the format once the characters already on screen are struck off it,
// the mask having padded sections the display has not caught up with yet
export function remainingHint (masked: string, hint: string, shown: string) {
  const digitsLeft = (value: string, from: number) => /^\d*/.exec(value.slice(from))![0].length
  let at = 0
  let read = 0

  while (at < masked.length && read < shown.length) {
    const maskedLeft = digitsLeft(masked, at)
    const shownLeft = digitsLeft(shown, read)

    // the mask can cap a section without changing its width, e.g. 02/31 is read as 02/29
    if (masked[at] === shown[read] || (maskedLeft && maskedLeft === shownLeft)) {
      at++
      read++
    } else if (maskedLeft > shownLeft) {
      at++
    } else {
      return ''
    }
  }

  let left = masked.slice(at) + hint

  for (const char of shown.slice(read)) {
    const next = left.indexOf(char)
    if (next < 0) return ''
    left = left.slice(next + 1)
  }

  return left
}
