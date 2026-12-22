// Every built-in card and every night call, in Vietnamese and English.
// To change wording, edit it here: both the players' phones and the dashboard read this file.

// team: village | wolf | third.  wolfish: looks like a wolf to the Seer and wakes with the pack.
export const ROLES = {
  danlang: { team: 'village', vi: ['Dân Làng', 'Không có chức năng ban đêm. Ban ngày hãy lắng nghe, tranh luận và bỏ phiếu để tìm ra Ma Sói.'], en: ['Villager', 'No night power. By day, listen, argue and vote to find the werewolves.'] },
  tientri: { team: 'village', max: 1, vi: ['Tiên Tri', 'Mỗi đêm soi một người. Quản trò ra dấu cho bạn biết người đó có phải Sói hay không.'], en: ['Seer', 'Each night, check one player. The moderator signals whether they are a werewolf.'] },
  baove: { team: 'village', max: 1, vi: ['Bảo Vệ', 'Mỗi đêm bảo vệ một người khỏi bị Sói cắn. Không chống được bình độc.'], en: ['Guard', 'Each night, protect one player from the werewolves. Does not stop poison.'] },
  phuthuy: { team: 'village', max: 1, vi: ['Phù Thủy', 'Có một bình cứu người bị Sói cắn và một bình độc để giết một người. Mỗi bình chỉ dùng một lần cả ván.'], en: ['Witch', 'One potion saves the wolves’ victim, one poison kills a player. Each works once per game.'] },
  thosan: { team: 'village', max: 1, vi: ['Thợ Săn', 'Khi chết, dù bị cắn hay bị treo cổ, bạn được bắn chết thêm một người.'], en: ['Hunter', 'When you die, by night or by vote, you may shoot one more player.'] },
  cupid: { team: 'village', max: 1, vi: ['Cupid', 'Đêm đầu tiên ghép hai người thành một cặp. Một người chết thì người kia chết theo. Nếu cặp đôi khác phe, họ thắng khi chỉ còn hai người sống.'], en: ['Cupid', 'On the first night, pair two lovers. If one dies, so does the other. Lovers from opposing teams win as the last two alive.'] },
  cobe: { team: 'village', max: 1, vi: ['Cô Bé', 'Được hé mắt nhìn trộm khi Sói thức dậy. Nếu bị Sói bắt gặp, bạn chết thay cho nạn nhân.'], en: ['Little Girl', 'You may peek while the wolves are awake. If they catch you, you die instead of their victim.'] },
  gialang: { team: 'village', max: 1, vi: ['Già Làng', 'Có hai mạng trước Sói: lần cắn đầu tiên không chết. Nếu bị chính dân làng giết, phe Dân mất hết chức năng.'], en: ['Elder', 'You survive the first werewolf bite. If the village itself kills you, village roles lose their powers.'] },
  thangngoc: { team: 'village', max: 1, vi: ['Thằng Ngốc', 'Lần đầu bị treo cổ, bạn lật bài và được tha, nhưng từ đó mất quyền bỏ phiếu.'], en: ['Village Idiot', 'The first time you are voted out, you reveal your card and live, but lose your vote.'] },
  conqua: { team: 'village', max: 1, vi: ['Con Quạ', 'Mỗi đêm có thể đánh dấu một người. Sáng hôm sau người đó bị cộng sẵn hai phiếu.'], en: ['Raven', 'Each night you may mark one player, who starts the next vote with two votes against them.'] },
  cao: { team: 'village', max: 1, vi: ['Cáo', 'Mỗi đêm đánh hơi một người và hai người sống ngồi cạnh. Nếu không có Sói trong nhóm, bạn mất chức năng.'], en: ['Fox', 'Each night, sniff one player and their two living neighbours. If there is no wolf among them, you lose this power.'] },
  haichiem: { team: 'village', max: 2, pair: true, vi: ['Hai Chị Em', 'Đêm đầu tiên hai chị em mở mắt nhận ra nhau, biết chắc người kia thuộc phe Dân. Cần đúng hai lá.'], en: ['Two Sisters', 'On the first night you open your eyes and meet each other, so you know one ally. Needs exactly two cards.'] },
  phapsu: { team: 'village', max: 1, vi: ['Pháp Sư', 'Mỗi đêm chọn một người bị câm: họ không được nói suốt ngày hôm sau. Không chọn cùng một người hai đêm liền.'], en: ['Spellcaster', 'Each night, silence one player for the whole next day. Not the same player two nights in a row.'] },
  bansoi: { team: 'village', max: 1, vi: ['Bán Sói', 'Bạn thuộc phe Dân cho đến khi bị Sói cắn. Khi đó bạn không chết mà trở thành Sói.'], en: ['Half-Wolf', 'You are a villager until the wolves bite you. Then you do not die: you become a werewolf.'] },
  masoi: { team: 'wolf', wolfish: true, vi: ['Ma Sói', 'Mỗi đêm thức dậy cùng bầy và chọn một người để cắn. Ban ngày hãy giả làm dân làng.'], en: ['Werewolf', 'Each night, wake with the pack and choose a victim. By day, pass as a villager.'] },
  soicon: { team: 'wolf', wolfish: true, max: 1, vi: ['Sói Con', 'Thức dậy cùng bầy Sói. Nếu bạn chết, đêm kế tiếp bầy Sói được cắn hai người.'], en: ['Wolf Cub', 'You wake with the pack. If you die, the wolves take two victims the next night.'] },
  soinguyen: { team: 'wolf', wolfish: true, max: 1, vi: ['Sói Nguyền', 'Thức dậy cùng bầy Sói. Một lần duy nhất, có thể biến nạn nhân đêm đó thành Sói thay vì giết.'], en: ['Cursed Wolf', 'You wake with the pack. Once per game, turn the night’s victim into a werewolf instead of killing them.'] },
  phanboi: { team: 'wolf', max: 1, vi: ['Phản Bội', 'Bạn theo phe Sói và biết ai là Sói, nhưng Sói không biết bạn. Tiên Tri soi bạn không ra Sói.'], en: ['Minion', 'You are on the wolves’ team and know who they are, but they do not know you. The Seer does not see you as a wolf.'] },
  soitrang: { team: 'third', wolfish: true, max: 1, vi: ['Sói Trắng', 'Thức dậy cùng bầy Sói, nhưng cứ hai đêm lại được giết một Sói khác. Thắng khi là người sống sót cuối cùng.'], en: ['White Wolf', 'You wake with the pack, but every second night you may kill another wolf. You win as the last one alive.'] },
  thoisao: { team: 'third', max: 1, vi: ['Thổi Sáo', 'Mỗi đêm mê hoặc hai người. Thắng khi mọi người còn sống đều đã bị mê hoặc.'], en: ['Piper', 'Each night, charm two players. You win when everyone else alive is charmed.'] },
  chandoi: { team: 'third', max: 1, vi: ['Chán Đời', 'Bạn chỉ thắng nếu bị dân làng bỏ phiếu treo cổ.'], en: ['Tanner', 'You win only if the village votes you out.'] },
  ketrom: { team: 'third', max: 1, vi: ['Kẻ Trộm', 'Đêm đầu tiên xem hai lá bài dư và có thể đổi lấy một lá. Nếu cả hai đều là Sói thì bắt buộc phải đổi. Bộ bài cần thêm hai lá.'], en: ['Thief', 'On the first night, look at two spare cards and you may take one. If both are wolves you must take one. The deck needs two extra cards.'] },
};

