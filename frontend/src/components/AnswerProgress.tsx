import { useEffect, useState } from 'react';
import { getRecentMetrics } from '../services/api';

// Lyrics supplied by the user.
const songs = [{ title: 'BIRDS OF A FEATHER · Billie Eilish', lines: `I want you to stay
'Til I'm in the grave
'Til I rot away, dead and buried
'Til I'm in the casket you carry
If you go, I'm goin' too, uh
'Cause it was always you (alright)
And if I'm turnin' blue, please don't save me
Nothin' left to lose without my baby
Birds of a feather, we should stick together, I know
I said I'd never think I wasn't better alone
Can't change the weather, might not be forever
But if it's forever, it's even better
And I don't know what I'm cryin' for
I don't think I could love you more
It might not be long, but baby, I
I'll love you 'til the day that I die
'Til the day that I die
'Til the light leaves my eyes
'Til the day that I die
I want you to see, hmm
How you look to me, hmm
You wouldn't believe if I told ya
You would keep the compliments I throw ya
But you're so full of shit, uh
Tell me it's a bit, oh
Say you don't see it, your mind's polluted
Say you wanna quit, don't be stupid
And I don't know what I'm cryin' for
I don't think I could love you more
Might not be long, but baby, I
Don't wanna say goodbye
Birds of a feather, we should stick together, I know ('til the day that I die)
I said I'd never think I wasn't better alone ('til the light leaves my eyes)
Can't change the weather, might not be forever ('til the day that I die)
But if it's forever, it's even better
I knew you in another life
You had that same look in your eyes
I love you, don't act so surprised`.split('\n') }, {
  title: 'APT. · ROSÉ & Bruno Mars',
  lines: `Kissy face, kissy face sent to your phone, but
I'm tryna kiss your lips for real (uh-huh, uh-huh)
Red hearts, red hearts, that's what I'm on, yeah
Come give me somethin' I can feel, oh-oh-oh
Don't you want me like I want you, baby?
Don't you need me like I need you now?
Sleep tomorrow, but tonight go crazy
All you gotta do is just meet me at the
아파트, 아파트, 아파트, 아파트
아파트, 아파트, uh, uh-huh, uh-huh
아파트, 아파트, 아파트, 아파트
아파트, 아파트, uh, uh-huh, uh-huh
It's whatever (whatever), it's whatever (whatever)
It's whatever (whatever) you like (whoo)
Turn this 아파트 into a club (uh-huh, uh-huh)
I'm talking drink, dance, smoke, freak, party all night (come on)
건배, 건배, girl, what's up? Oh-oh-oh
Don't you want me like I want you, baby?
Don't you need me like I need you now?
Sleep tomorrow, but tonight go crazy
All you gotta do is just meet me at the
아파트, 아파트, 아파트, 아파트
아파트, 아파트, uh, uh-huh, uh-huh
아파트, 아파트, 아파트, 아파트
아파트, 아파트, uh-uh-huh, uh-huh
Hey, so now you know the game
Are you ready? 'Cause I'm comin' to get ya, get ya, get ya
Hold on, hold on, I'm on my way
Yeah, yeah, yeah, yeah, yeah, I'm on my way
Hold on, hold on, I'm on my way
Yeah, yeah, yeah, yeah, yeah, I'm on my way
Don't you want me like I want you, baby?
Don't you need me like I need you now?
Sleep tomorrow, but tonight go crazy
All you gotta do is just meet me at the
아파트, 아파트, 아파트, 아파트
아파트, 아파트 (just meet me at the), uh, uh-huh, uh-huh
아파트, 아파트, 아파트, 아파트
아파트, 아파트 (just meet me at the), uh, uh-huh, uh-huh
아파트, 아파트, 아파트, 아파트
아파트, 아파트 (just meet me at the), uh, uh-huh, uh-huh
아파트, 아파트, 아파트, 아파트
아파트, 아파트, uh, uh-huh, uh-huh`.split('\n'),
}, {
  title: 'Blinding Lights · The Weeknd',
  lines: `Yeah
I've been tryna call
I've been on my own for long enough
Maybe you can show me how to love, maybe
I'm goin' through withdrawals
You don't even have to do too much
You can turn me on with just a touch, baby
I look around and
Sin City's cold and empty (oh)
No one's around to judge me (oh)
I can't see clearly when you're gone
I said, "Ooh, I'm blinded by the lights
No, I can't sleep until I feel your touch"
I said, "Ooh, I'm drowning in the night
Oh, when I'm like this, you're the one I trust"
(Hey, hey, hey)
I'm running out of time
'Cause I can see the sun light up the sky
So I hit the road in overdrive, baby, oh
The city's cold and empty (oh)
No one's around to judge me (oh)
I can't see clearly when you're gone
I said, "Ooh, I'm blinded by the lights
No, I can't sleep until I feel your touch"
I said, "Ooh, I'm drowning in the night
Oh, when I'm like this, you're the one I trust"
I'm just walking by to let you know (by to let you know)
I could never say it on the phone (say it on the phone)
Will never let you go this time (ooh)
I said, "Ooh, I'm blinded by the lights
No, I can't sleep until I feel your touch"
(Hey, hey, hey)
(Hey, hey, hey)
I said, "Ooh, I'm blinded by the lights
No, I can't sleep until I feel your touch"`.split('\n'),
}, {
  title: 'Shape of You · Ed Sheeran',
  lines: `The club isn't the best place to find a lover
So the bar is where I go (mm)
Me and my friends at the table doing shots
Drinking fast and then we talk slow (mm)
Come over and start up a conversation with just me
And trust me I'll give it a chance now (mm)
Take my hand, stop, put Van the Man on the jukebox
And then we start to dance, and now I'm singing like
Girl, you know I want your love
Your love was handmade for somebody like me
Come on now, follow my lead
I may be crazy, don't mind me
Say, boy, let's not talk too much
Grab on my waist and put that body on me
Come on now, follow my lead
Come, come on now, follow my lead, mm
I'm in love with the shape of you
We push and pull like a magnet do
Although my heart is falling too
I'm in love with your body
And last night you were in my room
And now my bedsheets smell like you
Every day discovering something brand new
I'm in love with your body
(Oh-I-oh-I-oh-I-oh-I)
I'm in love with your body
(Oh-I-oh-I-oh-I-oh-I)
I'm in love with your body
(Oh-I-oh-I-oh-I-oh-I)
I'm in love with your body
Every day discovering something brand new
I'm in love with the shape of you
One week in we let the story begin
We're going out on our first date (mm)
You and me are thrifty, so go all you can eat
Fill up your bag and I fill up a plate (mm)
We talk for hours and hours about the sweet and the sour
And how your family is doing okay (mm)
And leave and get in a taxi, then kiss in the backseat
Tell the driver make the radio play, and I'm singing like
Girl, you know I want your love
Your love was handmade for somebody like me
Come on now, follow my lead
I may be crazy, don't mind me
Say, boy, let's not talk too much
Grab on my waist and put that body on me
Come on now, follow my lead
Come, come on now, follow my lead, mm
I'm in love with the shape of you
We push and pull like a magnet do
Although my heart is falling too
I'm in love with your body
And last night you were in my room
And now my bedsheets smell like you
Every day discovering something brand new
I'm in love with your body
(Oh-I-oh-I-oh-I-oh-I)
I'm in love with your body
(Oh-I-oh-I-oh-I-oh-I)
I'm in love with your body
(Oh-I-oh-I-oh-I-oh-I)
I'm in love with your body
Every day discovering something brand new
I'm in love with the shape of you
Come on, be my baby, come on
Come on, be my baby, come on
Come on, be my baby, come on
Come on, be my baby, come on
Come on, be my baby, come on
Come on, be my baby, come on
Come on, be my baby, come on
Come on, be my baby, come on
I'm in love with the shape of you
We push and pull like a magnet do
Although my heart is falling too
I'm in love with your body
And last night you were in my room
And now my bedsheets smell like you
Every day discovering something brand new
I'm in love with your body
Come on, be my baby, come on
Come on (I'm in love with your body), be my baby, come on
Come on, be my baby, come on
Come on (I'm in love with your body), be my baby, come on
Come on, be my baby, come on
Come on (I'm in love with your body), be my baby, come on
Every day discovering something brand new
I'm in love with the shape of you`.split('\n'),
}];

