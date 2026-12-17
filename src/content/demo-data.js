import { VTEXT } from './scripture.js';
import { hashPw } from '../lib/auth/password.js';
import { H, NOW } from '../lib/dom.js';

export const USERS = {
  graceinbloom: {
    name: 'Grace Okafor',
    bio: 'Nurse and mom of two, learning to trust Him one early morning at a time.',
    verse: 'Lamentations 3:22–23',
    journey: 'disciple',
    color: '#49654B',
    cover: '#A6B59A',
    testimony: '',
  },
  dreyes: {
    name: 'Daniel Reyes',
    bio: 'Following Jesus since spring. Asking a lot of questions.',
    verse: '2 Corinthians 5:17',
    journey: 'new',
    color: '#7a6a3a',
    cover: '#D9C496',
    testimony:
      'A friend invited me to read the Gospel of John with him. Somewhere around chapter 3 I realized I was not reading about a stranger.',
  },
  miriamhale: {
    name: 'Miriam Hale',
    bio: 'Retired teacher. Tea, Psalms, and a long prayer list.',
    verse: 'Psalm 46:10',
    journey: 'disciple',
    color: '#253E32',
    cover: '#49654B',
    testimony: '',
  },
  sampark: {
    name: 'Samuel Park',
    bio: 'Youth leader. Coffee. Currently living in the book of Romans.',
    verse: 'Romans 8:28',
    journey: 'disciple',
    color: '#5c4f7a',
    cover: '#A6B59A',
    testimony: '',
  },
  ruthadeyemi: {
    name: 'Ruth Adeyemi',
    bio: 'Writing about grace in ordinary days.',
    verse: 'Psalm 1:3',
    journey: 'disciple',
    color: '#8a4f3a',
    cover: '#D9C496',
    testimony: '',
  },
  pastoreli: {
    name: 'Eli Thompson',
    bio: 'Pastor of a small church plant. Here to encourage you.',
    verse: 'Matthew 11:28',
    journey: 'disciple',
    color: '#2f5566',
    cover: '#253E32',
    testimony: '',
  },
  jonahw: {
    name: 'Jonah Whitfield',
    bio: 'Reading the Gospel of John one chapter a day.',
    verse: 'Psalm 119:105',
    journey: 'new',
    color: '#4b6b2e',
    cover: '#A6B59A',
    testimony: '',
  },
};
/** Shared password for every fictional demo account. Public on purpose: the preview shows it on the Log in page. */
export const DEMO_PASSWORD = 'Garden123!';