// Night calls, in calling order. `role` is the card that must be in the deck.
// when: first | every | even.  pick: how many players the moderator taps.
export const STEPS = [
  { id: 'thief', role: 'ketrom', when: 'first', vi: ['Kẻ Trộm', 'Kẻ Trộm ơi, dậy đi. Đây là hai lá bài dư. Bạn có muốn đổi không?', 'Kẻ Trộm ơi, ngủ đi.'], en: ['Thief', 'Thief, wake up. Here are the two spare cards. Will you take one?', 'Thief, go back to sleep.'] },
  { id: 'cupid', role: 'cupid', when: 'first', pick: 2, exact: true, vi: ['Cupid', 'Cupid ơi, dậy đi. Bạn muốn ghép đôi hai người nào?', 'Cupid ơi, ngủ đi.'], en: ['Cupid', 'Cupid, wake up. Which two players will fall in love?', 'Cupid, go back to sleep.'] },
  { id: 'lovers', role: 'cupid', when: 'first', vi: ['Cặp đôi', 'Tôi sẽ chạm vào hai người được ghép đôi. Hai bạn mở mắt và nhìn nhau.', 'Cặp đôi ơi, ngủ đi.'], en: ['The lovers', 'I will tap the two lovers. Open your eyes and look at each other.', 'Lovers, go back to sleep.'] },
  { id: 'sisters', role: 'haichiem', when: 'first', vi: ['Hai Chị Em', 'Hai Chị Em ơi, dậy đi và nhận mặt nhau.', 'Hai Chị Em ơi, ngủ đi.'], en: ['Two Sisters', 'Sisters, wake up and recognise each other.', 'Sisters, go back to sleep.'] },
  { id: 'guard', role: 'baove', when: 'every', pick: 1, vi: ['Bảo Vệ', 'Bảo Vệ ơi, dậy đi. Đêm nay bạn muốn bảo vệ ai?', 'Bảo Vệ ơi, ngủ đi.'], en: ['Guard', 'Guard, wake up. Who will you protect tonight?', 'Guard, go back to sleep.'] },
  { id: 'wolves', role: '*wolf', when: 'every', pick: 1, vi: ['Ma Sói', 'Sói ơi, dậy đi. Đêm nay Sói muốn cắn ai?', 'Sói ơi, ngủ đi.'], en: ['Werewolves', 'Werewolves, wake up. Who will you kill tonight?', 'Werewolves, go back to sleep.'] },
  { id: 'infect', role: 'soinguyen', when: 'every', vi: ['Sói Nguyền', 'Sói Nguyền ơi, dậy đi. Bạn có muốn biến nạn nhân thành Sói không?', 'Sói Nguyền ơi, ngủ đi.'], en: ['Cursed Wolf', 'Cursed Wolf, wake up. Will you turn the victim into a werewolf?', 'Cursed Wolf, go back to sleep.'] },
  { id: 'white', role: 'soitrang', when: 'even', pick: 1, vi: ['Sói Trắng', 'Sói Trắng ơi, dậy đi. Bạn có muốn giết một con Sói khác không?', 'Sói Trắng ơi, ngủ đi.'], en: ['White Wolf', 'White Wolf, wake up. Will you kill another wolf?', 'White Wolf, go back to sleep.'] },
  { id: 'minion', role: 'phanboi', when: 'first', vi: ['Phản Bội', 'Sói vẫn nhắm mắt và giơ ngón cái lên. Phản Bội ơi, dậy đi và nhìn xem ai là Sói.', 'Phản Bội ơi, ngủ đi. Sói hạ tay xuống.'], en: ['Minion', 'Wolves, keep your eyes closed and raise a thumb. Minion, wake up and see who the wolves are.', 'Minion, go back to sleep. Wolves, lower your thumbs.'] },
  { id: 'seer', role: 'tientri', when: 'every', pick: 1, vi: ['Tiên Tri', 'Tiên Tri ơi, dậy đi. Đêm nay bạn muốn soi ai?', 'Tiên Tri ơi, ngủ đi.'], en: ['Seer', 'Seer, wake up. Who do you want to check?', 'Seer, go back to sleep.'] },
  { id: 'fox', role: 'cao', when: 'every', pick: 1, vi: ['Cáo', 'Cáo ơi, dậy đi. Bạn muốn đánh hơi quanh ai?', 'Cáo ơi, ngủ đi.'], en: ['Fox', 'Fox, wake up. Around whom do you want to sniff?', 'Fox, go back to sleep.'] },
  { id: 'witch', role: 'phuthuy', when: 'every', vi: ['Phù Thủy', 'Phù Thủy ơi, dậy đi. Đây là người bị cắn đêm nay. Bạn có muốn cứu không? Bạn có muốn dùng bình độc không?', 'Phù Thủy ơi, ngủ đi.'], en: ['Witch', 'Witch, wake up. This is tonight’s victim. Will you save them? Will you poison anyone?', 'Witch, go back to sleep.'] },
  { id: 'silence', role: 'phapsu', when: 'every', pick: 1, vi: ['Pháp Sư', 'Pháp Sư ơi, dậy đi. Bạn muốn làm ai bị câm?', 'Pháp Sư ơi, ngủ đi.'], en: ['Spellcaster', 'Spellcaster, wake up. Who will you silence?', 'Spellcaster, go back to sleep.'] },
  { id: 'raven', role: 'conqua', when: 'every', pick: 1, vi: ['Con Quạ', 'Quạ ơi, dậy đi. Bạn muốn đánh dấu ai?', 'Quạ ơi, ngủ đi.'], en: ['Raven', 'Raven, wake up. Who will you mark?', 'Raven, go back to sleep.'] },
  { id: 'piper', role: 'thoisao', when: 'every', pick: 2, vi: ['Thổi Sáo', 'Thổi Sáo ơi, dậy đi. Bạn muốn mê hoặc hai người nào?', 'Thổi Sáo ơi, ngủ đi.'], en: ['Piper', 'Piper, wake up. Which two players will you charm?', 'Piper, go back to sleep.'] },
  { id: 'charmed', role: 'thoisao', when: 'every', vi: ['Người bị mê hoặc', 'Tôi sẽ chạm vào những người bị mê hoặc. Các bạn mở mắt và nhìn nhau.', 'Những người bị mê hoặc ơi, ngủ đi.'], en: ['The charmed', 'I will tap the charmed players. Open your eyes and look at each other.', 'Charmed players, go back to sleep.'] },
];

export const DEFAULT_RULES = {
  reveal: false,      // show a dead player's card to everyone
  callDead: true,     // keep calling roles whose owner is dead
  guardRepeat: false, // Guard may protect the same player two nights running
  witchBoth: true,    // Witch may use both potions in one night
  elderCurse: true,   // village powers are lost if the village kills the Elder
  showDeck: true,     // players can see which cards are in the deck
};
