// Usernames: letters, numbers and _, no real first names, and only one person per name.

export const USERNAME_MIN = 3
export const USERNAME_MAX = 20

const SHAPE = /^[A-Za-z0-9_]+$/

// The most common first names in the US. Someone called "Jordan" can still be "JordanOfFries".
const FIRST_NAMES = new Set(
  `aaron abby abigail adam adrian aiden alan alex alexa alexander alexandra alexis alice alicia allison alyssa amanda amber amy ana andrea andrew
  angel angela angelica anna anne anthony antonio april aria ariana ashley audrey austin ava avery bailey barbara beth betty blake bobby brad bradley brandon
  brenda brian brianna brittany brooke bruce bryan caleb cameron carl carla carlos carol caroline carolyn carrie casey cassandra catherine chad charles charlie
  charlotte chase chelsea cheryl chloe chris christian christina christine christopher cindy claire cody cole colin connor corey courtney craig crystal
  curtis cynthia dakota dale dan dana daniel danielle danny darren dave david dawn deborah debra denise dennis derek derrick diana diane diego dominic donald
  donna doris dorothy doug douglas dylan edward elena eli elijah elizabeth ella ellen emily emma eric erica erika erin ethan eugene eva evan evelyn faith
  felicia fernando frances francisco frank fred gabriel gabriella gary gavin george gerald gina gloria grace grant greg gregory hailey hannah harold harry
  hayden heather heidi helen henry holly hunter ian isaac isabel isabella isaiah ivan jack jackie jackson jacob jacqueline jada jade jake james jamie jane janet
  janice jared jasmine jason javier jay jeff jeffrey jen jenna jennifer jenny jeremy jerry jesse jessica jesus jill jim jimmy joan joanna joe joel john johnny
  jon jonathan jordan jorge jose joseph josh joshua joyce juan judith judy julia julian julie justin karen karla kate katelyn katherine kathleen kathryn
  kathy katie kayla keith kelly kelsey ken kenneth kevin kim kimberly kristen kristin kristina kyle lance larry laura lauren lawrence leah lee leo leon leslie
  liam lillian lily linda lindsay lindsey lisa logan lori louis lucas lucy luis luke lydia mackenzie madeline madison marcus margaret maria mariah marie
  marilyn mario marissa mark martha martin marvin mary mason matt matthew max maya megan melanie melissa melvin mia michael michaela michele michelle miguel
  mike mitchell molly monica morgan nancy natalie natasha nathan nathaniel nicholas nick nicole noah nora norman olivia omar oscar owen paige pam pamela
  patricia patrick paul paula pedro peggy peter philip phillip rachel ralph randy ray raymond rebecca renee ricardo richard rick ricky riley rob robert roberto
  robin rodney roger ronald rosa rose ross roy russell ruth ryan sabrina sam samantha samuel sandra sara sarah savannah scott sean sebastian sergio shane
  shannon sharon shaun shawn sheila shelby sherry shirley sierra sofia sophia sophie spencer stacy stephanie stephen steve steven sue summer susan suzanne
  sydney tamara tammy tanya tara taylor teresa terry theodore theresa thomas tiffany tim timothy tina todd tom tommy toni tony tracy travis trevor
  tyler valerie vanessa veronica victor victoria vincent virginia walter wanda warren wayne wendy wesley whitney will william willie wyatt xavier zachary zoe`
    .split(/\s+/)
    .filter(Boolean),
)

/** "Jordan", "jordan22" and "_Jordan_" are all just someone's first name. */
export function isFirstName(name: string): boolean {
  return FIRST_NAMES.has(name.toLowerCase().replace(/[^a-z]/g, ''))
}

export const FIRST_NAME_MESSAGE = 'That looks like a real first name. Try something sillier, like FryThief.'

/** What's wrong with a username, or null when it can be used. Being taken is checked separately. */
export function usernameProblem(name: string): string | null {
  if (name.length < USERNAME_MIN) return `Use at least ${USERNAME_MIN} characters.`
  if (name.length > USERNAME_MAX) return `Keep it to ${USERNAME_MAX} characters.`
  if (!SHAPE.test(name)) return 'Use letters, numbers and _ only. No spaces.'
  if (!/[A-Za-z]/.test(name)) return 'Add at least one letter.'
  if (isFirstName(name)) return FIRST_NAME_MESSAGE
  // The name on every anonymous case.
  if (/^_*an[o0]nym[o0]us[_\d]*$/i.test(name)) return 'That name is saved for anonymous cases. Pick another.'
  return null
}

const FRONT = ['Petty', 'Honorable', 'Salty', 'Dramatic', 'Juror', 'Chief', 'Sneaky', 'Snacky']
const BACK = ['Esq', 'OnTrial', 'Objects', 'InSession', 'ThePetty', 'Returns', 'OfFries', 'Guilty']

/** Names close to the one they wanted. Shuffled by `roll`, so asking again gives new ones. */
export function similarUsernames(wanted: string, roll: () => number = Math.random): string[] {
  const base = wanted.replace(/[^A-Za-z0-9_]/g, '').replace(/^_+|_+$/g, '') || 'Juror'
  const pick = <T>(list: T[]) => list[Math.floor(roll() * list.length)]!
  const cut = (extra: number) => base.slice(0, USERNAME_MAX - extra)
  const out = new Set<string>()
  for (let i = 0; i < 24 && out.size < 12; i++) {
    const back = pick(BACK)
    const front = pick(FRONT)
    const n = String(10 + Math.floor(roll() * 990))
    out.add([`${cut(back.length)}${back}`, `${front}${cut(front.length)}`, `${cut(n.length)}${n}`][i % 3]!)
  }
  return [...out].filter((n) => usernameProblem(n) === null)
}
