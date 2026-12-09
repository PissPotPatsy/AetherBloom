import type { SceneSpec } from './walk';
import { INK } from './render';

/**
 * Act I's cutscenes, written as data and played by Walk.scene: the Court's offers that are not offers,
 * Maud at her window, Aubel's last line, and the first night at a Waystone. Each is built to
 * docs/CRAFT.md: one feeling, a held silence before the line that matters, the line short.
 */

/** Chapter 6: Vespera speaks to each of them by what they carry, and asks for nothing yet. Feeling: dread. */
export function courtOffers(withOdalys: boolean): SceneSpec {
  return {
    street: 'court',
    light: 'night',
    x: 46,
    party: withOdalys ? ['bryn', 'linnet', 'odalys'] : ['bryn', 'linnet'],
    title: 'CHAPTER 6 · THE DROWNED COURT',
    music: 'vespera',
    drowned: true,
    lines: [
      { quiet: true },
      { text: 'The Court of Names. The pews where you sat at the Reading are under the water now, and every lamp on the walls is dark.' },
      { wait: 1.6 },
      { text: 'Vespera stands at the altar. She does not attack. She looks at each of them in turn, as if she were reading what they carry.' },
      { who: 'VESPERA', text: 'You were named an hour before the end. You don’t owe this city a lifetime.', shot: { left: 'sera', right: 'vespera' } },
      ...(withOdalys ? [{ who: 'VESPERA', text: 'Your arm aches with people you never met.', shot: { left: 'odalys' as const, exprL: 'sad' as const, right: 'vespera' as const } }] : []),
      { who: 'VESPERA', text: 'Your Registrar wants every name kept forever. Ask her what forever weighs.', shot: { left: 'linnet', right: 'vespera' } },
      { who: 'VESPERA', text: 'You’re a long way from your salt. Nobody here will mind if you go home.', shot: { left: 'bryn', right: 'vespera' } },
      { wait: 1.8 },
      { who: 'SERA', text: 'Is that all?', shot: { left: 'sera', right: 'vespera' } },
      { who: 'VESPERA', text: 'Tonight. I’m not asking for anything yet.', shot: { left: 'sera', right: 'vespera' } },
      { quiet: false },
      { text: 'Then the bells begin.' },
    ],
  };
}

