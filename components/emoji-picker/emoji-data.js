/**
 * Kinetic — the emoji the Emoji Picker offers: a chosen set of common ones, not all of Unicode.
 * One line per emoji: the emoji, its name, then after "|" other words that find it.
 * No skin tones or flags. Only emoji up to Emoji 13, so older phones draw them too.
 */
const GROUPS = [
  ["smileys", "Smileys", `😀 Grinning|happy smile
😄 Smile|happy joy
😁 Beaming|happy grin teeth
😅 Sweat smile|relief phew nervous
😂 Tears of joy|laugh lol funny
🤣 Rolling with laughter|rofl lol funny
😊 Blushing|happy warm thanks
🙂 Slight smile|ok fine
😉 Wink|joke
😍 Heart eyes|love
🥰 Smiling with hearts|love adore
😘 Blowing a kiss|love
😎 Cool|sunglasses
🤩 Star-struck|wow amazing
🥳 Partying|celebrate birthday
🤓 Nerd|glasses smart
🧐 Monocle|inspect look
🤔 Thinking|hmm consider
🤨 Raised eyebrow|doubt really
😐 Neutral|meh
😑 Expressionless|meh
🙄 Rolling eyes|whatever
😏 Smirk|sly
😬 Grimace|awkward oops
😌 Relieved|calm peace
😴 Sleeping|tired zzz
🥱 Yawning|tired bored
😕 Confused|unsure
🙁 Slight frown|sad
😟 Worried|concern
😮 Surprised|wow open mouth
😲 Astonished|wow shock
😳 Flushed|embarrassed
🥺 Pleading|please puppy eyes
😢 Crying|sad tear
😭 Sobbing|sad tears
😱 Screaming|fear shock
😤 Huffing|proud steam
😡 Angry|mad
🤯 Mind blown|exploding wow
🤒 Ill|sick thermometer
🤕 Hurt|bandage
🤗 Hug|thanks
🤫 Shushing|quiet secret
🤐 Zipped mouth|quiet secret
😇 Halo|angel innocent
🤖 Robot|bot automation
👻 Ghost|halloween
💀 Skull|dead
💩 Pile of poo|bad`],
  ["people", "People", `👍 Thumbs up|yes agree like approve plus one
👎 Thumbs down|no disagree dislike minus one
👌 OK hand|perfect fine
🙏 Thank you|please pray thanks folded hands
👏 Clapping|applause bravo well done
🙌 Raised hands|hooray celebrate
👋 Waving|hello hi bye
🤝 Handshake|deal agree
✌️ Victory|peace
🤞 Crossed fingers|luck hope
🤟 Love-you sign|rock
🤙 Call me|phone
💪 Strong|muscle power
👆 Pointing up|above this
👇 Pointing down|below
👈 Pointing left|back
👉 Pointing right|next
☝️ Index up|one note
✋ Raised hand|stop question
👊 Fist bump|punch
✊ Raised fist|solidarity
✍️ Writing|write sign
👀 Eyes|look see watching
🧠 Brain|smart think
🤷 Shrug|dunno unsure
🤦 Facepalm|oops
🙋 Raising a hand|question me
🙇 Bowing|sorry thanks
💁 Tipping a hand|information
🙅 Gesturing no|stop
🙆 Gesturing OK|yes
🧑‍💻 At a computer|developer code work
🧑‍🎨 Artist|design
🧑‍🏫 Teacher|training
🕵️ Detective|investigate
🥷 Ninja|stealth
🦸 Superhero|hero
👥 Two people|team group
🏃 Running|hurry rush`],
  ["nature", "Nature", `🐶 Dog|pet
🐱 Cat|pet
🦊 Fox|animal
🐻 Bear|animal
🐼 Panda|animal
🐨 Koala|animal
🦁 Lion|animal
🐸 Frog|animal
🐵 Monkey|animal
🙈 See no evil|monkey hide
🙉 Hear no evil|monkey
🙊 Speak no evil|monkey oops
🦄 Unicorn|magic
🐝 Bee|busy
🐛 Bug|error defect insect
🦋 Butterfly|change
🐌 Snail|slow
🐢 Turtle|slow
🐙 Octopus|animal
🦉 Owl|night
🐘 Elephant|big
🌱 Seedling|grow start plant
🌿 Herb|plant
🍀 Four leaf clover|luck
🌳 Tree|plant
🌵 Cactus|plant desert
🌸 Blossom|flower spring
🌻 Sunflower|flower
🍁 Maple leaf|autumn fall
🌍 Globe|world earth
🌙 Moon|night
☀️ Sun|weather sunny
⛅ Partly cloudy|weather
🌧️ Rain|weather
⚡ Lightning|fast power energy
❄️ Snowflake|cold winter
🌈 Rainbow|colour
🌊 Wave|water sea
🔥 Fire|hot great lit`],
  ["food", "Food", `☕ Coffee|break drink
🍵 Tea|drink
🧋 Bubble tea|drink boba
🥤 Cup with straw|drink soda
🍺 Beer|drink cheers
🍻 Cheers|beer drink
🥂 Clinking glasses|cheers celebrate
🍷 Wine|drink
🍎 Apple|fruit
🍌 Banana|fruit
🍊 Orange|fruit
🍋 Lemon|fruit
🍉 Watermelon|fruit
🍓 Strawberry|fruit
🥑 Avocado|fruit
🌶️ Chilli|hot spicy
🥐 Croissant|breakfast
🍞 Bread|loaf
🧀 Cheese|food
🍔 Burger|food lunch
🍟 Fries|food
🍕 Pizza|food lunch
🌮 Taco|food lunch
🍜 Noodles|ramen pho soup
🍣 Sushi|food lunch
🍚 Rice|food
🥗 Salad|food healthy
🍿 Popcorn|film watching
🍪 Cookie|snack biscuit
🍩 Doughnut|snack
🍰 Cake|dessert
🎂 Birthday cake|celebrate
🍫 Chocolate|snack
🍦 Ice cream|dessert`],
  ["activities", "Activities", `🎉 Party|tada celebrate congratulations launch
🎊 Confetti|celebrate party
🎈 Balloon|party birthday
🎁 Gift|present
🏆 Trophy|win award
🥇 First place|gold medal win
🥈 Second place|silver medal
🥉 Third place|bronze medal
🏅 Medal|award
⚽ Football|soccer sport
🏀 Basketball|sport
🎾 Tennis|sport
🏓 Table tennis|ping pong sport
🏸 Badminton|sport
🎯 Bullseye|target goal exactly
🎲 Die|dice luck game
🧩 Puzzle piece|fit solve
🎮 Game controller|play
♟️ Chess pawn|strategy
🎨 Palette|art design colour
🎬 Clapper board|film video action
🎤 Microphone|talk sing
🎧 Headphones|music focus
🎵 Musical note|music
🎸 Guitar|music
🚴 Cycling|bike sport
🏊 Swimming|sport
🧘 Meditation|calm yoga
🎟️ Ticket|event`],
  ["travel", "Travel", `🚀 Rocket|launch ship fast
✈️ Plane|flight travel
🚗 Car|drive
🚕 Taxi|cab
🚌 Bus|transport
🚲 Bicycle|bike
🛵 Scooter|motorbike
🚆 Train|transport
🚢 Ship|boat release
⛵ Sailing boat|sea
🚁 Helicopter|fly
🛸 Flying saucer|ufo
🚧 Construction|work in progress wip blocked
🚦 Traffic light|status
🛑 Stop sign|halt blocked
⚓ Anchor|ship
🗺️ Map|plan roadmap
🧭 Compass|direction
🏠 House|home
🏢 Office|work building
🏭 Factory|build production
🏥 Hospital|health
🏖️ Beach|holiday vacation
🏕️ Camping|tent
⛰️ Mountain|climb
🌅 Sunrise|morning
🌃 Night city|evening
🏁 Finish flag|done race end`],
  ["objects", "Objects", `💡 Idea|light bulb suggestion
📌 Pin|important keep
📎 Paperclip|attachment file
📝 Memo|note write
📄 Page|document file
📁 Folder|files
📅 Calendar|date schedule
📈 Chart up|growth increase
📉 Chart down|decrease drop
📊 Bar chart|data report
📋 Clipboard|list tasks
📚 Books|docs learn read
📦 Package|ship box release
📣 Megaphone|announce news
🔔 Bell|reminder notify
🔕 Bell off|mute quiet
📧 Email|mail message
📞 Phone|call
📱 Mobile phone|device
💻 Laptop|computer work
🖥️ Desktop computer|screen
⌨️ Keyboard|type
🖨️ Printer|print
📷 Camera|photo screenshot
🎥 Film camera|video record
🔍 Magnifying glass|search find
🔑 Key|access password
🔒 Locked|secure private
🔓 Unlocked|open access
🔧 Wrench|fix tool
🔨 Hammer|build tool
⚙️ Gear|settings
🧪 Test tube|experiment test
🩹 Bandage|patch fix
🔗 Link|url chain
✂️ Scissors|cut
🖊️ Pen|write sign
🖍️ Crayon|draw
⏰ Alarm clock|time deadline
⏳ Hourglass|waiting time
⌛ Time is up|done waiting
🔋 Battery|power energy
💰 Money bag|budget cost
💳 Credit card|pay billing
💎 Gem|quality diamond
🗑️ Bin|delete trash remove
🛒 Shopping cart|buy checkout`],
  ["symbols", "Symbols", `❤️ Heart|love like red
🧡 Orange heart|love
💛 Yellow heart|love
💚 Green heart|love
💙 Blue heart|love
💜 Purple heart|love
🖤 Black heart|love
🤍 White heart|love
💔 Broken heart|sad
💯 Hundred|perfect agree score
✅ Done|check yes complete tick
☑️ Ticked box|check done
✔️ Tick|check yes
❌ Cross|no wrong cancel
➕ Plus|add
➖ Minus|remove
❓ Question|help ask
❗ Exclamation|important urgent
‼️ Double exclamation|urgent important
⚠️ Warning|careful risk
⛔ No entry|blocked forbidden
🚫 Prohibited|no blocked
♻️ Recycle|reuse
🔄 Repeat|refresh sync again
🔁 Loop|again
⏩ Fast forward|next speed
⏸️ Pause|hold wait
▶️ Play|start
⏹️ Stop|end
🆕 New|feature
🆗 OK|fine
🆘 SOS|help urgent
🔝 Top|best
🔴 Red circle|stop status blocked
🟠 Orange circle|status risk
🟡 Yellow circle|status risk
🟢 Green circle|go status
🔵 Blue circle|status
⚪ White circle|status
⚫ Black circle|status
⭐ Star|favourite
🌟 Glowing star|excellent
✨ Sparkles|new clean magic
💥 Collision|boom breaking
💬 Speech bubble|comment talk
💭 Thought bubble|think
💤 Zzz|sleep
👑 Crown|best king queen`]
];

/** [{ id, name, emoji: [{ emoji, name, words }] }] */
export const EMOJI = GROUPS.map(([id, name, lines]) => ({
  id, name,
  emoji: lines.split("\n").map((line) => {
    const [, emoji, label, more] = line.match(/^(\S+) ([^|]+)\|(.*)$/);
    return { emoji, name: label, words: `${label} ${more}`.toLowerCase() };
  })
}));

const names = new Map(EMOJI.flatMap((g) => g.emoji.map((e) => [e.emoji, e.name])));
/** The name of an emoji in the set, or undefined: also how to check that stored text is one of them. */
export const emojiName = (emoji) => names.get(emoji);