export function AnswerProgress({ mode }: { mode: 'chat' | 'agent' }) {
  const [elapsed, setElapsed] = useState(0);
  const [estimate, setEstimate] = useState<number | null>(null);
  const [song] = useState(() => songs[Math.floor(Math.random() * songs.length)]);

  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    let active = true;

    // Chat metrics measure model generation, not the entire request. They provide
    // a rough estimate only; agent calls do not record comparable request timings.
    if (mode === 'chat') {
      getRecentMetrics(50).then((metrics) => {
        const times = metrics
          .filter((metric) => metric.operation === 'rag_chat' && Number.isFinite(metric.latency_ms) && metric.latency_ms > 0)
          .map((metric) => metric.latency_ms)
          .sort((a, b) => a - b);
        if (active && times.length >= 3) {
          setEstimate(Math.ceil(times[Math.floor(times.length / 2)] / 1000));
        }
      }).catch(() => { /* Elapsed time remains available if metrics are unavailable. */ });
    }

    return () => { active = false; window.clearInterval(timer); };
  }, [mode]);

  const remaining = estimate === null ? null : estimate - elapsed;
  const lyricIndex = Math.floor(elapsed / 4);
  const lyric = song.lines[lyricIndex % song.lines.length];
  return (
    <div className="min-w-0">
      <p role="status" className="text-xs text-ink-500">
        {remaining !== null && remaining > 0
          ? `About ${remaining}s left · based on previous AI response times`
          : `Generating answer · ${elapsed}s elapsed${estimate !== null ? ' · taking longer than estimated' : ''}`}
      </p>
      <div aria-live="off" className="mt-2 text-xs leading-relaxed text-[#829487]">
        <p key={lyricIndex} className="answer-lyric italic">“{lyric}”</p>
        <p className="mt-1 text-[10px] text-[#a0ada2]">{song.title}</p>
      </div>
    </div>
  );
}