/** Chapter 8: inside the Tollhouse. Feeling: unease, gently. The Ferrymen gave up their names, and nobody made them. */
export function tollhouseHall(withOdalys: boolean): SceneSpec {
  return {
    street: 'tollhouse',
    light: 'night',
    x: 46,
    party: withOdalys ? ['bryn', 'linnet', 'ilm', 'odalys'] : ['bryn', 'linnet', 'ilm'],
    title: 'CHAPTER 8 · THE TOLLHOUSE',
    music: null,
    figures: [{ kind: 'folk', x: 112, style: { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, name: '', flip: true }],
    lines: [
      { quiet: true },
      { text: 'The Ferrymen’s hall is papered from the floor to the rafters with every name ever paid as a fare. In no order. Pinned over each other, a hundred deep.' },
      { wait: 1.4 },
      { text: 'Linnet starts to read one, out of habit, and stops. They aren’t kept to be read. They’re kept so nobody has to.' },
      { who: 'LINNET', text: 'There’s no index. There isn’t even an order.', shot: { left: 'linnet', exprL: 'sad', right: 'pell' } },
      { who: 'PELL', text: 'Order is for finding. Nobody comes here to find.', shot: { left: 'linnet', right: 'pell' } },
      { wait: 1.2 },
      { text: 'Ilm walks the length of the hall slowly, reading the walls the way he reads a street. At the end he turns round.' },
      { who: 'ILM', text: 'Every name on this river is on these walls. Not one of yours. Not one Ferryman, in all of it.', shot: { left: 'ilm', right: 'pell' } },
      { wait: 2 },
      { who: 'PELL', text: 'We’ve been asked.', shot: { left: 'ilm', right: 'pell' } },
      { wait: 1.6 },
      { quiet: false },
      { text: 'He doesn’t say who asked. Nobody in the company asks him.' },
    ],
  };
}

/** Chapter 3's end, if Sera trimmed the widow's wick in the prologue. Feeling: tenderness. */
export function maudAtHerWindow(): SceneSpec {
  return {
    street: 'row',
    light: 'night',
    x: 150,
    facing: 1,
    party: ['bryn', 'linnet', 'odalys'],
    title: "CHAPTER 3 · LAMPWRIGHTS' ROW",
    music: 'ilm',
    figures: [{ kind: 'hero', key: 'ilm', x: 178 }],
    lines: [
      { quiet: true },
      { text: 'At the widow’s house the lamp in the window still holds a glow. Someone trimmed its wick.' },
      { text: 'Ilm stops reading the Row, and reads the lamp instead.' },
      { wait: 1.6 },
      { who: 'ILM', text: 'Ellis Ferrow.', shot: { left: 'ilm', right: 'maud', exprR: 'blank' } },
      { wait: 1.2 },
      { text: 'In the window, Maud’s smooth face fills back in, for one breath.', shot: { left: 'ilm', right: 'maud', exprR: 'sad' } },
      { who: 'MAUD FERROW', text: 'Thank you. I’d forgotten what he looked like. I’d forgotten that I’d forgotten.', shot: { left: 'ilm', right: 'maud', exprR: 'sad', tearR: true } },
      { wait: 2 },
      { who: 'ILM', text: 'I know that lamp. I was there. I heard her take the breath.', shot: { left: 'ilm', right: 'maud', exprR: 'blank' } },
      { who: 'SERA', text: 'Who?', shot: { left: 'sera', right: 'maud', exprR: 'blank' } },
      { text: 'He goes back to reading the Row, and does not say.' },
    ],
  };
}

/** Chapter 4's end, when she was given her name. Feeling: loss, gently. */
export function aubelGoesOut(): SceneSpec {
  return {
    street: 'market',
    light: 'night',
    x: 140,
    party: ['bryn', 'linnet', 'odalys'],
    title: 'CHAPTER 4 · THE OIL MARKET',
    music: null,
    figures: [{ kind: 'folk', x: 160, style: { coat: INK.dust, trim: INK.lilac, head: 'bun', hair: INK.bone, apron: INK.brass, prop: 'shade' }, name: '', flip: true }],
    lines: [
      { quiet: true },
      { who: 'SERA', text: 'Aubel.', shot: { left: 'sera', right: 'aubel', exprR: 'blank' } },
      { wait: 1.4 },
      { text: 'The face comes back. It looks at the lamp in Sera’s hands, and reads it.', shot: { left: 'sera', right: 'aubel', exprR: 'calm' } },
      { who: 'MOTHER AUBEL', text: 'Oh. There it is. It suits you.', shot: { left: 'sera', exprL: 'sad', tearL: true, right: 'aubel', exprR: 'smile' } },
      { wait: 2.2 },
      { text: 'She goes out gently, into ash and cooling wax.' },
      { wait: 1.6 },
      { text: 'In the ash lies her knife.' },
    ],
  };
}

/** After Chapter 5: the first night at a Waystone. Nothing happens. Feeling: tenderness. */
export function nightWithLinnet(): SceneSpec {
  return {
    street: 'steps',
    light: 'night',
    x: 150,
    facing: 1,
    party: ['linnet'],
    title: 'A NIGHT AT THE WAYSTONE',
    music: 'sera',
    figures: [
      { kind: 'fire', x: 168 },
      { kind: 'sleeper', x: 176, ink: INK.brass },
      { kind: 'sleeper', x: 190, ink: INK.plum },
    ],
    lines: [
      { quiet: true },
      { text: 'They rest at the foot of the tower, by a lamp Sera has cut a name into. Bryn and Odalys are asleep. Linnet isn’t.' },
      { wait: 1.4 },
      { who: 'LINNET', text: 'Forty-one streets. Eleven Lamplighters. Four of us. One lamp.', shot: { left: 'sera', right: 'linnet' } },
      { who: 'SERA', text: 'You count everything.', shot: { left: 'sera', right: 'linnet' } },
      { who: 'LINNET', text: 'If I count it, it’s still there when I look up. (That isn’t how it works. I know that isn’t how it works.)', shot: { left: 'sera', right: 'linnet', exprR: 'sad' } },
      { wait: 1.6 },
      { who: 'LINNET', text: 'What were you called before? Before last night.', shot: { left: 'sera', right: 'linnet' } },
      { who: 'SERA', text: 'Nothing. The Lamplighters’ girl.', shot: { left: 'sera', right: 'linnet' } },
      { who: 'LINNET', text: 'Then I’ll write that down too. Somebody should.', shot: { left: 'sera', right: 'linnet', exprR: 'smile' } },
      { text: 'She writes it in the margin of the ledger, small, beside SERA.' },
    ],
  };
}
