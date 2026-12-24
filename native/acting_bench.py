"""Ten listening contrasts with two held-out situations per contrast."""
CASES=[
("Genuine happiness","Forced happiness","happiness","nervousness",
"""A friend finally got the residency|I've been waiting all week for this news.
You lost the role to your sister|I knew they would pick you.
Your son took his first steps|Do it again for me.
You have to smile through a farewell|What a wonderful party.
An old friend steps off the train|Look who's finally here.
Your rival just bought your childhood home|You're going to love that garden.
A neighbour returned the missing dog|I can't believe you found him.
The promotion means leaving your family|Of course I'm excited about the move.
Your daughter's painting is in the exhibition|That's my little girl's name on the wall.
Your team celebrates a project that excluded you|We really did it this time."""),
("Open anger","Controlled anger","anger","frustration",
"""The thief returns to your shop|Get your hands off that bag.
The children are still within earshot|We will discuss this when we get home.
Your friend has sold your secret|You promised me you wouldn't tell.
You confront your boss during a meeting|I would like my name back on that report.
A car nearly hits your child|Watch where you're going.
You're on a recorded line with the landlord|I've already paid you twice.
Your brother broke the only photograph|That was all I had left.
You find a lie in a sworn statement|Read the last sentence again.
Your partner has gambled away the rent|How could you do this to us?
The defendant is smiling in court|Please keep your eyes on me."""),
("Grief","Suppressed grief","sadness","vulnerability",
"""Alone at the empty bedside|I kept your slippers by the door.
Arranging the funeral with a stranger|Tuesday morning would be fine.
Listening to the last voicemail|I just wanted one more minute.
Reading the guest list for the memorial|We'll need another chair on this side.
Going through your late mother's clothes|It still smells like her perfume.
Answering a child's question about loss|We'll leave the light on for him.
Saying goodbye to your old dog|You were such a good boy.
Greeting mourners at the door|Thank you for coming all this way.
Seeing an empty seat on a birthday|We always saved this one for you.
Reporting a death to the ship's captain|His watch ended at midnight."""),
("Confidence","Concealed insecurity","confidence","hesitation",
"""A surgeon explains a routine operation|I've done this hundreds of times.
A new pilot answers a worried passenger|Everything is under control.
An engineer has tested the bridge|It will hold the weight.
A substitute faces a hostile classroom|I know exactly what we're doing today.
A climber recognizes the trail|Follow me around the bend.
A candidate bluffs through a question|The numbers are all in my report.
The detective has the evidence|I know who took the money.
You forgot the opening of your speech|I'm delighted to be here.
A seasoned actor waits in the wings|Give me the signal when you're ready.
The cook has never made this dish|Dinner will be ready in ten minutes."""),
("Fear","Excitement","fear","excitement",
"""There are footsteps in the locked attic|Did you hear that?
A child sees the carnival lights|Look over there.
The last rope is fraying|We're going over the edge.
An explorer sights the lost city|I can see it now.
Someone turns the handle at midnight|They're here already.
Your band gets the call to go on stage|It's finally time.
The lift starts to drop|We're moving again.
A rare whale surfaces nearby|It's coming straight towards us.
A shadow falls across the nursery|There's something by the window.
The winning horse rounds the bend|Here she comes."""),
("Affection","Manipulation","affection","confidence",
"""An old friend remembers your birthday|You always remember the little things.
You need the guard to break a rule|You're the only one I can trust.
A partner stays through a long illness|I don't know what I'd do without you.
A rival has information you want|I was hoping we could talk alone.
A parent comforts a sleepy child|Come sit by me for a while.
You want someone to sign without reading|Let me take care of the details.
A friend brings soup after a difficult day|You really didn't have to do that.
A con artist flatters a collector|Nobody has an eye quite like yours.
A sibling makes the long trip home|I've missed that laugh of yours.
You want to isolate a witness|You know I'm on your side."""),
("Relief","Exhaustion","relief","exhaustion",
"""A missing hiker calls home|Thank goodness you're safe.
A nurse finishes a double shift|I can finally take these shoes off.
The doctor brings good news|So we can go home today.
The last crate is on the truck|That's the last one.
You spot a rescue boat|They've seen us.
An exhausted parent hears the baby settle|I think she's asleep.
The footsteps belonged to a friend|It's only you.
A runner reaches the final checkpoint|How much further is it?
The search party finds the right cave|We're going to get them out.
A night watchman greets the dawn|I thought morning would never come."""),
("Sarcasm","Sincerity","sarcasm","affection",
"""Someone parks across your driveway|That's a lovely place to leave it.
A colleague covers your shift|You've been a tremendous help.
The roof leaks just after repairs|Well that worked beautifully.
Your friend repairs a family heirloom|I really appreciate what you've done.
Your partner forgets the map again|I'm glad we planned ahead.
A singer dedicates a song to you|That meant the world to me.
The manager cancels another holiday|What a pleasant surprise.
A mentor offers honest advice|I needed to hear that.
Your neighbour starts drilling at dawn|Wonderful timing as always.
A stranger returns your wallet|It's good to know there are people like you."""),
("Disbelief","Confusion","disbelief","hesitation",
"""The accused turns out to be your father|That can't be his signature.
Two maps show different exits|Which way did we come in?
The bank insists the debt is yours|You're telling me I owe you money?
The clocks disagree|What time is the train supposed to leave?
A dead relative appears on the doorstep|I saw them bury you.
Your friend keeps changing the story|Who was driving the car?
An impossible lottery win|Are you sure those are my numbers?
The meeting room is empty|Was I meant to bring the key?
Your twin reveals a lifelong secret|You knew about this all along?
An unfamiliar name appears in a letter|Have we met this person before?"""),
("Reassurance","Dismissiveness","tenderness","contempt",
"""The lights flicker and your companion jumps|It's only the last train.
A junior employee raises a concern you consider trivial|I'm sure it will sort itself out.
Your child is afraid of the thunder|It'll be over before you know it.
Someone interrupts your lunch with a complaint|There's nothing to worry about.
A patient fears the next injection|You'll only feel a little pressure.
You want the worried caller off the line|We have people for that.
A friend is embarrassed by a mistake|These things happen to everyone.
You wave away a safety warning|We've done this before.
A young actor freezes on stage|Take your time and look at me.
A customer objects to a small fee|It's hardly worth discussing.""")]


def scenes():
    out=[]
    for group,(a,b,ea,eb,examples) in enumerate(CASES):
        for j,row in enumerate(examples.splitlines()):
            situation,text=row.split("|")
            side=j%2
            out.append(dict(id=j*10+group,pair=a+" / "+b,situation=situation+".",text=text,
                            goal=(a,b)[side],contrast=(a,b)[1-side],emotion=(ea,eb)[side],foil=(ea,eb)[1-side]))
    return sorted(out,key=lambda s:s["id"])
