"""Original rehearsal material. The last two scripts in each group are reserved."""
def group(name,lines,directions):
    return [dict(group=name,text=line,briefs=directions.split("|"),reserved=i>=len(lines.splitlines())-2)
            for i,line in enumerate(lines.splitlines())]

SCRIPTS=(
group("Fundamental emotions","""Somebody has put my name on the greenhouse door.
Have you seen the little silver boat I left beside the stove?
The spare chair is still in the hall where we left it.
There are four yellow envelopes in your bicycle basket.
Well, the seedlings made it through the frost.
That is my handwriting on the back of your photograph.
Nobody has touched the piano since Tuesday.
Your brother has booked the entire top floor.
I can see our cottage from this end of the bridge.
We have enough blue paint for one more room.
I found the missing page inside a flour tin.
The cafe is opening early for us tomorrow.""",
"Share a small triumph|Tell a friend something sad|React with growing alarm|Let anger arrive late|Enjoy the surprise|Show quiet relief|Offer affection|Admit disappointment|Ask with genuine curiosity|Stay neutral as a control")+
group("Complex emotions","""I kept the invitation, although the wedding was in June.
The judges asked if they could borrow your design.
They want me to teach the course we planned together.
I thought we might leave your father's clock running.
We finally have the money to fix the empty nursery.
I can teach you the trick if you promise to stay.
The promotion comes with a ticket to a different country.
It's good to hear someone playing that old instrument.
I've saved the last dance for the man who beat me.
I promised the committee you'd be ready by sunrise.
She signed the papers with the pen I gave her.
Your old shop has a queue round the corner now.""",
"Congratulate through envy|Feel grateful but uneasy|Love someone you distrust|Accept a win at a cost|Feel pride tinged with regret|Relieve tension with humour|Stay affectionate while angry|Offer forgiveness reluctantly|Enjoy a memory that hurts|Sound brave despite doubt")+
group("Concealed emotions","""No, that suitcase has been there all week.
I suppose everyone gets a letter like this eventually.
We always set a place for an unexpected visitor.
You'll have to tell me where you bought those gloves.
I had no idea the meeting would finish so soon.
Please tell your aunt that the flowers arrived safely.
I can show myself out through the kitchen.
There's plenty of room for another little desk.
I'd forgotten how bright the lights are in here.
Nobody needs to know which way we came.""",
"Hide fear behind courtesy|Contain laughter at a formal event|Hide anger behind a smile|Cover grief with precision|Hide delight from a rival|Conceal suspicion from a friend|Make a lie sound reassuring|Protect a secret while tired|Cover embarrassment with a joke|Reassure a child while frightened")+
group("Conversation","""Did you say the northern stairs or the narrow ones?
I thought you were going to let me finish.
You can have the keys when I get an answer.
Perhaps I could explain the bit about the umbrella.
Was there a second pair of boots in the cupboard?
You taught me to read that particular map.
Wait, are you offering me the whole orchard?
I've already asked the porter to check downstairs.
We could try asking the youngest witness first.
Are you absolutely certain you heard a bell?""",
"Interrupt a friend urgently|Pause to choose kinder words|Respond before an argument grows|Check you heard correctly|Answer a sleepy child|Fill an awkward silence|Test a doubtful witness|Follow a long confession|Stop someone leaving|Respond after a shock")+
group("Transitions","""I recognised the tune, and then I recognised the player.
We still have time, unless that is the final ferry.
The markings look familiar. I know who drew them.
If the light is on, somebody made it home.
I was about to call you when the window opened.
There was nothing in the box except her old wedding ring.
I nearly forgot how much you loved this place.
The number was wrong, but the voice was right.
I would have agreed yesterday. Then I saw the plans.
I could hear footsteps, and one of them was yours.""",
"Fear into relief|Affection into suspicion|Surprise into laughter|Confidence into uncertainty|Grief into resolve|Anger into embarrassment|Doubt into certainty|Joy into regret|Calm into alarm|Disbelief into tenderness")+
group("Physical conditions","""The path up the ridge is under another foot of snow.
Help me lift the end nearest the rusty hinge.
We've carried this little parcel across three counties.
I left your dry coat hanging on the bottom rail.
There is a loose stone under my left boot.
I can hold the ladder until the painter comes back.
Can you reach the rope from your side of the boat?
Just push the gate a little further towards me.""",
"Recover after a run|Speak gently beside a sleeper|Call across a windy yard|Keep quiet in a hiding place|Act weary at the end of a shift|Suggest a sore shoulder|Speak while imagining a heavy load|Act chilled after a downpour|Lean in to share a confidence|Gradually regain composure")+
group("Dramatic situations","""The museum has been closed for six hours.
There is a second moon in the photograph.
The lock was fastened from our side of the door.
Look at the shadows underneath those empty chairs.
You have until the fountain stops to make a choice.
Only the watchmaker knew where the tunnel ended.
We received your message three winters ago.
One of those lamps belongs to a ship we lost.
Listen carefully when the clock reaches thirteen.
The last train left a suitcase on the platform.""",
"Warn a stranger|Reveal a betrayal|Invite a dangerous discovery|Underplay a supernatural event|Build suspense before the last noun|Issue a quiet threat|Deliver a last chance|Break difficult news|Rally a reluctant companion|Play the absurdity completely straight")+
group("Narration","""By the third thaw the mill had become a home for swallows.
At six each morning Clara polished the brass numbers on the quay.
A narrow stripe of sunlight travelled slowly across the folded chart.
The village owed its peculiar name to an argument about geese.
From the landing they could see every rooftop except their own.
Before the first alarm sounded the baker had counted nine customers.
Rain filled the footprints almost as quickly as the fox made them.
Nobody on the island could remember planting the lemon tree.""",
"Read as an intimate memoir|Narrate a precise documentary|Open a bedtime story|Hint at a future mystery|Give a dry comic aside|Describe a distant historical event|Make a listener feel present|Introduce a fantastical world|Conclude a melancholy chapter|Tell an adventure to a small audience")
)