/** Fictional demo accounts (simulated sign-in). Passwords are demo-only. Roles come from this data, never from the UI. */
export const DEMO_ACCOUNTS = {
  gardenowner: {
    first: 'Ezra',
    last: 'Stone',
    username: 'gardenowner',
    email: 'owner@thegarden.example',
    pw: hashPw(DEMO_PASSWORD),
    role: 'owner',
    journey: 'disciple',
    bio: 'Founder and Owner of The Garden (demo account).',
    verse: '1 Corinthians 3:6',
  },
  joyadmin: {
    first: 'Joy',
    last: 'Martin',
    username: 'joyadmin',
    email: 'joy@thegarden.example',
    pw: hashPw(DEMO_PASSWORD),
    role: 'administrator',
    journey: 'disciple',
    bio: 'Administrator (demo account).',
    verse: 'Galatians 6:1',
  },
  devlena: {
    first: 'Lena',
    last: 'Ortiz',
    username: 'devlena',
    email: 'lena@thegarden.example',
    pw: hashPw(DEMO_PASSWORD),
    role: 'developer',
    journey: 'disciple',
    bio: 'Developer (demo account).',
    verse: 'Proverbs 3:5–6',
  },
  calebmod: {
    first: 'Caleb',
    last: 'Ward',
    username: 'calebmod',
    email: 'caleb@thegarden.example',
    pw: hashPw(DEMO_PASSWORD),
    role: 'moderator',
    journey: 'disciple',
    bio: 'Community moderator (demo account).',
    verse: 'Ephesians 4:29',
  },
  hannah: {
    role: 'member',
    first: 'Hannah',
    last: 'Brooks',
    username: 'hannah',
    email: 'hannah@example.com',
    pw: hashPw(DEMO_PASSWORD),
    journey: 'disciple',
    bio: 'Small-group leader. Gardener in every sense.',
    verse: 'John 15:5',
  },
  newleaf: {
    role: 'member',
    first: 'Noah',
    last: 'Lee',
    username: 'newleaf',
    email: 'noah@example.com',
    pw: hashPw(DEMO_PASSWORD),
    journey: 'new',
    bio: 'Brand new to all of this. Glad to be here.',
    verse: '2 Corinthians 5:17',
  },
};
export function sampleSeeds() {
  return [
    {
      id: 's1',
      a: 'graceinbloom',
      cat: 'Scripture',
      ref: 'Lamentations 3:22–23',
      t: 'Read this before my shift this morning and needed it more than I knew. His mercies are new every morning, even the mornings that start at 5am.',
      ts: NOW - 1.2 * H,
      amens: 48,
      replies: [
        {
          id: 'r1',
          a: 'miriamhale',
          t: 'Praying for strength for you and every nurse on shift today.',
          ts: NOW - 1 * H,
        },
      ],
    },
    {
      id: 's2',
      a: 'dreyes',
      cat: 'Seeking Guidance',
      t: "Honest question from someone who's only been following Jesus for a few months: how do you actually start reading the Bible? I opened to Genesis and got lost somewhere in Leviticus. Where did you start?",
      ts: NOW - 2.5 * H,
      amens: 31,
      replies: [
        {
          id: 'r2',
          a: 'sampark',
          t: 'Totally normal! Try the Gospel of John first. It was written so that you might believe (John 20:31). One chapter a day.',
          ts: NOW - 2.2 * H,
        },
        {
          id: 'r3',
          a: 'miriamhale',
          t: 'Mark is short and fast-moving too. And ask questions as you go. That is how we all learn.',
          ts: NOW - 2 * H,
        },
        { id: 'r4', a: 'jonahw', to: 'sampark', t: 'Doing exactly this right now. Day 9 of John!', ts: NOW - 1.8 * H },
      ],
    },
    {
      id: 's3',
      a: 'miriamhale',
      cat: 'Prayer Request',
      ref: 'Philippians 4:6–7',
      t: 'Please pray for my sister Anne, who starts chemotherapy on Thursday. Praying for peace for her and wisdom for her doctors. Thank you, Garden family.',
      ts: NOW - 4 * H,
      amens: 112,
      replies: [{ id: 'r5', a: 'pastoreli', t: 'Praying for Anne by name this evening.', ts: NOW - 3.5 * H }],
    },
    {
      id: 's4',
      a: 'pastoreli',
      cat: 'Encouragement',
      ref: 'Matthew 11:28',
      t: "If you missed your quiet time today, you haven't missed God. He isn't keeping score. He's inviting you back. Sit with Him for five minutes tonight.",
      ts: NOW - 6 * H,
      amens: 203,
      replies: [],
    },
    {
      id: 's5',
      a: 'ruthadeyemi',
      cat: 'Testimony',
      img: { svg: 'river' },
      t: 'Two years ago I walked into a church for the first time because a coworker invited me to a potluck. This morning I was baptized. God used a casserole and a kind invitation to change my life.',
      ts: NOW - 9 * H,
      amens: 340,
      replies: [
        {
          id: 'r6',
          a: 'graceinbloom',
          t: 'This made me cry happy tears. Welcome to the family, Ruth!',
          ts: NOW - 8 * H,
        },
      ],
    },
    {
      id: 's6',
      a: 'sampark',
      cat: 'Bible Discussion',
      t: "Our youth group is studying Romans 8 this month. What stands out to you most in this chapter? For me it's verse 1. 'No condemnation' still stops me in my tracks.",
      ts: NOW - 14 * H,
      amens: 76,
      replies: [],
    },
    {
      id: 's7',
      a: 'graceinbloom',
      cat: 'Praise Report',
      t: "Praise report: my son's surgery went well and he's home resting. Thank you to everyone who prayed this week.",
      ts: NOW - 20 * H,
      amens: 189,
      replies: [],
    },
    {
      id: 's8',
      a: 'jonahw',
      cat: 'Reflection',
      ref: 'John 9:25',
      t: "Day 9 of reading John. The man born blind: 'one thing I know, that, whereas I was blind, now I see.' That's my whole story right there.",
      ts: NOW - 26 * H,
      amens: 95,
      replies: [],
    },
    {
      id: 's9',
      a: 'miriamhale',
      cat: 'Scripture',
      ref: 'Psalm 1:3',
      img: { svg: 'tree' },
      t: 'The old oak by our church has seen eighty winters. Roots first, then fruit, in its season.',
      ts: NOW - 31 * H,
      amens: 150,
      replies: [],
    },
  ].map((s) => ({
    sharesN: Math.floor(s.amens / 9),
    status: 'live',
    ...s,
  }));
}
export const CIRCLES = [
  {
    id: 'c1',
    name: 'Morning Prayer Circle',
    kind: 'Prayer group',
    members: 128,
    color: '#49654B',
    icon: 'PrayingHandsIcon',
    about: 'Weekday mornings at 6:30. Bring your requests and your coffee.',
    ann: 'This week we are praying through Psalm 23, one verse each morning.',
  },
  {
    id: 'c2',
    name: 'Romans Road Study',
    kind: 'Group Bible study',
    members: 42,
    color: '#253E32',
    icon: 'study',
    about: 'A 16-week walk through Romans. Thursdays, 7pm Eastern.',
    ann: 'Week 6: Romans 8. Read it twice before Thursday.',
  },
  {
    id: 'c3',
    name: 'New Roots',
    kind: 'New believers',
    members: 86,
    color: '#8a7339',
    icon: 'sprout',
    about: 'A gentle place for new believers to ask anything.',
    ann: 'Q&A night: "What is baptism, and should I be baptized?"',
  },
  {
    id: 'c4',
    name: 'Mothers in the Word',
    kind: 'Topic discussion',
    members: 61,
    color: '#8a4f3a',
    icon: 'book',
    about: 'Short daily readings for busy mornings and long nights.',
    ann: 'New reading plan starts Monday: Proverbs 31 and beyond.',
  },
  {
    id: 'c5',
    name: 'Morning Watch',
    kind: 'Accountability group',
    members: 24,
    color: '#2f5566',
    icon: 'shield',
    about: 'Small accountability groups of 3 to 5 who check in weekly.',
    ann: 'Group sign-ups for January are open.',
  },
  {
    id: 'c6',
    name: 'Grief & Hope',
    kind: 'Support and prayer',
    members: 39,
    color: '#5c4f7a',
    icon: 'devo',
    about: 'For those walking through loss, with gentleness and hope.',
    ann: 'Shared prayer time this Sunday at 4pm Eastern.',
  },
];
export const LESSONS = [
  {
    id: 'jesus',
    t: 'Who is Jesus Christ?',
    s: 'Jesus is the eternal Son of God who became a man, lived without sin, died on the cross for our sins, and rose again on the third day. Christians follow Him not as a distant teacher but as the living Lord who knows them by name.',
    v: [
      [
        'John 1:14',
        'And the Word was made flesh, and dwelt among us, (and we beheld his glory, the glory as of the only begotten of the Father,) full of grace and truth.',
      ],
      [
        'John 14:6',
        'Jesus saith unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me.',
      ],
    ],
  },
  {
    id: 'salvation',
    t: 'Understanding salvation',
    s: 'Salvation means being rescued from sin and brought into a restored relationship with God. It is received by trusting in Jesus, who He is and what He has done, rather than earned by our effort.',
    v: [
      [
        'John 3:16',
        'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
      ],
      [
        'Romans 10:9',
        'That if thou shalt confess with thy mouth the Lord Jesus, and shalt believe in thine heart that God hath raised him from the dead, thou shalt be saved.',
      ],
    ],
  },
  {
    id: 'grace',
    t: 'Understanding grace',
    s: 'Grace is God’s undeserved kindness. We do not come to God because we have cleaned ourselves up; He welcomes us and then grows us.',
    v: [
      [
        'Ephesians 2:8–9',
        'For by grace are ye saved through faith; and that not of yourselves: it is the gift of God: Not of works, lest any man should boast.',
      ],
    ],
  },
  {
    id: 'forgiveness',
    t: 'Understanding forgiveness',
    s: 'Through Jesus, God fully forgives those who confess their sin to Him. Having been forgiven, we are invited to forgive others.',
    v: [
      [
        '1 John 1:9',
        'If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.',
      ],
      [
        'Colossians 3:13',
        'Forbearing one another, and forgiving one another, if any man have a quarrel against any: even as Christ forgave you, so also do ye.',
      ],
    ],
  },
  {
    id: 'pray',
    t: 'How to pray',
    s: 'Prayer is simply talking with God: praising Him, thanking Him, confessing, and asking. There is no special vocabulary required. Jesus gave a model prayer to help us begin.',
    v: [
      ['Matthew 6:9', 'After this manner therefore pray ye: Our Father which art in heaven, Hallowed be thy name.'],
      ['Philippians 4:6–7', VTEXT['Philippians 4:6–7']],
    ],
  },
  {
    id: 'read',
    t: 'How to read the Bible',
    s: 'Start small and steady: one chapter a day from a Gospel such as John or Mark. Read slowly, ask what it shows you about God, and talk to Him about it.',
    v: [
      ['Psalm 119:105', VTEXT['Psalm 119:105']],
      [
        '2 Timothy 3:16',
        'All scripture is given by inspiration of God, and is profitable for doctrine, for reproof, for correction, for instruction in righteousness:',
      ],
    ],
  },
  {
    id: 'spirit',
    t: 'Understanding the Holy Spirit',
    s: 'The Holy Spirit is God present with believers: comforting, teaching, and growing Christlike character in us over time.',
    v: [
      [
        'John 14:26',
        'But the Comforter, which is the Holy Ghost, whom the Father will send in my name, he shall teach you all things, and bring all things to your remembrance, whatsoever I have said unto you.',
      ],
      [
        'Galatians 5:22–23',
        'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith, Meekness, temperance: against such there is no law.',
      ],
    ],
  },
  {
    id: 'baptism',
    t: 'Understanding baptism',
    s: 'Jesus commanded His followers to be baptized. Baptism is an outward picture of new life in Christ. Talk with a local pastor about taking this step.',
    v: [
      [
        'Matthew 28:19',
        'Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost:',
      ],
      [
        'Romans 6:4',
        'Therefore we are buried with him by baptism into death: that like as Christ was raised up from the dead by the glory of the Father, even so we also should walk in newness of life.',
      ],
    ],
  },
  {
    id: 'relationship',
    t: 'Building a relationship with God',
    s: 'Like any relationship, it grows through time together: prayer, Scripture, worship, and obedience. Abiding in Christ is the source of growth.',
    v: [['John 15:5', VTEXT['John 15:5']]],
  },
  {
    id: 'church',
    t: 'Finding a church',
    s: 'Faith grows best in community. Look for a church that teaches the Bible clearly, centers on Jesus, and welcomes questions. Visit a few times before deciding.',
    v: [
      [
        'Hebrews 10:24–25',
        'And let us consider one another to provoke unto love and to good works: Not forsaking the assembling of ourselves together, as the manner of some is; but exhorting one another: and so much the more, as ye see the day approaching.',
      ],
      [
        'Acts 2:42',
        'And they continued stedfastly in the apostles’ doctrine and fellowship, and in breaking of bread, and in prayers.',
      ],
    ],
  },
];
export const PLANS = {
  new: [
    { id: 'p-john', n: 'Gospel of John', d: 21 },
    { id: 'p-found', n: 'Foundations of faith', d: 14 },
    { id: 'p-psalm', n: 'Psalms of comfort', d: 7 },
  ],
  disciple: [
    { id: 'p-rom', n: 'Romans', d: 16 },
    { id: 'p-ps30', n: 'Through the Psalms', d: 30 },
    { id: 'p-sermon', n: 'The Sermon on the Mount', d: 7 },
  ],
};
export const DEVOS = [
  {
    id: 'd1',
    t: 'Roots before fruit',
    ref: 'John 15:5',
    body: 'A gardener does not shout at a branch to make it bear fruit. He tends the vine. Jesus does not ask us to manufacture spiritual growth by effort alone; He invites us to abide, to stay connected to Him through prayer, His Word, and His people. Fruit is what happens on a healthy branch. Today, before you try to do more for God, spend a few quiet minutes simply being with Him.',
    prompt: 'Where have you been striving for fruit while neglecting the vine?',
  },
  {
    id: 'd2',
    t: 'New every morning',
    ref: 'Lamentations 3:22–23',
    body: 'Jeremiah wrote these words in a season of ruin, not comfort. His hope was not in his circumstances but in God’s character. Mercy that is new every morning means yesterday’s failures do not have the final word today.',
    prompt: 'What would it look like to receive today’s mercy instead of carrying yesterday’s regret?',
  },
];
export const FAQ = [
  [
    'Do I have to clean up my life before coming to Jesus?',
    'No. Jesus invites the weary and burdened to come to Him as they are (Matthew 11:28). Growth follows grace, not the other way around.',
  ],
  [
    'What if I still have doubts?',
    'Doubts are common, even among longtime believers. Bring them honestly to God and to trusted Christians. One father in the Gospels prayed, "Lord, I believe; help thou mine unbelief" (Mark 9:24).',
  ],
  [
    'Which Bible translation should I read?',
    'Choose a readable modern translation you will actually read. This preview shows the King James Version because it is in the public domain; licensed translations can be added later.',
  ],
  [
    'Do I need to go to church?',
    'Scripture encourages believers to gather regularly for worship and mutual encouragement (Hebrews 10:24–25). The Garden is meant to complement a local church, not replace it.',
  ],
];
export const TOPICS = [
  'Prayer',
  'Faith',
  'Grace',
  'Identity in Christ',
  'Forgiveness',
  'Anxiety and peace',
  'Serving others',
  'Holiness',
];
export const BOOKSTUDY = [
  'Genesis',
  'Psalms',
  'Proverbs',
  'Isaiah',
  'Matthew',
  'Mark',
  'John',
  'Acts',
  'Romans',
  'Ephesians',
  'Philippians',
  'James',
];
export const ENC = [
  'You are not behind. God is patient, and He finishes what He starts.',
  'Small, steady faithfulness grows deep roots.',
  'Someone in your life needs the encouragement you almost didn’t send. Send it.',
  'Rest is not wasted time when it is spent with Him.',
];
